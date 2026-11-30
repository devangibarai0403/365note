'use client';

import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { ClientEarning } from '@/types';
import Link from 'next/link';
import {
  Briefcase,
  Plus,
  Search,
  Filter,
  Edit2,
  Trash2,
  Calendar,
  Banknote,
  CreditCard,
  Loader2,
  Coins,
  ArrowRight,
  TrendingUp,
  FolderKanban,
  Check,
  X,
  ExternalLink,
} from 'lucide-react';

export default function ClientEarningsPage() {
  const { user, role } = useAuth();
  const { toast } = useToast();

  const [loading, setLoading] = useState(true);
  const [earnings, setEarnings] = useState<ClientEarning[]>([]);
  const [stats, setStats] = useState({
    total_earnings: 0,
    online_earnings: 0,
    cash_earnings: 0,
    count: 0,
  });

  const [searchTerm, setSearchTerm] = useState('');
  const [filterMode, setFilterMode] = useState<'all' | 'Online' | 'Cash'>('all');

  // Modal State
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [clientName, setClientName] = useState('');
  const [projectName, setProjectName] = useState('');
  const [amount, setAmount] = useState('');
  const [paymentMode, setPaymentMode] = useState<'Online' | 'Cash'>('Online');
  const [earningDate, setEarningDate] = useState(new Date().toISOString().split('T')[0]);
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  // Devangi is restricted
  const isDevangi = role === 'devangi';

  const fetchEarnings = useCallback(async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/client-earnings?user_id=shrikesh');
      if (res.ok) {
        const data = await res.json();
        setEarnings(data.earnings || []);
        if (data.summary) {
          setStats(data.summary);
        }
      } else {
        toast('Failed to load client earnings', 'error');
      }
    } catch (e) {
      console.error(e);
      toast('Error loading client earnings', 'error');
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    if (!isDevangi) {
      fetchEarnings();
    }
  }, [isDevangi, fetchEarnings]);

  const handleOpenAdd = () => {
    setEditingId(null);
    setClientName('');
    setProjectName('');
    setAmount('');
    setPaymentMode('Online');
    setEarningDate(new Date().toISOString().split('T')[0]);
    setNotes('');
    setShowModal(true);
  };

  const handleOpenEdit = (earning: ClientEarning) => {
    setEditingId(earning.id);
    setClientName(earning.client_name);
    setProjectName(earning.project_name);
    setAmount(String(earning.amount));
    setPaymentMode(earning.payment_mode.toLowerCase() === 'cash' ? 'Cash' : 'Online');
    setEarningDate(earning.earning_date ? earning.earning_date.split('T')[0] : '');
    setNotes(earning.notes || '');
    setShowModal(true);
  };

  const handleSaveEarning = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!clientName.trim() || !projectName.trim() || !amount) {
      toast('Please fill in client name, project name, and amount', 'error');
      return;
    }

    setSaving(true);
    try {
      const url = '/api/client-earnings';
      const method = editingId ? 'PUT' : 'POST';
      const body = {
        id: editingId,
        user_id: 'shrikesh',
        client_name: clientName.trim(),
        project_name: projectName.trim(),
        amount: Number(amount),
        payment_mode: paymentMode,
        earning_date: earningDate,
        notes: notes.trim() || null,
      };

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });

      if (res.ok) {
        toast(editingId ? 'Client earning updated!' : 'Client earning recorded! Reflected in balance.', 'success');
        setShowModal(false);
        fetchEarnings();
      } else {
        const err = await res.json();
        toast(err.error || 'Failed to save client earning', 'error');
      }
    } catch {
      toast('Failed to save client earning', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteEarning = async (id: string, name: string) => {
    if (!confirm(`Are you sure you want to delete earning for "${name}"?`)) return;

    try {
      const res = await fetch(`/api/client-earnings?id=${id}`, {
        method: 'DELETE',
      });
      if (res.ok) {
        toast('Client earning deleted', 'success');
        fetchEarnings();
      } else {
        const err = await res.json();
        toast(err.error || 'Failed to delete client earning', 'error');
      }
    } catch {
      toast('Error deleting client earning', 'error');
    }
  };

  const filteredEarnings = useMemo(() => {
    return earnings.filter(e => {
      const matchSearch =
        e.client_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        e.project_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (e.notes && e.notes.toLowerCase().includes(searchTerm.toLowerCase()));
      const matchMode = filterMode === 'all' || e.payment_mode.toLowerCase() === filterMode.toLowerCase();
      return matchSearch && matchMode;
    });
  }, [earnings, searchTerm, filterMode]);

  if (isDevangi) {
    return (
      <div className="bg-white p-8 rounded-3xl border border-slate-200 text-center space-y-3">
        <Briefcase className="w-12 h-12 text-slate-300 mx-auto" />
        <h2 className="text-xl font-bold text-slate-700">Access Restricted</h2>
        <p className="text-sm text-slate-500">Client Earnings is accessible to Shrikesh and Admin only.</p>
        <Link href="/" className="inline-block px-4 py-2 bg-indigo-600 text-white rounded-xl text-xs font-bold">
          Return to Dashboard
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-in fade-in pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white/80 backdrop-blur-md p-6 rounded-3xl border border-slate-200/80 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-emerald-600 via-teal-600 to-indigo-700 text-white flex items-center justify-center shadow-md shadow-emerald-200">
            <Briefcase className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-black text-slate-800 tracking-tight">Client Earnings</h1>
              <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200">
                Live in Balance
              </span>
            </div>
            <p className="text-xs text-slate-500">
              Freelance &amp; client project revenues directly credited into Shrikesh&rsquo;s available money
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <Link
            href="/available-money"
            className="flex items-center gap-1.5 px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition-all"
          >
            <Coins className="w-4 h-4 text-amber-500" />
            <span>Check Balance</span>
          </Link>

          <button
            onClick={handleOpenAdd}
            className="flex items-center gap-2 px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white rounded-xl text-xs font-bold shadow-lg shadow-emerald-200 transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>Record Client Earning</span>
          </button>
        </div>
      </div>

      {/* KPI Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-3xl border border-slate-200/80 shadow-sm">
          <div className="flex items-center justify-between text-emerald-600 mb-2">
            <span className="text-xs font-bold uppercase tracking-wider">Total Client Revenue</span>
            <div className="w-8 h-8 rounded-xl bg-emerald-50 flex items-center justify-center">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <div className="text-3xl font-black text-slate-900">
            ₹{stats.total_earnings.toLocaleString('en-IN')}
          </div>
          <p className="text-xs text-slate-400 mt-1">Across all completed payments</p>
        </div>

        <div className="bg-white p-5 rounded-3xl border border-slate-200/80 shadow-sm">
          <div className="flex items-center justify-between text-sky-600 mb-2">
            <span className="text-xs font-bold uppercase tracking-wider">Online / UPI</span>
            <div className="w-8 h-8 rounded-xl bg-sky-50 flex items-center justify-center">
              <CreditCard className="w-4 h-4" />
            </div>
          </div>
          <div className="text-3xl font-black text-slate-900">
            ₹{stats.online_earnings.toLocaleString('en-IN')}
          </div>
          <p className="text-xs text-slate-400 mt-1">Reflected in Online Balance</p>
        </div>

        <div className="bg-white p-5 rounded-3xl border border-slate-200/80 shadow-sm">
          <div className="flex items-center justify-between text-amber-600 mb-2">
            <span className="text-xs font-bold uppercase tracking-wider">Cash in Hand</span>
            <div className="w-8 h-8 rounded-xl bg-amber-50 flex items-center justify-center">
              <Banknote className="w-4 h-4" />
            </div>
          </div>
          <div className="text-3xl font-black text-slate-900">
            ₹{stats.cash_earnings.toLocaleString('en-IN')}
          </div>
          <p className="text-xs text-slate-400 mt-1">Reflected in Cash Balance</p>
        </div>

        <div className="bg-white p-5 rounded-3xl border border-slate-200/80 shadow-sm">
          <div className="flex items-center justify-between text-indigo-600 mb-2">
            <span className="text-xs font-bold uppercase tracking-wider">Projects / Payouts</span>
            <div className="w-8 h-8 rounded-xl bg-indigo-50 flex items-center justify-center">
              <FolderKanban className="w-4 h-4" />
            </div>
          </div>
          <div className="text-3xl font-black text-slate-900">
            {stats.count}
          </div>
          <p className="text-xs text-slate-400 mt-1">Total recorded earnings</p>
        </div>
      </div>

      {/* Main Content & Table */}
      <div className="bg-white rounded-3xl border border-slate-200/80 shadow-sm p-6 space-y-4">
        {/* Search & Filters */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search by client, project, or notes..."
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-2xl text-xs">
            <span className="text-slate-400 font-bold px-2">Mode:</span>
            <button
              onClick={() => setFilterMode('all')}
              className={`px-3 py-1.5 rounded-xl font-bold transition-all ${
                filterMode === 'all'
                  ? 'bg-white text-slate-800 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              All
            </button>
            <button
              onClick={() => setFilterMode('Online')}
              className={`px-3 py-1.5 rounded-xl font-bold transition-all ${
                filterMode === 'Online'
                  ? 'bg-sky-500 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Online
            </button>
            <button
              onClick={() => setFilterMode('Cash')}
              className={`px-3 py-1.5 rounded-xl font-bold transition-all ${
                filterMode === 'Cash'
                  ? 'bg-amber-500 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Cash
            </button>
          </div>
        </div>

        {/* Earnings List */}
        {loading ? (
          <div className="py-16 flex flex-col items-center justify-center text-slate-400">
            <Loader2 className="w-8 h-8 animate-spin text-emerald-500 mb-2" />
            <p className="text-xs">Loading client earnings...</p>
          </div>
        ) : filteredEarnings.length === 0 ? (
          <div className="py-16 text-center border-2 border-dashed border-slate-200 rounded-2xl">
            <Briefcase className="w-12 h-12 text-slate-300 mx-auto mb-2" />
            <p className="text-sm font-bold text-slate-700">No client earnings recorded yet</p>
            <p className="text-xs text-slate-400 mt-1">
              Add your client payouts to automatically sync with Shrikesh&rsquo;s available money.
            </p>
            <button
              onClick={handleOpenAdd}
              className="mt-4 px-4 py-2 bg-emerald-600 text-white text-xs font-bold rounded-xl shadow-md hover:bg-emerald-700 transition-all inline-flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              <span>Record First Earning</span>
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  <th className="py-3 px-4">Client &amp; Project</th>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4">Payment Mode</th>
                  <th className="py-3 px-4">Notes</th>
                  <th className="py-3 px-4 text-right">Amount (₹)</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {filteredEarnings.map(item => (
                  <tr key={item.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3.5 px-4">
                      <div className="font-bold text-slate-800">{item.client_name}</div>
                      <div className="text-[11px] text-slate-500 flex items-center gap-1">
                        <FolderKanban className="w-3 h-3 text-slate-400" />
                        <span>{item.project_name}</span>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-slate-600 font-medium">
                      {item.earning_date
                        ? new Date(item.earning_date).toLocaleDateString('en-IN', {
                            day: 'numeric',
                            month: 'short',
                            year: 'numeric',
                          })
                        : '—'}
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold ${
                          item.payment_mode.toLowerCase() === 'online'
                            ? 'bg-sky-50 text-sky-700 border border-sky-100'
                            : 'bg-amber-50 text-amber-700 border border-amber-100'
                        }`}
                      >
                        {item.payment_mode.toLowerCase() === 'online' ? (
                          <CreditCard className="w-3 h-3" />
                        ) : (
                          <Banknote className="w-3 h-3" />
                        )}
                        <span className="capitalize">{item.payment_mode}</span>
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-slate-500 text-[11px] max-w-[200px] truncate">
                      {item.notes || '—'}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <span className="font-black text-emerald-600 text-sm">
                        +₹{Number(item.amount).toLocaleString('en-IN')}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => handleOpenEdit(item)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
                          title="Edit Earning"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleDeleteEarning(item.id, item.project_name)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                          title="Delete Earning"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ================= MODAL: ADD / EDIT CLIENT EARNING ================= */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm animate-in fade-in">
          <div className="bg-white rounded-3xl p-6 shadow-2xl max-w-md w-full border border-slate-100 space-y-4">
            <div className="flex items-start justify-between">
              <div>
                <span className="text-xs uppercase font-bold text-emerald-600">Client Revenue</span>
                <h3 className="text-lg font-bold text-slate-800">
                  {editingId ? 'Edit Client Earning' : 'Record Client Earning'}
                </h3>
                <p className="text-xs text-slate-400">
                  Directly credited to Shrikesh&rsquo;s Available Money.
                </p>
              </div>
              <button
                onClick={() => setShowModal(false)}
                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEarning} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase text-slate-500 mb-1">
                  Client Name *
                </label>
                <input
                  type="text"
                  placeholder="e.g. Acme Corp, Rahul Verma, CloudTech"
                  value={clientName}
                  onChange={e => setClientName(e.target.value)}
                  required
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase text-slate-500 mb-1">
                  Project Name *
                </label>
                <input
                  type="text"
                  placeholder="e.g. Full-Stack Web App, CRM Migration"
                  value={projectName}
                  onChange={e => setProjectName(e.target.value)}
                  required
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold uppercase text-slate-500 mb-1">
                    Amount (₹) *
                  </label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 font-bold text-slate-400">₹</span>
                    <input
                      type="number"
                      step="any"
                      min="1"
                      placeholder="e.g. 25000"
                      value={amount}
                      onChange={e => setAmount(e.target.value)}
                      required
                      className="w-full pl-7 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase text-slate-500 mb-1">
                    Payment Mode *
                  </label>
                  <select
                    value={paymentMode}
                    onChange={e => setPaymentMode(e.target.value as 'Online' | 'Cash')}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  >
                    <option value="Online">Online / UPI / Bank</option>
                    <option value="Cash">Cash (Hand Cash)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase text-slate-500 mb-1">
                  Payment Date *
                </label>
                <input
                  type="date"
                  value={earningDate}
                  onChange={e => setEarningDate(e.target.value)}
                  required
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase text-slate-500 mb-1">
                  Notes / Invoice Reference
                </label>
                <input
                  type="text"
                  placeholder="e.g. Milestone 1 payout, Advance payment"
                  value={notes}
                  onChange={e => setNotes(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white shadow-md shadow-emerald-100 flex items-center gap-1.5 disabled:opacity-50"
                >
                  {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>{editingId ? 'Update Earning' : 'Record Earning'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
