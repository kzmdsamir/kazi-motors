import 'server-only';
import { createClient } from '../supabase/server';
export async function requireAdmin() {
  const db = await createClient();
  if (!db) throw new Error('Service unavailable');
  const { data: { user }, error } = await db.auth.getUser();
  if (error || !user) throw new Error('Unauthorized');
  const { data: profile, error: profileError } = await db.from('profiles').select('role,suspended').eq('id', user.id).single();
  if (profileError || !profile || profile.suspended || !['Administrator', 'Super Administrator'].includes(profile.role)) throw new Error('Forbidden');
  return { db, user };
}
