import React from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Plus, Receipt, User, DollarSign, Calendar, Info, CheckCircle2, Zap, ArrowRight, MoreVertical, Users } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from '@/components/ui/card';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { supabase } from '@/lib/supabase';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { AddExpenseModal } from '@/components/AddExpenseModal';
import { SettleUpModal } from '@/components/SettleUpModal';
import { calculateBalances, Balance, Member as MemberType, Expense as ExpenseType } from '@/lib/calculations';
import { motion } from 'motion/react';
import { cn } from '@/lib/utils';

export default function GroupDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  
  const [group, setGroup] = React.useState<any>(null);
  const [members, setMembers] = React.useState<MemberType[]>([]);
  const [expenses, setExpenses] = React.useState<ExpenseType[]>([]);
  const [balances, setBalances] = React.useState<Balance[]>([]);
  const [currentUser, setCurrentUser] = React.useState<any>(null);
  
  const [loading, setLoading] = React.useState(true);
  const [isAddExpenseOpen, setIsAddExpenseOpen] = React.useState(false);
  const [isSettleUpOpen, setIsSettleUpOpen] = React.useState(false);
  const [selectedSettlement, setSelectedSettlement] = React.useState<any>(null);

  const fetchData = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      setCurrentUser(user);

      // Fetch Group
      const { data: groupData, error: groupErr } = await supabase
        .from('groups')
        .select('*')
        .eq('id', id)
        .single();
      if (groupErr) throw groupErr;
      setGroup(groupData);

      // Fetch Members
      const { data: memberData, error: memberErr } = await supabase
        .from('group_members')
        .select(`
          member:profiles (
            id,
            name:full_name,
            avatar_url
          )
        `)
        .eq('group_id', id);
      if (memberErr) throw memberErr;
      const fetchedMembers = memberData.map(m => m.member) as unknown as MemberType[];
      setMembers(fetchedMembers);

      // Fetch Expenses with Splits
      const { data: expenseData, error: expenseErr } = await supabase
        .from('expenses')
        .select(`
          *,
          splits:expense_splits(*)
        `)
        .eq('group_id', id)
        .order('created_at', { ascending: false });
      if (expenseErr) throw expenseErr;
      setExpenses(expenseData || []);

      // Calculate Balances
      setBalances(calculateBalances(fetchedMembers, expenseData || []));

    } catch (err) {
      console.error('Error fetching group detail:', err);
      navigate('/dashboard');
    } finally {
      setLoading(false);
    }
  };

  React.useEffect(() => {
    fetchData();
  }, [id]);

  const handleSettleClick = (balance: Balance) => {
    const fromMember = members.find(m => m.id === balance.from);
    const toMember = members.find(m => m.id === balance.to);
    
    setSelectedSettlement({
      fromId: balance.from,
      toId: balance.to,
      amount: balance.amount,
      fromName: balance.from === currentUser?.id ? 'You' : fromMember?.name || 'Unknown',
      toName: balance.to === currentUser?.id ? 'You' : toMember?.name || 'Unknown'
    });
    setIsSettleUpOpen(true);
  };

  if (loading) return (
    <div className="flex h-[60vh] items-center justify-center">
      <div className="h-8 w-8 animate-spin rounded-full border-4 border-indigo-600 border-t-transparent" />
    </div>
  );

  return (
    <div className="space-y-10 pb-12">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => navigate('/dashboard')} className="rounded-xl hover:bg-white shadow-sm border border-slate-100">
            <ArrowLeft size={20} />
          </Button>
          <div>
            <h1 className="text-3xl font-extrabold tracking-tight text-slate-800">{group?.name}</h1>
            <div className="flex items-center gap-2 mt-1">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">Invite Code:</span>
              <Badge variant="secondary" className="font-mono text-[10px] py-0 px-2 bg-indigo-50 text-indigo-700 border-indigo-100">
                {group?.invite_code}
              </Badge>
              <Separator orientation="vertical" className="h-3 ml-1" />
              <span className="text-xs font-bold text-slate-400 uppercase tracking-widest ml-1">{members.length} members</span>
            </div>
          </div>
        </div>
        <div className="flex gap-2">
          <Button className="bg-indigo-600 hover:bg-indigo-700 rounded-xl h-11 px-6 shadow-lg shadow-indigo-100" onClick={() => setIsAddExpenseOpen(true)}>
            <Plus size={18} className="mr-2" />
            Add Expense
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Column: Expenses */}
        <div className="lg:col-span-8 space-y-6">
          <Tabs defaultValue="expenses" className="w-full">
            <TabsList className="bg-slate-100 p-1 rounded-2xl mb-6 h-12">
              <TabsTrigger value="expenses" className="rounded-xl px-8 data-[state=active]:bg-white data-[state=active]:shadow-sm font-bold">Expenses</TabsTrigger>
              <TabsTrigger value="balances" className="rounded-xl px-8 data-[state=active]:bg-white data-[state=active]:shadow-sm font-bold">Settlement</TabsTrigger>
            </TabsList>

            <TabsContent value="expenses" className="space-y-4">
              {expenses.length > 0 ? (
                <div className="bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden divide-y divide-slate-50">
                  {expenses.map((expense, idx) => (
                    <motion.div
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: idx * 0.05 }}
                      key={expense.id}
                      className="p-6 hover:bg-slate-50/50 transition-colors group"
                    >
                      <div className="flex items-center justify-between gap-4">
                        <div className="flex items-center gap-5 min-w-0">
                          <div className={cn(
                            "h-12 w-12 shrink-0 flex items-center justify-center rounded-2xl transition-all duration-300",
                            expense.category === 'settlement' 
                              ? "bg-emerald-50 text-emerald-600 group-hover:bg-emerald-600 group-hover:text-white" 
                              : "bg-indigo-50 text-indigo-600 group-hover:bg-indigo-600 group-hover:text-white"
                          )}>
                            {expense.category === 'settlement' ? <CheckCircle2 size={24} /> : <Receipt size={24} />}
                          </div>
                          <div className="min-w-0">
                            <h3 className="font-bold text-slate-800 text-lg truncate mb-0.5">{expense.description}</h3>
                            <div className="flex items-center gap-2 text-xs font-medium">
                              <span className="text-indigo-600">
                                {members.find(m => m.id === expense.paid_by)?.name === currentUser?.full_name ? 'You' : members.find(m => m.id === expense.paid_by)?.name}
                              </span>
                              <span className="text-slate-400">paid</span>
                              <Separator orientation="vertical" className="h-2 bg-slate-200" />
                              <span className="text-slate-400 flex items-center gap-1 italic">
                                {new Date(expense.created_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                              </span>
                            </div>
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          <div className="text-xl font-extrabold text-slate-900">${expense.amount.toFixed(2)}</div>
                          <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-0.5">
                            {expense.category === 'settlement' ? 'Settlement' : `Split among ${expense.splits.length}`}
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center py-24 text-center space-y-4 bg-white border rounded-3xl border-slate-100 border-dashed">
                  <div className="h-16 w-16 rounded-full bg-slate-50 flex items-center justify-center text-slate-300">
                    <Receipt size={32} />
                  </div>
                  <div className="space-y-1">
                    <h3 className="text-lg font-bold text-slate-400">No expenses yet</h3>
                    <p className="text-slate-400 max-w-xs text-sm italic">Add your first expense to see the breakdown.</p>
                  </div>
                </div>
              )}
            </TabsContent>

            <TabsContent value="balances" className="space-y-4">
               <Card className="border-indigo-100 bg-indigo-50/20">
                  <CardHeader>
                    <CardTitle className="text-indigo-900">Settlement Logic</CardTitle>
                    <CardDescription>We use a minimized transaction algorithm to settle debts efficiently.</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {balances.length > 0 ? (
                      balances.map((balance, idx) => {
                        const fromMember = members.find(m => m.id === balance.from);
                        const toMember = members.find(m => m.id === balance.to);
                        return (
                          <div key={idx} className="flex items-center justify-between p-4 bg-white rounded-2xl border border-indigo-100 shadow-sm">
                            <div className="flex items-center gap-3">
                              <Avatar className="h-10 w-10">
                                <AvatarImage src={fromMember?.avatar_url} />
                                <AvatarFallback className="bg-indigo-100 text-indigo-700">{fromMember?.name.substring(0, 2).toUpperCase()}</AvatarFallback>
                              </Avatar>
                              <div className="text-sm">
                                <span className="font-bold">{balance.from === currentUser?.id ? 'You' : fromMember?.name}</span>
                                <p className="text-slate-500 text-xs">owes {balance.to === currentUser?.id ? 'you' : toMember?.name}</p>
                              </div>
                            </div>
                            <div className="flex items-center gap-4">
                              <span className="text-lg font-bold text-slate-900">${balance.amount.toFixed(2)}</span>
                              {(balance.from === currentUser?.id || balance.to === currentUser?.id) && (
                                <Button size="sm" onClick={() => handleSettleClick(balance)} className="bg-white text-indigo-600 border border-indigo-200 hover:bg-indigo-50 shadow-none">
                                  Settle Up
                                </Button>
                              )}
                            </div>
                          </div>
                        );
                      })
                    ) : (
                      <p className="text-center text-slate-500 py-8 italic">Everyone is settled up! All debts are paid.</p>
                    )}
                  </CardContent>
               </Card>
            </TabsContent>
          </Tabs>
        </div>

        {/* Right Column: Balances & Members */}
        <div className="lg:col-span-4 space-y-6">
          <Card className="border-none shadow-xl shadow-indigo-100/50 rounded-3xl bg-indigo-600 text-white overflow-hidden relative">
            <CardHeader className="relative z-10 pb-4 pt-8 px-8">
              <p className="text-[10px] font-bold text-indigo-300 uppercase tracking-[0.25em] mb-1">Your Standing</p>
              <CardTitle className="text-3xl font-extrabold tracking-tight">Financial Summary</CardTitle>
            </CardHeader>
            <CardContent className="relative z-10 space-y-6 px-8 pb-8">
              {balances.length > 0 ? (
                <div className="space-y-4">
                  {balances.filter(b => b.from === currentUser?.id || b.to === currentUser?.id).map((balance, idx) => {
                    const isOwing = balance.from === currentUser?.id;
                    return (
                      <div key={idx} className={cn(
                        "p-5 rounded-2xl backdrop-blur-md border",
                        isOwing ? "bg-white/10 border-white/20" : "bg-emerald-500/20 border-emerald-400/30"
                      )}>
                        <div className="flex items-center justify-between mb-2">
                          <p className="text-[10px] font-bold text-indigo-100 uppercase tracking-widest">
                            {isOwing ? 'You owe' : 'You are owed'}
                          </p>
                          <div className={cn(
                            "h-6 w-6 rounded-lg flex items-center justify-center",
                            isOwing ? "bg-white/20 text-white" : "bg-emerald-400 text-emerald-950"
                          )}>
                            {isOwing ? <ArrowRight size={12} /> : <Zap size={12} />}
                          </div>
                        </div>
                        <div className="text-3xl font-extrabold">
                          ${balance.amount.toFixed(2)}
                        </div>
                        <p className="text-xs mt-2 text-indigo-100 font-medium">
                          {isOwing ? `to ${members.find(m => m.id === balance.to)?.name}` : `from ${members.find(m => m.id === balance.from)?.name}`}
                        </p>
                      </div>
                    );
                  })}
                  {balances.filter(b => b.from === currentUser?.id || b.to === currentUser?.id).length === 0 && (
                    <div className="flex flex-col items-center py-8 text-center text-indigo-100/60 bg-white/5 rounded-2xl border border-white/10">
                      <CheckCircle2 size={32} className="mb-2 opacity-50" />
                      <p className="text-sm font-bold">Completely settled</p>
                    </div>
                  )}
                </div>
              ) : (
                <div className="flex flex-col items-center py-8 text-center text-indigo-100/60 bg-white/5 rounded-2xl border border-white/10">
                   <CheckCircle2 size={32} className="mb-2 opacity-50" />
                   <p className="text-sm font-bold">Group is settled</p>
                </div>
              )}
              
              <Button className="w-full h-14 bg-white text-indigo-600 hover:bg-indigo-50 rounded-2xl font-extrabold shadow-lg shadow-indigo-900/40 text-lg">
                Settle Up
              </Button>
            </CardContent>
            {/* Decorative background blur */}
            <div className="absolute -bottom-20 -right-20 w-64 h-64 bg-indigo-500 rounded-full blur-[100px] opacity-100 pointer-events-none" />
          </Card>

          <Card className="border-none shadow-sm rounded-3xl bg-white overflow-hidden">
            <CardHeader className="pb-4 pt-6 px-6 flex flex-row items-center justify-between">
              <div>
                <CardTitle className="text-lg font-bold flex items-center gap-2 text-slate-800">
                  <Users size={20} className="text-indigo-600" />
                  Members
                </CardTitle>
              </div>
              <Badge variant="secondary" className="font-bold bg-slate-50 border-slate-100 text-slate-500 rounded-lg px-2 h-6">{members.length}</Badge>
            </CardHeader>
            <CardContent className="space-y-3 px-6 pb-6">
              {members.map((member) => (
                <div key={member.id} className="flex items-center justify-between p-3 rounded-2xl bg-white border border-slate-100 hover:border-indigo-100 transition-all cursor-pointer group">
                  <div className="flex items-center gap-3">
                    <Avatar className="h-10 w-10 ring-2 ring-slate-50 ring-offset-2 transition-all group-hover:ring-indigo-100">
                      <AvatarImage src={member.avatar_url} />
                      <AvatarFallback className="bg-indigo-50 text-indigo-600 text-xs font-bold uppercase">
                        {member.name.substring(0, 2)}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex flex-col">
                      <span className="text-sm font-bold text-slate-700">{member.id === currentUser?.id ? 'You' : member.name}</span>
                      {member.id === group?.created_by ? (
                        <span className="text-[10px] font-bold text-indigo-400 uppercase tracking-widest">Owner</span>
                      ) : (
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Member</span>
                      )}
                    </div>
                  </div>
                  <Button variant="ghost" size="icon" className="text-slate-300 hover:text-indigo-600 hover:bg-indigo-50 opacity-0 group-hover:opacity-100 transition-opacity rounded-xl">
                    <MoreVertical size={16} />
                  </Button>
                </div>
              ))}
              
              <Button variant="outline" className="w-full mt-4 h-12 rounded-2xl border-dashed border-2 border-slate-200 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 hover:border-indigo-200 transition-all font-bold">
                <Plus size={16} className="mr-2" />
                Invite Friends
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>

      <AddExpenseModal 
        isOpen={isAddExpenseOpen} 
        onOpenChange={setIsAddExpenseOpen} 
        groupId={id!} 
        onExpenseAdded={fetchData} 
      />

      {selectedSettlement && (
        <SettleUpModal 
          isOpen={isSettleUpOpen}
          onOpenChange={setIsSettleUpOpen}
          groupId={id!}
          fromId={selectedSettlement.fromId}
          toId={selectedSettlement.toId}
          amount={selectedSettlement.amount}
          fromName={selectedSettlement.fromName}
          toName={selectedSettlement.toName}
          onSettled={fetchData}
        />
      )}
    </div>
  );
}
