'use client';

import { useRef, useState } from 'react';
import { bn } from '@/lib/bn';
import type { PublicPhoto } from '@/lib/types';

const PER_PAGE = 4; // 2 columns × 2 rows
const TILTS = [-3, 2.5, 2, -2.5];

/** Swipeable album: each page is a 2×2 grid of polaroids. Native scroll-snap, plus arrows and dots. */
export function PhotoSlider({ photos }: { photos: PublicPhoto[] }) {
  const track = useRef<HTMLDivElement>(null);
  const [page, setPage] = useState(0);

  const pages: PublicPhoto[][] = [];
  for (let i = 0; i < photos.length; i += PER_PAGE) pages.push(photos.slice(i, i + PER_PAGE));
  const last = pages.length - 1;
  const current = Math.min(page, last);

  const goTo = (p: number) => {
    const el = track.current;
    if (!el) return;
    const target = Math.max(0, Math.min(last, p));
    el.scrollTo({ left: target * el.clientWidth, behavior: 'smooth' });
    setPage(target);
  };

  const onScroll = () => {
    const el = track.current;
    if (el && el.clientWidth) setPage(Math.round(el.scrollLeft / el.clientWidth));
  };

  const arrow = (dir: -1 | 1, disabled: boolean) => (
    <button
      type="button"
      aria-label={dir < 0 ? 'আগের ছবিগুলো' : 'পরের ছবিগুলো'}
      onClick={() => goTo(current + dir)}
      disabled={disabled}
      style={{
        width: 40, height: 40, borderRadius: 999, border: '2px solid #1B2A4A', background: '#FFE45C',
        color: '#1B2A4A', fontSize: 20, fontWeight: 800, lineHeight: 1, cursor: disabled ? 'default' : 'pointer',
        opacity: disabled ? 0.35 : 1, boxShadow: disabled ? 'none' : '2px 3px 0 #1B2A4A', flexShrink: 0,
      }}
    >
      {dir < 0 ? '‹' : '›'}
    </button>
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div
        ref={track}
        onScroll={onScroll}
        className="photo-track"
        style={{ display: 'flex', overflowX: 'auto', scrollSnapType: 'x mandatory', scrollbarWidth: 'none', overscrollBehaviorX: 'contain' }}
      >
        {pages.map((pg, pi) => (
          <div
            key={pi}
            style={{
              flex: '0 0 100%', scrollSnapAlign: 'start', boxSizing: 'border-box',
              display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gridTemplateRows: 'repeat(2, auto)',
              gap: '18px 14px', padding: '8px 8px 12px', alignContent: 'start',
            }}
          >
            {pg.map((ph, i) => (
              <a
                key={ph.id}
                href={ph.url}
                target="_blank"
                rel="noreferrer"
                style={{
                  display: 'flex', flexDirection: 'column', gap: 8, padding: '8px 8px 12px', background: '#FFFFFF',
                  boxShadow: '3px 5px 0 rgba(27,42,74,0.25)', border: '1px solid #D8D2C0',
                  transform: `rotate(${TILTS[i % TILTS.length]}deg)`, textDecoration: 'none',
                }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={ph.url}
                  alt={ph.caption || 'পুরনো ছবি'}
                  loading={pi < 2 ? 'eager' : 'lazy'}
                  style={{ width: '100%', height: 128, objectFit: 'cover', display: 'block', background: '#E9E4D6' }}
                />
                <div className="galada" style={{ fontSize: 17, textAlign: 'center', lineHeight: 1.2, color: '#1B2A4A', overflowWrap: 'anywhere' }}>
                  {ph.caption || '…'}
                </div>
              </a>
            ))}
          </div>
        ))}
      </div>

      {pages.length > 1 && (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
          {arrow(-1, current === 0)}
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, minWidth: 0 }}>
            {pages.length <= 12 && (
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', justifyContent: 'center' }}>
                {pages.map((_, i) => (
                  <button
                    key={i}
                    type="button"
                    aria-label={`পাতা ${bn(i + 1)}`}
                    onClick={() => goTo(i)}
                    style={{
                      width: i === current ? 20 : 9, height: 9, borderRadius: 999, padding: 0, cursor: 'pointer',
                      border: '1.5px solid #1B2A4A', background: i === current ? '#1B2A4A' : 'transparent', transition: 'width .2s',
                    }}
                  />
                ))}
              </div>
            )}
            <span style={{ fontSize: 13, fontWeight: 600 }}>
              পাতা {bn(current + 1)} / {bn(pages.length)} · মোট {bn(photos.length)}টা ছবি
            </span>
          </div>
          {arrow(1, current === last)}
        </div>
      )}
    </div>
  );
}
