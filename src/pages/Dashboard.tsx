import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, UserPlus, Users, ChevronRight, Hash, TrendingUp, Wallet, Receipt } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from '@/components/ui/dialog';
import { supabase } from '@/lib/supabase';
import { Badge } from '@/components/ui/badge';
import { motion } from 'motion/react';

export default function Dashboard() {
  const navigate = useNavigate();
  const [groups, setGroups] = React.useState<any[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [newGroupName, setNewGroupName] = React.useState('');
  const [inviteCode, setInviteCode] = React.useState('');
  const [isCreateModalOpen, setIsCreateModalOpen] = React.useState(false);
  const [isJoinModalOpen, setIsJoinModalOpen] = React.useState(false);

  const fetchGroups = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data, error } = await supabase
        .from('group_members')
        .select(`
          group:groups (
            id,
            name,
            invite_code,
            created_at
          )
        `)
        .eq('member_id', user.id);

      if (error) throw error;
      setGroups(data?.map(d => d.group) || []);
    } catch (err) {
      console.error('Error fetching groups:', err);
    } finally {
      setLoading(false);
    }
  };

  React.useEffect(() => {
    fetchGroups();
  }, []);

  const handleCreateGroup = async () => {
    if (!newGroupName.trim()) return;
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const newInviteCode = Math.random().toString(36).substring(2, 8).toUpperCase();

      const { data: group, error: groupErr } = await supabase
        .from('groups')
        .insert({
          name: newGroupName,
          created_by: user.id,
          invite_code: newInviteCode
        })
        .select()
        .single();

      if (groupErr) throw groupErr;

      const { error: memberErr } = await supabase
        .from('group_members')
        .insert({
          group_id: group.id,
          member_id: user.id
        });

      if (memberErr) throw memberErr;

      setNewGroupName('');
      setIsCreateModalOpen(false);
      fetchGroups();
      navigate(`/groups/₹{group.id}`);
    } catch (err) {
      console.error('Error creating group:', err);
    }
  };

  const handleJoinGroup = async () => {
    if (!inviteCode.trim()) return;
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data: group, error: groupErr } = await supabase
        .from('groups')
        .select('id')
        .eq('invite_code', inviteCode.trim().toUpperCase())
        .single();

      if (groupErr || !group) throw new Error('Invalid invite code');

      const { error: memberErr } = await supabase
        .from('group_members')
        .insert({
          group_id: group.id,
          member_id: user.id
        });

      if (memberErr) {
        if (memberErr.code === '23505') {
          throw new Error('You are already a member of this group');
        }
        throw memberErr;
      }

      setInviteCode('');
      setIsJoinModalOpen(false);
      fetchGroups();
      navigate(`/groups/₹{group.id}`);
    } catch (err: any) {
      alert(err.message);
    }
  };

  return (
    <div className="space-y-10">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6">
        <div>
          <h1 className="text-4xl font-extrabold tracking-tight text-slate-900 mb-2">Dashboard</h1>
          <p className="text-slate-500 font-medium italic">Welcome back! Here's a summary of your groups.</p>
        </div>
        <div className="flex gap-3">
          <Button variant="outline" className="rounded-xl h-11 px-6 border-slate-200 hover:bg-slate-50" onClick={() => setIsJoinModalOpen(true)}>
            <UserPlus size={18} className="mr-2" />
            Join Group
          </Button>

          <Button className="bg-indigo-600 hover:bg-indigo-700 rounded-xl h-11 px-6 shadow-lg shadow-indigo-100" onClick={() => setIsCreateModalOpen(true)}>
            <Plus size={18} className="mr-2" />
            New Group
          </Button>
        </div>
      </div>

      {/* Stats Overview */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
        {[
          { label: "Total Balance", value: "+₹0.00", icon: Wallet, color: "text-emerald-600", bg: "bg-emerald-50", desc: "You are owed overall" },
          { label: "Active Groups", value: groups.length, icon: Users, color: "text-indigo-600", bg: "bg-indigo-50", desc: "Across all categories" },
          { label: "Recent Spending", value: "₹0.00", icon: TrendingUp, color: "text-slate-600", bg: "bg-slate-100", desc: "In the last 30 days" }
        ].map((stat, i) => (
          <Card key={i} className="border-slate-100 shadow-sm overflow-hidden group hover:border-indigo-100 transition-all">
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-4">
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{stat.label}</p>
                <div className={`h-8 w-8 rounded-lg ₹{stat.bg} ₹{stat.color} flex items-center justify-center`}>
                  <stat.icon size={16} />
                </div>
              </div>
              <p className={`text-3xl font-extrabold ₹{stat.color}`}>{stat.value}</p>
              <p className="text-xs text-slate-500 mt-2 font-medium">{stat.desc}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold text-slate-800">Your Active Groups</h2>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map(i => (
              <div key={i} className="h-48 rounded-3xl bg-white border border-slate-100 animate-pulse" />
            ))}
          </div>
        ) : groups.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {groups.map((group, idx) => (
              <motion.div
                key={group.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.1 }}
              >
                <Card 
                  className="group cursor-pointer rounded-3xl border-slate-100 bg-white hover:border-indigo-200 hover:shadow-xl transition-all duration-300 relative overflow-hidden"
                  onClick={() => navigate(`/groups/₹{group.id}`)}
                >
                  <CardHeader className="pb-4">
                    <div className="flex items-start justify-between">
                      <div className="h-14 w-14 flex items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600 group-hover:bg-indigo-600 group-hover:text-white transition-all duration-300">
                        <Users size={28} />
                      </div>
                      <div className="flex gap-1">
                        <Badge variant="outline" className="font-mono uppercase text-[10px] bg-slate-50 border-slate-200">
                          {group.invite_code}
                        </Badge>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <CardTitle className="text-2xl font-bold mb-1">{group.name}</CardTitle>
                    <CardDescription className="text-slate-400 font-medium">Created {new Date(group.created_at).toLocaleDateString()}</CardDescription>
                  </CardContent>
                  <CardFooter className="bg-slate-50/50 p-4 flex justify-between items-center">
                    <div className="flex -space-x-2 overflow-hidden">
                      {[1, 2].map((m) => (
                        <div key={m} className="inline-block h-6 w-6 rounded-full ring-2 ring-white bg-slate-200 border border-slate-300" />
                      ))}
                    </div>
                    <div className="text-indigo-600 text-sm font-bold flex items-center group-hover:translate-x-1 transition-transform">
                      View Group
                      <ChevronRight size={18} className="ml-1" />
                    </div>
                  </CardFooter>
                </Card>
              </motion.div>
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center py-32 text-center space-y-6 bg-white border-2 border-dashed rounded-3xl border-slate-100">
            <div className="h-20 w-20 rounded-full bg-slate-50 flex items-center justify-center text-slate-300 border border-slate-200 shadow-inner">
              <Users size={40} />
            </div>
            <div className="space-y-2">
              <h3 className="text-2xl font-bold text-slate-800">Start splitting today</h3>
              <p className="text-slate-400 max-w-sm mx-auto font-medium">Create a group for your next trip, roommate expenses, or special event.</p>
            </div>
            <Button variant="outline" className="rounded-xl h-11 px-8 border-slate-200 hover:bg-slate-50" onClick={() => setIsCreateModalOpen(true)}>
              Create your first group
            </Button>
          </div>
        )}
      </div>

      {/* Modals */}
      <Dialog open={isJoinModalOpen} onOpenChange={setIsJoinModalOpen}>
        <DialogContent className="rounded-3xl border-none p-0 overflow-hidden sm:max-w-md">
          <div className="bg-indigo-600 p-8 text-white">
            <DialogTitle className="text-2xl font-bold">Join a Group</DialogTitle>
            <DialogDescription className="text-indigo-100">Enter the invite code shared by your friend to join the expense list.</DialogDescription>
          </div>
          <div className="p-8 space-y-6 bg-white">
            <div className="space-y-2">
              <Label htmlFor="invite-code" className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Invite Code</Label>
              <Input 
                id="invite-code" 
                placeholder="e.g. AB12CD" 
                value={inviteCode}
                onChange={(e) => setInviteCode(e.target.value)}
                className="uppercase h-14 text-2xl font-mono tracking-[0.5em] text-center rounded-2xl border-slate-200 focus:ring-indigo-500"
              />
            </div>
            <DialogFooter className="sm:justify-start">
              <Button className="w-full h-14 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-lg font-bold shadow-lg shadow-indigo-100" onClick={handleJoinGroup}>
                Join Group
              </Button>
            </DialogFooter>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={isCreateModalOpen} onOpenChange={setIsCreateModalOpen}>
        <DialogContent className="rounded-3xl border-none p-0 overflow-hidden sm:max-w-md">
          <div className="bg-slate-900 p-8 text-white">
            <DialogTitle className="text-2xl font-bold">New Group</DialogTitle>
            <DialogDescription className="text-slate-400">What are you and your friends splitting this time?</DialogDescription>
          </div>
          <div className="p-8 space-y-6 bg-white">
            <div className="space-y-2">
              <Label htmlFor="group-name" className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Group Name</Label>
              <Input 
                id="group-name" 
                placeholder="e.g. Summer Trip 2024" 
                value={newGroupName}
                onChange={(e) => setNewGroupName(e.target.value)}
                className="h-12 rounded-xl border-slate-200 focus:ring-indigo-500"
              />
            </div>
            <DialogFooter>
              <Button className="w-full h-14 rounded-2xl bg-slate-900 hover:bg-slate-800 text-lg font-bold shadow-lg shadow-slate-100" onClick={handleCreateGroup}>
                Create Group
              </Button>
            </DialogFooter>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
