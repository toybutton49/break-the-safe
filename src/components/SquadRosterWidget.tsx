/**
 * ============================================================================
 * STANDALONE UI MODULE: COMPACT SQUAD ROSTER (Upper-Right)
 * ============================================================================
 * Ultra-slim collapsible roster tracking Turn #, Active Agent, locations,
 * keys, Tool Card counts, Robot holder, and Jail/Stun indicators.
 */

import React from 'react';
import { Bot, ChevronDown, ChevronUp, Users } from 'lucide-react';
import { AgentPlayer, BoardNode } from '../game/types';

interface SquadRosterWidgetProps {
  agents: AgentPlayer[];
  activeAgentIndex: number;
  turnNumber: number;
  nodeMap: Map<string, BoardNode>;
  collapsed: boolean;
  onToggleCollapse: () => void;
}

export const SquadRosterWidget: React.FC<SquadRosterWidgetProps> = ({
  agents,
  activeAgentIndex,
  turnNumber,
  nodeMap,
  collapsed,
  onToggleCollapse,
}) => {
  const activeAgent = agents[activeAgentIndex];

  return (
    <aside
      aria-label="Agent Squad Roster"
      data-testid="squad-roster-panel"
      className={`fixed top-[46px] right-2.5 sm:right-3 pointer-events-auto dossier-card rounded-[4px] overflow-hidden z-20 transition-all ${
        collapsed ? 'w-auto' : 'w-[198px]'
      }`}
    >
      {/* Compact Collapsible Header */}
      <button
        type="button"
        onClick={onToggleCollapse}
        className="w-full px-2.5 py-1 flex items-center justify-between gap-2 bg-[#181b20] hover:bg-[#232830] text-[#f6f2e8] transition-colors cursor-pointer"
      >
        <span className="flex items-center gap-1.5 font-display text-xs font-bold uppercase tracking-wider whitespace-nowrap">
          <Users className="w-3 h-3 text-[#f5c242]" />
          Turn {turnNumber}
          {collapsed && (
            <span className="font-sans text-[10px] font-semibold text-[#cbc4b4] normal-case">
              · {activeAgent.name}
            </span>
          )}
        </span>
        {collapsed ? (
          <ChevronDown className="w-3.5 h-3.5 text-[#cbc4b4]" />
        ) : (
          <ChevronUp className="w-3.5 h-3.5 text-[#cbc4b4]" />
        )}
      </button>

      {/* Hidden-when-collapsed Active Agent testid anchor preserved cleanly */}
      {collapsed && (
        <span className="sr-only" data-testid="active-agent">
          {activeAgent.name} {activeAgent.isCpu ? '(CPU)' : '(You)'}
        </span>
      )}

      {!collapsed && (
        <div className="divide-y divide-[#181b20]/12">
          {agents.map((ag, idx) => {
            const isActive = idx === activeAgentIndex;
            const locNode = nodeMap.get(ag.nodeId);
            const locLabel = locNode?.label ?? 'Corridor';
            const hasRobot = ag.cards.some((c) => c.type === 'robot');

            return (
              <div
                key={ag.id}
                data-testid={isActive ? 'active-agent' : undefined}
                className={`px-2 py-1 flex items-center justify-between gap-1.5 text-[11px] ${
                  isActive
                    ? 'bg-[#f6f2e8] font-semibold ring-1 ring-inset ring-[#181b20]'
                    : 'bg-[#f1ece0]/80 text-[#47433c]'
                }`}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1">
                    <span
                      className="w-2 h-2 rounded-[2px] border border-[#181b20] shrink-0"
                      style={{ backgroundColor: ag.accentHex }}
                    />
                    <span className="font-bold text-[#16191d] truncate">{ag.name}</span>
                    {!ag.isCpu && (
                      <span className="text-[8px] font-mono-tabular font-bold uppercase text-[#1e50a2]">
                        YOU
                      </span>
                    )}
                    {hasRobot && (
                      <span title="Carrying Relay Robot">
                        <Bot className="w-3 h-3 text-[#d93829] shrink-0" />
                      </span>
                    )}
                    {ag.inJail && (
                      <span className="text-[9px] font-mono-tabular font-bold text-[#c92a1e]">
                        JAIL
                      </span>
                    )}
                    {!ag.inJail && ag.stunnedTurns > 0 && (
                      <span className="text-[9px] font-mono-tabular font-bold text-[#b86d0a]">
                        STUN
                      </span>
                    )}
                  </div>
                  <div className="text-[9px] text-[#666055] truncate pl-3 leading-tight">
                    {locLabel}
                  </div>
                </div>

                <div className="font-mono-tabular text-[10px] font-bold text-[#16191d] shrink-0">
                  {ag.keysHeld}K·{ag.cards.length}C
                </div>
              </div>
            );
          })}
        </div>
      )}
    </aside>
  );
};
