/**
 * ============================================================================
 * STANDALONE UI MODULE: COMPACT SAFE CLOCK & KEY TRACKER (Top-Left)
 * ============================================================================
 * Slim single-row mechanical countdown clock and 4-key recovery slots,
 * maximizing open viewport space for the 3D tabletop board.
 */

import React from 'react';

interface SafeClockWidgetProps {
  timerSeconds: number;
  keysFound: number;
  mapName: string;
}

function formatClock(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const mm = String(Math.floor(s / 60)).padStart(2, '0');
  const ss = String(s % 60).padStart(2, '0');
  return `${mm}:${ss}`;
}

export const SafeClockWidget: React.FC<SafeClockWidgetProps> = ({
  timerSeconds,
  keysFound,
  mapName,
}) => {
  const isLowTime = timerSeconds < 120;

  return (
    <section
      aria-label="Safe Timer and Keys"
      title={mapName}
      className="fixed top-2.5 left-2.5 sm:left-3 pointer-events-auto dossier-card rounded-[4px] px-2.5 py-1 flex items-center gap-2.5 z-20"
    >
      {/* Compact Mechanical Safe Timer */}
      <div className="flex items-baseline gap-1.5">
        <span className="text-[9px] font-bold uppercase tracking-wider text-[#5b564c]">
          Safe
        </span>
        <span
          data-testid="safe-timer"
          className={`font-mono-tabular text-lg font-bold leading-none ${
            isLowTime ? 'text-[#c92a1e]' : 'text-[#16191d]'
          }`}
        >
          {formatClock(timerSeconds)}
        </span>
      </div>

      <div className="w-px h-5 bg-[#181b20]/20" aria-hidden="true" />

      {/* Compact 4-Key Recovery Slots */}
      <div className="flex items-center gap-1" data-testid="keys-count" data-keys={keysFound}>
        {[0, 1, 2, 3].map((idx) => {
          const filled = idx < keysFound;
          return (
            <svg key={idx} viewBox="0 0 24 24" className="w-4 h-4" aria-hidden="true">
              <rect
                x="1.5"
                y="1.5"
                width="21"
                height="21"
                rx="2"
                fill={filled ? '#d93829' : '#e7e1d3'}
                stroke="#181b20"
                strokeWidth="2"
              />
              <circle
                cx="9.5"
                cy="12"
                r="3"
                fill="none"
                stroke={filled ? '#f6f2e8' : '#7c766a'}
                strokeWidth="2"
              />
              <path
                d="M12.5 12h6.5m-2 0v2.5m-2.5-2.5v1.8"
                stroke={filled ? '#f6f2e8' : '#7c766a'}
                strokeWidth="2"
                strokeLinecap="round"
              />
            </svg>
          );
        })}
        <span className="font-mono-tabular text-[10px] font-bold text-[#16191d] ml-0.5">
          {keysFound}/4
        </span>
      </div>
    </section>
  );
};
