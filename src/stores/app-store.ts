import { create } from 'zustand';
import type { Expense, Family, FamilyMember, CurrentUser } from '@/types';

const today = new Date();
const todayStr = today.toISOString().slice(0, 10);

function daysAgo(n: number): string {
  const d = new Date(today);
  d.setDate(d.getDate() - n);
  return d.toISOString().slice(0, 10);
}

const mockExpenses: Expense[] = [
  {
    id: 'exp-1',
    familyId: 'fam-1',
    userId: 'user-1',
    memberName: 'Alex',
    item: 'Nasi Goreng',
    rawInput: 'nasi goreng 25000',
    note: null,
    amount: 25000,
    category: 'food',
    createdDay: todayStr,
    createdAt: new Date().toISOString(),
    syncStatus: 'synced',
  },
  {
    id: 'exp-2',
    familyId: 'fam-1',
    userId: 'user-1',
    memberName: 'Alex',
    item: 'Gula',
    rawInput: 'gula 12000',
    note: null,
    amount: 12000,
    category: 'groceries',
    createdDay: daysAgo(1),
    createdAt: new Date(Date.now() - 86400000).toISOString(),
    syncStatus: 'synced',
  },
  {
    id: 'exp-3',
    familyId: 'fam-1',
    userId: 'user-1',
    memberName: 'Alex',
    item: 'Grab ke kantor',
    rawInput: 'grab 15000',
    note: null,
    amount: 15000,
    category: 'transport',
    createdDay: daysAgo(2),
    createdAt: new Date(Date.now() - 2 * 86400000).toISOString(),
    syncStatus: 'synced',
  },
  {
    id: 'exp-4',
    familyId: 'fam-1',
    userId: 'user-2',
    memberName: 'Siti',
    item: 'Listrik',
    rawInput: 'listrik 150000',
    note: null,
    amount: 150000,
    category: 'bills',
    createdDay: daysAgo(3),
    createdAt: new Date(Date.now() - 3 * 86400000).toISOString(),
    syncStatus: 'synced',
  },
  {
    id: 'exp-5',
    familyId: 'fam-1',
    userId: 'user-2',
    memberName: 'Siti',
    item: 'Baju Baru',
    rawInput: 'baju 75000',
    note: null,
    amount: 75000,
    category: 'shopping',
    createdDay: daysAgo(5),
    createdAt: new Date(Date.now() - 5 * 86400000).toISOString(),
    syncStatus: 'synced',
  },
  {
    id: 'exp-6',
    familyId: 'fam-1',
    userId: 'user-1',
    memberName: 'Alex',
    item: 'Snack',
    rawInput: 'snack 5000',
    note: null,
    amount: 5000,
    category: 'other',
    createdDay: daysAgo(1),
    createdAt: new Date(Date.now() - 86400000).toISOString(),
    syncStatus: 'synced',
  },
];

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
}

export const useAppStore = create<AppStore>((set) => ({
  expenses: mockExpenses,
  family: {
    id: 'fam-1',
    name: 'Keluarga Alex',
    ownerId: 'user-1',
    createdAt: daysAgo(30),
  },
  members: [
    { userId: 'user-1', name: 'Alex', role: 'owner' },
    { userId: 'user-2', name: 'Siti', role: 'member' },
  ],
  currentUser: { id: 'user-1', name: 'Alex', email: 'alex@example.com' },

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
}));
