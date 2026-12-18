// Supabase Edge Function: bulk-create-students
// Creates student accounts server-side using SUPABASE_SERVICE_ROLE_KEY.
// Access restricted strictly to Admin roles ('admin', 'super_admin', 'master_admin').
// Never overwrites existing auth.users or public.profiles records.

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.4';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const ALLOWED_ADMIN_ROLES = new Set(['admin', 'super_admin', 'master_admin']);
const MAX_BATCH_SIZE = 500;

interface IncomingStudentRow {
  rowNumber?: number;
  fullName?: string;
  email?: string;
  phone?: string;
  collegeName?: string;
  department?: string;
  yearOfStudy?: string;
}

interface BulkCreateRequestBody {
  action?: 'check_existing' | 'create';
  emails?: string[];
  students?: IncomingStudentRow[];
}

function jsonResponse(body: Record<string, unknown>, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

function cleanText(val: unknown, maxLen: number): string {
  return typeof val === 'string'
    ? val.replace(/[\u0000-\u001F\u007F]/g, '').trim().slice(0, maxLen)
    : '';
}

async function collectExistingEmailSet(
  serviceClient: ReturnType<typeof createClient>,
  candidateEmails: string[]
): Promise<Set<string>> {
  const existing = new Set<string>();
  const targetSet = new Set(candidateEmails.map((e) => e.trim().toLowerCase()).filter(Boolean));
  if (targetSet.size === 0) return existing;

  // 1. Check public.profiles
  const { data: profileRows, error: profileErr } = await serviceClient
    .from('profiles')
    .select('email');

  if (!profileErr && Array.isArray(profileRows)) {
    for (const row of profileRows) {
      const email = typeof row?.email === 'string' ? row.email.trim().toLowerCase() : '';
      if (email && targetSet.has(email)) {
        existing.add(email);
      }
    }
  }

  // 2. Check auth.users across pages so accounts without profiles rows are never overwritten either
  let page = 1;
  const perPage = 1000;
  while (page <= 20) {
    const { data, error } = await serviceClient.auth.admin.listUsers({ page, perPage });
    if (error || !data?.users || data.users.length === 0) break;
    for (const u of data.users) {
      const email = typeof u.email === 'string' ? u.email.trim().toLowerCase() : '';
      if (email && targetSet.has(email)) {
        existing.add(email);
      }
    }
    if (data.users.length < perPage) break;
    page++;
  }

  return existing;
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { status: 200, headers: corsHeaders });
  }

  if (req.method !== 'POST') {
    return jsonResponse({ success: false, error: 'Method not allowed' }, 405);
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? '';
  const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY') ?? '';
  const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';

  if (!supabaseUrl || !supabaseAnonKey || !supabaseServiceKey) {
    return jsonResponse(
      { success: false, error: 'Supabase runtime environment variables are not configured' },
      500
    );
  }

  const authHeader = req.headers.get('Authorization');
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return jsonResponse({ success: false, error: 'Missing Authorization header' }, 401);
  }

  // 1. Verify caller identity using JWT
  const userClient = createClient(supabaseUrl, supabaseAnonKey, {
    global: { headers: { Authorization: authHeader } },
  });
  const {
    data: { user },
    error: authError,
  } = await userClient.auth.getUser();

  if (authError || !user) {
    return jsonResponse({ success: false, error: 'Invalid or expired authentication token' }, 401);
  }

  // 2. Enforce Admin role using service-role DB lookup (never trust client claims)
  const serviceClient = createClient(supabaseUrl, supabaseServiceKey);
  const { data: callerProfile, error: profileErr } = await serviceClient
    .from('profiles')
    .select('id, role')
    .eq('id', user.id)
    .maybeSingle();

  if (profileErr || !callerProfile) {
    return jsonResponse({ success: false, error: 'Caller profile not found' }, 403);
  }

  if (!ALLOWED_ADMIN_ROLES.has(String(callerProfile.role))) {
    return jsonResponse(
      {
        success: false,
        error: 'Forbidden: Only Admin users can bulk-add student accounts.',
      },
      403
    );
  }

  let body: BulkCreateRequestBody;
  try {
    body = (await req.json()) as BulkCreateRequestBody;
  } catch {
    return jsonResponse({ success: false, error: 'Invalid JSON request body' }, 400);
  }

  const action = body.action || 'create';

  // Action A: Pre-check existing emails for UI preview
  if (action === 'check_existing') {
    const rawEmails = Array.isArray(body.emails) ? body.emails : [];
    const normalized = Array.from(
      new Set(
        rawEmails
          .slice(0, MAX_BATCH_SIZE)
          .map((e) => cleanText(e, 254).toLowerCase())
          .filter(Boolean)
      )
    );
    const existingSet = await collectExistingEmailSet(serviceClient, normalized);
    return jsonResponse({
      success: true,
      existingEmails: Array.from(existingSet),
    });
  }

  // Action B: Create verified new student accounts (never overwrite existing)
  if (!Array.isArray(body.students) || body.students.length === 0) {
    return jsonResponse({ success: false, error: 'No student rows supplied.' }, 400);
  }

  if (body.students.length > MAX_BATCH_SIZE) {
    return jsonResponse(
      { success: false, error: `Batch exceeds maximum of ${MAX_BATCH_SIZE} rows.` },
      400
    );
  }

  const candidateEmails = body.students
    .map((s) => cleanText(s.email, 254).toLowerCase())
    .filter(Boolean);
  const existingSet = await collectExistingEmailSet(serviceClient, candidateEmails);
  const seenInBatch = new Set<string>();

  const added: Array<{
    rowNumber: number;
    fullName: string;
    email: string;
    phone?: string;
    collegeName?: string;
    department?: string;
    yearOfStudy?: string;
    status: 'added';
    userId: string;
  }> = [];

  const failed: Array<{
    rowNumber: number;
    fullName: string;
    email: string;
    phone?: string;
    collegeName?: string;
    department?: string;
    yearOfStudy?: string;
    status: 'failed';
    reason: string;
  }> = [];

  for (let i = 0; i < body.students.length; i++) {
    const item = body.students[i];
    const rowNumber = typeof item.rowNumber === 'number' ? item.rowNumber : i + 1;
    const fullName = cleanText(item.fullName, 160);
    const rawEmail = cleanText(item.email, 254);
    const email = rawEmail.toLowerCase();
    const phone = cleanText(item.phone, 40);
    const collegeName = cleanText(item.collegeName, 200);
    const department = cleanText(item.department, 120);
    const yearOfStudy = cleanText(item.yearOfStudy, 40);

    const baseRow = {
      rowNumber,
      fullName,
      email: rawEmail,
      ...(phone ? { phone } : {}),
      ...(collegeName ? { collegeName } : {}),
      ...(department ? { department } : {}),
      ...(yearOfStudy ? { yearOfStudy } : {}),
    };

    if (!fullName || !rawEmail) {
      failed.push({
        ...baseRow,
        status: 'failed',
        reason: !fullName && !rawEmail
          ? 'Missing Full Name and Email'
          : !fullName
            ? 'Missing Full Name'
            : 'Missing Email',
      });
      continue;
    }

    if (!EMAIL_REGEX.test(email)) {
      failed.push({
        ...baseRow,
        status: 'failed',
        reason: `Invalid email format ("${rawEmail}")`,
      });
      continue;
    }

    if (seenInBatch.has(email)) {
      failed.push({
        ...baseRow,
        status: 'failed',
        reason: 'Duplicate email within request batch',
      });
      continue;
    }
    seenInBatch.add(email);

    if (existingSet.has(email)) {
      failed.push({
        ...baseRow,
        status: 'failed',
        reason: 'Account already exists (never overwritten)',
      });
      continue;
    }

    try {
      const { data: created, error: createErr } = await serviceClient.auth.admin.createUser({
        email,
        email_confirm: true,
        user_metadata: {
          full_name: fullName,
          role: 'student',
          ...(phone ? { phone } : {}),
          ...(collegeName ? { college_name: collegeName } : {}),
          ...(department ? { department } : {}),
          ...(yearOfStudy ? { year_of_study: yearOfStudy } : {}),
        },
      });

      if (createErr || !created?.user) {
        const errMsg = createErr?.message || 'Failed to create user account';
        const isDuplicate =
          errMsg.toLowerCase().includes('already') ||
          errMsg.toLowerCase().includes('registered') ||
          errMsg.toLowerCase().includes('exists');
        failed.push({
          ...baseRow,
          status: 'failed',
          reason: isDuplicate ? 'Account already exists (never overwritten)' : errMsg,
        });
        continue;
      }

      // Ensure profile exists with role='student' WITHOUT overwriting existing records
      await serviceClient
        .from('profiles')
        .upsert(
          {
            id: created.user.id,
            email,
            full_name: fullName,
            role: 'student',
            phone: phone || null,
            college_name: collegeName || null,
            department: department || null,
            year_of_study: yearOfStudy || null,
          },
          { onConflict: 'id', ignoreDuplicates: true }
        );

      existingSet.add(email);
      added.push({
        ...baseRow,
        status: 'added',
        userId: created.user.id,
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Unexpected server error';
      failed.push({
        ...baseRow,
        status: 'failed',
        reason: msg,
      });
    }
  }

  return jsonResponse({
    success: true,
    total: body.students.length,
    addedCount: added.length,
    failedCount: failed.length,
    added,
    failed,
  });
});
