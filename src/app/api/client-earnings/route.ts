import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import { getMonthDateRange } from '@/lib/time-utils';
import { ClientEarning } from '@/types';

export async function GET(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  // Shrikesh and Admin have access
  if (user.role !== 'admin' && user.role !== 'shrikesh') {
    return NextResponse.json({ error: 'Forbidden: Client Earnings is for Shrikesh and Admin' }, { status: 403 });
  }

  const { searchParams } = new URL(req.url);
  const month = searchParams.get('month'); // YYYY-MM
  const search = searchParams.get('search');
  const paymentMode = searchParams.get('payment_mode'); // 'Online' | 'Cash' | 'all'

  try {
    let sql = `
      SELECT 
        id, 
        user_id, 
        client_name, 
        project_name, 
        amount, 
        payment_mode, 
        TO_CHAR(earning_date, 'YYYY-MM-DD') as earning_date, 
        notes, 
        created_by, 
        created_at, 
        updated_at
      FROM public.client_earnings
      WHERE 1=1
    `;
    const params: any[] = [];

    if (month && month !== 'all') {
      const { startDate, endDate } = getMonthDateRange(month);
      params.push(startDate);
      params.push(endDate);
      sql += ` AND earning_date >= $${params.length - 1} AND earning_date <= $${params.length}`;
    }

    if (paymentMode && paymentMode !== 'all') {
      params.push(paymentMode);
      sql += ` AND LOWER(payment_mode) = LOWER($${params.length})`;
    }

    if (search && search.trim()) {
      params.push(`%${search.trim()}%`);
      sql += ` AND (client_name ILIKE $${params.length} OR project_name ILIKE $${params.length} OR notes ILIKE $${params.length})`;
    }

    sql += ' ORDER BY earning_date DESC, created_at DESC';

    const res = await query<ClientEarning>(sql, params);

    // Calculate overall stats
    const statsRes = await query<{
      total_earnings: string;
      online_earnings: string;
      cash_earnings: string;
      count: string;
    }>(
      `SELECT
        COALESCE(SUM(amount), 0)::text as total_earnings,
        COALESCE(SUM(CASE WHEN LOWER(payment_mode) = 'online' THEN amount ELSE 0 END), 0)::text as online_earnings,
        COALESCE(SUM(CASE WHEN LOWER(payment_mode) = 'cash' THEN amount ELSE 0 END), 0)::text as cash_earnings,
        COUNT(*)::text as count
       FROM public.client_earnings`
    );

    const statsRow = statsRes.rows[0];

    const formattedEarnings = res.rows.map(r => ({
      ...r,
      amount: Number(r.amount || 0),
      payment_mode: (r.payment_mode ? r.payment_mode.charAt(0).toUpperCase() + r.payment_mode.slice(1).toLowerCase() : 'Online') as 'Online' | 'Cash',
    }));

    return NextResponse.json({
      earnings: formattedEarnings,
      stats: {
        total_earnings: Number(statsRow?.total_earnings || 0),
        online_earnings: Number(statsRow?.online_earnings || 0),
        cash_earnings: Number(statsRow?.cash_earnings || 0),
        count: Number(statsRow?.count || 0),
      },
    });
  } catch (error: any) {
    console.error('Fetch client earnings error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user || (user.role !== 'admin' && user.role !== 'shrikesh')) {
    return NextResponse.json({ error: 'Forbidden: Admin or Shrikesh access required' }, { status: 403 });
  }

  try {
    const body = await req.json();
    const { client_name, project_name, amount, payment_mode, earning_date, notes } = body;

    if (!client_name || !client_name.trim()) {
      return NextResponse.json({ error: 'Client name is required' }, { status: 400 });
    }

    if (!project_name || !project_name.trim()) {
      return NextResponse.json({ error: 'Project name is required' }, { status: 400 });
    }

    const numAmount = Number(amount);
    if (isNaN(numAmount) || numAmount <= 0) {
      return NextResponse.json({ error: 'Amount must be a positive number' }, { status: 400 });
    }

    const mode = (payment_mode && payment_mode.toLowerCase() === 'cash') ? 'Cash' : 'Online';
    const dateVal = earning_date || new Date().toISOString().split('T')[0];

    const insertRes = await query<ClientEarning>(
      `INSERT INTO public.client_earnings 
        (user_id, client_name, project_name, amount, payment_mode, earning_date, notes, created_by, created_at, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, NOW(), NOW())
       RETURNING 
        id, 
        user_id, 
        client_name, 
        project_name, 
        amount, 
        payment_mode, 
        TO_CHAR(earning_date, 'YYYY-MM-DD') as earning_date, 
        notes, 
        created_by, 
        created_at, 
        updated_at`,
      [
        'shrikesh',
        client_name.trim(),
        project_name.trim(),
        numAmount,
        mode,
        dateVal,
        notes ? notes.trim() : null,
        user.username || 'shrikesh',
      ]
    );

    const created = insertRes.rows[0];
    return NextResponse.json({
      success: true,
      earning: {
        ...created,
        amount: Number(created.amount || 0),
        payment_mode: mode as 'Online' | 'Cash',
      },
      message: 'Client earning recorded and reflected in Shrikesh balance',
    }, { status: 201 });
  } catch (error: any) {
    console.error('Create client earning error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function PUT(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user || (user.role !== 'admin' && user.role !== 'shrikesh')) {
    return NextResponse.json({ error: 'Forbidden: Admin or Shrikesh access required' }, { status: 403 });
  }

  try {
    const body = await req.json();
    const { id, client_name, project_name, amount, payment_mode, earning_date, notes } = body;

    if (!id) {
      return NextResponse.json({ error: 'Client earning ID is required' }, { status: 400 });
    }

    const currentRes = await query('SELECT * FROM public.client_earnings WHERE id = $1', [id]);
    if (currentRes.rows.length === 0) {
      return NextResponse.json({ error: 'Client earning record not found' }, { status: 404 });
    }

    const current = currentRes.rows[0];

    const finalClient = client_name !== undefined ? (client_name ? client_name.trim() : current.client_name) : current.client_name;
    const finalProject = project_name !== undefined ? (project_name ? project_name.trim() : current.project_name) : current.project_name;
    const finalAmount = amount !== undefined ? Number(amount) : Number(current.amount || 0);
    const finalMode = payment_mode !== undefined ? ((payment_mode.toLowerCase() === 'cash') ? 'Cash' : 'Online') : current.payment_mode;
    const finalDate = earning_date !== undefined ? earning_date : current.earning_date;
    const finalNotes = notes !== undefined ? (notes ? notes.trim() : null) : current.notes;

    const updateRes = await query<ClientEarning>(
      `UPDATE public.client_earnings 
       SET client_name = $1,
           project_name = $2,
           amount = $3,
           payment_mode = $4,
           earning_date = $5,
           notes = $6,
           updated_at = NOW()
       WHERE id = $7
       RETURNING 
        id, 
        user_id, 
        client_name, 
        project_name, 
        amount, 
        payment_mode, 
        TO_CHAR(earning_date, 'YYYY-MM-DD') as earning_date, 
        notes, 
        created_by, 
        created_at, 
        updated_at`,
      [
        finalClient,
        finalProject,
        finalAmount,
        finalMode,
        finalDate,
        finalNotes,
        id,
      ]
    );

    const updated = updateRes.rows[0];
    return NextResponse.json({
      success: true,
      earning: {
        ...updated,
        amount: Number(updated.amount || 0),
        payment_mode: (updated.payment_mode ? updated.payment_mode.charAt(0).toUpperCase() + updated.payment_mode.slice(1).toLowerCase() : 'Online') as 'Online' | 'Cash',
      },
      message: 'Client earning updated',
    });
  } catch (error: any) {
    console.error('Update client earning error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user || (user.role !== 'admin' && user.role !== 'shrikesh')) {
    return NextResponse.json({ error: 'Forbidden: Admin or Shrikesh access required' }, { status: 403 });
  }

  const { searchParams } = new URL(req.url);
  const id = searchParams.get('id');

  if (!id) {
    return NextResponse.json({ error: 'Client earning ID is required' }, { status: 400 });
  }

  try {
    await query('DELETE FROM public.client_earnings WHERE id = $1', [id]);
    return NextResponse.json({ success: true, message: 'Client earning deleted successfully' });
  } catch (error: any) {
    console.error('Delete client earning error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
