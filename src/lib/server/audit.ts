import 'server-only';
import type { SupabaseClient } from '@supabase/supabase-js';
/** Writes use audited RPCs: never report success after a separate audit insert. */
export async function auditedImageWrite(db: SupabaseClient, input: {
  kind: 'vehicle' | 'showroom'; target: string; path: string; alt: string;
}) {
  const { error } = await db.rpc('admin_attach_image', {
    p_kind: input.kind, p_target: input.target, p_path: input.path, p_alt: input.alt,
  });
  if (error) throw new Error('Image record was not saved');
}
