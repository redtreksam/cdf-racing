import { createClient } from 'npm:@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Client-Info, Apikey',
};

type Payload = {
  action: 'list' | 'create' | 'delete';
  email?: string;
  password?: string;
  userId?: string;
};

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const adminKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    if (!adminKey || !supabaseUrl) {
      return json({ error: 'Server is not configured.' }, 500);
    }

    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return json({ error: 'Missing authorization header.' }, 401);
    }

    const admin = createClient(supabaseUrl, adminKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    // Verify the caller is a signed-in administrator.
    const token = authHeader.replace('Bearer ', '');
    const { data: userData, error: userError } = await admin.auth.getUser(token);
    if (userError || !userData?.user) {
      return json({ error: 'Not signed in.' }, 401);
    }

    const callerEmail = (userData.user.email ?? '').toLowerCase();
    const { data: adminRow, error: adminError } = await admin
      .from('admin_users')
      .select('id')
      .eq('email', callerEmail)
      .maybeSingle();
    if (adminError || !adminRow) {
      return json({ error: 'Administrator access required.' }, 403);
    }

    const payload = (await req.json().catch(() => null)) as Payload | null;
    if (!payload?.action) {
      return json({ error: 'Missing action.' }, 400);
    }

    switch (payload.action) {
      case 'list': {
        const { data, error } = await admin.auth.admin.listUsers();
        if (error) return json({ error: error.message }, 500);
        const users = (data.users ?? []).map((u) => ({
          id: u.id,
          email: u.email ?? '',
          created_at: u.created_at,
          last_sign_in_at: u.last_sign_in_at,
        }));
        users.sort((a, b) => a.email.localeCompare(b.email));
        return json({ users });
      }

      case 'create': {
        const email = (payload.email ?? '').trim().toLowerCase();
        const password = payload.password ?? '';
        if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
          return json({ error: 'Enter a valid email address.' }, 400);
        }
        if (password.length < 6) {
          return json({ error: 'Password must be at least 6 characters.' }, 400);
        }
        const { data, error } = await admin.auth.admin.createUser({
          email,
          password,
          email_confirm: true,
        });
        if (error) return json({ error: error.message }, 400);
        return json({ user: { id: data.user?.id, email: data.user?.email } });
      }

      case 'delete': {
        if (!payload.userId) {
          return json({ error: 'Missing user id.' }, 400);
        }
        if (payload.userId === userData.user.id) {
          return json({ error: 'You cannot remove your own account.' }, 400);
        }
        const { error } = await admin.auth.admin.deleteUser(payload.userId);
        if (error) return json({ error: error.message }, 400);
        return json({ ok: true });
      }

      default:
        return json({ error: 'Unknown action.' }, 400);
    }
  } catch (err) {
    return json({ error: err instanceof Error ? err.message : 'Unexpected error.' }, 500);
  }
});
