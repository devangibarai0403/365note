import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import { OfficeItem, OfficeDocument } from '@/types';
import { deleteDocumentFromBlob } from '@/lib/blob';

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  // Devangi has no office access
  if (user.role === 'devangi') {
    return NextResponse.json({ error: 'Forbidden: Office section is for Shrikesh and Admin' }, { status: 403 });
  }

  try {
    const officesRes = await query<OfficeItem>(
      `SELECT 
        id, 
        company_name, 
        location, 
        monthly_salary, 
        paid_leaves_days, 
        per_leave_cut, 
        TO_CHAR(joining_date, 'YYYY-MM-DD') as joining_date,
        TO_CHAR(end_date, 'YYYY-MM-DD') as end_date,
        is_active,
        notes, 
        created_at 
       FROM public.office 
       ORDER BY created_at ASC`
    );

    const docsRes = await query<OfficeDocument>(
      'SELECT id, office_id, document_title, document_type, file_url, file_name, file_size, created_at FROM public.office_documents ORDER BY created_at DESC'
    );

    const docsByOffice = new Map<string, OfficeDocument[]>();
    docsRes.rows.forEach(d => {
      const arr = docsByOffice.get(d.office_id) || [];
      arr.push(d);
      docsByOffice.set(d.office_id, arr);
    });

    const officesWithDocs = officesRes.rows.map(o => ({
      ...o,
      monthly_salary: Number(o.monthly_salary || 0),
      paid_leaves_days: Number(o.paid_leaves_days || 0),
      per_leave_cut: Number(o.per_leave_cut || 0),
      documents: docsByOffice.get(o.id) || [],
    }));

    return NextResponse.json({
      offices: officesWithDocs,
      office: officesWithDocs[0] || null,
    });
  } catch (error: any) {
    console.error('Fetch office error:', error);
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
    const {
      company_name,
      location,
      monthly_salary,
      paid_leaves_days,
      per_leave_cut,
      joining_date,
      end_date,
      notes,
    } = body;

    if (!company_name || !company_name.trim()) {
      return NextResponse.json({ error: 'Company name is required' }, { status: 400 });
    }

    const res = await query<OfficeItem>(
      `INSERT INTO public.office 
        (company_name, location, monthly_salary, paid_leaves_days, per_leave_cut, joining_date, end_date, notes) 
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8) 
       RETURNING 
        id, 
        company_name, 
        location, 
        monthly_salary, 
        paid_leaves_days, 
        per_leave_cut, 
        TO_CHAR(joining_date, 'YYYY-MM-DD') as joining_date,
        TO_CHAR(end_date, 'YYYY-MM-DD') as end_date,
        is_active,
        notes, 
        created_at`,
      [
        company_name.trim(),
        location ? location.trim() : null,
        Number(monthly_salary || 0),
        Number(paid_leaves_days || 0),
        Number(per_leave_cut || 0),
        joining_date || null,
        end_date || null,
        notes ? notes.trim() : null,
      ]
    );

    const created = res.rows[0];
    return NextResponse.json({
      office: {
        ...created,
        monthly_salary: Number(created.monthly_salary || 0),
        paid_leaves_days: Number(created.paid_leaves_days || 0),
        per_leave_cut: Number(created.per_leave_cut || 0),
        documents: [],
      },
    }, { status: 201 });
  } catch (error: any) {
    console.error('Create office error:', error);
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
    let {
      id,
      company_name,
      location,
      monthly_salary,
      paid_leaves_days,
      per_leave_cut,
      joining_date,
      end_date,
      notes,
      is_active,
    } = body;

    if (!id) {
      const firstOffice = await query('SELECT id FROM public.office LIMIT 1');
      if (firstOffice.rows.length === 0) {
        return NextResponse.json({ error: 'No office found to update' }, { status: 404 });
      }
      id = firstOffice.rows[0].id;
    }

    const currentOfficeRes = await query('SELECT * FROM public.office WHERE id = $1', [id]);
    if (currentOfficeRes.rows.length === 0) {
      return NextResponse.json({ error: 'Office not found' }, { status: 404 });
    }

    const current = currentOfficeRes.rows[0];

    const finalName = company_name !== undefined ? (company_name ? company_name.trim() : current.company_name) : current.company_name;
    const finalLocation = location !== undefined ? (location ? location.trim() : null) : current.location;
    const finalSalary = monthly_salary !== undefined ? Number(monthly_salary) : Number(current.monthly_salary || 0);
    const finalPaidLeaves = paid_leaves_days !== undefined ? Number(paid_leaves_days) : Number(current.paid_leaves_days || 0);
    const finalPerLeaveCut = per_leave_cut !== undefined ? Number(per_leave_cut) : Number(current.per_leave_cut || 0);
    const finalJoiningDate = joining_date !== undefined ? (joining_date || null) : current.joining_date;
    const finalEndDate = end_date !== undefined ? (end_date || null) : current.end_date;
    const finalNotes = notes !== undefined ? (notes ? notes.trim() : null) : current.notes;
    const finalIsActive = is_active !== undefined ? Boolean(is_active) : (current.is_active ?? true);

    const updated = await query<OfficeItem>(
      `UPDATE public.office 
       SET company_name = $1,
           location = $2,
           monthly_salary = $3,
           paid_leaves_days = $4,
           per_leave_cut = $5,
           joining_date = $6,
           end_date = $7,
           notes = $8,
           is_active = $9,
           updated_at = NOW()
       WHERE id = $10
       RETURNING 
        id, 
        company_name, 
        location, 
        monthly_salary, 
        paid_leaves_days, 
        per_leave_cut, 
        TO_CHAR(joining_date, 'YYYY-MM-DD') as joining_date,
        TO_CHAR(end_date, 'YYYY-MM-DD') as end_date,
        is_active,
        notes, 
        created_at`,
      [
        finalName,
        finalLocation,
        finalSalary,
        finalPaidLeaves,
        finalPerLeaveCut,
        finalJoiningDate,
        finalEndDate,
        finalNotes,
        finalIsActive,
        id,
      ]
    );

    const row = updated.rows[0];
    return NextResponse.json({
      office: {
        ...row,
        monthly_salary: Number(row.monthly_salary || 0),
        paid_leaves_days: Number(row.paid_leaves_days || 0),
        per_leave_cut: Number(row.per_leave_cut || 0),
      },
    });
  } catch (error: any) {
    console.error('Update office error:', error);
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
    return NextResponse.json({ error: 'Office ID is required' }, { status: 400 });
  }

  try {
    // Delete associated document blobs (best-effort)
    const docsRes = await query<{ file_url: string }>(
      'SELECT file_url FROM public.office_documents WHERE office_id = $1',
      [id]
    );
    for (const d of docsRes.rows) {
      if (d.file_url) {
        try {
          await deleteDocumentFromBlob(d.file_url);
        } catch (blobErr) {
          console.warn('Failed to delete office blob during office delete:', blobErr);
        }
      }
    }

    await query('DELETE FROM public.office WHERE id = $1', [id]);
    return NextResponse.json({ success: true, message: 'Office deleted successfully' });
  } catch (error: any) {
    console.error('Delete office error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
