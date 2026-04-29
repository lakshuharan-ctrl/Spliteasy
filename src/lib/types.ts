export interface Group {
  id: string;
  name: string;
  invite_code: string;
  created_at: string;
  created_by: string;
}

export interface Member {
  id: string;
  name: string;
  email: string;
  avatar_url?: string;
}

export interface Expense {
  id: string;
  group_id: string;
  paid_by: string;
  description: string;
  amount: number;
  created_at: string;
  category?: string;
}

export interface ExpenseSplit {
  expense_id: string;
  member_id: string;
  amount: number;
}

export interface GroupMember {
  group_id: string;
  member_id: string;
  joined_at: string;
}
