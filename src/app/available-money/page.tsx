'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import {
  Wallet,
  Banknote,
  CreditCard,
  Edit3,
  Users2,
  Receipt,
  ShieldCheck,
  TrendingDown,
  TrendingUp,
  Clock,
  ArrowDownLeft,
  ArrowUpRight,
  Loader2,
  X,
  Check,
  Smartphone,
  ExternalLink,
  Coins,
  DollarSign,
  GraduationCap,
  School,
  Building2,
  Palette,
  Briefcase,
} from 'lucide-react';
import Link from 'next/link';

interface UserBalance {
  user_id: string;
  initial_cash: number;
  initial_online: number;
  cash_received: number;
  cash_sent: number;
  online_received: number;
  online_sent: number;
  classes_cash?: number;
  classes_online?: number;
  salary_cash?: number;
  salary_online?: number;
  client_cash_received?: number;
  client_online_received?: number;
  kharcha_cash: number;
  kharcha_online: number;
  resin_cash_received?: number;
  resin_online_received?: number;
  resin_cash_expense?: number;
  resin_online_expense?: number;
  available_cash: number;
  available_online: number;
  total_available: number;
  updated_at: string;
}

export default function AvailableMoneyPage() {
  const { user, role } = useAuth();
  const { toast } = useToast();

  const [balance, setBalance] = useState<UserBalance | null>(null);
  const [balanceLoading, setBalanceLoading] = useState(true);

  // Filter for admin
  const [targetUser, setTargetUser] = useState<'devangi' | 'shrikesh'>(
    role === 'shrikesh' ? 'shrikesh' : 'devangi'
  );

  // Edit Balance Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editCash, setEditCash] = useState('');
  const [editOnline, setEditOnline] = useState('');
  const [savingBalance, setSavingBalance] = useState(false);

  // Activity logs
  const [recentKharcha, setRecentKharcha] = useState<any[]>([]);
  const [recentFamily, setRecentFamily] = useState<any[]>([]);
  const [recentLic, setRecentLic] = useState<any[]>([]);
  const [recentSalary, setRecentSalary] = useState<any[]>([]);
  const [recentResinOrders, setRecentResinOrders] = useState<any[]>([]);
  const [recentResinExpenses, setRecentResinExpenses] = useState<any[]>([]);
  const [recentClientEarnings, setRecentClientEarnings] = useState<any[]>([]);
  const [salarySummary, setSalarySummary] = useState<any | null>(null);
  const [logsLoading, setLogsLoading] = useState(true);

  const effectiveUser = role === 'admin' ? targetUser : (role === 'shrikesh' ? 'shrikesh' : 'devangi');

  const fetchBalance = useCallback(async () => {
    try {
      setBalanceLoading(true);
      const res = await fetch(`/api/balance?user_id=${effectiveUser}`);
      if (res.ok) {
        const data = await res.json();
        setBalance(data.balance);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setBalanceLoading(false);
    }
  }, [effectiveUser]);

  const fetchLogs = useCallback(async () => {
    try {
      setLogsLoading(true);
      const now = new Date();
      const currentMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;

      // 1. Fetch Daily Kharcha
      const kharchaPromise = fetch(`/api/kharcha?month=${currentMonth}&user_id=${effectiveUser}`)
        .then(r => r.ok ? r.json() : { expenses: [] })
        .then(d => setRecentKharcha((d.expenses || []).slice(0, 5)))
        .catch(() => setRecentKharcha([]));

      // 2. Fetch Family Money
      const familyPromise = fetch(`/api/family-money?month=${currentMonth}&user_id=${effectiveUser}`)
        .then(r => r.ok ? r.json() : { transactions: [] })
        .then(d => {
          const allTx: any[] = d.transactions || [];
          // Filter LIC and non-LIC family
          const licTx = allTx.filter(t => t.person_name?.toUpperCase() === 'LIC' || (t.reason && t.reason.toUpperCase().includes('LIC')));
          const famTx = allTx.filter(t => t.person_name?.toUpperCase() !== 'LIC');
          setRecentFamily(famTx.slice(0, 5));
          setRecentLic(licTx.slice(0, 5));
        })
        .catch(() => {
          setRecentFamily([]);
          setRecentLic([]);
        });

      // 3. Fetch Salary Payments
      const salaryPromise = fetch(`/api/salary-payments?type=${effectiveUser === 'devangi' ? 'school' : 'office'}&month=${currentMonth}`)
        .then(r => r.ok ? r.json() : { summary: null })
        .then(d => {
          setSalarySummary(d.summary);
          setRecentSalary(d.summary?.payments || []);
        })
        .catch(() => {
          setSalarySummary(null);
          setRecentSalary([]);
        });

      // 4. Fetch Resin Orders & Expenses if Devangi
      let resinOrdersPromise = Promise.resolve();
      let resinExpensesPromise = Promise.resolve();
      if (effectiveUser === 'devangi') {
        resinOrdersPromise = fetch('/api/resin/orders?status=paid')
          .then(r => r.ok ? r.json() : { orders: [] })
          .then(d => setRecentResinOrders((d.orders || []).slice(0, 5)))
          .catch(() => setRecentResinOrders([]));

        resinExpensesPromise = fetch('/api/resin/expenses')
          .then(r => r.ok ? r.json() : { expenses: [] })
          .then(d => setRecentResinExpenses((d.expenses || []).slice(0, 5)))
          .catch(() => setRecentResinExpenses([]));
      } else {
        setRecentResinOrders([]);
        setRecentResinExpenses([]);
      }

      // 5. Fetch Client Earnings if Shrikesh
      let clientEarningsPromise = Promise.resolve();
      if (effectiveUser === 'shrikesh') {
        clientEarningsPromise = fetch('/api/client-earnings?user_id=shrikesh')
          .then(r => r.ok ? r.json() : { earnings: [] })
          .then(d => setRecentClientEarnings((d.earnings || []).slice(0, 5)))
          .catch(() => setRecentClientEarnings([]));
      } else {
        setRecentClientEarnings([]);
      }

      await Promise.all([
        kharchaPromise,
        familyPromise,
        salaryPromise,
        resinOrdersPromise,
        resinExpensesPromise,
        clientEarningsPromise,
      ]);
    } catch (e) {
      console.error(e);
    } finally {
      setLogsLoading(false);
    }
  }, [effectiveUser]);

  useEffect(() => {
    fetchBalance();
    fetchLogs();
  }, [fetchBalance, fetchLogs]);

  const handleOpenEdit = () => {
    if (balance) {
      setEditCash(String(balance.available_cash));
      setEditOnline(String(balance.available_online));
    } else {
      setEditCash('0');
      setEditOnline('0');
    }
    setIsModalOpen(true);
  };

  const handleSaveBalance = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isNaN(Number(editCash)) || isNaN(Number(editOnline))) {
      toast('Please enter valid numeric amounts', 'error');
      return;
    }

    setSavingBalance(true);
    try {
      const res = await fetch('/api/balance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          cash: Number(editCash),
          online: Number(editOnline),
          for_user: effectiveUser,
        }),
      });

      if (res.ok) {
        toast('Current available money updated!', 'success');
        setIsModalOpen(false);
        fetchBalance();
      } else {
        const err = await res.json();
        toast(err.error || 'Failed to update balance', 'error');
      }
    } catch {
      toast('Failed to update balance', 'error');
    } finally {
      setSavingBalance(false);
    }
  };

  const cashShare = Math.round(
    ((Number(balance?.available_cash || 0)) / Math.max(1, Number(balance?.total_available || 1))) * 100
  );
  const onlineShare = Math.round(
    ((Number(balance?.available_online || 0)) / Math.max(1, Number(balance?.total_available || 1))) * 100
  );

  return (
    <div className="space-y-8 animate-in fade-in pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white/80 backdrop-blur-md p-6 rounded-3xl border border-slate-200/80 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-indigo-600 via-indigo-700 to-violet-800 text-white flex items-center justify-center shadow-md shadow-indigo-200">
            <Coins className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-black text-slate-800 tracking-tight">Available Money</h1>
            <p className="text-xs text-slate-500">
              {effectiveUser === 'shrikesh'
                ? 'Live balances and unified money breakdown across Family, Kharcha, Office & Client Earnings'
                : 'Live balances and unified money breakdown across Family, Kharcha & LIC'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {/* Admin User Filter */}
          {role === 'admin' && (
            <div className="flex items-center gap-1.5 bg-slate-100 p-1.5 rounded-2xl text-xs">
              <span className="font-bold text-slate-500 pl-2">User:</span>
              <button
                onClick={() => setTargetUser('devangi')}
                className={`px-3 py-1.5 rounded-xl font-bold transition-all ${
                  targetUser === 'devangi'
                    ? 'bg-rose-500 text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Devangi
              </button>
              <button
                onClick={() => setTargetUser('shrikesh')}
                className={`px-3 py-1.5 rounded-xl font-bold transition-all ${
                  targetUser === 'shrikesh'
                    ? 'bg-sky-500 text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Shrikesh
              </button>
            </div>
          )}

          <button
            onClick={handleOpenEdit}
            className="flex items-center gap-2 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 active:scale-95 text-white rounded-xl text-xs font-bold shadow-lg shadow-indigo-200 transition-all"
          >
            <Edit3 className="w-3.5 h-3.5" />
            <span>Set / Update Balance</span>
          </button>
        </div>
      </div>

      {/* Main Balance Hero Cards */}
      <div className="bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 rounded-3xl p-6 text-white shadow-xl border border-indigo-900/50">
        <div className="flex items-center justify-between pb-4 border-b border-indigo-800/40">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-indigo-500/20 text-indigo-300 flex items-center justify-center border border-indigo-500/30">
              <Wallet className="w-5 h-5 text-indigo-300" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="font-black text-lg text-white">Live Available Money</h2>
                <span className="text-[11px] font-bold px-2 py-0.5 rounded-md bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 capitalize">
                  {effectiveUser}
                </span>
              </div>
              <p className="text-xs text-indigo-200/70">
                Directly debited on daily expenses &amp; LIC deductions, credited on incoming family money &amp; class fees
              </p>
            </div>
          </div>
          <div className="text-right text-[11px] text-indigo-200/70 hidden sm:block">
            Last Updated: <span className="font-bold text-white">{balance ? new Date(balance.updated_at).toLocaleDateString('en-IN') : '—'}</span>
          </div>
        </div>

        {/* 3 Large Balance Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-5">
          {/* Available Cash Card */}
          <div className="bg-white/5 backdrop-blur-sm p-5 rounded-2xl border border-amber-500/20 hover:border-amber-500/40 transition-all">
            <div className="flex items-center justify-between text-amber-300 mb-1">
              <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider">
                <Banknote className="w-4 h-4 text-amber-400" />
                <span>Available Cash</span>
              </div>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-400/10 text-amber-300 font-semibold border border-amber-400/20">
                Cash In Hand
              </span>
            </div>
            <div className="text-3xl font-black text-white mt-2">
              {balanceLoading ? (
                <Loader2 className="w-6 h-6 animate-spin text-amber-400" />
              ) : (
                `₹${Number(balance?.available_cash || 0).toLocaleString('en-IN')}`
              )}
            </div>
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-amber-200/80 mt-3 pt-3 border-t border-white/10">
              <span className="flex items-center gap-1 text-emerald-400">
                +₹{Number(balance?.cash_received || 0).toLocaleString('en-IN')} in
              </span>
              {Number(balance?.salary_cash || 0) > 0 && (
                <>
                  <span>•</span>
                  <span className="flex items-center gap-1 text-emerald-300">
                    +₹{Number(balance?.salary_cash || 0).toLocaleString('en-IN')} salary
                  </span>
                </>
              )}
              {Number(balance?.client_cash_received || 0) > 0 && (
                <>
                  <span>•</span>
                  <span className="flex items-center gap-1 text-emerald-300">
                    +₹{Number(balance?.client_cash_received || 0).toLocaleString('en-IN')} client
                  </span>
                </>
              )}
              {Number(balance?.classes_cash || 0) > 0 && (
                <>
                  <span>•</span>
                  <span className="flex items-center gap-1 text-emerald-300">
                    +₹{Number(balance?.classes_cash || 0).toLocaleString('en-IN')} classes
                  </span>
                </>
              )}
              {Number(balance?.resin_cash_received || 0) > 0 && (
                <>
                  <span>•</span>
                  <span className="flex items-center gap-1 text-pink-300">
                    +₹{Number(balance?.resin_cash_received || 0).toLocaleString('en-IN')} resin
                  </span>
                </>
              )}
              <span>•</span>
              <span className="flex items-center gap-1 text-rose-400">
                -₹{Number(balance?.cash_sent || 0).toLocaleString('en-IN')} sent
              </span>
              {Number(balance?.kharcha_cash || 0) > 0 && (
                <>
                  <span>•</span>
                  <span className="flex items-center gap-1 text-amber-300">
                    -₹{Number(balance?.kharcha_cash || 0).toLocaleString('en-IN')} spent
                  </span>
                </>
              )}
              {Number(balance?.resin_cash_expense || 0) > 0 && (
                <>
                  <span>•</span>
                  <span className="flex items-center gap-1 text-rose-300">
                    -₹{Number(balance?.resin_cash_expense || 0).toLocaleString('en-IN')} resin exp
                  </span>
                </>
              )}
            </div>
          </div>

          {/* Available Online Card */}
          <div className="bg-white/5 backdrop-blur-sm p-5 rounded-2xl border border-sky-500/20 hover:border-sky-500/40 transition-all">
            <div className="flex items-center justify-between text-sky-300 mb-1">
              <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider">
                <CreditCard className="w-4 h-4 text-sky-400" />
                <span>Available Online</span>
              </div>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-sky-400/10 text-sky-300 font-semibold border border-sky-400/20">
                Bank / UPI
              </span>
            </div>
            <div className="text-3xl font-black text-white mt-2">
              {balanceLoading ? (
                <Loader2 className="w-6 h-6 animate-spin text-sky-400" />
              ) : (
                `₹${Number(balance?.available_online || 0).toLocaleString('en-IN')}`
              )}
            </div>
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-sky-200/80 mt-3 pt-3 border-t border-white/10">
              <span className="flex items-center gap-1 text-emerald-400">
                +₹{Number(balance?.online_received || 0).toLocaleString('en-IN')} in
              </span>
              {Number(balance?.salary_online || 0) > 0 && (
                <>
                  <span>•</span>
                  <span className="flex items-center gap-1 text-emerald-300">
                    +₹{Number(balance?.salary_online || 0).toLocaleString('en-IN')} salary
                  </span>
                </>
              )}
              {Number(balance?.client_online_received || 0) > 0 && (
                <>
                  <span>•</span>
                  <span className="flex items-center gap-1 text-emerald-300">
                    +₹{Number(balance?.client_online_received || 0).toLocaleString('en-IN')} client
                  </span>
                </>
              )}
              {Number(balance?.classes_online || 0) > 0 && (
                <>
                  <span>•</span>
                  <span className="flex items-center gap-1 text-emerald-300">
                    +₹{Number(balance?.classes_online || 0).toLocaleString('en-IN')} classes
                  </span>
                </>
              )}
              {Number(balance?.resin_online_received || 0) > 0 && (
                <>
                  <span>•</span>
                  <span className="flex items-center gap-1 text-pink-300">
                    +₹{Number(balance?.resin_online_received || 0).toLocaleString('en-IN')} resin
                  </span>
                </>
              )}
              <span>•</span>
              <span className="flex items-center gap-1 text-rose-400">
                -₹{Number(balance?.online_sent || 0).toLocaleString('en-IN')} sent
              </span>
              {Number(balance?.kharcha_online || 0) > 0 && (
                <>
                  <span>•</span>
                  <span className="flex items-center gap-1 text-sky-300">
                    -₹{Number(balance?.kharcha_online || 0).toLocaleString('en-IN')} spent
                  </span>
                </>
              )}
              {Number(balance?.resin_online_expense || 0) > 0 && (
                <>
                  <span>•</span>
                  <span className="flex items-center gap-1 text-rose-300">
                    -₹{Number(balance?.resin_online_expense || 0).toLocaleString('en-IN')} resin exp
                  </span>
                </>
              )}
            </div>
          </div>

          {/* Total Combined Balance Card */}
          <div className="bg-indigo-600/20 backdrop-blur-sm p-5 rounded-2xl border border-indigo-400/30 hover:border-indigo-400/50 transition-all">
            <div className="flex items-center justify-between text-indigo-300 mb-1">
              <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider">
                <Coins className="w-4 h-4 text-indigo-300" />
                <span>Total Available</span>
              </div>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-indigo-400/20 text-indigo-200 font-semibold border border-indigo-400/30">
                Cash + Online
              </span>
            </div>
            <div className="text-3xl font-black text-emerald-400 mt-2">
              {balanceLoading ? (
                <Loader2 className="w-6 h-6 animate-spin text-indigo-300" />
              ) : (
                `₹${Number(balance?.total_available || 0).toLocaleString('en-IN')}`
              )}
            </div>
            <div className="text-[11px] text-indigo-200/70 mt-3 pt-3 border-t border-white/10 flex items-center justify-between">
              <span>Combined Funds</span>
              <span className="text-white/80 font-bold">
                Cash: {cashShare}% | Online: {onlineShare}%
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* 3 Flow Channels Grid: Family Money, Daily Kharcha, LIC Deduction */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-lg font-black text-slate-800">Funds Flow Breakdown</h2>
            <p className="text-xs text-slate-500">Live channels impacting this available balance</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {/* Card 1: Family Money Channel */}
          <div className="bg-white rounded-3xl border border-slate-200/80 p-6 shadow-sm flex flex-col justify-between hover:shadow-md transition-all">
            <div>
              <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
                <div className="flex items-center gap-2.5">
                  <div className="w-10 h-10 rounded-2xl bg-pink-50 text-pink-600 flex items-center justify-center font-bold">
                    <Users2 className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-800 text-sm">Family Money</h3>
                    <p className="text-[11px] text-slate-400">Incoming &amp; Outgoing family transfers</p>
                  </div>
                </div>
                <Link
                  href="/family-money"
                  className="p-1.5 rounded-xl text-slate-400 hover:text-pink-600 hover:bg-pink-50 transition-colors"
                  title="Open Family Money"
                >
                  <ExternalLink className="w-4 h-4" />
                </Link>
              </div>

              {/* Stats row */}
              <div className="grid grid-cols-2 gap-2 mb-4">
                <div className="bg-emerald-50/70 border border-emerald-100 rounded-xl p-2.5">
                  <span className="text-[10px] font-bold uppercase text-emerald-700 block">Received (In)</span>
                  <span className="text-base font-black text-emerald-700">
                    +₹{(Number(balance?.cash_received || 0) + Number(balance?.online_received || 0)).toLocaleString('en-IN')}
                  </span>
                </div>
                <div className="bg-rose-50/70 border border-rose-100 rounded-xl p-2.5">
                  <span className="text-[10px] font-bold uppercase text-rose-700 block">Sent to Family</span>
                  <span className="text-base font-black text-rose-700">
                    -₹{(Number(balance?.cash_sent || 0) + Number(balance?.online_sent || 0)).toLocaleString('en-IN')}
                  </span>
                </div>
              </div>

              {/* Recent Logs List */}
              <div className="space-y-2">
                <span className="text-[11px] font-bold uppercase text-slate-400 block">Recent Family Transactions</span>
                {logsLoading ? (
                  <div className="py-6 flex justify-center text-slate-400">
                    <Loader2 className="w-4 h-4 animate-spin" />
                  </div>
                ) : recentFamily.length === 0 ? (
                  <p className="text-xs text-slate-400 py-3 text-center">No family records this month</p>
                ) : (
                  <div className="space-y-1.5">
                    {recentFamily.map(item => (
                      <div
                        key={item.id}
                        className="flex items-center justify-between p-2 rounded-xl bg-slate-50 border border-slate-100 text-xs"
                      >
                        <div>
                          <p className="font-bold text-slate-800">{item.person_name}</p>
                          <span className="text-[10px] text-slate-400">{item.transaction_date} • {item.payment_mode}</span>
                        </div>
                        <span className={`font-black ${item.transaction_type === 'received' ? 'text-emerald-700' : 'text-rose-700'}`}>
                          {item.transaction_type === 'received' ? '+' : '-'}₹{Number(item.amount).toLocaleString('en-IN')}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="pt-4 mt-4 border-t border-slate-100">
              <Link
                href="/family-money"
                className="w-full py-2 bg-pink-50 hover:bg-pink-100 text-pink-700 font-bold text-xs rounded-xl flex items-center justify-center gap-1.5 transition-all"
              >
                <span>View Family Money</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>

          {/* Card 2: Daily Kharcha Channel */}
          <div className="bg-white rounded-3xl border border-slate-200/80 p-6 shadow-sm flex flex-col justify-between hover:shadow-md transition-all">
            <div>
              <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
                <div className="flex items-center gap-2.5">
                  <div className="w-10 h-10 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold">
                    <Receipt className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-800 text-sm">Daily Kharcha</h3>
                    <p className="text-[11px] text-slate-400">Routine micro &amp; daily expenses</p>
                  </div>
                </div>
                <Link
                  href="/kharcha"
                  className="p-1.5 rounded-xl text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 transition-colors"
                  title="Open Daily Kharcha"
                >
                  <ExternalLink className="w-4 h-4" />
                </Link>
              </div>

              {/* Stats row */}
              <div className="grid grid-cols-2 gap-2 mb-4">
                <div className="bg-amber-50/70 border border-amber-100 rounded-xl p-2.5">
                  <span className="text-[10px] font-bold uppercase text-amber-700 block">Cash Spent</span>
                  <span className="text-base font-black text-amber-700">
                    -₹{Number(balance?.kharcha_cash || 0).toLocaleString('en-IN')}
                  </span>
                </div>
                <div className="bg-sky-50/70 border border-sky-100 rounded-xl p-2.5">
                  <span className="text-[10px] font-bold uppercase text-sky-700 block">Online Spent</span>
                  <span className="text-base font-black text-sky-700">
                    -₹{Number(balance?.kharcha_online || 0).toLocaleString('en-IN')}
                  </span>
                </div>
              </div>

              {/* Recent Logs List */}
              <div className="space-y-2">
                <span className="text-[11px] font-bold uppercase text-slate-400 block">Recent Kharcha Logs</span>
                {logsLoading ? (
                  <div className="py-6 flex justify-center text-slate-400">
                    <Loader2 className="w-4 h-4 animate-spin" />
                  </div>
                ) : recentKharcha.length === 0 ? (
                  <p className="text-xs text-slate-400 py-3 text-center">No kharcha logged this month</p>
                ) : (
                  <div className="space-y-1.5">
                    {recentKharcha.map(item => (
                      <div
                        key={item.id}
                        className="flex items-center justify-between p-2 rounded-xl bg-slate-50 border border-slate-100 text-xs"
                      >
                        <div>
                          <p className="font-bold text-slate-800">{item.spent_on}</p>
                          <span className="text-[10px] text-slate-400">{item.expense_date} • {item.payment_mode}</span>
                        </div>
                        <span className="font-black text-slate-800">
                          -₹{Number(item.amount).toLocaleString('en-IN')}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="pt-4 mt-4 border-t border-slate-100">
              <Link
                href="/kharcha"
                className="w-full py-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold text-xs rounded-xl flex items-center justify-center gap-1.5 transition-all"
              >
                <span>View Daily Kharcha</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>

          {/* Card 3: LIC Deduction Channel (Hidden for Shrikesh) */}
          {effectiveUser !== 'shrikesh' && (
            <div className="bg-white rounded-3xl border border-slate-200/80 p-6 shadow-sm flex flex-col justify-between hover:shadow-md transition-all">
              <div>
                <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
                  <div className="flex items-center gap-2.5">
                    <div className="w-10 h-10 rounded-2xl bg-violet-50 text-violet-600 flex items-center justify-center font-bold">
                      <ShieldCheck className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="font-bold text-slate-800 text-sm">LIC Auto Deduction</h3>
                      <p className="text-[11px] text-slate-400">Automatic monthly insurance premiums</p>
                    </div>
                  </div>
                  <Link
                    href="/lic"
                    className="p-1.5 rounded-xl text-slate-400 hover:text-violet-600 hover:bg-violet-50 transition-colors"
                    title="Open LIC Deduction"
                  >
                    <ExternalLink className="w-4 h-4" />
                  </Link>
                </div>

                {/* Stats row */}
                <div className="bg-violet-50/70 border border-violet-100 rounded-xl p-3 mb-4">
                  <span className="text-[10px] font-bold uppercase text-violet-700 block">Deduction Channel</span>
                  <div className="flex items-center justify-between mt-1">
                    <span className="text-xs font-semibold text-violet-900">Online Balance Only</span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-violet-200 text-violet-800">
                      Auto Cron Active
                    </span>
                  </div>
                </div>

                {/* Recent Logs List */}
                <div className="space-y-2">
                  <span className="text-[11px] font-bold uppercase text-slate-400 block">Recent LIC Deductions</span>
                  {logsLoading ? (
                    <div className="py-6 flex justify-center text-slate-400">
                      <Loader2 className="w-4 h-4 animate-spin" />
                    </div>
                  ) : recentLic.length === 0 ? (
                    <p className="text-xs text-slate-400 py-3 text-center">No LIC deductions processed yet</p>
                  ) : (
                    <div className="space-y-1.5">
                      {recentLic.map(item => (
                        <div
                          key={item.id}
                          className="flex items-center justify-between p-2 rounded-xl bg-violet-50/40 border border-violet-100 text-xs"
                        >
                          <div>
                            <p className="font-bold text-slate-800">{item.reason || item.person_name}</p>
                            <span className="text-[10px] text-slate-400">{item.transaction_date} • Online</span>
                          </div>
                          <span className="font-black text-violet-700">
                            -₹{Number(item.amount).toLocaleString('en-IN')}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div className="pt-4 mt-4 border-t border-slate-100">
                <Link
                  href="/lic"
                  className="w-full py-2 bg-violet-50 hover:bg-violet-100 text-violet-700 font-bold text-xs rounded-xl flex items-center justify-center gap-1.5 transition-all"
                >
                  <span>Manage LIC Settings</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          )}

          {/* Card 4: Monthly Salary Channel (School / Office) */}
          <div className="bg-white rounded-3xl border border-slate-200/80 p-6 shadow-sm flex flex-col justify-between hover:shadow-md transition-all">
            <div>
              <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
                <div className="flex items-center gap-2.5">
                  <div className="w-10 h-10 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold">
                    {effectiveUser === 'devangi' ? <School className="w-5 h-5" /> : <Building2 className="w-5 h-5" />}
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-800 text-sm">
                      {effectiveUser === 'devangi' ? 'School Salary' : 'Office Salary'}
                    </h3>
                    <p className="text-[11px] text-slate-400">Monthly compensation & balance</p>
                  </div>
                </div>
                <Link
                  href={effectiveUser === 'devangi' ? '/school' : '/office'}
                  className="p-1.5 rounded-xl text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 transition-colors"
                  title={effectiveUser === 'devangi' ? 'Open School' : 'Open Office'}
                >
                  <ExternalLink className="w-4 h-4" />
                </Link>
              </div>

              {/* Stats row */}
              <div className="grid grid-cols-2 gap-2 mb-4">
                <div className="bg-emerald-50/70 border border-emerald-100 rounded-xl p-2.5">
                  <span className="text-[10px] font-bold uppercase text-emerald-700 block">Received This Month</span>
                  <span className="text-base font-black text-emerald-700">
                    +₹{Number(salarySummary?.total_received || 0).toLocaleString('en-IN')}
                  </span>
                </div>
                <div className={`rounded-xl p-2.5 border ${
                  Number(salarySummary?.balance_remaining || 0) === 0 && Number(salarySummary?.total_received || 0) > 0
                    ? 'bg-emerald-50/70 border-emerald-100 text-emerald-700'
                    : Number(salarySummary?.balance_remaining || 0) > 0
                    ? 'bg-rose-50/70 border-rose-100 text-rose-700'
                    : 'bg-slate-50 border-slate-200 text-slate-600'
                }`}>
                  <span className="text-[10px] font-bold uppercase block">
                    {Number(salarySummary?.balance_remaining || 0) === 0 ? 'Status' : 'Remaining Due'}
                  </span>
                  <span className="text-base font-black block">
                    {Number(salarySummary?.balance_remaining || 0) === 0 && Number(salarySummary?.total_received || 0) > 0
                      ? 'Balanced'
                      : `₹${Number(salarySummary?.balance_remaining || 0).toLocaleString('en-IN')}`}
                  </span>
                </div>
              </div>

              {/* Recent Logs List */}
              <div className="space-y-2">
                <span className="text-[11px] font-bold uppercase text-slate-400 block">Recent Salary Payments</span>
                {logsLoading ? (
                  <div className="py-6 flex justify-center text-slate-400">
                    <Loader2 className="w-4 h-4 animate-spin" />
                  </div>
                ) : recentSalary.length === 0 ? (
                  <p className="text-xs text-slate-400 py-3 text-center">No salary payments recorded this month</p>
                ) : (
                  <div className="space-y-1.5">
                    {recentSalary.map(item => (
                      <div
                        key={item.id}
                        className="flex items-center justify-between p-2 rounded-xl bg-emerald-50/60 border border-emerald-100 text-xs"
                      >
                        <div>
                          <p className="font-bold text-slate-800">{item.source_name || 'Salary'}</p>
                          <span className="text-[10px] text-slate-400">{item.payment_date} • {item.payment_mode}</span>
                        </div>
                        <span className="font-black text-emerald-700">
                          +₹{Number(item.amount).toLocaleString('en-IN')}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="pt-4 mt-4 border-t border-slate-100">
              <Link
                href={effectiveUser === 'devangi' ? '/school' : '/office'}
                className="w-full py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-bold text-xs rounded-xl flex items-center justify-center gap-1.5 transition-all"
              >
                <span>{effectiveUser === 'devangi' ? 'View School Salary' : 'View Office Salary'}</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>

          {/* Card 5: Devangi Resin Studio Channel (Devangi only) */}
          {effectiveUser === 'devangi' && (
            <div className="bg-white rounded-3xl border border-pink-200/90 p-6 shadow-sm flex flex-col justify-between hover:shadow-md transition-all">
              <div>
                <div className="flex items-center justify-between pb-3 border-b border-pink-100 mb-4">
                  <div className="flex items-center gap-2.5">
                    <div className="w-10 h-10 rounded-2xl bg-white border border-pink-200 p-0.5 flex items-center justify-center font-bold shadow-xs shrink-0">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src="/drs_logo/resin_logo.png"
                        alt="Devangi Resin Studio"
                        className="w-full h-full object-contain filter drop-shadow-xs"
                      />
                    </div>
                    <div>
                      <h3 className="font-bold text-slate-800 text-sm">Resin Studio</h3>
                      <p className="text-[11px] text-pink-600 font-medium">Orders (In) &amp; Expenses (Out)</p>
                    </div>
                  </div>
                  <Link
                    href="/resin-accounts"
                    className="p-1.5 rounded-xl text-pink-600 hover:bg-pink-50 transition-colors"
                    title="Open Resin Accounts"
                  >
                    <ExternalLink className="w-4 h-4" />
                  </Link>
                </div>

                {/* Stats row */}
                <div className="grid grid-cols-2 gap-2 mb-4">
                  <div className="bg-emerald-50/70 border border-emerald-100 rounded-xl p-2.5">
                    <span className="text-[10px] font-bold uppercase text-emerald-700 block">Orders Paid (In)</span>
                    <span className="text-base font-black text-emerald-700">
                      +₹{(Number(balance?.resin_cash_received || 0) + Number(balance?.resin_online_received || 0)).toLocaleString('en-IN')}
                    </span>
                    <span className="text-[10px] text-slate-400 block mt-0.5">
                      Cash ₹{Number(balance?.resin_cash_received || 0).toLocaleString('en-IN')} • UPI ₹{Number(balance?.resin_online_received || 0).toLocaleString('en-IN')}
                    </span>
                  </div>
                  <div className="bg-rose-50/70 border border-rose-100 rounded-xl p-2.5">
                    <span className="text-[10px] font-bold uppercase text-rose-700 block">Resin Exp. (Out)</span>
                    <span className="text-base font-black text-rose-700">
                      -₹{(Number(balance?.resin_cash_expense || 0) + Number(balance?.resin_online_expense || 0)).toLocaleString('en-IN')}
                    </span>
                    <span className="text-[10px] text-slate-400 block mt-0.5">
                      Cash ₹{Number(balance?.resin_cash_expense || 0).toLocaleString('en-IN')} • UPI ₹{Number(balance?.resin_online_expense || 0).toLocaleString('en-IN')}
                    </span>
                  </div>
                </div>

                {/* Recent Resin Activity */}
                <div className="space-y-2">
                  <span className="text-[11px] font-bold uppercase text-slate-400 block">Recent Studio Transactions</span>
                  {logsLoading ? (
                    <div className="py-6 flex justify-center text-slate-400">
                      <Loader2 className="w-4 h-4 animate-spin" />
                    </div>
                  ) : recentResinOrders.length === 0 && recentResinExpenses.length === 0 ? (
                    <p className="text-xs text-slate-400 py-3 text-center">No resin transactions logged yet</p>
                  ) : (
                    <div className="space-y-1.5">
                      {recentResinOrders.slice(0, 3).map(order => (
                        <div
                          key={`order-${order.id}`}
                          className="flex items-center justify-between p-2 rounded-xl bg-pink-50/40 border border-pink-100 text-xs"
                        >
                          <div>
                            <p className="font-bold text-slate-800">{order.product_name}</p>
                            <span className="text-[10px] text-slate-400">{order.order_no} • {order.payment_mode?.toUpperCase()}</span>
                            <p className="font-bold text-slate-800">{order.customer_name}</p>
                            <span className="text-[10px] text-slate-400">{order.payment_mode?.toUpperCase()} {order.order_date ? `• ${new Date(order.order_date).toLocaleDateString('en-IN')}` : ''}</span>
                          </div>
                          <span className="font-black text-emerald-700">
                            +₹{Number(order.price).toLocaleString('en-IN')}
                          </span>
                        </div>
                      ))}
                      {recentResinExpenses.slice(0, 2).map(exp => (
                        <div
                          key={`exp-${exp.id}`}
                          className="flex items-center justify-between p-2 rounded-xl bg-slate-50 border border-slate-100 text-xs"
                        >
                          <div>
                            <p className="font-bold text-slate-800">{exp.spent_on}</p>
                            <span className="text-[10px] text-slate-400">{exp.expense_date} • {exp.payment_mode?.toUpperCase()}</span>
                          </div>
                          <span className="font-black text-rose-700">
                            -₹{Number(exp.amount).toLocaleString('en-IN')}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div className="pt-4 mt-4 border-t border-slate-100">
                <Link
                  href="/resin-accounts"
                  className="w-full py-2 bg-gradient-to-r from-pink-500 to-rose-600 hover:from-pink-600 hover:to-rose-700 text-white font-bold text-xs rounded-xl flex items-center justify-center gap-1.5 transition-all shadow-sm shadow-pink-200"
                >
                  <Palette className="w-3.5 h-3.5" />
                  <span>Open Resin Accounts</span>
                  <ExternalLink className="w-3.5 h-3.5 ml-1" />
                </Link>
              </div>
            </div>
          )}

          {/* Card 5: Client Earnings Channel (Shrikesh only) */}
          {effectiveUser === 'shrikesh' && (
            <div className="bg-white rounded-3xl border border-emerald-200/90 p-6 shadow-sm flex flex-col justify-between hover:shadow-md transition-all">
              <div>
                <div className="flex items-center justify-between pb-3 border-b border-emerald-100 mb-4">
                  <div className="flex items-center gap-2.5">
                    <div className="w-10 h-10 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold">
                      <Briefcase className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="font-bold text-slate-800 text-sm">Client Earnings</h3>
                      <p className="text-[11px] text-emerald-600 font-medium">Freelance &amp; Client Projects</p>
                    </div>
                  </div>
                  <Link
                    href="/client-earnings"
                    className="p-1.5 rounded-xl text-emerald-600 hover:bg-emerald-50 transition-colors"
                    title="Open Client Earnings"
                  >
                    <ExternalLink className="w-4 h-4" />
                  </Link>
                </div>

                {/* Stats row */}
                <div className="grid grid-cols-2 gap-2 mb-4">
                  <div className="bg-emerald-50/70 border border-emerald-100 rounded-xl p-2.5">
                    <span className="text-[10px] font-bold uppercase text-emerald-700 block">Total Received</span>
                    <span className="text-base font-black text-emerald-700">
                      +₹{(Number(balance?.client_cash_received || 0) + Number(balance?.client_online_received || 0)).toLocaleString('en-IN')}
                    </span>
                    <span className="text-[10px] text-slate-400 block mt-0.5">
                      Online ₹{Number(balance?.client_online_received || 0).toLocaleString('en-IN')} • Cash ₹{Number(balance?.client_cash_received || 0).toLocaleString('en-IN')}
                    </span>
                  </div>
                  <div className="bg-sky-50/70 border border-sky-100 rounded-xl p-2.5">
                    <span className="text-[10px] font-bold uppercase text-sky-700 block">Online Channel</span>
                    <span className="text-base font-black text-sky-700">
                      +₹{Number(balance?.client_online_received || 0).toLocaleString('en-IN')}
                    </span>
                    <span className="text-[10px] text-slate-400 block mt-0.5">
                      UPI / Bank Transfer
                    </span>
                  </div>
                </div>

                {/* Recent Client Earnings List */}
                <div className="space-y-2">
                  <span className="text-[11px] font-bold uppercase text-slate-400 block">Recent Client Payouts</span>
                  {logsLoading ? (
                    <div className="py-6 flex justify-center text-slate-400">
                      <Loader2 className="w-4 h-4 animate-spin" />
                    </div>
                  ) : recentClientEarnings.length === 0 ? (
                    <p className="text-xs text-slate-400 py-3 text-center">No client earnings recorded yet</p>
                  ) : (
                    <div className="space-y-1.5">
                      {recentClientEarnings.slice(0, 3).map((item: any) => (
                        <div
                          key={`client-${item.id}`}
                          className="flex items-center justify-between p-2 rounded-xl bg-emerald-50/40 border border-emerald-100 text-xs"
                        >
                          <div>
                            <p className="font-bold text-slate-800">{item.project_name}</p>
                            <span className="text-[10px] text-slate-400">
                              {item.client_name} • {item.payment_mode} {item.earning_date ? `• ${new Date(item.earning_date).toLocaleDateString('en-IN')}` : ''}
                            </span>
                          </div>
                          <span className="font-black text-emerald-700">
                            +₹{Number(item.amount).toLocaleString('en-IN')}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div className="pt-4 mt-4 border-t border-slate-100">
                <Link
                  href="/client-earnings"
                  className="w-full py-2 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white font-bold text-xs rounded-xl flex items-center justify-center gap-1.5 transition-all shadow-sm shadow-emerald-200"
                >
                  <Briefcase className="w-3.5 h-3.5" />
                  <span>Open Client Earnings</span>
                  <ExternalLink className="w-3.5 h-3.5 ml-1" />
                </Link>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* MODAL: Set / Update Available Money */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in">
          <div className="bg-white rounded-3xl shadow-2xl max-w-md w-full overflow-hidden border border-slate-100 flex flex-col animate-in zoom-in-95">
            <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-gradient-to-r from-indigo-50 to-white">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center shadow-md shadow-indigo-100">
                  <Coins className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-black text-slate-800 text-base">Set Available Money</h3>
                  <p className="text-xs text-slate-400">Initialize or adjust live balance for {effectiveUser}</p>
                </div>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveBalance} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase text-slate-500 mb-1">
                  💵 Current Available Cash (₹) *
                </label>
                <div className="relative">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 font-bold text-slate-400">₹</span>
                  <input
                    type="number"
                    step="any"
                    placeholder="e.g. 5000"
                    value={editCash}
                    onChange={e => setEditCash(e.target.value)}
                    required
                    className="w-full pl-8 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-base font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>
                <span className="text-[11px] text-slate-400 mt-1 block">
                  Amount in cash currently in hand
                </span>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase text-slate-500 mb-1">
                  📱 Current Available Online (₹) *
                </label>
                <div className="relative">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 font-bold text-slate-400">₹</span>
                  <input
                    type="number"
                    step="any"
                    placeholder="e.g. 25000"
                    value={editOnline}
                    onChange={e => setEditOnline(e.target.value)}
                    required
                    className="w-full pl-8 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-base font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                </div>
                <span className="text-[11px] text-slate-400 mt-1 block">
                  Bank / UPI balance currently available
                </span>
              </div>

              <div className="bg-indigo-50 border border-indigo-100 rounded-xl p-3 text-xs text-indigo-900 leading-relaxed">
                💡 <span className="font-semibold">Note:</span> Changing this baseline updates your live balances. All subsequent transactions (daily kharcha, family money, and LIC) will adjust from this amount in real time.
              </div>

              <div className="pt-2 flex items-center justify-end gap-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingBalance}
                  className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold shadow-md shadow-indigo-100 flex items-center gap-1.5 transition-all disabled:opacity-50"
                >
                  {savingBalance ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Check className="w-3.5 h-3.5" />
                  )}
                  <span>Save Balance</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
