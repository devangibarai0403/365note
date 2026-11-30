import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import { uploadDocumentToBlob, deleteDocumentFromBlob } from '@/lib/blob';

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user || (user.role !== 'admin' && user.role !== 'shrikesh')) {
    return NextResponse.json({ error: 'Forbidden: Admin or Shrikesh access required' }, { status: 403 });
  }

  try {
    const formData = await req.formData();
    const file = formData.get('file') as File | null;
    const officeId = formData.get('office_id') as string | null;
    const documentTitle = formData.get('document_title') as string | null;
    const documentType = (formData.get('document_type') as string) || 'Offer Letter';

    if (!file || !officeId || !documentTitle) {
      return NextResponse.json(
        { error: 'File, office ID, and document title are required' },
        { status: 400 }
      );
    }

    // Verify office exists
    const officeCheck = await query<{ id: string; end_date: string | null }>(
      'SELECT id, TO_CHAR(end_date, \'YYYY-MM-DD\') as end_date FROM public.office WHERE id = $1',
      [officeId]
    );

    if (officeCheck.rows.length === 0) {
      return NextResponse.json({ error: 'Office not found' }, { status: 404 });
    }

    // When document_type is 'Experience Letter', require office end_date
    if (documentType.toLowerCase().includes('experience') && !officeCheck.rows[0].end_date) {
      return NextResponse.json(
        { error: 'Office end date must be set before uploading an Experience Letter' },
        { status: 400 }
      );
    }

    // Upload to Vercel Blob in 'office-docs' folder
    const blobResult = await uploadDocumentToBlob(file, 'office-docs');

    // Save metadata in database
    const insertRes = await query(
      `INSERT INTO public.office_documents 
        (office_id, document_title, document_type, file_url, file_name, file_size)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [
        officeId,
        documentTitle.trim(),
        documentType.trim(),
        blobResult.url,
        file.name,
        file.size,
      ]
    );

    return NextResponse.json({
      success: true,
      document: insertRes.rows[0],
      message: 'Office document uploaded successfully',
    }, { status: 201 });
  } catch (error: any) {
    console.error('Office document upload error:', error);
    return NextResponse.json({ error: error.message || 'Failed to upload document' }, { status: 500 });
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
    return NextResponse.json({ error: 'Document ID is required' }, { status: 400 });
  }

  try {
    const docRes = await query<{ file_url: string }>(
      'SELECT file_url FROM public.office_documents WHERE id = $1',
      [id]
    );

    if (docRes.rows.length > 0) {
      await deleteDocumentFromBlob(docRes.rows[0].file_url);
    }

    await query('DELETE FROM public.office_documents WHERE id = $1', [id]);
    return NextResponse.json({ success: true, message: 'Document deleted successfully' });
  } catch (error: any) {
    console.error('Delete office document error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
