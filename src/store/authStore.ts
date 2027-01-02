import notifee from '@notifee/react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { useChatStore } from './chatStore';

interface AuthState {
  token: string | null;
  user: any | null;
  lastKnownEmail: string | null;
  lastKnownContact: string | null;
  _hasHydrated: boolean;
  setToken: (token: string) => void;
  setUser: (user: any) => void;
  setLastKnownEmail: (email: string | null) => void;
  setLastKnownContact: (contact: string | null) => void;
  // forgetChats: permanently delete this account's FlahyAI history from the
  // device (account deletion). Otherwise it's kept for when they log back in.
  logout: (opts?: { forgetChats?: boolean }) => void;
  isAuthenticated: boolean;
}

const accountId = (user: any): string | null =>
  user?.id !== undefined && user?.id !== null ? String(user.id) : null;

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      token: null,
      user: null,
      lastKnownEmail: null,
      lastKnownContact: null,
      _hasHydrated: false,
      isAuthenticated: false,
      setToken: (token) => set({ token, isAuthenticated: !!token }),
      setUser: (user) => {
        // Login sets the user before the token, so "no token yet" = a real
        // sign-in rather than a profile refresh of an existing session.
        const freshLogin = !get().token;
        set({ user });
        const id = accountId(user);
        if (id) useChatStore.getState().switchOwner(id, { freshLogin });
      },
      setLastKnownEmail: (email) => set({ lastKnownEmail: email }),
      setLastKnownContact: (contact) => set({ lastKnownContact: contact }),
      logout: (opts) => {
        AsyncStorage.removeItem('flahy_ai_consent_accepted');
        // Reminders belong to the signed-in account; don't leave them behind.
        notifee.cancelAllNotifications().catch(() => {});
        // FlahyAI chats are health conversations: hide them from whoever logs
        // in next, but keep them for this account (or erase on deletion).
        const id = accountId(get().user);
        if (opts?.forgetChats && id) {
          useChatStore.getState().forgetAccount(id);
        } else {
          useChatStore.getState().signOut();
        }
        set({
          token: null,
          user: null,
          lastKnownEmail: null,
          lastKnownContact: null,
          isAuthenticated: false,
        });
      },
    }),
    {
      name: 'auth-storage',
      storage: createJSONStorage(() => AsyncStorage),
      onRehydrateStorage: () => () => {
        useAuthStore.setState({ _hasHydrated: true });
        // App restarted with a saved session: show that account's chats.
        const { token, user } = useAuthStore.getState();
        const id = accountId(user);
        if (token && id) {
          useChatStore.getState().switchOwner(id, { freshLogin: false });
        }
      },
      partialize: (state) => ({
        token: state.token,
        user: state.user,
        lastKnownEmail: state.lastKnownEmail,
        lastKnownContact: state.lastKnownContact,
        isAuthenticated: state.isAuthenticated,
      }),
    }
  )
);
