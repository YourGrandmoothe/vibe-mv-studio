import React from 'react';

export interface CassetteTagProps {
  label?: string;
  timeSec: number;
  accentColor?: string;
  secondaryColor?: string;
  /** Optional clock display like "02:18" instead of frame timecode */
  clockText?: string;
}

function formatTimecode(sec: number): string {
  const s = Math.max(0, sec);
  const mins = Math.floor(s / 60);
  const secs = Math.floor(s % 60);
  const frames = Math.floor((s - Math.floor(s)) * 60);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}:${String(frames).padStart(2, '0')}`;
}

/** Top-left minimalist film viewfinder REC corner badge */
export const CassetteTag: React.FC<CassetteTagProps> = ({
  label,
  timeSec,
  accentColor = '#38bdf8',
  secondaryColor = '#bae6fd',
  clockText,
}) => {
  const blinkOn = Math.floor(timeSec * 2.2) % 2 === 0;
  const timeDisplay = clockText ?? formatTimecode(timeSec);

  return (
    <div
      style={{
        position: 'absolute',
        top: 34,
        left: 44,
        display: 'inline-flex',
        alignItems: 'center',
        gap: 12,
        padding: '8px 16px',
        background: 'rgba(8, 12, 24, 0.72)',
        border: `2px solid ${accentColor}`,
        boxShadow: '0 0 0 2px #04060c, 5px 5px 0 rgba(0,0,0,0.75)',
        fontFamily: 'var(--font-mono)',
        pointerEvents: 'none',
      }}
    >
      <span
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 8,
          fontSize: 16,
          fontWeight: 900,
          color: '#ffffff',
          letterSpacing: 1.5,
        }}
      >
        <span
          style={{
            display: 'inline-block',
            width: 11,
            height: 11,
            borderRadius: '50%',
            background: blinkOn ? accentColor : 'rgba(255,255,255,0.22)',
            boxShadow: blinkOn ? `0 0 10px ${accentColor}` : 'none',
          }}
        />
        REC
      </span>

      {label && (
        <>
          <span style={{ color: 'rgba(255,255,255,0.28)', fontSize: 15 }}>|</span>
          <span
            style={{
              fontSize: 15,
              fontWeight: 700,
              color: '#e2e8f0',
              letterSpacing: 0.8,
            }}
          >
            {label}
          </span>
        </>
      )}

      <span
        style={{
          fontSize: 15,
          fontWeight: 800,
          color: secondaryColor,
          letterSpacing: 1.2,
          padding: '1px 8px',
          background: 'rgba(56, 189, 248, 0.12)',
          border: `1px solid ${secondaryColor}`,
        }}
      >
        {timeDisplay}
      </span>
    </div>
  );
};
