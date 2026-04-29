export interface Member {
  id: string;
  name: string;
  email?: string;
  avatar_url?: string;
}

export interface Expense {
  id: string;
  group_id: string;
  paid_by: string;
  description: string;
  amount: number;
  created_at: string;
  splits: ExpenseSplit[];
}

export interface ExpenseSplit {
  member_id: string;
  amount: number;
}

export interface Balance {
  from: string;
  to: string;
  amount: number;
}

/**
 * Calculates who owes whom in a group based on expenses.
 */
export function calculateBalances(members: Member[], expenses: Expense[]): Balance[] {
  const netBalances: Record<string, number> = {};

  // Initialize balances
  members.forEach(m => netBalances[m.id] = 0);

  // Accumulate net balances
  expenses.forEach(expense => {
    // Member who paid gets a positive balance
    netBalances[expense.paid_by] += expense.amount;

    // Members in the split get a negative balance
    expense.splits.forEach(split => {
      netBalances[split.member_id] -= split.amount;
    });
  });

  const creditors: { id: string; amount: number }[] = [];
  const debtors: { id: string; amount: number }[] = [];

  Object.entries(netBalances).forEach(([id, balance]) => {
    if (balance > 0.01) {
      creditors.push({ id, amount: balance });
    } else if (balance < -0.01) {
      debtors.push({ id, amount: -balance });
    }
  });

  // Sort to simplify matching
  creditors.sort((a, b) => b.amount - a.amount);
  debtors.sort((a, b) => b.amount - a.amount);

  const results: Balance[] = [];
  let i = 0, j = 0;

  while (i < debtors.length && j < creditors.length) {
    const debtor = debtors[i];
    const creditor = creditors[j];
    const amount = Math.min(debtor.amount, creditor.amount);

    results.push({
      from: debtor.id,
      to: creditor.id,
      amount: Number(amount.toFixed(2))
    });

    debtor.amount -= amount;
    creditor.amount -= amount;

    if (debtor.amount < 0.01) i++;
    if (creditor.amount < 0.01) j++;
  }

  return results;
}
