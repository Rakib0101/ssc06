const S = { stroke: '#1B2A4A', strokeWidth: 2.5 } as const;

const ITEMS = [
  {
    title: 'টিফিন বক্স',
    note: 'মায়ের দেওয়া পরোটা-ডিম, অর্ধেক খেতো বন্ধুরা',
    tilt: -1.5,
    svg: (
      <>
        <rect x="30" y="22" width="60" height="16" rx="4" fill="#9CC8FF" {...S} />
        <rect x="30" y="38" width="60" height="16" rx="4" fill="#FFB3C7" {...S} />
        <rect x="30" y="54" width="60" height="16" rx="4" fill="#9EE0B8" {...S} />
        <path d="M44 22V10h32v12" fill="none" {...S} />
      </>
    ),
  },
  {
    title: 'জ্যামিতি বক্স',
    note: 'কম্পাস দিয়ে বেঞ্চে নাম খোদাই — এখনো আছে কি?',
    tilt: 1.5,
    svg: (
      <>
        <rect x="18" y="24" width="84" height="40" rx="5" fill="#FFE45C" {...S} />
        <path d="M40 58l8-26 8 26M48 32v-6" fill="none" {...S} strokeLinecap="round" />
        <path d="M66 56a14 14 0 0 1 28 0z" fill="#FFFFFF" {...S} />
        <path d="M24 30h12" stroke="#D6453D" strokeWidth="2.5" />
      </>
    ),
  },
  {
    title: 'ক্যাসেট',
    note: 'পেন্সিল দিয়ে রিল ঘোরানো — আমরাই শেষ প্রজন্ম',
    tilt: 1,
    svg: (
      <>
        <rect x="16" y="14" width="88" height="56" rx="6" fill="#FFB3C7" {...S} />
        <rect x="30" y="24" width="60" height="22" rx="4" fill="#FFFFFF" {...S} />
        <circle cx="46" cy="35" r="6" fill="none" {...S} />
        <circle cx="74" cy="35" r="6" fill="none" {...S} />
        <path d="M36 70l6-12h36l6 12" fill="none" {...S} />
        <path d="M92 4l-14 30" stroke="#D6453D" strokeWidth="3" strokeLinecap="round" />
      </>
    ),
  },
  {
    title: 'বাটন ফোন',
    note: 'এক মিসড কল = মনে পড়ছে, দুই মিসড কল = ফোন দাও',
    tilt: -1,
    svg: (
      <>
        <rect x="44" y="6" width="32" height="68" rx="10" fill="#9EE0B8" {...S} />
        <rect x="50" y="14" width="20" height="16" rx="2" fill="#FFFFFF" stroke="#1B2A4A" strokeWidth="2" />
        <g fill="#1B2A4A">
          {[40, 48, 56].flatMap((y) => [53, 60, 67].map((x) => <circle key={`${x}-${y}`} cx={x} cy={y} r="2" />))}
        </g>
        <path d="M84 18c5 3 5 11 0 14M90 13c9 6 9 18 0 24" fill="none" stroke="#D6453D" strokeWidth="2.5" strokeLinecap="round" />
      </>
    ),
  },
  {
    title: 'সাইকেল',
    note: 'কোচিং-এর নাম করে সারা শহর চক্কর',
    tilt: 1.5,
    svg: (
      <>
        <circle cx="32" cy="54" r="16" fill="none" {...S} />
        <circle cx="88" cy="54" r="16" fill="none" {...S} />
        <path d="M32 54l18-24h30l8 24M50 30l12 24h-30M62 54l18-24M46 22h10M80 30l-4-10h10" fill="none" stroke="#D6453D" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
      </>
    ),
  },
  {
    title: 'চক আর ব্ল্যাকবোর্ড',
    note: 'চক ছুড়ে মারায় স্যারের নিশানা ছিলো ১০০%',
    tilt: -1.5,
    svg: (
      <>
        <rect x="12" y="10" width="96" height="56" rx="4" fill="#1F4D3A" stroke="#8B5A2B" strokeWidth="5" />
        <text x="24" y="44" fontFamily="var(--f-galada), Galada, cursive" fontSize="22" fill="#F4F1E6">অ আ ক খ</text>
        <rect x="78" y="68" width="16" height="5" rx="2" fill="#FFFFFF" stroke="#1B2A4A" strokeWidth="1.5" />
      </>
    ),
  },
];

export function NostalgiaGrid() {
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 12 }}>
      {ITEMS.map((it) => (
        <div key={it.title} style={{ display: 'flex', flexDirection: 'column', gap: 8, padding: 12, background: '#FFFFFF', border: '2px solid #1B2A4A', borderRadius: 14, transform: `rotate(${it.tilt}deg)` }}>
          <svg viewBox="0 0 120 80" width="100%" height="72" aria-hidden="true">{it.svg}</svg>
          <div className="baloo" style={{ fontWeight: 800, fontSize: 17 }}>{it.title}</div>
          <div className="muted" style={{ fontSize: 14, lineHeight: 1.45 }}>{it.note}</div>
        </div>
      ))}
    </div>
  );
}
