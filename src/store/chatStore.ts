import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  attachment?: { uri: string; mediaType: string; fileName?: string };
  synced: boolean;
}

export interface ChatThread {
  id: string;
  messages: ChatMessage[];
  createdAt: number;
}

// A signed-out account's chats, kept on this device until they log back in.
interface ArchivedChats {
  threads: ChatThread[];
  currentThreadId: string | null;
}

// On-device history limits, applied per account.
const MAX_THREADS_PER_ACCOUNT = 50;
const MAX_THREAD_AGE_MS = 90 * 24 * 60 * 60 * 1000; // 90 days

interface ChatState {
  // `threads` / `currentThreadId` are always the signed-in account's chats
  // (the only ones the UI ever reads). Other accounts' chats sit in `archives`.
  threads: ChatThread[];
  currentThreadId: string | null;
  lastSyncedAt: number | null;
  // Account the visible threads belong to. null = nobody signed in, or chats
  // saved by an app version from before per-account history existed.
  ownerId: string | null;
  archives: Record<string, ArchivedChats>;

  // Thread actions
  createThread: () => string;
  deleteThread: (threadId: string) => void;

  // Message actions
  addMessage: (msg: Omit<ChatMessage, 'synced'>) => void;
  updateMessage: (
    id: string,
    updates: Partial<Pick<ChatMessage, 'content' | 'attachment'>>,
  ) => void;
  setMessages: (msgs: Omit<ChatMessage, 'synced'>[]) => void;

  // Sync helpers
  getUnsyncedMessages: () => ChatMessage[];
  markAsSynced: (ids: string[]) => void;
  syncToServer: () => Promise<void>;

  // Per-account history. Health conversations must never be shown to a
  // different account on the same device.
  //   switchOwner - call when an account becomes active. Puts the previous
  //     owner's chats away and brings this account's chats back. `freshLogin`
  //     means a real sign-in (not an app restart with a saved session): chats
  //     with no known owner are then discarded instead of adopted.
  //   signOut     - put the current account's chats away; show nothing.
  //   forgetAccount - permanently delete one account's chats (account deletion).
  switchOwner: (userId: string, opts?: { freshLogin?: boolean }) => void;
  signOut: () => void;
  forgetAccount: (userId: string) => void;
}

function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

// Newest first, at most MAX_THREADS_PER_ACCOUNT, nothing older than 90 days,
// and no empty threads. Keeps a valid currentThreadId or falls back to null.
function prune(chats: ArchivedChats): ArchivedChats {
  const cutoff = Date.now() - MAX_THREAD_AGE_MS;
  const threads = chats.threads
    .filter(t => t.messages.length > 0 && t.createdAt >= cutoff)
    .sort((a, b) => b.createdAt - a.createdAt)
    .slice(0, MAX_THREADS_PER_ACCOUNT);
  const currentThreadId = threads.some(t => t.id === chats.currentThreadId)
    ? chats.currentThreadId
    : null;
  return { threads, currentThreadId };
}

// switchOwner can be called (from the auth store) before this store has
// finished loading from disk; if so, apply it once loading completes so the
// loaded data doesn't overwrite the switch.
let hasHydrated = false;
let pendingOwner: { userId: string; freshLogin: boolean } | null = null;

