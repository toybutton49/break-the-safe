/**
 * ============================================================================
 * STANDALONE UI MODULE: COMPACT COLLAPSIBLE MISSION LOG (Upper-Left)
 * ============================================================================
 * Collapsed by default to a tiny minimal chip (`Log (N)`) so the 3D game board
 * stays unobstructed while TurnFlowDirector narrates live events. Click anytime
 * to inspect the full turn-by-turn history.
 */

import React from 'react';
import { ChevronDown, ChevronUp, Radio } from 'lucide-react';
import { ActionLogEntry } from '../game/types';

interface MissionFeedPanelProps {
  logs: ActionLogEntry[];
  collapsed: boolean;
  onToggleCollapse: () => void;
}

const TONE_LABEL: Record<ActionLogEntry['tone'], { tag: string; cls: string }> = {
  danger: { tag: 'ALERT', cls: 'text-[#c92a1e]' },
  warning: { tag: 'WARN', cls: 'text-[#b86d0a]' },
  success: { tag: 'CLEAR', cls: 'text-[#157f4d]' },
  info: { tag: 'LOG', cls: 'text-[#1e50a2]' },
};

export const MissionFeedPanel: React.FC<MissionFeedPanelProps> = ({
  logs,
  collapsed,
  onToggleCollapse,
}) => {
  return (
    <aside
      aria-label="Mission Feed"
      data-testid="mission-feed-panel"
      className={`fixed top-[48px] left-2.5 sm:left-3 pointer-events-auto dossier-card rounded-[4px] overflow-hidden z-20 transition-all ${
        collapsed ? 'w-auto' : 'w-[244px]'
      }`}
    >
      {/* Compact Header Toggle */}
      <button
        type="button"
        onClick={onToggleCollapse}
        className="w-full px-2.5 py-1 flex items-center justify-between gap-2 text-left bg-[#181b20] hover:bg-[#232830] text-[#f6f2e8] transition-colors cursor-pointer"
      >
        <span className="flex items-center gap-1.5 font-display text-xs font-bold uppercase tracking-wider whitespace-nowrap">
          <Radio className="w-3 h-3 text-[#d93829] shrink-0" />
          Log
          <span className="font-mono-tabular text-[10px] font-semibold text-[#b4aea2]">
            ({logs.length})
          </span>
        </span>
        {collapsed ? (
          <ChevronDown className="w-3.5 h-3.5 text-[#cbc4b4]" />
        ) : (
          <ChevronUp className="w-3.5 h-3.5 text-[#cbc4b4]" />
        )}
      </button>

      {/* Expandable Compact History Drawer */}
      {!collapsed && (
        <div className="max-h-[168px] overflow-y-auto divide-y divide-[#181b20]/12 bg-[#f6f2e8]">
          {logs.slice(0, 18).map((entry) => {
            const meta = TONE_LABEL[entry.tone];
            return (
              <div key={entry.id} className="px-2.5 py-1.5 text-[10px] leading-snug">
                <div className="flex items-center justify-between gap-2 mb-0.5">
                  <span className="font-bold text-[#16191d] truncate">{entry.actor}</span>
                  <span className="font-mono-tabular text-[9px] font-bold shrink-0">
                    <span className={meta.cls}>{meta.tag}</span>
                    <span className="text-[#7c766a]"> · T{entry.turn}</span>
                  </span>
                </div>
                <p className="text-[#35322c] break-words">{entry.text}</p>
              </div>
            );
          })}
          {logs.length === 0 && (
            <div className="text-[10px] text-[#666055] px-2.5 py-2">
              Awaiting first mission event...
            </div>
          )}
        </div>
      )}
    </aside>
  );
};
