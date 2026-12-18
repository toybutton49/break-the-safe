/**
 * ============================================================================
 * STANDALONE UI MODULE: COMPACT DYNAMIC AGENT INVENTORY (Bottom-Right)
 * ============================================================================
 * Minimal-footprint, collapsible Tool Card rack cleanly separated on the
 * bottom-right. Dynamically highlights playable cards (Trap Disarmers,
 * Utility Cards, and Relay Robot) and shows full rule tooltips on hover.
 */

import React from 'react';
import { Briefcase, ChevronDown, ChevronUp } from 'lucide-react';
import { BOOBY_TRAP_INFO } from '../game/catalog';
import { AgentPlayer, GameState, RoomState } from '../game/types';

interface InventoryPanelProps {
  state: GameState;
  humanAgent: AgentPlayer;
  isHumanTurn: boolean;
  currentRoom: RoomState | undefined;
  collapsed: boolean;
  onToggleCollapse: () => void;
  onDisarmTrap: () => void;
  onPlayUtility: (cardUid: string) => void;
  onOpenRobotModal: () => void;
}

export const InventoryPanel: React.FC<InventoryPanelProps> = ({
  state,
  humanAgent,
  isHumanTurn,
  currentRoom,
  collapsed,
  onToggleCollapse,
  onDisarmTrap,
  onPlayUtility,
  onOpenRobotModal,
}) => {
  const actionsAllowed = isHumanTurn && state.phase === 'agent_action' && !state.turnActionsLocked;
  const cardStates = humanAgent.cards.map((card) => {
    const isRobot = card.type === 'robot';
    const isDisarmMatch = Boolean(
      actionsAllowed &&
        currentRoom?.trapRevealed &&
        !currentRoom.trapDisarmed &&
        BOOBY_TRAP_INFO[currentRoom.trap].requiredTool === card.type,
    );

    const isUtilityReady = Boolean(
      actionsAllowed &&
        card.category === 'utility' &&
        ((card.type === 'lock_pick' && humanAgent.inJail) ||
          (card.type === 'telephone' && state.guard.awake && !humanAgent.inJail) ||
          (card.type === 'bone' && state.dog.awake && !humanAgent.inJail) ||
          (card.type === 'radio_jammer' && state.guard.awake && !humanAgent.inJail) ||
          (card.type === 'dog_whistle' && state.dog.awake && !humanAgent.inJail) ||
          (card.type === 'jet_board' &&
            !state.hasMovedThisTurn &&
            state.remainingSteps > 0 &&
            !humanAgent.inJail)),
    );

    const isRobotReady = Boolean(
      isRobot &&
        actionsAllowed &&
        !humanAgent.inJail &&
        (!state.robotPassedThisTurn || isDisarmMatch),
    );

    const clickable = isDisarmMatch || isUtilityReady || isRobotReady;
    return { card, isRobot, isDisarmMatch, isUtilityReady, isRobotReady, clickable };
  });

  const playableCount = cardStates.filter((c) => c.clickable).length;

  return (
    <section
      aria-label="Agent Inventory"
      data-testid="inventory-panel"
      className={`fixed bottom-2.5 right-2.5 sm:bottom-3 sm:right-3 pointer-events-auto dossier-card rounded-[4px] overflow-hidden z-20 transition-all ${
        collapsed ? 'w-auto' : 'max-w-[336px] w-[min(336px,44vw)]'
      }`}
    >
      {/* Compact Header Toggle */}
      <button
        type="button"
        onClick={onToggleCollapse}
        className="w-full px-2.5 py-1 flex items-center justify-between gap-2.5 bg-[#181b20] hover:bg-[#232830] text-[#f6f2e8] transition-colors cursor-pointer"
      >
        <span className="flex items-center gap-1.5 font-display text-xs font-bold uppercase tracking-wider whitespace-nowrap">
          <Briefcase className="w-3 h-3 text-[#f5c242] shrink-0" />
          Tools ({humanAgent.cards.length})
          {playableCount > 0 && (
            <span className="px-1 py-0.2 rounded-[2px] bg-[#157f4d] text-[9px] font-mono-tabular font-bold text-[#f6f2e8]">
              {playableCount} READY
            </span>
          )}
        </span>
        <span className="flex items-center gap-1 text-[9px] font-mono-tabular text-[#cbc4b4]">
          [H]
          {collapsed ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
        </span>
      </button>

      {!collapsed && (
        <div className="p-1.5 flex flex-wrap items-center gap-1 bg-[#f6f2e8]">
          {cardStates.map(({ card, isRobot, isDisarmMatch, isUtilityReady, clickable }) => (
            <button
              key={card.uid}
              type="button"
              disabled={!clickable}
              title={card.description}
              onClick={() => {
                if (isDisarmMatch) {
                  onDisarmTrap();
                } else if (isRobot && !state.robotPassedThisTurn) {
                  onOpenRobotModal();
                } else if (isUtilityReady) {
                  onPlayUtility(card.uid);
                }
              }}
              className={`px-2 py-1 rounded-[3px] border text-left transition-colors leading-tight ${
                isDisarmMatch
                  ? 'bg-[#157f4d] hover:bg-[#10663d] border-[#181b20] text-[#f6f2e8] cursor-pointer font-bold'
                  : clickable
                    ? 'bg-[#d93829] hover:bg-[#b92b1d] border-[#181b20] text-[#f6f2e8] cursor-pointer font-bold'
                    : 'bg-[#ebe5d8] border-[#181b20]/25 text-[#4c4840]'
              }`}
            >
              <span className="text-[11px] font-bold whitespace-nowrap block">{card.name}</span>
              <span
                className={`text-[9px] font-mono-tabular uppercase whitespace-nowrap block ${
                  isDisarmMatch || clickable ? 'text-[#f6f2e8]/90' : 'text-[#7c766a]'
                }`}
              >
                {isDisarmMatch ? 'Disarm Now' : isRobot ? 'Robot' : card.category}
              </span>
            </button>
          ))}

          {humanAgent.cards.length === 0 && (
            <span className="text-[11px] text-[#6e685d] px-1 py-0.5">No Tool Cards left</span>
          )}
        </div>
      )}
    </section>
  );
};
