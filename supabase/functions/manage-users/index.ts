import { createClient } from 'npm:@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Client-Info, Apikey',
};

type Payload = {
  action: 'list' | 'create' | 'delete' | 'grant-admin' | 'revoke-admin';
  email?: string;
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
        const [{ data, error }, { data: adminRows, error: adminListError }] = await Promise.all([
          admin.auth.admin.listUsers(),
          admin.from('admin_users').select('email'),
        ]);
        if (error) {
          console.error('listUsers failed', error);
          return json({ error: 'Could not load the user list. Please try again.' }, 500);
        }
        if (adminListError) {
          console.error('admin_users list failed', adminListError);
          return json({ error: 'Could not load the user list. Please try again.' }, 500);
        }
        const adminEmails = new Set((adminRows ?? []).map((r) => (r.email ?? '').toLowerCase()));
        const users = (data.users ?? []).map((u) => ({
          id: u.id,
          email: u.email ?? '',
          created_at: u.created_at,
          last_sign_in_at: u.last_sign_in_at,
          isAdmin: adminEmails.has((u.email ?? '').toLowerCase()),
        }));
        users.sort((a, b) => a.email.localeCompare(b.email));
        return json({ users });
      }

      case 'create': {
        const email = (payload.email ?? '').trim().toLowerCase();
        if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
          return json({ error: 'Enter a valid email address.' }, 400);
        }
        // Created without a password: the user signs in with an email code.
        const { data, error } = await admin.auth.admin.createUser({
          email,
          email_confirm: true,
        });
        if (error) {
          console.error('createUser failed', error);
          const already = /already|registered|exists|duplicate/i.test(error.message ?? '');
          return json(
            {
              error: already
                ? 'That email address already has an account.'
                : 'Could not create that account. Please check the email address and try again.',
            },
            400
          );
        }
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
        if (error) {
          console.error('deleteUser failed', error);
          return json({ error: 'Could not remove that account. Please try again.' }, 400);
        }
        return json({ ok: true });
      }

      case 'grant-admin':
      case 'revoke-admin': {
        if (!payload.userId) {
          return json({ error: 'Missing user id.' }, 400);
        }
        // Resolve the target's email from the auth record; admins are tracked
        // by email in admin_users.
        const { data: target, error: targetError } = await admin.auth.admin.getUserById(
          payload.userId
        );
        if (targetError || !target?.user) {
          return json({ error: 'Could not find that account.' }, 404);
        }
        const targetEmail = (target.user.email ?? '').trim().toLowerCase();
        if (!targetEmail) {
          return json({ error: 'That account has no email address.' }, 400);
        }

        if (payload.action === 'grant-admin') {
          const { error } = await admin
            .from('admin_users')
            .upsert({ email: targetEmail }, { onConflict: 'email' });
          if (error) {
            console.error('grant-admin failed', error);
            return json({ error: 'Could not grant administrator access. Please try again.' }, 500);
          }
          return json({ ok: true });
        }

        // revoke-admin
        if (targetEmail === callerEmail) {
          return json({ error: 'You cannot remove your own administrator access.' }, 400);
        }
        const { count, error } = await admin
          .from('admin_users')
          .delete({ count: 'exact' })
          .eq('email', targetEmail);
        if (error) {
          console.error('revoke-admin failed', error);
          return json({ error: 'Could not remove administrator access. Please try again.' }, 500);
        }
        if ((count ?? 0) === 0) {
          return json({ error: 'That account is not an administrator.' }, 400);
        }
        return json({ ok: true });
      }

      default:
        return json({ error: 'Unknown action.' }, 400);
    }
  } catch (err) {
    console.error('manage-users failed', err);
    return json({ error: 'Something went wrong. Please try again.' }, 500);
  }
});
