import React from 'react';
import { clamp } from '../engine/pixelDraw';

export interface RetroMessageItem {
  text: string;
  meta?: string;
  sender?: 'self' | 'peer';
  appearAtSec?: number;
}

export interface RetroSmsWindowProps {
  sceneTimeSec: number;
  windowTitle?: string;
  headerLeft?: string;
  headerRight?: string;
  messages: readonly RetroMessageItem[];
  typingText?: string;
  footerLeft?: string;
  footerRight?: string;
  accentColor?: string;
  alertColor?: string;
  top?: number;
  right?: number;
  width?: number;
}

/**
 * Generic retro pixel messaging popup window.
 * Fully data-driven — pass scene-specific messages via props.
 */
export const RetroSmsWindow: React.FC<RetroSmsWindowProps> = ({
  sceneTimeSec,
  windowTitle = 'SIGNAL_MSG.EXE',
  headerLeft = 'DIRECT LINK',
  headerRight = '● ONLINE',
  messages,
  typingText,
  footerLeft = 'SYNC // LOCAL',
  footerRight = 'LIVE',
  accentColor = '#38bdf8',
  alertColor = '#f472b6',
  top = 102,
  right = 52,
  width = 540,
}) => {
  const enter = clamp(sceneTimeSec / 0.28, 0, 1);
  const dotsCount = (Math.floor(sceneTimeSec * 4.5) % 3) + 1;
  const dots = '.'.repeat(dotsCount);

  return (
    <div
      className="retro-window"
      style={{
        position: 'absolute',
        top,
        right,
        width,
        borderColor: accentColor,
        opacity: enter,
        transform: `translateY(${Math.round((1 - enter) * -14)}px)`,
        pointerEvents: 'none',
      }}
    >
      <div
        className="retro-titlebar"
        style={{
          background: 'linear-gradient(90deg, rgba(14, 116, 144, 0.72), rgba(15, 23, 42, 0.9))',
          color: '#e0f2fe',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span style={{ color: accentColor }}>▣</span>
          <span>{windowTitle}</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span className="retro-btn-box" style={{ color: '#94a3b8' }}>
            _
          </span>
          <span className="retro-btn-box" style={{ color: alertColor }}>
            ×
          </span>
        </div>
      </div>

      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          padding: '7px 16px',
          borderBottom: '2px solid rgba(56, 189, 248, 0.22)',
          fontSize: 13,
          color: '#94a3b8',
          background: 'rgba(15, 23, 42, 0.55)',
        }}
      >
        <span>{headerLeft}</span>
        <span style={{ color: accentColor }}>{headerRight}</span>
      </div>

      <div style={{ padding: '16px 18px', display: 'flex', flexDirection: 'column', gap: 12 }}>
        {messages.map((msg, idx) => {
          const appearAt = msg.appearAtSec ?? idx * 0.45;
          const pop = clamp((sceneTimeSec - appearAt) / 0.22, 0, 1);
          if (pop <= 0.01) return null;
          const isSelf = msg.sender !== 'peer';
          return (
            <div
              key={idx}
              style={{
                alignSelf: isSelf ? 'flex-end' : 'flex-start',
                maxWidth: '86%',
                opacity: pop,
                transform: `translateY(${Math.round((1 - pop) * 12)}px)`,
              }}
            >
              <div
                style={{
                  padding: '10px 14px',
                  background: isSelf ? 'rgba(14, 116, 144, 0.34)' : 'rgba(30, 41, 59, 0.85)',
                  border: `2px solid ${isSelf ? accentColor : alertColor}`,
                  color: '#f0f9ff',
                  fontSize: 18,
                  fontWeight: 700,
                  fontFamily: 'var(--font-display)',
                }}
              >
                {msg.text}
              </div>
              {msg.meta && (
                <div
                  style={{
                    textAlign: isSelf ? 'right' : 'left',
                    fontSize: 12,
                    color: '#94a3b8',
                    marginTop: 4,
                  }}
                >
                  {msg.meta}
                </div>
              )}
            </div>
          );
        })}

        {typingText && (
          <div
            style={{
              alignSelf: 'flex-start',
              padding: '8px 14px',
              background: 'rgba(30, 41, 59, 0.88)',
              border: `2px solid ${alertColor}`,
              color: '#fbcfe8',
              fontSize: 16,
              fontWeight: 700,
            }}
          >
            [{typingText}
            {dots}]
          </div>
        )}
      </div>

      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          padding: '7px 16px',
          borderTop: '2px solid rgba(56, 189, 248, 0.22)',
          background: 'rgba(4, 7, 16, 0.9)',
          fontSize: 13,
          color: '#64748b',
        }}
      >
        <span>{footerLeft}</span>
        <span style={{ color: alertColor, fontWeight: 700 }}>{footerRight}</span>
      </div>
    </div>
  );
};
