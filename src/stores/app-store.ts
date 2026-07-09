import { create } from 'zustand';
import type { Expense, Family, FamilyMember, CurrentUser } from '@/types';

interface AppStore {
  expenses: Expense[];
  family: Family | null;
  members: FamilyMember[];
  currentUser: CurrentUser | null;
  setExpenses: (expenses: Expense[]) => void;
  addExpense: (expense: Expense) => void;
  updateExpense: (id: string, updates: Partial<Expense>) => void;
  removeExpense: (id: string) => void;
  setFamily: (family: Family | null) => void;
  setMembers: (members: FamilyMember[]) => void;
  setCurrentUser: (user: CurrentUser | null) => void;
  reset: () => void;
}

const initialState = {
  expenses: [] as Expense[],
  family: null as Family | null,
  members: [] as FamilyMember[],
  currentUser: null as CurrentUser | null,
};

export const useAppStore = create<AppStore>((set) => ({
  ...initialState,

  setExpenses: (expenses) => set({ expenses }),
  addExpense: (expense) => set((s) => ({ expenses: [expense, ...s.expenses] })),
  updateExpense: (id, updates) =>
    set((s) => ({
      expenses: s.expenses.map((e) => (e.id === id ? { ...e, ...updates } : e)),
    })),
  removeExpense: (id) => set((s) => ({ expenses: s.expenses.filter((e) => e.id !== id) })),
  setFamily: (family) => set({ family }),
  setMembers: (members) => set({ members }),
  setCurrentUser: (currentUser) => set({ currentUser }),
  reset: () => set({ ...initialState }),
}));
