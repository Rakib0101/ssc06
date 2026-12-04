'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { bn, bnMoney } from '@/lib/bn';
import { FundSummary, GROUP_LABEL, Group, PublicMember, PublicPhoto, Settings } from '@/lib/types';
import { ChandaSheet, MemberSheet, PhotoSheet, useMyMember } from './Sheets';
import { NostalgiaGrid } from './Illustrations';

const ACCENT = '#FFE45C';

const QUOTES = [
  'চুল কমেছে, ভুঁড়ি বেড়েছে — কিন্তু আড্ডার জোর এখনো ১০০ তে ১০০!',
  'বিশ বছর আগে টেস্ট পেপার, এখন ব্লাড টেস্ট। বন্ধুত্বটা শুধু পাস করেই গেলো!',
  'এবার কোনো স্যার নেই, বেত নেই, হোমওয়ার্ক নেই — আছে শুধু বিরিয়ানি।',
  'লাস্ট বেঞ্চের দল, এবার ফার্স্ট বেঞ্চে বসার সুযোগ — আগে আসলে আগে পাবেন!',
  'যে বন্ধু পরীক্ষার হলে খাতা দেখায়নি, তাকেও মাফ করে দাওয়াত দেওয়া হলো।',
  'রোল কলে “উপস্থিত” বলতে ভুলো না — প্রক্সি দেওয়ার বন্ধুরাও এখন আংকেল!',
  'বউ/জামাইকে বলো: “এটা অফিসের মিটিং না, জীবনের সবচেয়ে জরুরি ক্লাস।”',
  'রেজাল্টের টেনশন শেষ, এখন একটাই টেনশন — চাঁদা দিয়েছো তো?',
  'তখন মিসড কল দিয়ে প্রেম হতো, এখন মিসড কল দিলে বউ জিজ্ঞেস করে “কে?”',
  'যে বলতো “কিছুই পড়িনি রে” আর তারপর A+ পেতো — সেও আসছে। সাবধান!',
  'কোচিং ফাঁকি দিয়ে যে সিনেমা দেখেছিলে, সেই টিকিটের টাকাটা এবার চাঁদায় দাও।',
  'রচনা লিখেছিলে “আমার প্রিয় বন্ধু” — এবার সেই বন্ধুকে সামনাসামনি দেখো!',
  'তখন বাবার কাছে রেজাল্ট কার্ড লুকাতাম, এখন বাচ্চার কাছে নিজের রেজাল্ট লুকাই।',
  '২০ বছর পর নাম মনে না পড়লে শুধু বলো “আরে দোস্ত!” — কাজ হয়ে যাবে।',
  'স্যারের বেতের ভয়ে যে লাইন সোজা থাকতো, বিরিয়ানির লাইনে সেই ডিসিপ্লিন চাই।',
];

const PLACEHOLDER_PHOTOS = [
  { caption: '২০০৬ এর ক্লাস ফটো', bg: '#FFE9C7', tilt: -3 },
  { caption: 'টেস্ট পরীক্ষার পরের দিন', bg: '#E3F1FF', tilt: 2.5 },
  { caption: 'স্কুল পিকনিক', bg: '#E4F5EA', tilt: 2 },
  { caption: 'বিদায় অনুষ্ঠান', bg: '#FFE4EC', tilt: -2.5 },
];
const PHOTO_TILTS = [-3, 2.5, 2, -2.5, 1.5, -1.5];

const TILTS = [-2, 1.5, -1, 2, 0, -1.5, 1];
const GROUP_COLOR: Record<Group, string> = { science: '#FFE45C', commerce: '#9EE0B8', arts: '#FFB3C7' };
const AVATAR_COLORS = ['#FFE45C', '#9EE0B8', '#FFB3C7', '#9CC8FF'];
const MAX_IN_COLUMN = 9;

const TIERS = [
  { name: 'ব্যাচমেট (প্রতি জন)', note: 'খাবার + টি-শার্ট', amount: '৳ ১,০০০', bg: '#FFF6D6' },
  { name: 'অতিথি (প্রতি জন)', note: 'শুধু খাবার', amount: '৳ ৫০০', bg: '#FFFFFF' },
  { name: 'শিশু (৫ বছরের বেশি)', note: 'খাবার', amount: '৳ ৫০০', bg: '#FFFFFF' },
  { name: 'শিশু (৫ বছরের নিচে)', note: 'একদম ফ্রি!', amount: 'ফ্রি', bg: '#E4F5EA' },
];

