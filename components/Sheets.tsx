'use client';

import { useActionState, useEffect, useRef, useState } from 'react';
import { createClient } from '@supabase/supabase-js';
import { createPhotoUpload, loadMyMember, recordPhoto, saveMember, submitContribution, type ActionResult } from '@/app/actions';
import { FEES, FORM_WALLETS, GROUP_LABEL, WALLET_LABEL, type Collector, type Group } from '@/lib/types';
import { bn, bnMoney } from '@/lib/bn';

function Counter({ label, sub, value, onChange, name }: { label: string; sub: string; value: number; onChange: (n: number) => void; name: string }) {
  const btn: React.CSSProperties = { width: 36, height: 36, borderRadius: 999, border: '2px solid #1B2A4A', background: '#fff', fontSize: 18, fontWeight: 700, cursor: 'pointer', color: '#1B2A4A' };
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4, padding: '8px 4px', background: '#fff', border: '2px solid #1B2A4A', borderRadius: 12, textAlign: 'center' }}>
      <div style={{ fontSize: 13, fontWeight: 600, lineHeight: 1.2 }}>{label}</div>
      <div className="muted3" style={{ fontSize: 12 }}>{sub}</div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
        <button type="button" style={btn} aria-label={`${label} কমাও`} onClick={() => onChange(Math.max(0, value - 1))}>−</button>
        <span className="baloo" aria-live="polite" style={{ minWidth: 18, fontWeight: 800, fontSize: 18 }}>{bn(value)}</span>
        <button type="button" style={btn} aria-label={`${label} বাড়াও`} onClick={() => onChange(Math.min(20, value + 1))}>+</button>
      </div>
      <input type="hidden" name={name} value={value} />
    </div>
  );
}

const LS_KEY = 'ssc06.me';

type Saved = { id: string; token: string };
export type MyMember = ReturnType<typeof useMyMember>;

/** Remembers (in this browser) which directory entry belongs to the visitor, so they can edit it later. */
export function useMyMember() {
  const [saved, setSavedState] = useState<Saved | null>(null);
  useEffect(() => {
    try {
      const raw = localStorage.getItem(LS_KEY);
      if (raw) setSavedState(JSON.parse(raw));
    } catch {
      /* storage unavailable */
    }
  }, []);
  const setSaved = (s: Saved | null) => {
    setSavedState(s);
    try {
      if (s) localStorage.setItem(LS_KEY, JSON.stringify(s));
      else localStorage.removeItem(LS_KEY);
    } catch {
      /* ignore */
    }
  };
  return { saved, setSaved };
}

function Sheet({ title, kicker, onClose, children }: { title: string; kicker: string; onClose: () => void; children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  // Keep the latest onClose in a ref so the mount effect below runs exactly once.
  // (The page re-renders every second for the countdown; re-running this effect used to
  // steal focus from the text field being typed in and close the phone keyboard.)
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onCloseRef.current();
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    // Focus the dialog itself (not an input) so screen readers land in it without popping the keyboard.
    ref.current?.focus({ preventScroll: true });
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, []);
  return (
    <div className="sheet-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="sheet" role="dialog" aria-modal="true" aria-label={title} ref={ref} tabIndex={-1} style={{ outline: 'none' }}>
        <div className="sheet-head">
          <div>
            <div className="kicker" style={{ fontSize: 18 }}>{kicker}</div>
            <h2 className="h2" style={{ fontSize: 24 }}>{title}</h2>
          </div>
          <button className="sheet-close" onClick={onClose} aria-label="বন্ধ করো">×</button>
        </div>
        {children}
      </div>
    </div>
  );
}

function Msg({ state }: { state: ActionResult<unknown> | null }) {
  if (!state || !state.message) return null;
  return (
    <div role="status" className={`msg ${state.ok ? 'msg-ok' : 'msg-err'}`}>
      {state.message}
    </div>
  );
}

const Honeypot = () => (
  <label className="hp" aria-hidden="true">
    Website <input name="website" tabIndex={-1} autoComplete="off" />
  </label>
);

