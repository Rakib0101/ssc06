import type { Metadata } from 'next';
import { isAdmin } from '@/lib/admin';
import { db, publicPhotoUrl } from '@/lib/supabase';
import { getSettings } from '@/lib/data';
import { bnMoney } from '@/lib/bn';
import { FEES, GROUP_LABEL, WALLET_LABEL, type Group, type Wallet } from '@/lib/types';
import LoginForm from './LoginForm';
import {
  deleteContribution, deleteMember, deletePhoto, logout, saveSettings,
  setContributionStatus, setMemberHidden, setPhotoApproved,
} from './actions';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'অ্যাডমিন — এসএসসি ০৬', robots: { index: false, follow: false } };

const fmtDate = (iso: string) =>
  new Date(iso).toLocaleString('en-GB', { timeZone: 'Asia/Dhaka', day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });

/** ISO → "YYYY-MM-DDTHH:mm" in Asia/Dhaka (UTC+6, no DST) for <input type="datetime-local"> */
const toDhakaLocal = (iso: string) => new Date(new Date(iso).getTime() + 6 * 3600_000).toISOString().slice(0, 16);

export default async function AdminPage() {
  if (!(await isAdmin())) {
    return (
      <div className="admin">
        <h1 className="h2">অ্যাডমিন প্যানেল</h1>
        <LoginForm />
      </div>
    );
  }

  const sb = db();
  const [settings, contribs, photos, members] = await Promise.all([
    getSettings(),
    sb.from('contributions').select('*').order('created_at', { ascending: false }),
    sb.from('photos').select('*').order('created_at', { ascending: false }),
    sb.from('members').select('*').order('created_at', { ascending: false }),
  ]);
  const cs = contribs.data ?? [];
  const ps = photos.data ?? [];
  const ms = members.data ?? [];
  const verifiedSum = cs.filter((c) => c.status === 'verified').reduce((a, c) => a + c.amount, 0);
  const pendingC = cs.filter((c) => c.status === 'pending').length;
  const paid = cs.filter((c) => c.status === 'verified');
  const sumOf = (k: 'guests' | 'kids_over5' | 'kids_under5') => paid.reduce((a, c) => a + (c[k] ?? 0), 0);
  const head = { members: paid.length, guests: sumOf('guests'), over5: sumOf('kids_over5'), under5: sumOf('kids_under5') };
  const pendingP = ps.filter((p) => !p.approved).length;

  return (
    <div className="admin">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
        <h1 className="h2">অ্যাডমিন প্যানেল</h1>
        <div style={{ display: 'flex', gap: 8 }}>
          <a href="/" className="btn btn-yellow mini">সাইট দেখো</a>
          <form action={logout}><button className="btn btn-navy mini">লগআউট</button></form>
        </div>
      </div>

      <div className="card" style={{ padding: 16, display: 'flex', gap: 24, flexWrap: 'wrap' }}>
        <div><b>{ms.filter((m) => m.coming && !m.hidden).length}</b> জন আসছে · মোট {ms.length} এন্ট্রি</div>
        <div>যাচাইকৃত চাঁদা: <b>৳ {bnMoney(verifiedSum)}</b> (+ অফলাইন ৳ {bnMoney(settings.fund_offline)})</div>
        <div>অপেক্ষমাণ: <b>{pendingC}</b> চাঁদা, <b>{pendingP}</b> ছবি</div>
      </div>

      <div className="card" style={{ padding: 16, display: 'flex', gap: 24, flexWrap: 'wrap', background: '#FFF6D6' }}>
        <div className="baloo" style={{ fontWeight: 800 }}>যাচাইকৃত পেমেন্ট অনুযায়ী হিসাব:</div>
        <div>টি-শার্ট: <b>{head.members}</b></div>
        <div>খাবার প্লেট: <b>{head.members + head.guests + head.over5}</b> <span className="muted3">(ব্যাচমেট {head.members} + অতিথি {head.guests} + শিশু ৫+ {head.over5})</span></div>
        <div>৫ এর নিচে শিশু (ফ্রি): <b>{head.under5}</b></div>
      </div>

      {/* Settings */}
      <details className="card" style={{ padding: 16 }} open={settings.venue_short.startsWith('[')}>
        <summary className="baloo" style={{ fontWeight: 800, fontSize: 20, cursor: 'pointer' }}>অনুষ্ঠানের তথ্য</summary>
        <form action={saveSettings} className="form" style={{ marginTop: 12 }}>
          <div className="row2">
            <label className="field"><span>কাউন্টডাউন (বাংলাদেশ সময়)</span><input className="input" type="datetime-local" name="event_at" defaultValue={toDhakaLocal(settings.event_at)} required /></label>
            <label className="field"><span>তারিখ (লেখা)</span><input className="input" name="date_text" defaultValue={settings.date_text} /></label>
            <label className="field"><span>সময় (লেখা)</span><input className="input" name="time_text" defaultValue={settings.time_text} placeholder="সকাল ১০টা" /></label>
            <label className="field"><span>ভেন্যু (ছোট)</span><input className="input" name="venue_short" defaultValue={settings.venue_short} /></label>
          </div>
          <label className="field"><span>ভেন্যু (পুরো ঠিকানা)</span><input className="input" name="venue_full" defaultValue={settings.venue_full} /></label>
          <div className="row2">
            <label className="field"><span>ব্যাচে মোট ছাত্রছাত্রী</span><input className="input" name="batch_total" inputMode="numeric" defaultValue={settings.batch_total ?? ''} /></label>
            <label className="field"><span>চাঁদার লক্ষ্য (৳)</span><input className="input" name="fund_goal" inputMode="numeric" defaultValue={settings.fund_goal} /></label>
            <label className="field"><span>অফলাইন/ক্যাশ চাঁদা (৳)</span><input className="input" name="fund_offline" inputMode="numeric" defaultValue={settings.fund_offline} /></label>
            <label className="field"><span>যোগাযোগের ফোন</span><input className="input" name="contact_phone" defaultValue={settings.contact_phone} /></label>
          </div>
          <label className="field"><span>আয়োজকদের নাম</span><input className="input" name="organizers" defaultValue={settings.organizers} /></label>
          <label className="field">
            <span>বিকাশ কালেক্টর (প্রতি লাইনে একজন: নাম নাম্বার)</span>
            <textarea className="input" name="bkash_collectors" rows={5} style={{ padding: 12, fontFamily: 'inherit' }}
              defaultValue={settings.bkash_collectors.map((c) => c.name + ' ' + c.number).join('\n')} placeholder={'সোহেল 01XXXXXXXXX\nসোনিয়া 01XXXXXXXXX'} />
          </label>
          <button className="btn btn-navy">সেভ করো</button>
        </form>
      </details>

      {/* Contributions */}
      <section>
        <h2 className="h2" style={{ fontSize: 22, marginBottom: 8 }}>চাঁদা</h2>
        <div className="tbl">
          <table>
            <thead><tr><th>সময়</th><th>নাম / রোল</th><th>মাধ্যম → কালেক্টর</th><th>৳</th><th>TrxID</th><th>স্ট্যাটাস</th><th></th></tr></thead>
            <tbody>
              {cs.length === 0 && <tr><td colSpan={7}>এখনো কিছু আসেনি।</td></tr>}
              {cs.map((c) => (
                <tr key={c.id} style={{ background: c.status === 'pending' ? '#FFF6D6' : undefined, opacity: c.status === 'rejected' ? 0.5 : 1 }}>
                  <td>{fmtDate(c.created_at)}</td>
                  <td>{c.name}{c.roll ? ` · ${c.roll}` : ''}</td>
                  <td>{WALLET_LABEL[c.wallet as Wallet] ?? c.wallet}{c.collector ? ' → ' + c.collector : ''}</td>
                  <td>
                    <b>{c.amount.toLocaleString('en-IN')}</b>
                    {(() => {
                      const expected = FEES.member + FEES.guest * (c.guests ?? 0) + FEES.kidOver5 * (c.kids_over5 ?? 0);
                      return (
                        <div className="muted3" style={{ fontSize: 12 }}>
                          অতিথি {c.guests ?? 0} · শিশু৫+ {c.kids_over5 ?? 0} · শিশু&lt;৫ {c.kids_under5 ?? 0}
                          {c.amount !== expected && <div style={{ color: '#D6453D', fontWeight: 700 }}>হওয়ার কথা ৳{expected.toLocaleString('en-IN')}</div>}
                        </div>
                      );
                    })()}
                  </td>
                  <td style={{ fontFamily: 'monospace' }}>{c.trx_id}</td>
                  <td>{c.status}</td>
                  <td style={{ whiteSpace: 'nowrap' }}>
                    {c.status !== 'verified' && <form action={setContributionStatus.bind(null, c.id, 'verified')} style={{ display: 'inline' }}><button className="btn btn-navy mini">✓ যাচাই</button></form>}{' '}
                    {c.status !== 'rejected' && <form action={setContributionStatus.bind(null, c.id, 'rejected')} style={{ display: 'inline' }}><button className="btn btn-dashed mini">বাতিল</button></form>}{' '}
                    {c.status === 'rejected' && <form action={deleteContribution.bind(null, c.id)} style={{ display: 'inline' }}><button className="btn btn-dashed mini">মুছো</button></form>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Photos */}
      <section>
        <h2 className="h2" style={{ fontSize: 22, marginBottom: 8 }}>ছবি</h2>
        {ps.length === 0 && <p>এখনো কোনো ছবি আসেনি।</p>}
        <div className="grid-photos">
          {ps.map((p) => (
            <div key={p.id} className="card" style={{ padding: 8, display: 'flex', flexDirection: 'column', gap: 6, borderColor: p.approved ? '#1F4D3A' : '#D6453D' }}>
              <a href={publicPhotoUrl(p.path)} target="_blank" rel="noreferrer">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={publicPhotoUrl(p.path)} alt="" style={{ width: '100%', height: 140, objectFit: 'cover', display: 'block' }} />
              </a>
              <div style={{ fontSize: 13 }}>{p.caption || '—'}<br /><span className="muted3">{p.uploader || 'নাম নেই'} · {fmtDate(p.created_at)}</span></div>
              <div style={{ display: 'flex', gap: 6 }}>
                <form action={setPhotoApproved.bind(null, p.id, !p.approved)}><button className={`btn mini ${p.approved ? 'btn-dashed' : 'btn-navy'}`}>{p.approved ? 'লুকাও' : '✓ অনুমোদন'}</button></form>
                <form action={deletePhoto.bind(null, p.id)}><button className="btn btn-dashed mini">মুছো</button></form>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Members */}
      <section>
        <h2 className="h2" style={{ fontSize: 22, marginBottom: 8 }}>বন্ধুদের খাতা ({ms.length})</h2>
        <div className="tbl">
          <table>
            <thead><tr><th>নাম</th><th>বিভাগ</th><th>রোল</th><th>ফোন</th><th>পেশা · শহর</th><th>আসছে?</th><th></th></tr></thead>
            <tbody>
              {ms.length === 0 && <tr><td colSpan={7}>এখনো কেউ নাম তোলেনি।</td></tr>}
              {ms.map((m) => (
                <tr key={m.id} style={{ opacity: m.hidden ? 0.5 : 1 }}>
                  <td>{m.name}{m.nick ? ` “${m.nick}”` : ''}</td>
                  <td>{m.grp ? GROUP_LABEL[m.grp as Group] : "—"}</td>
                  <td>{m.roll}</td>
                  <td>{m.phone ? <>{m.phone}{m.show_phone ? "" : " (লুকানো)"}</> : "—"}</td>
                  <td>{[m.work, m.city].filter(Boolean).join(' · ')}</td>
                  <td>{m.coming ? 'হ্যাঁ' : 'না'}</td>
                  <td style={{ whiteSpace: 'nowrap' }}>
                    <form action={setMemberHidden.bind(null, m.id, !m.hidden)} style={{ display: 'inline' }}><button className="btn btn-dashed mini">{m.hidden ? 'দেখাও' : 'লুকাও'}</button></form>{' '}
                    <form action={deleteMember.bind(null, m.id)} style={{ display: 'inline' }}><button className="btn btn-dashed mini">মুছো</button></form>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
