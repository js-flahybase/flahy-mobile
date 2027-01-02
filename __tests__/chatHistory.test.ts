/**
 * Per-account FlahyAI history on a shared device: a user's chats come back
 * when they log in again, and are never shown to a different account.
 */
jest.mock('@react-native-async-storage/async-storage', () => {
  const data: Record<string, string> = {};
  return {
    __esModule: true,
    default: {
      getItem: jest.fn(async (k: string) => data[k] ?? null),
      setItem: jest.fn(async (k: string, v: string) => {
        data[k] = v;
      }),
      removeItem: jest.fn(async (k: string) => {
        delete data[k];
      }),
    },
  };
});
jest.mock('@notifee/react-native', () => ({
  __esModule: true,
  default: { cancelAllNotifications: jest.fn(() => Promise.resolve()) },
}));

import { useAuthStore } from '../src/store/authStore';
import { useChatStore } from '../src/store/chatStore';

const visibleContents = () => {
  const s = useChatStore.getState();
  const thread = s.threads.find(t => t.id === s.currentThreadId);
  return (thread?.messages ?? []).map(m => m.content);
};

const say = (content: string) => {
  const chat = useChatStore.getState();
  if (!chat.currentThreadId) chat.createThread();
  useChatStore
    .getState()
    .addMessage({ id: Math.random().toString(36), role: 'user', content });
};

// Mirrors LoginScreen: setUser, then setToken.
const login = (id: number) => {
  useAuthStore.getState().setUser({ id, first_name: `User${id}` });
  useAuthStore.getState().setToken(`token-${id}`);
};

beforeAll(async () => {
  // Let both persisted stores finish loading (empty mock storage).
  await new Promise(resolve => setTimeout(resolve, 0));
});

beforeEach(() => {
  useAuthStore.getState().logout();
  useChatStore.setState({
    threads: [],
    currentThreadId: null,
    ownerId: null,
    archives: {},
  });
});

test('history comes back after logging out and in again', () => {
  login(1);
  say('my thyroid results');
  useAuthStore.getState().logout();
  expect(visibleContents()).toEqual([]);

  login(1);
  expect(visibleContents()).toEqual(['my thyroid results']);
});

test('a different account never sees the previous user chats', () => {
  login(1);
  say('user 1 private');
  useAuthStore.getState().logout();

  login(2);
  expect(visibleContents()).toEqual([]);
  say('user 2 private');
  useAuthStore.getState().logout();

  login(1);
  expect(visibleContents()).toEqual(['user 1 private']);
  useAuthStore.getState().logout();
  login(2);
  expect(visibleContents()).toEqual(['user 2 private']);
});

test('profile refreshes of the same account keep the chat', () => {
  login(1);
  say('hello');
  useAuthStore.getState().setUser({ id: 1, first_name: 'Renamed' });
  expect(visibleContents()).toEqual(['hello']);
});

test('deleting the account erases its chats but not other accounts', () => {
  login(2);
  say('user 2 keeps this');
  useAuthStore.getState().logout();

  login(1);
  say('user 1 deletes this');
  useAuthStore.getState().logout({ forgetChats: true });

  expect(useChatStore.getState().archives['1']).toBeUndefined();
  login(1);
  expect(visibleContents()).toEqual([]);
  useAuthStore.getState().logout();
  login(2);
  expect(visibleContents()).toEqual(['user 2 keeps this']);
});

test('old-version chats are kept for a restored session', () => {
  // Chats saved by the previous app version (no owner), user still signed in.
  useAuthStore.setState({ token: 'saved', user: { id: 7 }, isAuthenticated: true });
  useChatStore.setState({ ownerId: null });
  say('from the old version');

  useChatStore.getState().switchOwner('7', { freshLogin: false });
  expect(visibleContents()).toEqual(['from the old version']);
});

test('old-version chats are dropped on a fresh sign-in (owner unknown)', () => {
  useChatStore.setState({ ownerId: null });
  say('left behind by someone');

  login(3);
  expect(visibleContents()).toEqual([]);
  expect(Object.keys(useChatStore.getState().archives)).toEqual([]);
});

test('chats older than 90 days are not restored', () => {
  login(1);
  say('ancient');
  const old = Date.now() - 91 * 24 * 60 * 60 * 1000;
  useChatStore.setState(s => ({
    threads: s.threads.map(t => ({ ...t, createdAt: old })),
  }));
  useAuthStore.getState().logout();
  login(1);
  expect(visibleContents()).toEqual([]);
});