type MemberRow = {
  id: string; name: string; nick: string | null; grp: Group | null; roll: string | null; phone: string | null;
  city: string | null; work: string | null; coming: boolean; show_phone: boolean;
};

export function MemberSheet({ onClose, my }: { onClose: () => void; my: MyMember }) {
  const [existing, setExisting] = useState<MemberRow | null>(null);
  const [loading, setLoading] = useState(Boolean(my.saved));
  const [state, action, pending] = useActionState(saveMember, null);

  useEffect(() => {
    if (!my.saved) return;
    loadMyMember(my.saved.id, my.saved.token)
      .then((m) => {
        if (m) setExisting(m as MemberRow);
        else my.setSaved(null);
      })
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (state?.ok && state.data) my.setSaved(state.data);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);

  const e = existing;
  return (
    <Sheet kicker="হাজিরা খাতা" title={e ? 'তোমার তথ্য আপডেট করো' : 'উপস্থিত স্যার!'} onClose={onClose}>
      {loading ? (
        <p>লোড হচ্ছে…</p>
      ) : state?.ok ? (
        <>
          <Msg state={state} />
          <button className="btn btn-navy" onClick={onClose}>ঠিক আছে</button>
        </>
      ) : (
        <form action={action} className="form" key={e?.id ?? 'new'}>
          <Honeypot />
          {e && <input type="hidden" name="id" value={my.saved?.id} />}
          {e && <input type="hidden" name="token" value={my.saved?.token} />}
          <fieldset style={{ border: 0, padding: 0, margin: 0 }} className="field">
            <legend style={{ fontSize: 14, fontWeight: 600, marginBottom: 6 }}>আসছো তো?</legend>
            <div className="chips">
              <label className="chip"><input type="radio" name="coming" value="yes" defaultChecked={e ? e.coming : true} /><span>হ্যাঁ, আসছি!</span></label>
              <label className="chip"><input type="radio" name="coming" value="no" defaultChecked={e ? !e.coming : false} /><span>এবার পারবো না</span></label>
            </div>
          </fieldset>
          <label className="field"><span>পুরো নাম *</span><input className="input" name="name" required maxLength={80} defaultValue={e?.name} autoComplete="name" /></label>
          <div className="row2">
            <label className="field"><span>ডাকনাম</span><input className="input" name="nick" maxLength={40} defaultValue={e?.nick ?? ''} /></label>
            <label className="field"><span>এসএসসি রোল</span><input className="input" name="roll" maxLength={20} inputMode="numeric" defaultValue={e?.roll ?? ''} /></label>
          </div>
          <fieldset style={{ border: 0, padding: 0, margin: 0 }} className="field">
            <legend style={{ fontSize: 14, fontWeight: 600, marginBottom: 6 }}>বিভাগ</legend>
            <div className="chips">
              {(Object.keys(GROUP_LABEL) as Group[]).map((g) => (
                <label className="chip" key={g}>
                  <input type="radio" name="grp" value={g} defaultChecked={e?.grp === g} />
                  <span>{GROUP_LABEL[g]}</span>
                </label>
              ))}
            </div>
          </fieldset>
          <label className="field"><span>মোবাইল নাম্বার</span><input className="input" name="phone" type="tel" maxLength={25} defaultValue={e?.phone ?? ''} placeholder="০১XXXXXXXXX" autoComplete="tel" /></label>
          <div className="row2">
            <label className="field"><span>পেশা</span><input className="input" name="work" maxLength={60} defaultValue={e?.work ?? ''} placeholder="যেমন: ডাক্তার" /></label>
            <label className="field"><span>শহর</span><input className="input" name="city" maxLength={60} defaultValue={e?.city ?? ''} placeholder="যেমন: ঢাকা" /></label>
          </div>
          <label className="check"><input type="checkbox" name="show_phone" defaultChecked={e ? e.show_phone : true} /> বন্ধুদের খাতায় আমার নাম্বার দেখাও</label>
          <p className="muted3" style={{ fontSize: 13, margin: 0 }}>
            শুধু নাম দিলেই চলবে। ফোন নাম্বার ও বাকি তথ্য পরে যেকোনো সময় এই ফোন/ব্রাউজার থেকে “আমার হাজিরা আপডেট করো” চেপে যোগ বা বদল করতে পারবে।
          </p>
          <Msg state={state} />
          <button className="btn btn-navy" disabled={pending}>{pending ? 'সেভ হচ্ছে…' : e ? 'আপডেট করো' : 'হাজিরা খাতায় নাম তোলো'}</button>
        </form>
      )}
    </Sheet>
  );
}

export function ChandaSheet({ onClose, collectors }: { onClose: () => void; collectors: Collector[] }) {
  const [state, action, pending] = useActionState(submitContribution, null);
  const [guests, setGuests] = useState(0);
  const [kidsOver5, setKidsOver5] = useState(0);
  const [kidsUnder5, setKidsUnder5] = useState(0);
  const total = FEES.member + guests * FEES.guest + kidsOver5 * FEES.kidOver5;
  const [amount, setAmount] = useState(String(FEES.member));
  const [amountTouched, setAmountTouched] = useState(false);
  useEffect(() => {
    if (!amountTouched) setAmount(String(total));
  }, [total, amountTouched]);

  return (
    <Sheet kicker="চাঁদা কালেকশন" title="টাকা পাঠিয়েছি" onClose={onClose}>
      {state?.ok ? (
        <>
          <Msg state={state} />
          <button className="btn btn-navy" onClick={onClose}>ঠিক আছে</button>
        </>
      ) : (
        <form action={action} className="form">
          <Honeypot />
          <p className="muted" style={{ margin: 0, fontSize: 15, lineHeight: 1.5 }}>বিকাশে পাঠানোর পর এখানে জানাও। ক্যাশিয়ার মিলিয়ে দেখলে হিসাবে যোগ হবে।</p>
          <div className="row2">
            <label className="field"><span>নাম *</span><input className="input" name="name" required maxLength={80} autoComplete="name" /></label>
            <label className="field"><span>এসএসসি রোল</span><input className="input" name="roll" maxLength={20} inputMode="numeric" /></label>
          </div>
          <label className="field">
            <span>কিভাবে পাঠিয়েছো *</span>
            <select className="select" name="wallet" required defaultValue="bkash">
              {FORM_WALLETS.map((w) => <option key={w} value={w}>{WALLET_LABEL[w]}</option>)}
            </select>
          </label>
          {collectors.length > 0 && (
            <label className="field">
              <span>কাকে পাঠিয়েছো *</span>
              <select className="select" name="collector" required defaultValue="">
                <option value="" disabled>বেছে নাও</option>
                {collectors.map((c) => <option key={c.number} value={c.name}>{c.name} ({c.number})</option>)}
              </select>
            </label>
          )}
          <div className="field">
            <span style={{ fontSize: 14, fontWeight: 600 }}>সাথে কে কে আসছে?</span>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 8 }}>
              <Counter label="অতিথি" sub="৳৫০০" value={guests} onChange={setGuests} name="guests" />
              <Counter label="শিশু ৫+ বছর" sub="৳৫০০" value={kidsOver5} onChange={setKidsOver5} name="kids_over5" />
              <Counter label="শিশু ৫ এর নিচে" sub="ফ্রি" value={kidsUnder5} onChange={setKidsUnder5} name="kids_under5" />
            </div>
          </div>
          <div className="card" style={{ padding: '10px 14px', fontSize: 15, lineHeight: 1.6 }}>
            তুমি ৳{bn(FEES.member)}
            {guests > 0 && ` + অতিথি ${bn(guests)} × ৳${bn(FEES.guest)}`}
            {kidsOver5 > 0 && ` + শিশু ${bn(kidsOver5)} × ৳${bn(FEES.kidOver5)}`}
            {' '}= <b className="baloo" style={{ fontSize: 20 }}>৳ {bnMoney(total)}</b>
          </div>
          <div className="row2">
            <label className="field"><span>পাঠানো টাকা (৳) *</span><input className="input" name="amount" required inputMode="numeric" maxLength={12} value={amount} onChange={(e) => { setAmountTouched(true); setAmount(e.target.value); }} /></label>
            <label className="field"><span>TrxID</span><input className="input" name="trx_id" maxLength={60} placeholder="যেমন: 9ABC1DEF2G" /></label>
          </div>
          <Msg state={state} />
          <button className="btn btn-yellow" disabled={pending}>{pending ? 'পাঠানো হচ্ছে…' : 'জানিয়ে দাও'}</button>
        </form>
      )}
    </Sheet>
  );
}

