import React from 'react';
import { Plus, X, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { supabase } from '@/lib/supabase';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Checkbox } from '@/components/ui/checkbox';
import { ScrollArea } from '@/components/ui/scroll-area';

interface Member {
  id: string;
  name: string;
  email: string;
  avatar_url?: string;
}

interface AddExpenseModalProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  groupId: string;
  onExpenseAdded: () => void;
}

export function AddExpenseModal({ isOpen, onOpenChange, groupId, onExpenseAdded }: AddExpenseModalProps) {
  const [loading, setLoading] = React.useState(false);
  const [description, setDescription] = React.useState('');
  const [amount, setAmount] = React.useState('');
  const [paidBy, setPaidBy] = React.useState<string>('');
  const [members, setMembers] = React.useState<Member[]>([]);
  const [splits, setSplits] = React.useState<Record<string, number>>({});
  const [currentUser, setCurrentUser] = React.useState<any>(null);

  React.useEffect(() => {
    if (isOpen) {
      fetchMembers();
    }
  }, [isOpen, groupId]);

  const fetchMembers = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      setCurrentUser(user);
      if (user) setPaidBy(user.id);

      const { data, error } = await supabase
        .from('group_members')
        .select(`
          member:profiles (
            id,
            name:full_name,
            email,
            avatar_url
          )
        `)
        .eq('group_id', groupId);

      if (error) throw error;
      const fetchedMembers = data.map(d => d.member) as unknown as Member[];
      setMembers(fetchedMembers);
      
      // Default: split equally among all members
      const initialSplits: Record<string, number> = {};
      fetchedMembers.forEach(m => {
        initialSplits[m.id] = 0;
      });
      setSplits(initialSplits);
    } catch (err) {
      console.error('Error fetching members:', err);
    }
  };

  const handleAddExpense = async () => {
    if (!description || !amount || !paidBy) return;
    setLoading(true);
    try {
      const totalAmount = parseFloat(amount);
      
      // Calculate split amounts (equal for now in this logic)
      const selectedMemberIds = Object.keys(splits);
      const splitAmount = totalAmount / selectedMemberIds.length;

      const { data: expense, error: expenseErr } = await supabase
        .from('expenses')
        .insert({
          group_id: groupId,
          description,
          amount: totalAmount,
          paid_by: paidBy,
        })
        .select()
        .single();

      if (expenseErr) throw expenseErr;

      const splitsData = selectedMemberIds.map(mid => ({
        expense_id: expense.id,
        member_id: mid,
        amount: splitAmount
      }));

      const { error: splitErr } = await supabase
        .from('expense_splits')
        .insert(splitsData);

      if (splitErr) throw splitErr;

      onOpenChange(false);
      onExpenseAdded();
      setDescription('');
      setAmount('');
    } catch (err) {
      console.error('Error adding expense:', err);
      alert('Failed to add expense');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Add Expense</DialogTitle>
          <DialogDescription>Split an expense with your group.</DialogDescription>
        </DialogHeader>
        <div className="space-y-6 py-4">
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="description">Description</Label>
              <Input 
                id="description" 
                placeholder="e.g. Dinner, Movie tickets" 
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="amount">Amount</Label>
              <div className="relative">
                <span className="absolute left-3 top-2.5 text-slate-400">$</span>
                <Input 
                  id="amount" 
                  type="number" 
                  placeholder="0.00" 
                  className="pl-7"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                />
              </div>
            </div>
          </div>

          <div className="space-y-3">
            <Label>Paid By</Label>
            <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-none">
              {members.map((member) => (
                <div 
                  key={member.id}
                  onClick={() => setPaidBy(member.id)}
                  className={`flex flex-col items-center gap-1 p-2 rounded-xl transition-all cursor-pointer min-w-[70px] ${
                    paidBy === member.id ? 'bg-indigo-50 ring-1 ring-indigo-200' : 'hover:bg-slate-50'
                  }`}
                >
                  <Avatar className="h-10 w-10 border-2 border-white shadow-sm">
                    <AvatarImage src={member.avatar_url} />
                    <AvatarFallback>{member.name.substring(0, 2).toUpperCase()}</AvatarFallback>
                  </Avatar>
                  <span className={`text-[10px] font-medium truncate w-full text-center ${
                    paidBy === member.id ? 'text-indigo-600' : 'text-slate-500'
                  }`}>
                    {member.id === currentUser?.id ? 'Me' : member.name.split(' ')[0]}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-3">
            <Label>Split With (Equal split)</Label>
            <div className="space-y-2 max-h-[200px] overflow-y-auto pr-2">
              {members.map((member) => (
                <div key={member.id} className="flex items-center space-x-2">
                  <Checkbox 
                    id={`split-${member.id}`} 
                    checked={splits[member.id] !== undefined}
                    onCheckedChange={(checked) => {
                      if (checked) {
                        setSplits({ ...splits, [member.id]: 0 });
                      } else {
                        const newSplits = { ...splits };
                        delete newSplits[member.id];
                        setSplits(newSplits);
                      }
                    }}
                  />
                  <Label htmlFor={`split-${member.id}`} className="flex items-center gap-2 font-normal cursor-pointer flex-1">
                    <Avatar className="h-6 w-6">
                      <AvatarImage src={member.avatar_url} />
                      <AvatarFallback className="text-[8px]">{member.name.substring(0, 2).toUpperCase()}</AvatarFallback>
                    </Avatar>
                    <span className="text-sm">{member.name} {member.id === currentUser?.id && '(You)'}</span>
                  </Label>
                </div>
              ))}
            </div>
          </div>
        </div>
        <DialogFooter>
          <Button className="w-full bg-indigo-600 hover:bg-indigo-700" onClick={handleAddExpense} disabled={loading || !description || !amount || Object.keys(splits).length === 0}>
            {loading ? 'Adding...' : 'Add Expense'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
