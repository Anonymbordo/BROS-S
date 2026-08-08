import { supabase } from '@/lib/supabase/client';
import type { ParentProfile } from '@/types';

export interface SignUpResult {
  /**
   * Supabase'de e-posta doğrulaması açıksa kayıt başarılı olur ama oturum
   * açılmaz. Bu durumda arayüzün "kutunu kontrol et" demesi gerekiyor; aksi
   * halde ekran hiçbir şey olmamış gibi duruyor.
   */
  needsEmailConfirmation: boolean;
}

/** Ebeveyn kaydı. `parents` satırını veritabanı trigger'ı otomatik açar. */
export async function signUp(params: {
  email: string;
  password: string;
  fullName: string;
}): Promise<SignUpResult> {
  const { data, error } = await supabase.auth.signUp({
    email: params.email,
    password: params.password,
    options: { data: { full_name: params.fullName } },
  });
  if (error) throw error;

  return { needsEmailConfirmation: data.session === null };
}

export async function signIn(email: string, password: string): Promise<void> {
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw error;
}

export async function signOut(): Promise<void> {
  const { error } = await supabase.auth.signOut();
  if (error) throw error;
}

export async function fetchParentProfile(userId: string): Promise<ParentProfile | null> {
  const { data, error } = await supabase
    .from('parents')
    .select('id, email, full_name, created_at')
    .eq('id', userId)
    .maybeSingle();

  if (error) throw error;
  if (!data) return null;

  return {
    id: data.id,
    email: data.email,
    fullName: data.full_name,
    createdAt: data.created_at,
  };
}
