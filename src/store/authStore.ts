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
  logout: () => void;
  isAuthenticated: boolean;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      token: null,
      user: null,
      lastKnownEmail: null,
      lastKnownContact: null,
      _hasHydrated: false,
      isAuthenticated: false,
      setToken: (token) => set({ token, isAuthenticated: !!token }),
      setUser: (user) => set({ user }),
      setLastKnownEmail: (email) => set({ lastKnownEmail: email }),
      setLastKnownContact: (contact) => set({ lastKnownContact: contact }),
      logout: () => {
        AsyncStorage.removeItem('flahy_ai_consent_accepted');
        // Reminders belong to the signed-in account; don't leave them behind.
        notifee.cancelAllNotifications().catch(() => {});
        // FlahyAI chats are health conversations; they must not carry over
        // to whoever logs in next on this device.
        useChatStore.getState().clearAll();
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
