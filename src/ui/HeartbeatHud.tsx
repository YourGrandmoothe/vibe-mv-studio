import React from 'react';
import { clamp, hash2d } from '../engine/pixelDraw';

export interface HeartbeatHudProps {
  timeSec: number;
  beatPulse: number;
  /** 0..1 tension intensity */
  intensity?: number;
  label?: string;
  statusTag?: string;
  primaryColor?: string;
  secondaryColor?: string;
}

/**
 * Restrained climax ECG pulse HUD with four minimalist corner reticles.
 * Stays cleanly clear of the bottom subtitle safe zone.
 */
export const HeartbeatHud: React.FC<HeartbeatHudProps> = ({
  timeSec,
  beatPulse,
  intensity = 0.85,
  label = 'PULSE MONITOR',
  statusTag = 'PEAK',
  primaryColor = '#ff2e5b',
  secondaryColor = '#38bdf8',
}) => {
  const width = 540;
  const midY = 28;
  const ptsPrimary: string[] = [];
  const ptsSecondary: string[] = [];
  const level = clamp(intensity, 0, 1);
  const amp = 8 + level * 14 + beatPulse * 9;
  const speed = 10 + level * 6;

  for (let i = 0; i <= 56; i++) {
    const x = (i / 56) * width;
    const phase = (i * 0.34 - timeSec * speed) % 4;
    const absP = ((phase % 4) + 4) % 4;
    let spike = 0;
    if (absP < 0.35) spike = -1;
    else if (absP < 0.65) spike = 1.2;
    else if (absP < 0.9) spike = -0.45;
    else spike = (hash2d(i, Math.floor(timeSec * 30), 77) - 0.5) * (0.18 + level * 0.35);

    const y1 = clamp(midY + spike * amp, 4, 52);
    const y2 = clamp(midY - spike * amp * 0.72 + (level > 0.75 ? 2 : 0), 4, 52);
    ptsPrimary.push(`${x.toFixed(1)},${y1.toFixed(1)}`);
    ptsSecondary.push(`${x.toFixed(1)},${y2.toFixed(1)}`);
  }

  const cornerStyle = (
    top: number | undefined,
    bottom: number | undefined,
    left: number | undefined,
    right: number | undefined,
  ): React.CSSProperties => ({
    position: 'absolute',
    top,
    bottom,
    left,
    right,
    width: 34,
    height: 34,
    borderTop: top !== undefined ? `3px solid ${primaryColor}` : undefined,
    borderBottom: bottom !== undefined ? `3px solid ${primaryColor}` : undefined,
    borderLeft: left !== undefined ? `3px solid ${primaryColor}` : undefined,
    borderRight: right !== undefined ? `3px solid ${primaryColor}` : undefined,
    opacity: 0.85,
    pointerEvents: 'none',
  });

  const bpmDisplay = Math.round(98 + level * 72 + beatPulse * 18);

  return (
    <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
      <div style={cornerStyle(26, undefined, 32, undefined)} />
      <div style={cornerStyle(26, undefined, undefined, 32)} />
      <div style={cornerStyle(undefined, 168, 32, undefined)} />
      <div style={cornerStyle(undefined, 168, undefined, 32)} />

      <div
        style={{
          position: 'absolute',
          top: 24,
          left: '50%',
          transform: 'translateX(-50%)',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 4,
          padding: '8px 18px',
          background: 'rgba(6, 5, 12, 0.65)',
          border: `2px solid ${primaryColor}`,
          boxShadow: level > 0.7 ? `0 0 22px ${primaryColor}55` : 'none',
          fontFamily: 'var(--font-mono)',
        }}
      >
        <div
          style={{
            width,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            fontSize: 14,
            fontWeight: 900,
            letterSpacing: 1.5,
          }}
        >
          <span style={{ color: primaryColor }}>♥ {label}</span>
          <span style={{ color: secondaryColor }}>
            {bpmDisplay} BPM · {statusTag}
          </span>
        </div>

        <svg width={width} height={56} style={{ display: 'block', overflow: 'visible' }}>
          <line x1={0} y1={midY} x2={width} y2={midY} stroke="rgba(148,163,184,0.22)" strokeDasharray="4 4" />
          <polyline
            fill="none"
            stroke={secondaryColor}
            strokeWidth={2.5}
            points={ptsSecondary.join(' ')}
            opacity={0.85}
          />
          <polyline
            fill="none"
            stroke={primaryColor}
            strokeWidth={3}
            points={ptsPrimary.join(' ')}
            style={{ filter: `drop-shadow(0 0 6px ${primaryColor})` }}
          />
        </svg>
      </div>
    </div>
  );
};
