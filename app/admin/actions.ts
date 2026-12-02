'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { checkPassword, clearAdminCookie, requireAdmin, setAdminCookie } from '@/lib/admin';
import { db } from '@/lib/supabase';
import { toLatinDigits } from '@/lib/bn';

const refresh = () => {
  revalidatePath('/');
  revalidatePath('/admin');
};

export async function login(_prev: string | null, fd: FormData): Promise<string | null> {
  if (!process.env.ADMIN_PASSWORD) return 'ADMIN_PASSWORD সেট করা নেই (Vercel env)।';
  if (!checkPassword(String(fd.get('password') ?? ''))) return 'পাসওয়ার্ড ভুল।';
  await setAdminCookie();
  redirect('/admin');
}

export async function logout() {
  await clearAdminCookie();
  redirect('/admin');
}

const num = (v: FormDataEntryValue | null) => {
  const n = parseInt(toLatinDigits(String(v ?? '')).replace(/[^\d]/g, ''), 10);
  return Number.isFinite(n) ? n : null;
};
const s = (v: FormDataEntryValue | null) => String(v ?? '').trim();

/** Parses lines like "Sohel(01674435353)", "Md.Rasel01832798407", "সোনিয়া 01687214249". */
function parseCollectors(text: string) {
  return text
    .split(/\r?\n/)
    .map((line) => toLatinDigits(line.trim()))
    .filter(Boolean)
    .map((line) => {
      const m = line.match(/^(.*?)[\s,:\-(]*((?:\+?88)?01[\d\s-]{9,13})\)?\s*$/);
      if (!m) return null;
      return { name: m[1].trim(), number: m[2].replace(/[^\d+]/g, '') };
    })
    .filter((c): c is { name: string; number: string } => Boolean(c && c.name && c.number));
}

export async function saveSettings(fd: FormData) {
  await requireAdmin();
  const local = s(fd.get('event_at')); // "YYYY-MM-DDTHH:mm" in Bangladesh time
  const row = {
    event_at: local ? new Date(`${local}:00+06:00`).toISOString() : undefined,
    date_text: s(fd.get('date_text')),
    time_text: s(fd.get('time_text')),
    venue_short: s(fd.get('venue_short')),
    venue_full: s(fd.get('venue_full')),
    batch_total: num(fd.get('batch_total')),
    fund_goal: num(fd.get('fund_goal')) ?? 0,
    fund_offline: num(fd.get('fund_offline')) ?? 0,
    organizers: s(fd.get('organizers')),
    contact_phone: s(fd.get('contact_phone')),
    bkash_collectors: parseCollectors(s(fd.get('bkash_collectors'))),
    updated_at: new Date().toISOString(),
  };
  const { error } = await db().from('settings').update(row).eq('id', 1);
  if (error) throw new Error(error.message);
  refresh();
}

export async function setContributionStatus(id: string, status: 'pending' | 'verified' | 'rejected') {
  await requireAdmin();
  await db().from('contributions').update({ status }).eq('id', id);
  refresh();
}

export async function deleteContribution(id: string) {
  await requireAdmin();
  await db().from('contributions').delete().eq('id', id);
  refresh();
}

export async function setPhotoApproved(id: string, approved: boolean) {
  await requireAdmin();
  await db().from('photos').update({ approved }).eq('id', id);
  refresh();
}

export async function deletePhoto(id: string) {
  await requireAdmin();
  const sb = db();
  const { data } = await sb.from('photos').select('path').eq('id', id).maybeSingle();
  if (data?.path) await sb.storage.from('photos').remove([data.path]);
  await sb.from('photos').delete().eq('id', id);
  refresh();
}

export async function setMemberHidden(id: string, hidden: boolean) {
  await requireAdmin();
  await db().from('members').update({ hidden }).eq('id', id);
  refresh();
}

export async function deleteMember(id: string) {
  await requireAdmin();
  await db().from('members').delete().eq('id', id);
  refresh();
}
