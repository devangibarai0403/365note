'use client';

import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { OfficeItem, OfficeDailyStatus, OfficeDocument, ClientEarning } from '@/types';
import { AttendanceCalendar, AttendanceRecord } from '@/components/AttendanceCalendar';
import { MonthlySalaryCard } from '@/components/MonthlySalaryCard';
import { format } from 'date-fns';
import {
  Building2,
  Calendar,
  AlertTriangle,
  Loader2,
  MapPin,
  Edit2,
  Check,
  Plus,
  FileText,
  Upload,
  ExternalLink,
  Trash2,
  Briefcase,
  Search,
  X,
  CreditCard,
  Banknote,
  Coins,
  DollarSign,
} from 'lucide-react';

export default function OfficePage() {
  const { user, role } = useAuth();
  const { toast } = useToast();

  // Main Tabs: 'office' (Workplace & Attendance) or 'client-earnings' (Client Earnings)
  const [activeTab, setActiveTab] = useState<'office' | 'client-earnings'>('office');

  // Offices state
  const [loading, setLoading] = useState(true);
  const [offices, setOffices] = useState<OfficeItem[]>([]);
  const [selectedOfficeId, setSelectedOfficeId] = useState<string>('');
  const [currentMonth, setCurrentMonth] = useState<Date>(new Date());
  const [statuses, setStatuses] = useState<OfficeDailyStatus[]>([]);
  const [salaryRefreshKey, setSalaryRefreshKey] = useState(0);

  // Office Modal (Add / Edit)
  const [showOfficeModal, setShowOfficeModal] = useState(false);
  const [editingOfficeId, setEditingOfficeId] = useState<string | null>(null);
  const [companyName, setCompanyName] = useState('');
  const [location, setLocation] = useState('');
  const [monthlySalary, setMonthlySalary] = useState('');
  const [paidLeavesDays, setPaidLeavesDays] = useState('0');
  const [perLeaveCut, setPerLeaveCut] = useState('');
  const [joiningDate, setJoiningDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [notes, setNotes] = useState('');
  const [savingOffice, setSavingOffice] = useState(false);

  // Office Document Upload Modal
  const [showDocModal, setShowDocModal] = useState(false);
  const [docTitle, setDocTitle] = useState('');
  const [docType, setDocType] = useState('Offer Letter');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploadingDoc, setUploadingDoc] = useState(false);

  // Client Earnings State
  const [earnings, setEarnings] = useState<ClientEarning[]>([]);
  const [earningsLoading, setEarningsLoading] = useState(false);
  const [earningsStats, setEarningsStats] = useState({
    total_earnings: 0,
    online_earnings: 0,
    cash_earnings: 0,
    count: 0,
  });
  const [earningSearch, setEarningSearch] = useState('');
  const [earningModeFilter, setEarningModeFilter] = useState<'all' | 'Online' | 'Cash'>('all');

  // Client Earning Modal (Add / Edit)
  const [showEarningModal, setShowEarningModal] = useState(false);
  const [editingEarningId, setEditingEarningId] = useState<string | null>(null);
  const [clientName, setClientName] = useState('');
  const [projectName, setProjectName] = useState('');
  const [earningAmount, setEarningAmount] = useState('');
  const [earningMode, setEarningMode] = useState<'Online' | 'Cash'>('Online');
  const [earningDate, setEarningDate] = useState(new Date().toISOString().split('T')[0]);
  const [earningNotes, setEarningNotes] = useState('');
  const [savingEarning, setSavingEarning] = useState(false);

  // Route protection: Only Admin and Shrikesh
  const isDevangi = role === 'devangi';

  // 1. Fetch Offices
  const fetchOffices = useCallback(async () => {
    try {
      const res = await fetch('/api/office');
      if (res.ok) {
        const data = await res.json();
        const list: OfficeItem[] = data.offices || (data.office ? [data.office] : []);
        setOffices(list);
        if (list.length > 0 && (!selectedOfficeId || !list.some(o => o.id === selectedOfficeId))) {
          setSelectedOfficeId(list[0].id);
        } else if (list.length === 0) {
          setSelectedOfficeId('');
        }
      }
    } catch (e) {
      console.error(e);
    }
  }, [selectedOfficeId]);

  // 2. Fetch Office Attendance Records
  const fetchAttendance = useCallback(async () => {
    try {
      setLoading(true);
      const monthStr = format(currentMonth, 'yyyy-MM');
      let url = `/api/office/status?month=${monthStr}`;
      if (selectedOfficeId) {
        url += `&office_id=${selectedOfficeId}`;
      }
      const res = await fetch(url);
      if (res.ok) {
        const data = await res.json();
        setStatuses(data.statuses || []);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, [currentMonth, selectedOfficeId]);

  // 3. Fetch Client Earnings
  const fetchEarnings = useCallback(async () => {
    try {
      setEarningsLoading(true);
      const res = await fetch('/api/client-earnings');
      if (res.ok) {
        const data = await res.json();
        setEarnings(data.earnings || []);
        if (data.stats) {
          setEarningsStats(data.stats);
        }
      }
    } catch (e) {
      console.error(e);
    } finally {
      setEarningsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!isDevangi) {
      fetchOffices();
      fetchAttendance();
      fetchEarnings();
    }
  }, [fetchOffices, fetchAttendance, fetchEarnings, isDevangi]);

  const selectedOffice = useMemo(() => {
    return offices.find(o => o.id === selectedOfficeId) || offices[0] || null;
  }, [offices, selectedOfficeId]);

  if (isDevangi) {
    return (
      <div className="p-8 bg-white rounded-3xl border border-rose-200 text-center space-y-3">
        <AlertTriangle className="w-10 h-10 text-rose-500 mx-auto" />
        <h2 className="text-xl font-bold text-slate-800">Access Restricted</h2>
        <p className="text-sm text-slate-500">
          The Office & Client Earnings module is exclusively for Shrikesh and Admin.
        </p>
      </div>
    );
  }

  // Handle Save Attendance Status
  const handleSaveStatus = async (date: string, status: string, note?: string) => {
    try {
      const res = await fetch('/api/office/status', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          office_id: selectedOffice?.id,
          status_date: date,
          status,
          note,
        }),
      });

      if (res.ok) {
        toast(status === 'clear' ? `Office status removed: ${date}` : `Office status saved: ${date}`, 'success');
        fetchAttendance();
        setSalaryRefreshKey(k => k + 1);
      } else {
        const err = await res.json();
        toast(err.error || 'Failed to save office status', 'error');
      }
    } catch {
      toast('Failed to save office status', 'error');
    }
  };

  // Open Add Office Modal
  const handleOpenAddOffice = () => {
    setEditingOfficeId(null);
    setCompanyName('');
    setLocation('');
    setMonthlySalary('');
    setPaidLeavesDays('0');
    setPerLeaveCut('');
    setJoiningDate('');
    setEndDate('');
    setNotes('');
    setShowOfficeModal(true);
  };

  // Open Edit Office Modal
  const handleOpenEditOffice = (item: OfficeItem) => {
    setEditingOfficeId(item.id);
    setCompanyName(item.company_name || '');
    setLocation(item.location || '');
    setMonthlySalary(item.monthly_salary ? String(item.monthly_salary) : '');
    setPaidLeavesDays(item.paid_leaves_days !== undefined ? String(item.paid_leaves_days) : '0');
    setPerLeaveCut(item.per_leave_cut !== undefined && item.per_leave_cut !== null ? String(item.per_leave_cut) : '');
    setJoiningDate(item.joining_date || '');
    setEndDate(item.end_date || '');
    setNotes(item.notes || '');
    setShowOfficeModal(true);
  };

  // Save Office (Create or Update)
  const handleSaveOffice = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!companyName.trim()) {
      toast('Company name is required', 'error');
      return;
    }

    setSavingOffice(true);
    try {
      const isEdit = Boolean(editingOfficeId);
      const url = '/api/office';
      const method = isEdit ? 'PUT' : 'POST';
      const payload: any = {
        company_name: companyName.trim(),
        location: location.trim() || null,
        monthly_salary: Number(monthlySalary || 0),
        paid_leaves_days: Number(paidLeavesDays || 0),
        per_leave_cut: Number(perLeaveCut || 0),
        joining_date: joiningDate || null,
        end_date: endDate || null,
        notes: notes.trim() || null,
      };

      if (isEdit) {
        payload.id = editingOfficeId;
      }

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        const data = await res.json();
        toast(isEdit ? 'Office details updated!' : 'New office created successfully!', 'success');
        setShowOfficeModal(false);
        await fetchOffices();
        if (data.office?.id) {
          setSelectedOfficeId(data.office.id);
        }
      } else {
        const err = await res.json();
        toast(err.error || 'Failed to save office', 'error');
      }
    } catch {
      toast('Failed to save office', 'error');
    } finally {
      setSavingOffice(false);
    }
  };

  // Delete Office
  const handleDeleteOffice = async (office: OfficeItem) => {
    if (
      !confirm(
        `Are you sure you want to delete "${office.company_name}"? This will remove the office, its attendance records, and attached documents.`
      )
    ) {
      return;
    }
    try {
      const res = await fetch(`/api/office?id=${office.id}`, { method: 'DELETE' });
      if (res.ok) {
        toast(`Office "${office.company_name}" deleted`, 'info');
        const remaining = offices.filter(o => o.id !== office.id);
        setSelectedOfficeId(remaining.length > 0 ? remaining[0].id : '');
        await fetchOffices();
        await fetchAttendance();
        setSalaryRefreshKey(k => k + 1);
      } else {
        const err = await res.json();
        toast(err.error || 'Failed to delete office', 'error');
      }
    } catch {
      toast('Failed to delete office', 'error');
    }
  };

  // Upload Office Document
  const handleUploadDocument = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedOffice?.id || !selectedFile || !docTitle.trim()) {
      toast('Please choose a file and provide a title', 'error');
      return;
    }

    if (docType === 'Experience Letter' && !selectedOffice.end_date) {
      toast('Please set an Office End Date before uploading an Experience Letter', 'error');
      return;
    }

    setUploadingDoc(true);
    try {
      const formData = new FormData();
      formData.append('file', selectedFile);
      formData.append('office_id', selectedOffice.id);
      formData.append('document_title', docTitle.trim());
      formData.append('document_type', docType);

      const res = await fetch('/api/office/documents', {
        method: 'POST',
        body: formData,
      });

      if (res.ok) {
        toast('Document uploaded successfully!', 'success');
        setShowDocModal(false);
        setDocTitle('');
        setSelectedFile(null);
        fetchOffices();
      } else {
        const err = await res.json();
        toast(err.error || 'Failed to upload document', 'error');
      }
    } catch {
      toast('Document upload failed', 'error');
    } finally {
      setUploadingDoc(false);
    }
  };

  // Delete Office Document
  const handleDeleteDocument = async (docId: string) => {
    if (!confirm('Are you sure you want to delete this document?')) return;
    try {
      const res = await fetch(`/api/office/documents?id=${docId}`, { method: 'DELETE' });
      if (res.ok) {
        toast('Document removed', 'info');
        fetchOffices();
      } else {
        const err = await res.json();
        toast(err.error || 'Failed to delete document', 'error');
      }
    } catch {
      toast('Failed to delete document', 'error');
    }
  };

  // Open Add Earning Modal
  const handleOpenAddEarning = () => {
    setEditingEarningId(null);
    setClientName('');
    setProjectName('');
    setEarningAmount('');
    setEarningMode('Online');
    setEarningDate(new Date().toISOString().split('T')[0]);
    setEarningNotes('');
    setShowEarningModal(true);
  };

  // Open Edit Earning Modal
  const handleOpenEditEarning = (item: ClientEarning) => {
    setEditingEarningId(item.id);
    setClientName(item.client_name);
    setProjectName(item.project_name);
    setEarningAmount(String(item.amount));
    setEarningMode(item.payment_mode === 'Cash' ? 'Cash' : 'Online');
    setEarningDate(item.earning_date || new Date().toISOString().split('T')[0]);
    setEarningNotes(item.notes || '');
    setShowEarningModal(true);
  };

  // Save Client Earning
  const handleSaveEarning = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!clientName.trim() || !projectName.trim() || !earningAmount) {
      toast('Please enter client name, project name, and amount', 'error');
      return;
    }

    setSavingEarning(true);
    try {
      const isEdit = Boolean(editingEarningId);
      const url = '/api/client-earnings';
      const method = isEdit ? 'PUT' : 'POST';
      const payload: any = {
        client_name: clientName.trim(),
        project_name: projectName.trim(),
        amount: Number(earningAmount),
        payment_mode: earningMode,
        earning_date: earningDate,
        notes: earningNotes.trim() || null,
      };

      if (isEdit) {
        payload.id = editingEarningId;
      }

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        toast(
          isEdit ? 'Client earning updated!' : 'Client earning recorded and reflected in Shrikesh balance!',
          'success'
        );
        setShowEarningModal(false);
        fetchEarnings();
        setSalaryRefreshKey(k => k + 1);
      } else {
        const err = await res.json();
        toast(err.error || 'Failed to save earning', 'error');
      }
    } catch {
      toast('Failed to save client earning', 'error');
    } finally {
      setSavingEarning(false);
    }
  };

  // Delete Client Earning
  const handleDeleteEarning = async (id: string, name: string) => {
    if (!confirm(`Are you sure you want to delete client earning from "${name}"?`)) return;
    try {
      const res = await fetch(`/api/client-earnings?id=${id}`, { method: 'DELETE' });
      if (res.ok) {
        toast('Client earning deleted and balance adjusted', 'info');
        fetchEarnings();
        setSalaryRefreshKey(k => k + 1);
      } else {
        const err = await res.json();
        toast(err.error || 'Failed to delete client earning', 'error');
      }
    } catch {
      toast('Failed to delete client earning', 'error');
    }
  };

  // Filtered client earnings
  const filteredEarnings = useMemo(() => {
    return earnings.filter(item => {
      const matchSearch =
        item.client_name.toLowerCase().includes(earningSearch.toLowerCase()) ||
        item.project_name.toLowerCase().includes(earningSearch.toLowerCase()) ||
        (item.notes && item.notes.toLowerCase().includes(earningSearch.toLowerCase()));

      const matchMode = earningModeFilter === 'all' || item.payment_mode === earningModeFilter;

      return matchSearch && matchMode;
    });
  }, [earnings, earningSearch, earningModeFilter]);

  const calendarRecords: AttendanceRecord[] = statuses.map(s => ({
    date: s.status_date,
    status: s.status,
    note: s.note,
  }));

  return (
    <div className="space-y-8 animate-in fade-in pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white/80 backdrop-blur-md p-6 rounded-3xl border border-slate-200/80 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-sky-600 to-indigo-600 text-white flex items-center justify-center shadow-md shadow-sky-100">
            <Building2 className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-black text-slate-800 tracking-tight">Office &amp; Career Hub</h1>
            <p className="text-xs text-slate-500">
              Shrikesh's workplace records, offer/experience letters, attendance &amp; client earnings
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {activeTab === 'office' && (
            <button
              onClick={handleOpenAddOffice}
              className="flex items-center gap-1.5 px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold shadow-sm transition-all active:scale-95"
            >
              <Plus className="w-4 h-4" />
              <span>Add New Office</span>
            </button>
          )}

          {activeTab === 'client-earnings' && (
            <button
              onClick={handleOpenAddEarning}
              className="flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-md shadow-emerald-100 transition-all active:scale-95"
            >
              <Plus className="w-4 h-4" />
              <span>Add Client Earning</span>
            </button>
          )}
        </div>
      </div>

      {/* Navigation Tabs between Office & Client Earnings */}
      <div className="flex items-center gap-2 border-b border-slate-200">
        <button
          onClick={() => setActiveTab('office')}
          className={`flex items-center gap-2 px-5 py-3 font-bold text-sm border-b-2 transition-all ${
            activeTab === 'office'
              ? 'border-sky-600 text-sky-700 bg-sky-50/50 rounded-t-2xl'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Building2 className="w-4 h-4" />
          <span>Workplace &amp; Attendance</span>
        </button>

        <button
          onClick={() => setActiveTab('client-earnings')}
          className={`flex items-center gap-2 px-5 py-3 font-bold text-sm border-b-2 transition-all ${
            activeTab === 'client-earnings'
              ? 'border-emerald-600 text-emerald-700 bg-emerald-50/50 rounded-t-2xl'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Briefcase className="w-4 h-4" />
          <span>Client Earnings ({earnings.length})</span>
        </button>
      </div>

      {/* ================= TAB 1: OFFICE & ATTENDANCE ================= */}
      {activeTab === 'office' && (
        <div className="space-y-6">
          {/* Office Selector Tabs if more than 1 office */}
          {offices.length > 1 && (
            <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-3">
              <span className="text-xs font-bold uppercase text-slate-400 mr-2">Select Office:</span>
              {offices.map(o => {
                const isLeft = Boolean(o.end_date && o.end_date <= new Date().toISOString().split('T')[0]);
                return (
                  <button
                    key={o.id}
                    onClick={() => setSelectedOfficeId(o.id)}
                    className={`px-4 py-2 rounded-2xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                      selectedOffice?.id === o.id
                        ? 'bg-sky-600 text-white shadow-md shadow-sky-100'
                        : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <span>{o.company_name}</span>
                    {isLeft && (
                      <span
                        className={`text-[9px] px-1.5 py-0.5 rounded-full uppercase font-black ${
                          selectedOffice?.id === o.id
                            ? 'bg-white/20 text-white'
                            : 'bg-rose-100 text-rose-700'
                        }`}
                      >
                        Ended
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}

          {/* Selected Office Details & Documents Grid */}
          {selectedOffice ? (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Left / Middle: Workplace Info Card */}
              <div className="p-6 rounded-3xl bg-white border border-slate-200/80 shadow-sm flex flex-col justify-between space-y-4">
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs uppercase font-extrabold tracking-wider text-slate-400">
                      Workplace Profile
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => handleOpenEditOffice(selectedOffice)}
                        className="text-sky-600 hover:text-sky-800 p-1.5 rounded-lg hover:bg-sky-50 transition-colors flex items-center gap-1 text-xs font-bold"
                        title="Edit Workplace, End Date & Salary Policy"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                        <span>Edit</span>
                      </button>
                      <button
                        onClick={() => handleDeleteOffice(selectedOffice)}
                        className="text-slate-400 hover:text-rose-600 p-1.5 rounded-lg hover:bg-rose-50 transition-colors flex items-center gap-1 text-xs font-bold"
                        title="Delete Office"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-xl font-black text-slate-800">{selectedOffice.company_name}</h2>
                      {selectedOffice.end_date && (
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-rose-100 text-rose-700 font-black uppercase tracking-wider border border-rose-200">
                          {selectedOffice.end_date <= new Date().toISOString().split('T')[0] ? 'Ended / Left' : 'Ending Soon'}
                        </span>
                      )}
                    </div>
                    {selectedOffice.location && (
                      <p className="text-xs text-slate-500 flex items-center gap-1.5 mt-0.5">
                        <MapPin className="w-3.5 h-3.5 text-slate-400" />
                        <span>{selectedOffice.location}</span>
                      </p>
                    )}
                  </div>

                  {/* Dates & Status */}
                  <div className="p-3 bg-slate-50 rounded-2xl border border-slate-100 text-xs space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="text-slate-400">Joining Date:</span>
                      <span className="font-bold text-slate-700">{selectedOffice.joining_date || '—'}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-slate-400">Office End Date:</span>
                      <span className={`font-bold ${selectedOffice.end_date ? 'text-rose-600' : 'text-emerald-600'}`}>
                        {selectedOffice.end_date ? selectedOffice.end_date : 'Currently Active'}
                      </span>
                    </div>
                  </div>

                  {/* Salary & Leave Policy Pill */}
                  <div className="grid grid-cols-3 gap-2 bg-slate-50 p-3 rounded-2xl border border-slate-100 text-center">
                    <div>
                      <span className="text-[10px] text-slate-400 uppercase font-semibold block">Base Salary</span>
                      <span className="text-xs font-black text-sky-700 block mt-0.5">
                        ₹{Number(selectedOffice.monthly_salary || 0).toLocaleString('en-IN')}
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400 uppercase font-semibold block">Paid Leaves</span>
                      <span className="text-xs font-black text-slate-700 block mt-0.5">
                        {Number(selectedOffice.paid_leaves_days || 0)} d/mo
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400 uppercase font-semibold block">Per Leave Cut</span>
                      <span className="text-xs font-black text-rose-600 block mt-0.5">
                        ₹{Number(selectedOffice.per_leave_cut || 0).toLocaleString('en-IN')}
                      </span>
                    </div>
                  </div>

                  {selectedOffice.notes && (
                    <p className="text-xs text-slate-500 bg-slate-50/50 p-2.5 rounded-xl border border-slate-100">
                      {selectedOffice.notes}
                    </p>
                  )}
                </div>

                <div className="text-[11px] text-slate-400 pt-2 border-t border-slate-100 flex items-center justify-between">
                  <span>Primary: <strong>Shrikesh</strong></span>
                  <span className="text-slate-400">Auto-deduction supported</span>
                </div>
              </div>

              {/* Right: Office Documents (Offer Letter, Experience Letter, etc.) */}
              <div className="lg:col-span-2 p-6 rounded-3xl bg-white border border-slate-200/80 shadow-sm flex flex-col justify-between space-y-4">
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <FileText className="w-4 h-4 text-sky-600" />
                      <h3 className="text-sm font-bold uppercase tracking-wider text-slate-700">
                        Office Documents ({selectedOffice.documents?.length || 0})
                      </h3>
                    </div>

                    <button
                      onClick={() => {
                        setDocTitle('');
                        setDocType('Offer Letter');
                        setSelectedFile(null);
                        setShowDocModal(true);
                      }}
                      className="flex items-center gap-1.5 px-3 py-1.5 bg-sky-50 hover:bg-sky-100 text-sky-700 rounded-xl text-xs font-bold transition-all"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>Upload Document (Blob)</span>
                    </button>
                  </div>

                  <p className="text-xs text-slate-500 mb-4">
                    Store and view verified offer letters and experience certificates linked to <strong>{selectedOffice.company_name}</strong>.
                    {!selectedOffice.end_date && (
                      <span className="text-slate-400 block mt-0.5 text-[11px]">
                        ℹ️ Note: Set an <strong>Office End Date</strong> to enable uploading an <strong>Experience Letter</strong>.
                      </span>
                    )}
                  </p>

                  {selectedOffice.documents && selectedOffice.documents.length > 0 ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {selectedOffice.documents.map(doc => {
                        const isExp = doc.document_type.toLowerCase().includes('experience');
                        const isOffer = doc.document_type.toLowerCase().includes('offer');

                        return (
                          <div
                            key={doc.id}
                            className={`flex items-center justify-between p-3.5 rounded-2xl border text-xs transition-all ${
                              isExp
                                ? 'bg-amber-50/50 border-amber-200'
                                : isOffer
                                ? 'bg-sky-50/50 border-sky-200'
                                : 'bg-slate-50 border-slate-200'
                            }`}
                          >
                            <div className="space-y-1 overflow-hidden pr-2">
                              <span
                                className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider ${
                                  isExp
                                    ? 'bg-amber-100 text-amber-800'
                                    : isOffer
                                    ? 'bg-sky-100 text-sky-800'
                                    : 'bg-slate-200 text-slate-700'
                                }`}
                              >
                                {doc.document_type}
                              </span>
                              <a
                                href={doc.file_url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="font-bold text-slate-800 hover:text-sky-600 flex items-center gap-1 truncate block"
                                title={doc.document_title}
                              >
                                <span className="truncate">{doc.document_title}</span>
                                <ExternalLink className="w-3 h-3 shrink-0 text-slate-400" />
                              </a>
                            </div>

                            <button
                              onClick={() => handleDeleteDocument(doc.id)}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors shrink-0"
                              title="Delete Document"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="p-8 text-center bg-slate-50 rounded-2xl border border-dashed border-slate-200">
                      <FileText className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                      <p className="text-xs text-slate-500 font-semibold">No documents uploaded yet</p>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        Upload your Offer Letter now, and Experience Letter when completing your tenure.
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <div className="p-12 text-center bg-white rounded-3xl border border-slate-200 space-y-3">
              <Building2 className="w-10 h-10 text-slate-300 mx-auto" />
              <h3 className="text-base font-bold text-slate-700">No Workplace Configured</h3>
              <p className="text-xs text-slate-400">Click &ldquo;Add New Office&rdquo; above to set up an office.</p>
            </div>
          )}

          {selectedOffice && (
            <>
              {/* Monthly Received Salary & Carry-Over Balance */}
              <MonthlySalaryCard
                key={`office-salary-${selectedOffice.id}-${salaryRefreshKey}`}
                type="office"
                officeId={selectedOffice.id}
                endDate={selectedOffice.end_date}
                joiningDate={selectedOffice.joining_date}
                orgName={selectedOffice.company_name}
                currentMonth={currentMonth}
                onSalaryChanged={() => {
                  fetchAttendance();
                  setSalaryRefreshKey(k => k + 1);
                }}
                userRole={role}
              />

              {/* Interactive Attendance Calendar Component */}
              <AttendanceCalendar
                type="office"
                currentMonth={currentMonth}
                onMonthChange={setCurrentMonth}
                records={calendarRecords}
                onSaveStatus={handleSaveStatus}
                monthlySalary={Number(selectedOffice.monthly_salary || 0)}
                paidLeavesDays={Number(selectedOffice.paid_leaves_days || 0)}
                perLeaveCut={Number(selectedOffice.per_leave_cut || 0)}
                endDate={selectedOffice.end_date}
                joiningDate={selectedOffice.joining_date}
                orgName={selectedOffice.company_name}
              />
            </>
          )}
        </div>
      )}

      {/* ================= TAB 2: CLIENT EARNINGS ================= */}
      {activeTab === 'client-earnings' && (
        <div className="space-y-6">
          {/* Earnings Overview Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-white p-5 rounded-3xl border border-slate-200/80 shadow-xs hover:shadow-md transition-all">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Total Client Earnings</span>
                <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold">
                  <Coins className="w-4 h-4" />
                </div>
              </div>
              <div className="text-2xl font-black text-emerald-600">
                ₹{earningsStats.total_earnings.toLocaleString('en-IN')}
              </div>
              <p className="text-[11px] text-slate-400 mt-1">Reflected in Shrikesh&rsquo;s live available balance</p>
            </div>

            <div className="bg-white p-5 rounded-3xl border border-slate-200/80 shadow-xs hover:shadow-md transition-all">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Online / Bank</span>
                <div className="w-9 h-9 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center font-bold">
                  <CreditCard className="w-4 h-4" />
                </div>
              </div>
              <div className="text-2xl font-black text-sky-600">
                ₹{earningsStats.online_earnings.toLocaleString('en-IN')}
              </div>
              <p className="text-[11px] text-slate-400 mt-1">Direct Bank / UPI transfers</p>
            </div>

            <div className="bg-white p-5 rounded-3xl border border-slate-200/80 shadow-xs hover:shadow-md transition-all">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Hand Cash</span>
                <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center font-bold">
                  <Banknote className="w-4 h-4" />
                </div>
              </div>
              <div className="text-2xl font-black text-amber-600">
                ₹{earningsStats.cash_earnings.toLocaleString('en-IN')}
              </div>
              <p className="text-[11px] text-slate-400 mt-1">Physical cash client payments</p>
            </div>
          </div>

          {/* Search & Filters */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs">
            <div className="relative w-full sm:max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search by client or project name..."
                value={earningSearch}
                onChange={e => setEarningSearch(e.target.value)}
                className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
              {earningSearch && (
                <button
                  onClick={() => setEarningSearch('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="flex items-center gap-2 self-stretch sm:self-auto">
              <select
                value={earningModeFilter}
                onChange={e => setEarningModeFilter(e.target.value as any)}
                className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                <option value="all">All Modes</option>
                <option value="Online">Online / UPI</option>
                <option value="Cash">Cash</option>
              </select>
            </div>
          </div>

          {/* Earnings List */}
          {earningsLoading ? (
            <div className="py-20 flex flex-col items-center justify-center text-slate-400 gap-2">
              <Loader2 className="w-6 h-6 animate-spin text-emerald-600" />
              <p className="text-xs font-bold">Loading client earnings...</p>
            </div>
          ) : filteredEarnings.length === 0 ? (
            <div className="bg-white rounded-3xl p-12 text-center border border-slate-200/80 shadow-xs max-w-md mx-auto">
              <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto mb-3">
                <Briefcase className="w-6 h-6" />
              </div>
              <h3 className="font-bold text-slate-800 text-sm">No Client Earnings Recorded</h3>
              <p className="text-xs text-slate-400 mt-1 mb-4">
                Enter client projects, freelance earnings, or consulting payments to track income.
              </p>
              <button
                onClick={handleOpenAddEarning}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-md shadow-emerald-100"
              >
                + Add Client Earning
              </button>
            </div>
          ) : (
            <div className="bg-white rounded-3xl border border-slate-200/80 overflow-hidden shadow-xs">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50/80 border-b border-slate-200/80 text-slate-500 uppercase font-bold text-[10px] tracking-wider">
                    <tr>
                      <th className="px-5 py-3.5">Client &amp; Project</th>
                      <th className="px-5 py-3.5">Amount</th>
                      <th className="px-5 py-3.5">Payment Mode</th>
                      <th className="px-5 py-3.5">Date</th>
                      <th className="px-5 py-3.5">Notes</th>
                      <th className="px-5 py-3.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredEarnings.map(item => (
                      <tr key={item.id} className="hover:bg-slate-50/50 transition-colors">
                        <td className="px-5 py-3.5">
                          <span className="font-black text-slate-900 block text-sm">{item.client_name}</span>
                          <span className="text-[11px] font-semibold text-slate-500 block">{item.project_name}</span>
                        </td>
                        <td className="px-5 py-3.5 font-black text-emerald-600 text-sm">
                          +₹{Number(item.amount).toLocaleString('en-IN')}
                        </td>
                        <td className="px-5 py-3.5">
                          <span
                            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold ${
                              item.payment_mode === 'Cash'
                                ? 'bg-amber-50 text-amber-700 border border-amber-200'
                                : 'bg-sky-50 text-sky-700 border border-sky-200'
                            }`}
                          >
                            {item.payment_mode === 'Cash' ? (
                              <>
                                <Banknote className="w-3 h-3 text-amber-600" />
                                <span>Cash</span>
                              </>
                            ) : (
                              <>
                                <CreditCard className="w-3 h-3 text-sky-600" />
                                <span>Online</span>
                              </>
                            )}
                          </span>
                        </td>
                        <td className="px-5 py-3.5 text-slate-600 font-medium">
                          {item.earning_date ? new Date(item.earning_date).toLocaleDateString('en-IN') : '—'}
                        </td>
                        <td className="px-5 py-3.5 text-slate-400 max-w-xs truncate">
                          {item.notes || '—'}
                        </td>
                        <td className="px-5 py-3.5 text-right">
                          <div className="flex items-center justify-end gap-1">
                            <button
                              onClick={() => handleOpenEditEarning(item)}
                              className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
                              title="Edit Earning"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => handleDeleteEarning(item.id, item.client_name)}
                              className="p-1 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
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
            </div>
          )}
        </div>
      )}

      {/* ================= MODAL: ADD / EDIT OFFICE ================= */}
      {showOfficeModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm animate-in fade-in">
          <div className="bg-white rounded-3xl p-6 shadow-2xl max-w-md w-full border border-slate-100 space-y-4 max-h-[90vh] overflow-y-auto">
            <div>
              <span className="text-xs uppercase font-bold text-sky-600">Workplace Management</span>
              <h3 className="text-lg font-bold text-slate-800">
                {editingOfficeId ? 'Edit Workplace Details' : 'Add New Office'}
              </h3>
              <p className="text-xs text-slate-400">
                Configure workplace info, tenure dates, base salary, and leave policies for Shrikesh.
              </p>
            </div>

            <form onSubmit={handleSaveOffice} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase text-slate-500 mb-1">
                  Company / Office Name *
                </label>
                <input
                  type="text"
                  placeholder="e.g. Google India, Infosys, Vision Datalabs"
                  value={companyName}
                  onChange={e => setCompanyName(e.target.value)}
                  required
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase text-slate-500 mb-1">
                  Location / Office Branch
                </label>
                <input
                  type="text"
                  placeholder="e.g. Seawoods, BKC, Bengaluru"
                  value={location}
                  onChange={e => setLocation(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold uppercase text-slate-500 mb-1">
                    Joining Date
                  </label>
                  <input
                    type="date"
                    value={joiningDate}
                    onChange={e => setJoiningDate(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase text-slate-500 mb-1">
                    Office End Date
                  </label>
                  <input
                    type="date"
                    value={endDate}
                    onChange={e => setEndDate(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                  <p className="text-[10px] text-slate-400 mt-0.5">Required for Experience Letter</p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold uppercase text-slate-500 mb-1">
                    Monthly Base Salary (₹)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    placeholder="e.g. 50000"
                    value={monthlySalary}
                    onChange={e => setMonthlySalary(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase text-slate-500 mb-1">
                    Paid Leaves / Mo
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.5"
                    placeholder="e.g. 1.5 or 2"
                    value={paidLeavesDays}
                    onChange={e => setPaidLeavesDays(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase text-slate-500 mb-1">
                  Per Leave Salary Cut (₹)
                </label>
                <input
                  type="number"
                  min="0"
                  step="1"
                  placeholder="e.g. 1000 (0 for standard Salary ÷ 30)"
                  value={perLeaveCut}
                  onChange={e => setPerLeaveCut(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
                <p className="text-[11px] text-slate-400 mt-1">
                  Leave 0 or empty for automatic daily deduction (Salary ÷ 30).
                </p>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase text-slate-500 mb-1">
                  Notes
                </label>
                <input
                  type="text"
                  placeholder="Designation, team, department, etc."
                  value={notes}
                  onChange={e => setNotes(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowOfficeModal(false)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingOffice}
                  className="px-5 py-2 rounded-xl text-xs font-bold bg-sky-600 hover:bg-sky-700 text-white shadow-md shadow-sky-100 flex items-center gap-1.5 disabled:opacity-50"
                >
                  {savingOffice && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>{editingOfficeId ? 'Save Changes' : 'Create Office'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================= MODAL: UPLOAD OFFICE DOCUMENT ================= */}
      {showDocModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm animate-in fade-in">
          <div className="bg-white rounded-3xl p-6 shadow-2xl max-w-md w-full border border-slate-100 space-y-4">
            <div>
              <span className="text-xs uppercase font-bold text-sky-600">Document Upload (Vercel Blob)</span>
              <h3 className="text-lg font-bold text-slate-800">Upload Office Document</h3>
              <p className="text-xs text-slate-400">
                Uploaded document will be attached to <strong>{selectedOffice?.company_name}</strong>.
              </p>
            </div>

            <form onSubmit={handleUploadDocument} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase text-slate-500 mb-1">
                  Document Title *
                </label>
                <input
                  type="text"
                  placeholder="e.g. 2024 Offer Letter, Experience Certificate"
                  value={docTitle}
                  onChange={e => setDocTitle(e.target.value)}
                  required
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase text-slate-500 mb-1">
                  Document Type *
                </label>
                <select
                  value={docType}
                  onChange={e => setDocType(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500"
                >
                  <option value="Offer Letter">Offer Letter</option>
                  <option value="Experience Letter">Experience Letter</option>
                  <option value="Relieving Letter">Relieving Letter</option>
                  <option value="Salary Slip / Increment Letter">Salary Slip / Increment Letter</option>
                  <option value="Other Office Document">Other Office Document</option>
                </select>
                {docType === 'Experience Letter' && !selectedOffice?.end_date && (
                  <p className="text-[11px] text-amber-600 mt-1 flex items-center gap-1 font-medium">
                    ⚠️ Please edit the workplace and set an Office End Date before uploading an Experience Letter.
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase text-slate-500 mb-1">
                  Select File (PDF, Image, DOC) *
                </label>
                <input
                  type="file"
                  onChange={e => setSelectedFile(e.target.files?.[0] || null)}
                  required
                  className="w-full text-xs text-slate-600 file:mr-3 file:py-2 file:px-3 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-sky-50 file:text-sky-700 hover:file:bg-sky-100 cursor-pointer"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowDocModal(false)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={uploadingDoc || (docType === 'Experience Letter' && !selectedOffice?.end_date)}
                  className="px-5 py-2 rounded-xl text-xs font-bold bg-sky-600 hover:bg-sky-700 text-white shadow-md shadow-sky-100 flex items-center gap-1.5 disabled:opacity-50"
                >
                  {uploadingDoc && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>Upload to Blob</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================= MODAL: ADD / EDIT CLIENT EARNING ================= */}
      {showEarningModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm animate-in fade-in">
          <div className="bg-white rounded-3xl p-6 shadow-2xl max-w-md w-full border border-slate-100 space-y-4">
            <div>
              <span className="text-xs uppercase font-bold text-emerald-600">Client Revenue</span>
              <h3 className="text-lg font-bold text-slate-800">
                {editingEarningId ? 'Edit Client Earning' : 'Record Client Earning'}
              </h3>
              <p className="text-xs text-slate-400">
                Client earnings will be added directly into Shrikesh&rsquo;s Available Money.
              </p>
            </div>

            <form onSubmit={handleSaveEarning} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase text-slate-500 mb-1">
                  Client Name *
                </label>
                <input
                  type="text"
                  placeholder="e.g. Acme Corp, Tech Innovators, Rahul Verma"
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
                  placeholder="e.g. Full-Stack Dashboard, API Integration, Consulting"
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
                      value={earningAmount}
                      onChange={e => setEarningAmount(e.target.value)}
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
                    value={earningMode}
                    onChange={e => setEarningMode(e.target.value as 'Online' | 'Cash')}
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
                  placeholder="e.g. Milestone 1 payout, Invoice #104"
                  value={earningNotes}
                  onChange={e => setEarningNotes(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowEarningModal(false)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingEarning}
                  className="px-5 py-2 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white shadow-md shadow-emerald-100 flex items-center gap-1.5 disabled:opacity-50"
                >
                  {savingEarning && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>{editingEarningId ? 'Update Earning' : 'Record Earning'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
