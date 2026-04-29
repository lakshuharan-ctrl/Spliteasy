import React from 'react';
import { Check, ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { supabase } from '@/lib/supabase';

interface SettleUpModalProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  groupId: string;
  fromId: string;
  toId: string;
  amount: number;
  fromName: string;
  toName: string;
  onSettled: () => void;
}

export function SettleUpModal({ isOpen, onOpenChange, groupId, fromId, toId, amount, fromName, toName, onSettled }: SettleUpModalProps) {
  const [loading, setLoading] = React.useState(false);

  const handleSettle = async () => {
    setLoading(true);
    try {
      // Create a "settlement" expense
      const { data: expense, error: expenseErr } = await supabase
        .from('expenses')
        .insert({
          group_id: groupId,
          description: `Settlement: ${fromName} to ${toName}`,
          amount: amount,
          paid_by: fromId,
          category: 'settlement'
        })
        .select()
        .single();

      if (expenseErr) throw expenseErr;

      // The split is 100% to the receiver
      const { error: splitErr } = await supabase
        .from('expense_splits')
        .insert({
          expense_id: expense.id,
          member_id: toId,
          amount: amount
        });

      if (splitErr) throw splitErr;

      onOpenChange(false);
      onSettled();
    } catch (err) {
      console.error('Error settling up:', err);
      alert('Failed to settle up');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Settle Up</DialogTitle>
          <DialogDescription>Confirm that {fromName === 'You' ? 'you' : fromName} paid {toName === 'You' ? 'you' : toName} back.</DialogDescription>
        </DialogHeader>
        <div className="flex flex-col items-center justify-center py-8 space-y-6">
          <div className="flex items-center gap-6">
            <div className="flex flex-col items-center gap-2">
              <Avatar className="h-16 w-16 border-2 border-indigo-100 ring-4 ring-indigo-50">
                <AvatarFallback>{fromName.substring(0, 2).toUpperCase()}</AvatarFallback>
              </Avatar>
              <span className="text-sm font-semibold">{fromName}</span>
            </div>
            
            <div className="flex flex-col items-center gap-1">
              <div className="h-10 w-10 rounded-full bg-slate-100 flex items-center justify-center text-slate-400">
                <ArrowRight size={20} />
              </div>
              <span className="text-lg font-bold text-indigo-600">${amount.toFixed(2)}</span>
            </div>

            <div className="flex flex-col items-center gap-2">
              <Avatar className="h-16 w-16 border-2 border-slate-100 ring-4 ring-slate-50">
                <AvatarFallback>{toName.substring(0, 2).toUpperCase()}</AvatarFallback>
              </Avatar>
              <span className="text-sm font-semibold">{toName}</span>
            </div>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" className="flex-1" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button className="flex-1 bg-green-600 hover:bg-green-700" onClick={handleSettle} disabled={loading}>
            {loading ? 'Settling...' : 'Confirm Payment'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
