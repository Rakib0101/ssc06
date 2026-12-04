import 'server-only';
import { db, publicPhotoUrl } from './supabase';
import { DEFAULT_SETTINGS, FundSummary, PublicMember, PublicPhoto, Settings } from './types';

export async function getSettings(): Promise<Settings> {
  const { data, error } = await db().from('settings').select('*').eq('id', 1).maybeSingle();
  if (error) console.error('settings', error.message);
  return { ...DEFAULT_SETTINGS, ...(data ?? {}) };
}

export async function getMembers(): Promise<PublicMember[]> {
  const { data, error } = await db()
    .from('members')
    .select('id,name,nick,grp,phone,city,work,coming,show_phone')
    .eq('hidden', false)
    .order('created_at', { ascending: true });
  if (error) {
    console.error('members', error.message);
    return [];
  }
  return data.map(({ show_phone, ...m }) => ({ ...m, phone: show_phone ? m.phone : null }));
}

export async function getFund(settings: Settings): Promise<FundSummary> {
  const { data, error } = await db().from('contributions').select('amount').eq('status', 'verified');
  if (error) console.error('contributions', error.message);
  const rows = data ?? [];
  return {
    raised: rows.reduce((s, r) => s + r.amount, 0) + (settings.fund_offline || 0),
    contributors: rows.length,
  };
}

export async function getPhotos(): Promise<PublicPhoto[]> {
  const { data, error } = await db()
    .from('photos')
    .select('id,path,caption')
    .eq('approved', true)
    .order('created_at', { ascending: false })
    .limit(300);
  if (error) {
    console.error('photos', error.message);
    return [];
  }
  return data.map((p) => ({ id: p.id, url: publicPhotoUrl(p.path), caption: p.caption }));
}
