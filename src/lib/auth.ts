import { supabase } from './supabase';

export async function getProfileRole(userId: string): Promise<'admin' | 'customer'> {
  const { data, error } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', userId)
    .single();

  if (error) throw error;
  return data.role === 'admin' ? 'admin' : 'customer';
}

export function getSafeAdminRedirect(value: string | null): string | null {
  if (
    !value
    || value.startsWith('//')
    || value.includes('\\')
    || !(value === '/admin' || value.startsWith('/admin/'))
  ) return null;
  return value;
}