export const useChatStore = create<ChatState>()(
  persist(
    (set, get) => ({
      threads: [],
      currentThreadId: null,
      lastSyncedAt: null,
      ownerId: null,
      archives: {},

      createThread: () => {
        const id = generateId();
        const thread: ChatThread = { id, messages: [], createdAt: Date.now() };
        set(state => ({
          threads: [thread, ...state.threads],
          currentThreadId: id,
        }));
        return id;
      },

      deleteThread: (threadId) => {
        set(state => ({
          threads: state.threads.filter(t => t.id !== threadId),
          currentThreadId:
            state.currentThreadId === threadId ? null : state.currentThreadId,
        }));
      },

      addMessage: (msg) => {
        const { currentThreadId } = get();
        if (!currentThreadId) return;

        const message: ChatMessage = { ...msg, synced: false };
        set(state => ({
          threads: state.threads.map(t =>
            t.id === currentThreadId
              ? { ...t, messages: [...t.messages, message] }
              : t
          ),
        }));
      },

      updateMessage: (id, updates) => {
        const { currentThreadId } = get();
        if (!currentThreadId) return;

        set(state => ({
          threads: state.threads.map(t =>
            t.id === currentThreadId
              ? {
                  ...t,
                  messages: t.messages.map(m =>
                    m.id === id ? { ...m, ...updates } : m
                  ),
                }
              : t
          ),
        }));
      },

      setMessages: (msgs) => {
        const { currentThreadId } = get();
        if (!currentThreadId) return;

        const messages: ChatMessage[] = msgs.map(m => ({ ...m, synced: false }));
        set(state => ({
          threads: state.threads.map(t =>
            t.id === currentThreadId ? { ...t, messages } : t
          ),
        }));
      },

      getUnsyncedMessages: () => {
        const { threads, currentThreadId } = get();
        const thread = threads.find(t => t.id === currentThreadId);
        return thread?.messages.filter(m => !m.synced) ?? [];
      },

      markAsSynced: (ids) => {
        const { currentThreadId } = get();
        if (!currentThreadId) return;

        const idSet = new Set(ids);
        set(state => ({
          lastSyncedAt: Date.now(),
          threads: state.threads.map(t =>
            t.id === currentThreadId
              ? {
                  ...t,
                  messages: t.messages.map(m =>
                    idSet.has(m.id) ? { ...m, synced: true } : m
                  ),
                }
              : t
          ),
        }));
      },

      syncToServer: async () => {
        // Placeholder — will integrate with server sync endpoint
        const unsynced = get().getUnsyncedMessages();
        if (unsynced.length === 0) return;

        // TODO: POST unsynced messages to server
        // On success:
        get().markAsSynced(unsynced.map(m => m.id));
      },

      switchOwner: (userId, opts) => {
        const freshLogin = !!opts?.freshLogin;
        if (!hasHydrated) {
          pendingOwner = { userId, freshLogin };
          return;
        }
        const { ownerId, threads, currentThreadId, archives } = get();
        if (ownerId === userId) return;

        const nextArchives = { ...archives };
        let visible: ArchivedChats;

        if (ownerId === null && !freshLogin && threads.length > 0) {
          // Chats saved before per-account history existed, found while this
          // account's saved session was restored: they are this account's.
          visible = { threads, currentThreadId };
        } else {
          // Put the previous owner's chats away (unowned ones are dropped:
          // we can't know whose they were).
          if (ownerId !== null) {
            nextArchives[ownerId] = prune({ threads, currentThreadId });
          }
          visible = nextArchives[userId] ?? { threads: [], currentThreadId: null };
        }
        delete nextArchives[userId];

        const restored = prune(visible);
        set({
          ownerId: userId,
          threads: restored.threads,
          currentThreadId: restored.currentThreadId,
          archives: nextArchives,
        });
      },

      signOut: () => {
        pendingOwner = null;
        const { ownerId, threads, currentThreadId, archives } = get();
        const nextArchives = { ...archives };
        if (ownerId !== null) {
          nextArchives[ownerId] = prune({ threads, currentThreadId });
        }
        set({
          ownerId: null,
          threads: [],
          currentThreadId: null,
          lastSyncedAt: null,
          archives: nextArchives,
        });
      },

      forgetAccount: (userId) => {
        const { ownerId, archives } = get();
        const nextArchives = { ...archives };
        delete nextArchives[userId];
        set({
          archives: nextArchives,
          ...(ownerId === userId || ownerId === null
            ? { ownerId: null, threads: [], currentThreadId: null, lastSyncedAt: null }
            : {}),
        });
      },
    }),
    {
      name: 'chat-storage',
      version: 2,
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({
        threads: state.threads,
        currentThreadId: state.currentThreadId,
        lastSyncedAt: state.lastSyncedAt,
        ownerId: state.ownerId,
        archives: state.archives,
      }),
      // v1 (no per-account history): keep the chats as unowned; switchOwner
      // decides whether they belong to the account that's signed in.
      migrate: (persisted: any, version) => {
        if (version === 1 && persisted) {
          return {
            threads: Array.isArray(persisted.threads) ? persisted.threads : [],
            currentThreadId: persisted.currentThreadId ?? null,
            lastSyncedAt: persisted.lastSyncedAt ?? null,
            ownerId: null,
            archives: {},
          };
        }
        return {
          threads: [],
          currentThreadId: null,
          lastSyncedAt: null,
          ownerId: null,
          archives: {},
        };
      },
      onRehydrateStorage: () => () => {
        hasHydrated = true;
        if (pendingOwner) {
          const { userId, freshLogin } = pendingOwner;
          pendingOwner = null;
          useChatStore.getState().switchOwner(userId, { freshLogin });
        }
      },
    }
  )
);