const ROUTINE = [
  { period: '১ম পিরিয়ড', title: 'রোল কল আর নেমট্যাগ', note: 'চুল ছাড়া চেহারা চিনে দেখাও' },
  { period: '২য় পিরিয়ড', title: 'মাঠে আড্ডা', note: 'কে কাকে বিয়ে করলো, কে কোথায় গেলো' },
  { period: 'টিফিন', title: 'ফুচকা আর চা বিরতি', note: 'বারান্দায় দৌড়াদৌড়ি নিষেধ' },
  { period: '৩য় পিরিয়ড', title: 'ব্যাচের গ্রুপ ছবি', note: 'পেট ভেতরে, মুখে হাসি' },
  { period: '৪র্থ পিরিয়ড', title: 'দুপুরের খাবার — বিরিয়ানি', note: 'সবাই আসলে এজন্যই এসেছে' },
  { period: '৫ম পিরিয়ড', title: 'স্মৃতিচারণ, গান আর খেলা', note: 'বাংলা দ্বিতীয় পত্র মনে আছে?' },
];

const MARQUEE = '✦ টিফিনে আলুর চপ ✦ জ্যামিতি বক্সে লুকানো চিরকুট ✦ স্যারের বেত ✦ মিসড কলের প্রেম ✦ পেন্সিল দিয়ে ক্যাসেট ঘোরানো ✦ কোচিং ফাঁকি ✦ টেস্ট পেপার ';

type SheetKind = null | 'member' | 'chanda' | 'photo';

interface Props {
  settings: Settings;
  members: PublicMember[];
  fund: FundSummary;
  photos: PublicPhoto[];
  storage: { url: string; anonKey: string };
}

