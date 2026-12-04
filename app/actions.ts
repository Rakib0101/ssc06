'use server';

import { revalidatePath } from 'next/cache';
import { randomUUID } from 'node:crypto';
import { db } from '@/lib/supabase';
import { toLatinDigits } from '@/lib/bn';
import type { Group, Wallet } from '@/lib/types';

export type ActionResult<T = undefined> = { ok: true; data?: T; message: string } | { ok: false; message: string };

const GROUPS: Group[] = ['science', 'commerce', 'arts'];
const WALLETS: Wallet[] = ['bkash', 'cash'];

const str = (v: FormDataEntryValue | null, max: number) => String(v ?? '').trim().slice(0, max);
const opt = (v: FormDataEntryValue | null, max: number) => str(v, max) || null;
const count = (v: FormDataEntryValue | null) => Math.min(20, Math.max(0, parseInt(String(v ?? '0'), 10) || 0));
const normPhone =(v: string) => toLatinDigits(v).replace(/[^\d+]/g, '');

/** RSVP / directory entry. Only name is required. Updates need the edit token saved in the member's browser. */
export async function saveMember(
  _prev: ActionResult<{ id: string; token: string }> | null,
  fd: FormData
): Promise<ActionResult<{ id: string; token: string }>> {
  if (str(fd.get('website'), 100)) return { ok: true, message: 'ধন্যবাদ!' }; // honeypot

  const name = str(fd.get('name'), 80);
  const phone = normPhone(str(fd.get('phone'), 25)) || null;
  const grpRaw = str(fd.get('grp'), 20) as Group;
  const grp = GROUPS.includes(grpRaw) ? grpRaw : null;
  if (!name) return { ok: false, message: 'নামটা তো লিখতে হবে!' };
  if (phone && phone.replace(/\D/g, '').length < 7) return { ok: false, message: 'সঠিক ফোন নাম্বার দাও, অথবা ঘরটা খালি রাখো।' };

  const row = {
    name,
    phone,
    grp,
    nick: opt(fd.get('nick'), 40),
    roll: opt(fd.get('roll'), 20),
    city: opt(fd.get('city'), 60),
    work: opt(fd.get('work'), 60),
    coming: fd.get('coming') !== 'no',
    show_phone: fd.get('show_phone') === 'on',
    updated_at: new Date().toISOString(),
  };

  const id = str(fd.get('id'), 40);
  const token = str(fd.get('token'), 40);
  const sb = db();

  if (id && token) {
    const { data, error } = await sb.from('members').update(row).eq('id', id).eq('edit_token', token).select('id').maybeSingle();
    if (error) {
      if (error.code === '23505') return { ok: false, message: 'এই নাম্বার দিয়ে অন্য কেউ আগেই নাম তুলেছে।' };
      return { ok: false, message: 'সেভ করা গেলো না, আবার চেষ্টা করো।' };
    }
    if (data) {
      revalidatePath('/');
      return { ok: true, data: { id, token }, message: 'তথ্য আপডেট হয়েছে!' };
    }
    // stale token → fall through to insert
  }

  const { data, error } = await sb.from('members').insert(row).select('id,edit_token').single();
  if (error) {
    if (error.code === '23505')
      return { ok: false, message: 'এই নাম্বার দিয়ে আগেই নাম তোলা হয়েছে। বদলাতে চাইলে আয়োজকদের জানাও।' };
    console.error('saveMember', error);
    return { ok: false, message: 'সেভ করা গেলো না, আবার চেষ্টা করো।' };
  }
  revalidatePath('/');
  return {
    ok: true,
    data: { id: data.id, token: data.edit_token },
    message: row.coming ? 'উপস্থিত! হাজিরা খাতায় তোমার নাম উঠে গেছে।' : 'তথ্য সেভ হয়েছে। আসতে পারলে জানিও!',
  };
}

/** Loads a member's own record for editing (requires their edit token). */
export async function loadMyMember(id: string, token: string) {
  const { data } = await db()
    .from('members')
    .select('id,name,nick,grp,roll,phone,city,work,coming,show_phone')
    .eq('id', id)
    .eq('edit_token', token)
    .maybeSingle();
  return data;
}

export async function submitContribution(_prev: ActionResult | null, fd: FormData): Promise<ActionResult> {
  if (str(fd.get('website'), 100)) return { ok: true, message: 'ধন্যবাদ!' };
  const name = str(fd.get('name'), 80);
  const wallet = str(fd.get('wallet'), 10) as Wallet;
  const amount = parseInt(toLatinDigits(str(fd.get('amount'), 12)).replace(/[^\d]/g, ''), 10);
  if (!name) return { ok: false, message: 'নামটা লিখো।' };
  if (!WALLETS.includes(wallet)) return { ok: false, message: 'কোন মাধ্যমে পাঠিয়েছো?' };
  if (!amount || amount <= 0 || amount > 1000000) return { ok: false, message: 'টাকার পরিমাণ ঠিক করে লিখো।' };

  const { error } = await db().from('contributions').insert({
    name,
    wallet,
    amount,
    roll: opt(fd.get('roll'), 20),
    trx_id: opt(fd.get('trx_id'), 60),
    collector: opt(fd.get('collector'), 80),
    guests: count(fd.get('guests')),
    kids_over5: count(fd.get('kids_over5')),
    kids_under5: count(fd.get('kids_under5')),
  });
  if (error) {
    console.error('submitContribution', error);
    return { ok: false, message: 'সেভ করা গেলো না, আবার চেষ্টা করো।' };
  }
  return { ok: true, message: 'ধন্যবাদ! ক্যাশিয়ার মিলিয়ে দেখার পর হিসাবে যোগ হবে।' };
}

const IMG_EXT: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
  'image/heic': 'heic',
  'image/heif': 'heif',
};

/** Step 1 of photo upload: get a one-time signed URL so the browser uploads straight to Supabase Storage. */
export async function createPhotoUpload(contentType: string, size: number): Promise<ActionResult<{ path: string; token: string }>> {
  const ext = IMG_EXT[contentType];
  if (!ext) return { ok: false, message: 'শুধু ছবি (JPG/PNG/WEBP) পাঠানো যাবে।' };
  if (size > 10 * 1024 * 1024) return { ok: false, message: 'ছবি ১০MB এর কম হতে হবে।' };
  const path = `uploads/${new Date().toISOString().slice(0, 10)}/${randomUUID()}.${ext}`;
  const { data, error } = await db().storage.from('photos').createSignedUploadUrl(path);
  if (error || !data) {
    console.error('createPhotoUpload', error);
    return { ok: false, message: 'আপলোড শুরু করা গেলো না।' };
  }
  return { ok: true, data: { path: data.path, token: data.token }, message: '' };
}

/** Step 2: record the uploaded photo. It goes straight into the album; organizers can delete it from /admin. */
export async function recordPhoto(path: string, caption: string, uploader: string): Promise<ActionResult> {
  if (!/^uploads\/\d{4}-\d{2}-\d{2}\/[0-9a-f-]{36}\.[a-z]+$/.test(path)) return { ok: false, message: 'ভুল ফাইল।' };
  const { error } = await db()
    .from('photos')
    .insert({ path, approved: true, caption: caption.trim().slice(0, 80) || null, uploader: uploader.trim().slice(0, 80) || null });
  if (error) {
    console.error('recordPhoto', error);
    return { ok: false, message: 'সেভ করা গেলো না।' };
  }
  revalidatePath('/');
  return { ok: true, message: 'ছবি অ্যালবামে উঠে গেছে! নিচে স্মৃতির অ্যালবামে দেখো।' };
}
