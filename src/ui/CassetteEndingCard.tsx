import React from 'react';
import { clamp } from '../engine/pixelDraw';

export interface CassetteEndingCardProps {
  /** Global timeSec */
  timeSec: number;
  fadeStartSec?: number;
  fadeDurationSec?: number;
  durationSec?: number;
  /** Song title shown on the cassette card (never inject external metadata/dates) */
  title?: string;
  sideLabel?: string;
  accentPrimary?: string;
  accentSecondary?: string;
  footerLabel?: string;
}

function formatMMSS(sec: number): string {
  const s = Math.max(0, Math.round(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

const CassetteSpool: React.FC<{ angleDeg: number; primary: string; secondary: string }> = ({
  angleDeg,
  primary,
  secondary,
}) => (
  <div
    style={{
      width: 96,
      height: 96,
      borderRadius: '50%',
      border: `4px solid ${primary}`,
      background: 'radial-gradient(circle, #061224 46%, #0f172a 48%, #020617 100%)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      boxShadow: `0 0 18px ${primary}55, inset 0 0 12px rgba(0,0,0,0.9)`,
      transform: `rotate(${angleDeg.toFixed(1)}deg)`,
    }}
  >
    <svg width="70" height="70" viewBox="0 0 70 70">
      <circle cx="35" cy="35" r="24" fill="none" stroke="#e2e8f0" strokeWidth="3" strokeDasharray="7 5" />
      <circle cx="35" cy="35" r="10" fill="#040812" stroke={secondary} strokeWidth="3" />
      {[0, 60, 120, 180, 240, 300].map((deg) => {
        const rad = (deg * Math.PI) / 180;
        const x1 = 35 + Math.cos(rad) * 10;
        const y1 = 35 + Math.sin(rad) * 10;
        const x2 = 35 + Math.cos(rad) * 23;
        const y2 = 35 + Math.sin(rad) * 23;
        return <line key={deg} x1={x1} y1={y1} x2={x2} y2={y2} stroke="#cbd5e1" strokeWidth="4" />;
      })}
    </svg>
  </div>
);

/**
 * Minimalist retro pixel cassette ending overlay.
 * Cleanly positioned above the bottom karaoke subtitle safe zone.
 */
export const CassetteEndingCard: React.FC<CassetteEndingCardProps> = ({
  timeSec,
  fadeStartSec = 19.5,
  fadeDurationSec = 0.65,
  durationSec = 22,
  title = 'UNTITLED',
  sideLabel = 'SIDE A //',
  accentPrimary = '#67e8f9',
  accentSecondary = '#f472b6',
  footerLabel = 'END OF TAPE // SIDE A',
}) => {
  if (timeSec < fadeStartSec) return null;
  const opacity = clamp((timeSec - fadeStartSec) / fadeDurationSec, 0, 1);
  const spoolDeg = (timeSec - fadeStartSec) * 42;
  const progressPct = Math.round(clamp(timeSec / Math.max(1, durationSec), 0, 1) * 100);

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        background: `rgba(3, 8, 22, ${(opacity * 0.66).toFixed(3)})`,
        display: 'flex',
        alignItems: 'flex-start',
        justifyContent: 'center',
        paddingTop: 148,
        opacity,
        pointerEvents: 'none',
      }}
    >
      <div
        style={{
          width: 860,
          background: 'rgba(7, 13, 28, 0.94)',
          border: `4px solid ${accentPrimary}`,
          boxShadow: `0 0 0 4px #030712, 14px 14px 0 rgba(0,0,0,0.9), 0 0 42px ${accentPrimary}44`,
          fontFamily: 'var(--font-mono)',
          transform: `translateY(${Math.round((1 - opacity) * 18)}px)`,
        }}
      >
        <div style={{ height: 10, display: 'flex' }}>
          <div style={{ flex: 3, background: accentSecondary }} />
          <div style={{ flex: 2, background: '#facc15' }} />
          <div style={{ flex: 3, background: accentPrimary }} />
        </div>

        <div style={{ padding: '28px 34px 16px', textAlign: 'center' }}>
          <div
            className="pixel-shadow-text"
            style={{
              fontFamily: 'var(--font-display)',
              fontSize: 48,
              fontWeight: 900,
              color: '#ffffff',
              letterSpacing: 3,
            }}
          >
            <span style={{ color: accentSecondary, fontFamily: 'var(--font-mono)', fontSize: 34 }}>
              {sideLabel}
            </span>{' '}
            {title}
          </div>
        </div>

        <div
          style={{
            margin: '10px 44px 24px',
            padding: '22px 52px',
            background: '#030712',
            border: `3px solid ${accentPrimary}88`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <CassetteSpool angleDeg={spoolDeg} primary={accentPrimary} secondary={accentSecondary} />

          <div
            style={{
              flex: 1,
              margin: '0 32px',
              height: 68,
              background: 'linear-gradient(180deg, #0b1326 0%, #050a16 100%)',
              border: `2px solid ${accentSecondary}88`,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 8,
            }}
          >
            <div style={{ fontSize: 15, color: accentSecondary, fontWeight: 900, letterSpacing: 2 }}>
              ● {formatMMSS(timeSec)} / {formatMMSS(durationSec)}
            </div>
            <div style={{ width: '80%', height: 6, background: '#1e293b' }}>
              <div
                style={{
                  width: `${progressPct}%`,
                  height: '100%',
                  background: `linear-gradient(90deg, ${accentPrimary}, ${accentSecondary})`,
                }}
              />
            </div>
          </div>

          <CassetteSpool angleDeg={spoolDeg} primary={accentPrimary} secondary={accentSecondary} />
        </div>

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            padding: '14px 36px 18px',
            borderTop: `2px solid ${accentPrimary}33`,
            background: 'rgba(4, 8, 18, 0.92)',
          }}
        >
          <span style={{ fontSize: 15, color: '#94a3b8', letterSpacing: 2 }}>
            {footerLabel}
          </span>
          <span
            style={{
              fontSize: 19,
              fontWeight: 900,
              color: '#040812',
              background: accentPrimary,
              border: '3px solid #ffffff',
              padding: '6px 22px',
              letterSpacing: 2,
              boxShadow: `4px 4px 0 ${accentSecondary}`,
            }}
          >
            REPLAY ↻
          </span>
        </div>
      </div>
    </div>
  );
};
