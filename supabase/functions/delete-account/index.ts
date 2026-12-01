// Supabase Edge Function: deletes the signed-in user's account.
// Deploy: supabase functions deploy delete-account
// The App Store requires apps with sign-up to offer account deletion inside the app.
import { createClient } from 'npm:@supabase/supabase-js@2';

Deno.serve(async (req) => {
  const jwt = req.headers.get('Authorization')?.replace('Bearer ', '');
  if (!jwt) return new Response('Not signed in', { status: 401 });
  const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
  const { data, error } = await admin.auth.getUser(jwt);
  if (error || !data.user) return new Response('Not signed in', { status: 401 });
  const { error: e2 } = await admin.auth.admin.deleteUser(data.user.id);
  if (e2) return new Response(e2.message, { status: 500 });
  return new Response(JSON.stringify({ deleted: true }), { headers: { 'Content-Type': 'application/json' } });
});