export function PhotoSheet({ onClose, storage }: { onClose: () => void; storage: { url: string; anonKey: string } }) {
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<ActionResult | null>(null);
  const [preview, setPreview] = useState<string | null>(null);

  async function onSubmit(ev: React.FormEvent<HTMLFormElement>) {
    ev.preventDefault();
    const fd = new FormData(ev.currentTarget);
    const file = fd.get('photo') as File | null;
    if (!file || !file.size) return setResult({ ok: false, message: 'একটা ছবি বেছে নাও।' });
    setBusy(true);
    setResult(null);
    try {
      const signed = await createPhotoUpload(file.type, file.size);
      if (!signed.ok || !signed.data) return setResult({ ok: false, message: signed.message || 'আপলোড শুরু করা গেলো না।' });
      const sb = createClient(storage.url, storage.anonKey, { auth: { persistSession: false } });
      const { error } = await sb.storage.from('photos').uploadToSignedUrl(signed.data.path, signed.data.token, file, { contentType: file.type });
      if (error) return setResult({ ok: false, message: 'আপলোড হলো না, আবার চেষ্টা করো।' });
      setResult(await recordPhoto(signed.data.path, String(fd.get('caption') || ''), String(fd.get('uploader') || '')));
    } catch {
      setResult({ ok: false, message: 'আপলোড হলো না, আবার চেষ্টা করো।' });
    } finally {
      setBusy(false);
    }
  }

  return (
    <Sheet kicker="স্মৃতির অ্যালবাম" title="পুরনো ছবি পাঠাও" onClose={onClose}>
      {result?.ok ? (
        <>
          <Msg state={result} />
          <div className="row2">
            <button className="btn btn-dashed" onClick={() => { setResult(null); setPreview(null); }}>আরেকটা পাঠাও</button>
            <button className="btn btn-navy" onClick={onClose}>ঠিক আছে</button>
          </div>
        </>
      ) : (
        <form onSubmit={onSubmit} className="form">
          <label className="field">
            <span>ছবি * (১০MB পর্যন্ত)</span>
            <input
              className="input" style={{ paddingTop: 12 }} name="photo" type="file" accept="image/jpeg,image/png,image/webp,image/gif,image/heic,image/heif" required
              onChange={(e) => {
                const f = e.target.files?.[0];
                setPreview(f ? URL.createObjectURL(f) : null);
              }}
            />
          </label>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {preview && <img src={preview} alt="" style={{ width: '100%', maxHeight: 220, objectFit: 'contain', background: '#fff', border: '2px solid #1B2A4A', borderRadius: 12 }} />}
          <label className="field"><span>ক্যাপশন</span><input className="input" name="caption" maxLength={80} placeholder="যেমন: টেস্ট পরীক্ষার পরের দিন" /></label>
          <label className="field"><span>তোমার নাম</span><input className="input" name="uploader" maxLength={80} autoComplete="name" /></label>
          <Msg state={result} />
          <button className="btn btn-navy" disabled={busy}>{busy ? 'আপলোড হচ্ছে…' : 'ছবি পাঠাও'}</button>
        </form>
      )}
    </Sheet>
  );
}
