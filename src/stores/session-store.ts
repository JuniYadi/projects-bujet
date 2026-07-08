import { create } from 'zustand';

interface SessionStore {
  familyKey: Uint8Array | null;
  lastNotificationTapAt: number | null;
  setFamilyKey: (key: Uint8Array | null) => void;
  setLastNotificationTapAt: (ts: number | null) => void;
}

export const useSessionStore = create<SessionStore>((set) => ({
  familyKey: null,
  lastNotificationTapAt: null,
  setFamilyKey: (familyKey) => set({ familyKey }),
  setLastNotificationTapAt: (lastNotificationTapAt) => set({ lastNotificationTapAt }),
}));
