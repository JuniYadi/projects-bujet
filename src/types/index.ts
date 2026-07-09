export type Category = 'food' | 'groceries' | 'transport' | 'bills' | 'shopping' | 'other';

export type ExpenseSyncStatus = 'synced' | 'pending' | 'failed';

export type FamilyRole = 'owner' | 'member';

export type JoinRequestStatus = 'pending' | 'approved' | 'rejected';

export type Expense = {
  id: string;
  familyId: string | null;
  userId: string;
  memberName: string;
  item: string;
  rawInput: string;
  note: string | null;
  amount: number;
  category: Category;
  createdDay: string;
  createdAt: string;
  syncStatus: ExpenseSyncStatus;
};

export type Family = {
  id: string;
  name: string;
  ownerId: string;
  createdAt: string;
};

export type FamilyMember = {
  userId: string;
  name: string;
  role: FamilyRole;
  deviceName?: string;
};

export type CurrentUser = {
  id: string;
  name: string;
  email?: string | null;
};

export type JoinRequest = {
  id: string;
  familyId: string;
  userId: string;
  deviceKeyId: string | null;
  status: JoinRequestStatus;
  createdAt: string;
  deviceName?: string | null;
};