export default function ReunionPage({ settings, members, fund, photos, storage }: Props) {
  const [sheet, setSheet] = useState<SheetKind>(null);
  const closeSheet = useCallback(() => setSheet(null), []);
  const my = useMyMember();

  // ----- countdown + rotating চিরকুট (client-only clock avoids hydration mismatch)
  const [now, setNow] = useState<number | null>(null);
  const [qi, setQi] = useState(0);
  const [tick, setTick] = useState(0);
  useEffect(() => {
    setNow(Date.now());
    const t = setInterval(() => {
      setNow(Date.now());
      setTick((k) => {
        const next = k + 1;
        if (next % 7 === 0) setQi((q) => q + 1);
        return next;
      });
    }, 1000);
    return () => clearInterval(t);
  }, []);
  const target = new Date(settings.event_at).getTime();
  const diff = now === null ? null : Math.max(0, target - now);
  const clock = [
    { value: diff === null ? '--' : bn(Math.floor(diff / 86400000), 2), label: 'দিন', tilt: -2 },
    { value: diff === null ? '--' : bn(Math.floor(diff / 3600000) % 24, 2), label: 'ঘণ্টা', tilt: 1.5 },
    { value: diff === null ? '--' : bn(Math.floor(diff / 60000) % 60, 2), label: 'মিনিট', tilt: -1 },
    { value: diff === null ? '--' : bn(Math.floor(diff / 1000) % 60, 2), label: 'সেকেন্ড', tilt: 2 },
  ];
  const quoteIdx = qi % QUOTES.length;
  void tick;

  // ----- হাজিরা খাতা
  const coming = members.filter((m) => m.coming);
  const groups = (Object.keys(GROUP_LABEL) as Group[]).map((g) => {
    const people = coming.filter((m) => m.grp === g);
    return { key: g, label: GROUP_LABEL[g], color: GROUP_COLOR[g], people, count: people.length };
  });
  const minCount = Math.min(...groups.map((g) => g.count));
  const losing = groups.filter((g) => g.count === minCount && coming.length > 0).map((g) => g.label);

  // ----- চাঁদা
  const pct = settings.fund_goal > 0 ? Math.min(100, Math.round((fund.raised / settings.fund_goal) * 100)) : 0;
  const collectors = settings.bkash_collectors ?? [];
  const prettyPhone = (n: string) => bn(n.replace(/^(\+?88)?(01\d{3})(\d{6})$/, '$2-$3'));
  const [copied, setCopied] = useState('');
  const copy = async (key: string, num: string) => {
    try {
      await navigator.clipboard.writeText(num);
    } catch {
      /* clipboard blocked; still show feedback */
    }
    setCopied(key);
    setTimeout(() => setCopied((c) => (c === key ? '' : c)), 2500);
  };

  // ----- বন্ধুদের খাতা
  const [q, setQ] = useState('');
  const [showAll, setShowAll] = useState(false);
  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();
    return members.filter(
      (a) => !s || [a.name, a.nick, a.city, a.work, a.phone, (a.grp && GROUP_LABEL[a.grp])].filter(Boolean).join(' ').toLowerCase().includes(s)
    );
  }, [q, members]);
  const visible = showAll || q ? filtered : filtered.slice(0, 12);

  const [showAllPhotos, setShowAllPhotos] = useState(false);
  const shownPhotos = showAllPhotos ? photos : photos.slice(0, 6);

  const imIn = Boolean(my.saved);

  return (
    <main className="page">
      {/* ===== Header ===== */}
      <header style={{ position: 'sticky', top: 0, zIndex: 10, display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 16px', background: '#1B2A4A', color: '#FFFDF5' }}>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
          <span className="baloo" style={{ fontWeight: 800, fontSize: 22 }}>এসএসসি &apos;০৬</span>
          <span className="galada" style={{ fontSize: 18, color: '#FFE45C' }}>২০ বছর পর</span>
        </div>
        <button className="pill" style={{ border: 0, cursor: 'pointer' }} onClick={() => setSheet('member')}>
          {imIn ? '✓ উপস্থিত' : 'আমি আসছি!'}
        </button>
      </header>

      {/* ===== Countdown ===== */}
      <section id="countdown" style={{ position: 'relative', padding: '26px 18px 30px', background: '#1F4D3A', color: '#F4F1E6', display: 'flex', flexDirection: 'column', gap: 16, overflow: 'hidden', borderBottom: '10px solid #8B5A2B' }}>
        <div aria-hidden="true" className="galada" style={{ position: 'absolute', top: 70, right: -6, fontSize: 46, color: 'rgba(244,241,230,0.10)', transform: 'rotate(-8deg)', whiteSpace: 'nowrap' }}>অ আ ক খ</div>
        <div aria-hidden="true" className="galada" style={{ position: 'absolute', bottom: 120, left: 10, fontSize: 30, color: 'rgba(244,241,230,0.10)', transform: 'rotate(6deg)' }}>a² + b² = বন্ধুত্ব²</div>
        <div style={{ position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div className="baloo" style={{ transform: 'rotate(-5deg)', border: '3px solid #FFE45C', color: '#FFE45C', borderRadius: 8, padding: '2px 12px', fontWeight: 800, fontSize: 17 }}>২০ বছর পূর্তি!</div>
          <svg width="54" height="54" viewBox="0 0 54 54" aria-hidden="true" style={{ animation: 'ring 2.4s ease-in-out infinite', transformOrigin: '27px 6px' }}>
            <path d="M27 6c-9 0-15 7-15 17v9l-5 7h40l-5-7v-9c0-10-6-17-15-17z" fill="#FFE45C" stroke="#1B2A4A" strokeWidth="2.5" strokeLinejoin="round" />
            <circle cx="27" cy="44" r="5" fill="#D6453D" stroke="#1B2A4A" strokeWidth="2.5" />
            <path d="M8 14c-3 3-4 7-4 11M46 14c3 3 4 7 4 11" stroke="#FFE45C" strokeWidth="2.5" fill="none" strokeLinecap="round" />
          </svg>
        </div>
        <h1 className="galada" style={{ position: 'relative', margin: 0, fontSize: 44, lineHeight: 1.15 }}>টিফিনের ঘণ্টা বাজতে আর বাকি…</h1>
        {diff === 0 ? (
          <div className="baloo" style={{ padding: 18, borderRadius: 12, background: '#FFE45C', color: '#1B2A4A', fontWeight: 800, fontSize: 24, lineHeight: 1.3, textAlign: 'center' }}>ঘণ্টা বেজে গেছে! সবাই মাঠে চলে আসো!</div>
        ) : (
          <div role="timer" aria-live="off" style={{ position: 'relative', display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: 8 }}>
            {clock.map((c) => (
              <div key={c.label} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '12px 2px 8px', background: '#FFFDF5', color: '#1B2A4A', borderRadius: 12, boxShadow: `0 5px 0 ${ACCENT}`, transform: `rotate(${c.tilt}deg)` }}>
                <div className="baloo" style={{ fontWeight: 800, fontSize: 36, lineHeight: 1 }}>{c.value}</div>
                <div className="baloo" style={{ fontWeight: 700, fontSize: 15, color: '#D6453D' }}>{c.label}</div>
              </div>
            ))}
          </div>
        )}
        <div style={{ position: 'relative', display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          <span style={{ padding: '4px 12px', borderRadius: 999, background: 'rgba(244,241,230,0.14)', fontWeight: 600, fontSize: 14 }}>{settings.date_text}</span>
          <span style={{ padding: '4px 12px', borderRadius: 999, background: 'rgba(244,241,230,0.14)', fontWeight: 600, fontSize: 14 }}>{settings.venue_short}</span>
        </div>

        <div style={{ position: 'relative', marginTop: 10, padding: '24px 18px 16px', color: '#1B2A4A', borderRadius: 4, transform: 'rotate(-1.5deg)', boxShadow: '4px 6px 0 rgba(0,0,0,0.3)', backgroundImage: 'repeating-linear-gradient(#FFFFFF 0px, #FFFFFF 29px, #DCE6F2 29px, #DCE6F2 30px)' }}>
          <div aria-hidden="true" style={{ position: 'absolute', top: -12, left: '50%', width: 96, height: 24, marginLeft: -48, background: 'rgba(255,228,92,0.9)', transform: 'rotate(3deg)' }} />
          <div className="galada" style={{ fontSize: 18, color: '#D6453D', marginBottom: 2 }}>নকলের চিরকুট #{bn(quoteIdx + 1)}</div>
          <p className="baloo" aria-live="polite" style={{ margin: 0, fontWeight: 700, fontSize: 21, lineHeight: 1.45, minHeight: 92 }}>“{QUOTES[quoteIdx]}”</p>
        </div>
        <div style={{ position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5, maxWidth: 170 }} aria-hidden="true">
            {QUOTES.map((_, i) => (
              <div key={i} style={{ width: 8, height: 8, borderRadius: '50%', background: i === quoteIdx ? '#FFE45C' : 'rgba(244,241,230,0.3)' }} />
            ))}
          </div>
          <button
            onClick={() => { setTick(0); setQi((x) => x + 1); }}
            className="baloo"
            style={{ minHeight: 46, padding: '0 16px', borderRadius: 999, border: '2px solid #FFE45C', background: '#FFE45C', color: '#1B2A4A', fontWeight: 700, fontSize: 16, cursor: 'pointer' }}
          >
            আরেকটা চিরকুট
          </button>
        </div>
      </section>

      {/* ===== Marquee ===== */}
      <div aria-hidden="true" className="baloo" style={{ background: '#D6453D', color: '#FFFFFF', overflow: 'hidden', whiteSpace: 'nowrap', padding: '10px 0', fontWeight: 700, fontSize: 16 }}>
        <div style={{ display: 'inline-block', animation: 'marq 28s linear infinite' }}>{MARQUEE}{MARQUEE}</div>
      </div>

      {/* ===== Intro + admit card ===== */}
      <section className="sec" style={{ padding: '30px 20px 32px' }}>
        <h2 className="baloo" style={{ margin: 0, fontWeight: 800, fontSize: 34, lineHeight: 1.2 }}>
          এসএসসি পাশের <span style={{ background: `linear-gradient(transparent 55%, ${ACCENT} 55%)` }}>২০ বছর!</span>
        </h2>
        <p className="muted" style={{ margin: 0, fontSize: 17, lineHeight: 1.6 }}>একই ব্যাচ। চুল কম, ভুঁড়ি বেশি, পরীক্ষার টেনশন শূন্য। চলো, পুরো গ্যাং আবার এক ছাদের নিচে — আরেকবার।</p>

        <div className="card" style={{ position: 'relative', display: 'flex', flexDirection: 'column', gap: 12, padding: 18, boxShadow: '6px 6px 0 #1B2A4A' }}>
          <div aria-hidden="true" className="baloo" style={{ position: 'absolute', top: -18, right: -6, transform: 'rotate(10deg)', padding: '4px 10px', background: '#D6453D', color: '#FFFFFF', borderRadius: 6, fontWeight: 800, fontSize: 14 }}>ফেল করার চান্স নাই</div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span className="galada" style={{ fontSize: 22, color: '#D6453D' }}>প্রবেশপত্র</span>
            <span className="muted" style={{ fontSize: 13, fontWeight: 600 }}>বিষয়: মজা (আবশ্যিক)</span>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 12 }}>
            <div><div className="muted3" style={{ fontSize: 13 }}>তারিখ</div><div style={{ fontWeight: 700, fontSize: 18 }}>{settings.date_text.split(',')[0]}</div></div>
            <div><div className="muted3" style={{ fontSize: 13 }}>সময়</div><div style={{ fontWeight: 700, fontSize: 18 }}>{settings.time_text}</div></div>
            <div style={{ gridColumn: 'span 2' }}><div className="muted3" style={{ fontSize: 13 }}>পরীক্ষার হল (ভেন্যু)</div><div style={{ fontWeight: 700, fontSize: 18 }}>{settings.venue_full}</div></div>
            <div style={{ gridColumn: 'span 2' }}><div className="muted3" style={{ fontSize: 13 }}>সাথে আনতে হবে</div><div style={{ fontWeight: 600, fontSize: 15 }}>হাসিমুখ, পুরনো গল্প, আর ইস্ত্রি করা শার্ট</div></div>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 10 }}>
          <button className="btn btn-navy" style={{ flex: 1 }} onClick={() => setSheet('member')}>উপস্থিত স্যার!</button>
          <a href="#chanda" className="btn btn-yellow" style={{ flex: 1 }}>চাঁদা দিবো</a>
        </div>
      </section>

      {/* ===== Nostalgia ===== */}
      <section className="sec sec-bordered" style={{ padding: '30px 20px 34px', background: '#FFE9C7' }}>
        <div className="kicker">নস্টালজিয়া</div>
        <h2 className="h2">২০০৬ এর সেই দিনগুলো</h2>
        <NostalgiaGrid />
      </section>

      {/* ===== Album ===== */}
      <section id="album" className="sec" style={{ padding: '32px 20px 34px', gap: 18 }}>
        <div className="kicker">স্মৃতির অ্যালবাম</div>
        <h2 className="h2">চিনতে পারো তো?</h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: '18px 14px', padding: '6px 4px' }}>
          {photos.length === 0
            ? PLACEHOLDER_PHOTOS.map((ph) => (
                <div key={ph.caption} style={{ display: 'flex', flexDirection: 'column', gap: 8, padding: '8px 8px 12px', background: '#FFFFFF', boxShadow: '3px 5px 0 rgba(27,42,74,0.25)', border: '1px solid #D8D2C0', transform: `rotate(${ph.tilt}deg)` }}>
                  <div style={{ height: 128, background: ph.bg, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
                    <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="#1B2A4A" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 8h3l2-3h6l2 3h3v11H4z" /><circle cx="12" cy="13" r="3.5" /></svg>
                    <span style={{ fontSize: 12, fontWeight: 600 }}>ছবি বসবে</span>
                  </div>
                  <div className="galada" style={{ fontSize: 17, textAlign: 'center', lineHeight: 1.2 }}>{ph.caption}</div>
                </div>
              ))
            : shownPhotos.map((ph, i) => (
                <a key={ph.id} href={ph.url} target="_blank" rel="noreferrer" style={{ display: 'flex', flexDirection: 'column', gap: 8, padding: '8px 8px 12px', background: '#FFFFFF', boxShadow: '3px 5px 0 rgba(27,42,74,0.25)', border: '1px solid #D8D2C0', transform: `rotate(${PHOTO_TILTS[i % PHOTO_TILTS.length]}deg)`, textDecoration: 'none' }}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={ph.url} alt={ph.caption || 'পুরনো ছবি'} loading="lazy" style={{ width: '100%', height: 128, objectFit: 'cover', display: 'block', background: '#E9E4D6' }} />
                  <div className="galada" style={{ fontSize: 17, textAlign: 'center', lineHeight: 1.2, color: '#1B2A4A' }}>{ph.caption || '…'}</div>
                </a>
              ))}
        </div>
        {photos.length > 6 && !showAllPhotos && (
          <button className="btn btn-yellow" onClick={() => setShowAllPhotos(true)}>আরও {bn(photos.length - 6)}টা ছবি দেখো</button>
        )}
        <button className="btn btn-dashed" onClick={() => setSheet('photo')}>তোমার পুরনো ছবি পাঠাও</button>
      </section>

      {/* ===== RSVP / হাজিরা খাতা ===== */}
      <section id="rsvp" className="sec" style={{ padding: '30px 20px', background: '#1B2A4A', color: '#F4F1E6' }}>
        <div className="galada" style={{ fontSize: 22, color: '#FFE45C' }}>হাজিরা খাতা</div>
        <h2 className="h2">কে কে বললো “উপস্থিত”?</h2>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, flexWrap: 'wrap' }}>
          <span className="baloo" style={{ fontWeight: 800, fontSize: 66, lineHeight: 1, color: '#FFE45C' }}>{bn(coming.length)}</span>
          <span style={{ fontSize: 16, color: '#D5DAE6' }}>
            জন বন্ধু কনফার্ম{settings.batch_total ? ` · ব্যাচে মোট ${bn(settings.batch_total)}` : ''}
          </span>
        </div>
        <div role="img" aria-label={`বিভাগ অনুযায়ী কনফার্ম করা বন্ধুরা: ${groups.map((g) => `${g.label} ${g.count}`).join(', ')}`} style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 8, alignItems: 'end', padding: '14px 8px 0', borderBottom: '2px solid #F4F1E6', minHeight: 290 }}>
          {groups.map((g) => {
            const shown = g.people.slice(-MAX_IN_COLUMN);
            const extra = g.people.length - shown.length;
            return (
              <div key={g.key} style={{ display: 'flex', flexDirection: 'column-reverse', gap: 4 }}>
                {shown.map((p, i) => (
                  <div key={p.id} className="baloo" title={p.name} style={{ padding: '4px 4px 2px', borderRadius: 6, background: g.color, color: '#1B2A4A', fontWeight: 700, fontSize: 15, lineHeight: 1.2, textAlign: 'center', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', transform: `rotate(${TILTS[i % TILTS.length]}deg)` }}>
                    {p.nick || p.name.split(' ')[0]}
                  </div>
                ))}
                {extra > 0 && (
                  <div className="baloo" style={{ padding: '4px 4px 2px', borderRadius: 6, border: `2px dashed ${g.color}`, color: g.color, fontWeight: 700, fontSize: 14, textAlign: 'center' }}>+{bn(extra)} জন</div>
                )}
                <div className="baloo" style={{ fontWeight: 800, fontSize: 24, textAlign: 'center' }}>{bn(g.count)}</div>
              </div>
            );
          })}
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 8, marginTop: -8 }}>
          {groups.map((g) => (
            <div key={g.key} style={{ textAlign: 'center', fontSize: 14, fontWeight: 600 }}>{g.label}</div>
          ))}
        </div>
        <p className="galada" style={{ margin: 0, fontSize: 20, color: '#FFE45C' }}>
          {coming.length === 0
            ? 'খাতা এখনো ফাঁকা! প্রথম “উপস্থিত” তুমিই বলো।'
            : losing.length === 1
              ? `${losing[0]} কলাম হারছে! বেঞ্চের বন্ধুদের ফোন দাও।`
              : 'তোমার কলাম হারছে! বেঞ্চের বন্ধুদের ফোন দাও।'}
        </p>
        <button className="btn" style={{ background: '#FFE45C', color: '#1B2A4A' }} onClick={() => setSheet('member')}>
          {imIn ? 'আমার হাজিরা আপডেট করো' : 'হাজিরা খাতায় আমার নাম তোলো'}
        </button>
      </section>

      {/* ===== চাঁদা ===== */}
      <section id="chanda" className="sec">
        <svg width="70" height="70" viewBox="0 0 70 70" aria-hidden="true" style={{ position: 'absolute', top: 20, right: 18, animation: 'bob 3s ease-in-out infinite' }}>
          <ellipse cx="35" cy="50" rx="28" ry="12" fill="#FFFFFF" stroke="#1B2A4A" strokeWidth="2.5" />
          <path d="M11 46c0-14 11-24 24-24s24 10 24 24" fill="#FFE45C" stroke="#1B2A4A" strokeWidth="2.5" />
          <g fill="#D6453D"><circle cx="24" cy="36" r="2.5" /><circle cx="36" cy="30" r="2.5" /><circle cx="46" cy="38" r="2.5" /></g>
          <path d="M28 16c0-5 4-5 4-10M38 16c0-5 4-5 4-10" fill="none" stroke="#5A6275" strokeWidth="2" strokeLinecap="round" />
        </svg>
        <div className="kicker">চাঁদা কালেকশন</div>
        <h2 className="h2" style={{ paddingRight: 70 }}>বিরিয়ানি তো আর আকাশ থেকে পড়বে না!</h2>
        <p className="muted" style={{ margin: 0, fontSize: 16, lineHeight: 1.6 }}>ভেন্যু, খাবার, সাজসজ্জা, সাউন্ড, আর একজন সাহসী ফটোগ্রাফার। প্রতিটা টাকার হিসাব সবার জন্য খোলা।</p>
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10, padding: 16 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 15 }}>
            <span style={{ fontWeight: 700 }}>৳ {bnMoney(fund.raised)}</span>
            <span className="muted3">লক্ষ্য ৳ {bnMoney(settings.fund_goal)}</span>
          </div>
          <div role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="চাঁদার অগ্রগতি" style={{ height: 16, borderRadius: 999, background: '#E9E4D6', overflow: 'hidden', border: '1.5px solid #1B2A4A' }}>
            <div style={{ height: '100%', width: `${pct}%`, background: 'repeating-linear-gradient(45deg, #D6453D 0 10px, #E5655D 10px 20px)', transition: 'width .6s ease' }} />
          </div>
          <div className="muted3" style={{ fontSize: 14 }}>এখন পর্যন্ত {bn(fund.contributors)} জন বন্ধু চাঁদা দিয়েছে · {bn(pct)}%</div>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {TIERS.map((t) => (
            <div key={t.name} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, padding: '12px 14px', background: t.bg, border: '2px solid #1B2A4A', borderRadius: 12 }}>
              <div><div className="baloo" style={{ fontWeight: 800, fontSize: 17 }}>{t.name}</div><div className="muted" style={{ fontSize: 14 }}>{t.note}</div></div>
              <div className="baloo" style={{ fontWeight: 800, fontSize: 19, whiteSpace: 'nowrap' }}>{t.amount}</div>
            </div>
          ))}
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div className="baloo" style={{ fontWeight: 700, fontSize: 16 }}>শুধু বিকাশে চাঁদা নেওয়া হচ্ছে — যেকোনো একজনকে পাঠাও:</div>
          {collectors.length === 0 && (
            <div style={{ padding: 12, background: '#1B2A4A', color: '#FFFDF5', borderRadius: 12, fontWeight: 600 }}>বিকাশ নাম্বার শীঘ্রই দেওয়া হবে</div>
          )}
          {collectors.map((w, i) => {
            const key = 'c' + i;
            return (
              <div key={key} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 12px', background: '#1B2A4A', color: '#FFFDF5', borderRadius: 12 }}>
                <div className="baloo" aria-hidden="true" style={{ width: 42, height: 42, flex: 'none', borderRadius: 10, background: '#C2185B', color: '#FFFFFF', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: 15 }}>বি</div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 13, color: '#C4CADB' }}>বিকাশ · {w.name}</div>
                  <div style={{ fontWeight: 700, fontSize: 17, letterSpacing: '0.03em' }}>{prettyPhone(w.number)}</div>
                </div>
                <button onClick={() => copy(key, w.number)} aria-label={w.name + '-এর বিকাশ নাম্বার কপি করো'} style={{ minHeight: 44, padding: '0 14px', borderRadius: 10, border: '1.5px solid #FFFDF5', background: 'transparent', color: '#FFFDF5', fontWeight: 600, fontSize: 14, cursor: 'pointer' }}>
                  {copied === key ? 'কপি হয়েছে!' : 'কপি'}
                </button>
              </div>
            );
          })}
        </div>
        <p className="muted" style={{ margin: 0, fontSize: 14, lineHeight: 1.6 }}>রেফারেন্সে লিখো: <b>তোমার নাম + এসএসসি রোল</b> — যাতে ক্যাশিয়ারকে গোয়েন্দাগিরি করতে না হয়।</p>
        <button className="btn btn-yellow" onClick={() => setSheet('chanda')}>টাকা পাঠিয়েছি — জানিয়ে দাও</button>
      </section>

      {/* ===== Directory ===== */}
      <section id="directory" className="sec sec-bordered" style={{ background: '#E3F1FF', gap: 14 }}>
        <div className="kicker">বন্ধুদের খাতা</div>
        <h2 className="h2">বেঞ্চের বন্ধুকে খুঁজে নাও</h2>
        <p className="muted" style={{ margin: 0, fontSize: 15, lineHeight: 1.6 }}>সবার নাম্বার পুরো ব্যাচের জন্য খোলা। আর না “কারো কাছে সাব্বিরের নাম্বার আছে?”</p>
        <label htmlFor="dir-search" style={{ fontSize: 14, fontWeight: 600 }}>নাম, ডাকনাম, শহর বা পেশা দিয়ে খোঁজো</label>
        <input id="dir-search" type="search" className="input" value={q} onChange={(e) => setQ(e.target.value)} placeholder="যেমন: মিতু, ঢাকা, ডাক্তার" />
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {visible.map((a, i) => (
            <div key={a.id} style={{ display: 'flex', gap: 12, padding: 12, background: '#FFFFFF', borderRadius: 12, border: '2px solid #1B2A4A' }}>
              <div className="baloo" aria-hidden="true" style={{ flex: 'none', width: 48, height: 48, borderRadius: '50%', background: AVATAR_COLORS[i % AVATAR_COLORS.length], border: '2px solid #1B2A4A', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: 20 }}>{a.name.charAt(0)}</div>
              <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 1 }}>
                <div style={{ display: 'flex', alignItems: 'baseline', gap: 6, flexWrap: 'wrap' }}>
                  <span style={{ fontWeight: 700, fontSize: 16 }}>{a.name}</span>
                  {a.nick && <span className="galada" style={{ fontSize: 16, color: '#D6453D' }}>“{a.nick}”</span>}
                </div>
                <div className="muted3" style={{ fontSize: 14 }}>{[a.work, a.city, (a.grp && GROUP_LABEL[a.grp])].filter(Boolean).join(' · ')}</div>
                {a.phone ? (
                  <a href={`tel:${a.phone}`} style={{ fontSize: 15, fontWeight: 600, textDecoration: 'none' }}>{bn(a.phone)}</a>
                ) : (
                  <span className="muted3" style={{ fontSize: 14 }}>নাম্বার লুকানো</span>
                )}
              </div>
              {a.coming && (
                <div style={{ alignSelf: 'flex-start', padding: '2px 8px', borderRadius: 999, background: '#1F4D3A', color: '#FFFFFF', fontSize: 12, fontWeight: 700, whiteSpace: 'nowrap' }}>আসছে</div>
              )}
            </div>
          ))}
          {members.length === 0 && (
            <div className="galada" style={{ padding: 16, textAlign: 'center', fontSize: 20 }}>খাতা এখনো ফাঁকা — প্রথম নামটা তোমার হোক!</div>
          )}
          {members.length > 0 && filtered.length === 0 && (
            <div className="galada" style={{ padding: 16, textAlign: 'center', fontSize: 20 }}>অনুপস্থিত! এই নামে কেউ নেই।</div>
          )}
          {!showAll && !q && filtered.length > visible.length && (
            <button className="btn btn-yellow" onClick={() => setShowAll(true)}>সবাইকে দেখাও ({bn(filtered.length)} জন)</button>
          )}
        </div>
        <button className="btn btn-navy" onClick={() => setSheet('member')}>আমার তথ্য যোগ / আপডেট করো</button>
      </section>

      {/* ===== Routine ===== */}
      <section className="sec" style={{ gap: 14 }}>
        <div className="kicker">ক্লাস রুটিন</div>
        <h2 className="h2">সেদিনের টাইমটেবিল</h2>
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          {ROUTINE.map((r) => (
            <div key={r.period} style={{ display: 'flex', gap: 14, padding: '12px 0', borderBottom: '1.5px dashed #A9B0BF' }}>
              <div className="baloo" style={{ flex: 'none', width: 70, fontWeight: 800, fontSize: 16, color: '#D6453D' }}>{r.period}</div>
              <div><div style={{ fontWeight: 700, fontSize: 16 }}>{r.title}</div><div className="muted3" style={{ fontSize: 14 }}>{r.note}</div></div>
            </div>
          ))}
        </div>
      </section>

      {/* ===== Footer ===== */}
      <footer style={{ position: 'relative', padding: '30px 20px 40px', background: '#1F4D3A', color: '#F4F1E6', display: 'flex', flexDirection: 'column', gap: 10, borderTop: '10px solid #8B5A2B' }}>
        <div className="galada" style={{ fontSize: 30, color: '#FFE45C' }}>১৮ তারিখে দেখা হচ্ছে!</div>
        <p style={{ margin: 0, fontSize: 15, lineHeight: 1.6, color: '#D9E6DE' }}>
          আয়োজনে তোমাদের চিরকালের ক্লাস ক্যাপ্টেনরা: {settings.organizers}। কোনো প্রশ্ন? ফোন দাও{' '}
          {/\d/.test(settings.contact_phone) ? (
            <a href={`tel:${settings.contact_phone}`} style={{ color: '#FFE45C' }}>{bn(settings.contact_phone)}</a>
          ) : (
            settings.contact_phone
          )}{' '}
          অথবা ব্যাচের হোয়াটসঅ্যাপ গ্রুপে।
        </p>
        <div className="baloo" style={{ fontWeight: 600, fontSize: 15, color: '#FFE45C' }}>অনুষ্ঠান শেষে এই সাইট নিজে নিজে ধ্বংস হয়ে যাবে। (না, আসলে না। মনে হয়।)</div>
      </footer>

      {sheet === 'member' && <MemberSheet onClose={closeSheet} my={my} />}
      {sheet === 'chanda' && <ChandaSheet onClose={closeSheet} collectors={collectors} />}
      {sheet === 'photo' && <PhotoSheet onClose={closeSheet} storage={storage} />}
    </main>
  );
}
