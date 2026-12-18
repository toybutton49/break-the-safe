/**
 * ============================================================================
 * STANDALONE UI MODULE: COMPACT TURN CONTROLS & DICE READOUT (Bottom-Left)
 * ============================================================================
 * Slim, dynamic action pod taking minimal bottom-left screen real estate:
 *  - Primary Turn Button (Roll Dice / Crack Safe! / End Turn [E])
 *  - Crisp D10 & D6 Roll Readout
 *  - Dynamic pop-up strips ONLY when movement options or a revealed Booby Trap
 *    action are actively available.
 */

import React from 'react';
import { Dices, ShieldAlert, Sparkles } from 'lucide-react';
import { BOOBY_TRAP_INFO } from '../game/catalog';
import { BoardNode, GameState, RoomState } from '../game/types';

interface TurnActionWidgetProps {
  state: GameState;
  isHumanTurn: boolean;
  safeReady: boolean;
  canSkipMoveNow: boolean;
  reachableRoomNodes: BoardNode[];
  currentRoom: RoomState | undefined;
  disarmCheck: {
    canDisarm: boolean;
    method: 'card' | 'two_agents' | null;
  };
  onRollDice: () => void;
  onSelectDestination: (nodeId: string) => void;
  onSkipMove: () => void;
  onDisarmTrap: () => void;
  onCrackSafe: () => void;
  onEndTurn: () => void;
}

export const TurnActionWidget: React.FC<TurnActionWidgetProps> = ({
  state,
  isHumanTurn,
  safeReady,
  canSkipMoveNow,
  reachableRoomNodes,
  currentRoom,
  disarmCheck,
  onRollDice,
  onSelectDestination,
  onSkipMove,
  onDisarmTrap,
  onCrackSafe,
  onEndTurn,
}) => {
  const activeAgent = state.agents[state.activeAgentIndex];

  return (
    <section
      aria-label="Turn Actions and Dice"
      data-testid="turn-action-widget"
      className="fixed bottom-2.5 left-2.5 sm:bottom-3 sm:left-3 pointer-events-auto flex flex-col gap-1.5 max-w-[325px] w-[min(325px,44vw)] z-20"
    >
      {/* Dynamic Movement & Stay Put Strip (only appears while moving) */}
      {canSkipMoveNow && (
        <div className="dossier-card rounded-[4px] p-2 flex flex-col gap-1.5">
          <div className="flex items-center justify-between gap-2 text-[11px]">
            <span className="font-bold text-[#16191d]">
              Move {state.remainingSteps} {state.remainingSteps === 1 ? 'space' : 'spaces'}
            </span>
            <span className="text-[10px] text-[#5b564c]">Click 3D tile or pick</span>
          </div>
          <div className="flex flex-wrap items-center gap-1">
            {reachableRoomNodes.slice(0, 6).map((rn) => (
              <button
                key={rn.id}
                type="button"
                onClick={() => onSelectDestination(rn.id)}
                className="px-2 py-1 rounded-[3px] bg-[#157f4d] hover:bg-[#10663d] text-[#f6f2e8] border border-[#181b20] text-[11px] font-bold whitespace-nowrap transition-colors cursor-pointer"
              >
                {rn.label ?? rn.id}
              </button>
            ))}
            {reachableRoomNodes.length === 0 && state.reachableNodes[0] && (
              <button
                type="button"
                onClick={() => onSelectDestination(state.reachableNodes[0])}
                className="px-2 py-1 rounded-[3px] bg-[#1e50a2] hover:bg-[#173f82] text-[#f6f2e8] border border-[#181b20] text-[11px] font-bold whitespace-nowrap transition-colors cursor-pointer"
              >
                Advance
              </button>
            )}
            <button
              type="button"
              data-testid="skip-move-btn"
              onClick={onSkipMove}
              className="px-2 py-1 rounded-[3px] bg-[#e7e1d3] hover:bg-[#dbd3c1] text-[#16191d] border border-[#181b20] text-[11px] font-bold whitespace-nowrap transition-colors cursor-pointer"
            >
              Stay Put
            </button>
          </div>
        </div>
      )}

      {/* Dynamic Revealed Booby Trap Prompt (only appears when inside a trapped room) */}
      {isHumanTurn && currentRoom && currentRoom.trapRevealed && !currentRoom.trapDisarmed && (
        <div className="dossier-card rounded-[4px] p-2 bg-[#fdf2ef] flex flex-col gap-1.5">
          <div className="flex items-start gap-1.5 text-[11px] text-[#16191d]">
            <ShieldAlert className="w-3.5 h-3.5 text-[#d93829] shrink-0 mt-0.5" />
            <div className="leading-snug">
              <strong className="text-[#c92a1e]">{currentRoom.label}:</strong>{' '}
              {BOOBY_TRAP_INFO[currentRoom.trap].name} — {BOOBY_TRAP_INFO[currentRoom.trap].hint}
            </div>
          </div>
          {disarmCheck.canDisarm && (
            <button
              type="button"
              data-testid="disarm-trap-btn"
              onClick={onDisarmTrap}
              className="w-full py-1 px-2.5 rounded-[3px] bg-[#157f4d] hover:bg-[#10663d] text-[#f6f2e8] border border-[#181b20] text-[11px] font-bold whitespace-nowrap transition-colors cursor-pointer"
            >
              Disarm Trap &amp; Flip Top Secret
            </button>
          )}
        </div>
      )}

      {/* Compact Primary Action Button + Physical Dice Readout */}
      <div className="dossier-card rounded-[4px] p-1.5 flex items-center gap-1.5">
        {isHumanTurn && state.phase === 'await_roll' ? (
          <button
            type="button"
            data-testid="roll-dice-btn"
            onClick={onRollDice}
            className="flex-1 py-2 px-3 rounded-[3px] bg-[#d93829] hover:bg-[#b92b1d] text-[#f6f2e8] border-2 border-[#181b20] font-display font-extrabold text-sm tracking-wide uppercase flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
          >
            <Dices className="w-4 h-4 shrink-0" />
            Roll Dice
          </button>
        ) : isHumanTurn && safeReady ? (
          <button
            type="button"
            data-testid="crack-safe-btn"
            onClick={onCrackSafe}
            className="flex-1 py-2 px-3 rounded-[3px] bg-[#157f4d] hover:bg-[#10663d] text-[#f6f2e8] border-2 border-[#181b20] font-display font-extrabold text-sm tracking-wide uppercase flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
          >
            <Sparkles className="w-4 h-4 shrink-0" />
            Crack Safe!
          </button>
        ) : isHumanTurn && state.phase === 'agent_action' && canSkipMoveNow ? (
          <div className="flex-1 py-2 px-2.5 rounded-[3px] bg-[#f4efe2] border border-[#157f4d] text-[11px] font-bold text-[#157f4d] text-center truncate">
            Pick a glowing tile or Stay Put
          </div>
        ) : isHumanTurn && state.phase === 'agent_action' ? (
          <button
            type="button"
            data-testid="end-turn-btn"
            onClick={onEndTurn}
            className="flex-1 py-2 px-3 rounded-[3px] bg-[#181b20] hover:bg-[#2a2f38] text-[#f6f2e8] border-2 border-[#181b20] font-display font-extrabold text-sm tracking-wide uppercase transition-colors whitespace-nowrap cursor-pointer"
          >
            {state.turnActionsLocked ? 'Turn Over · End [E]' : 'End Turn [E]'}
          </button>
        ) : (
          <div className="flex-1 py-2 px-2.5 rounded-[3px] bg-[#ebe5d8] border border-[#181b20]/40 text-[11px] font-bold text-[#35322c] text-center truncate">
            {state.phase === 'rolling_dice'
              ? 'Rolling 3D Dice...'
              : `${activeAgent.name} (CPU)...`}
          </div>
        )}

        {/* Compact D10 / D6 Readout */}
        <div className="shrink-0 flex items-center gap-1.5 px-2 py-1 rounded-[3px] bg-[#181b20] text-[#f6f2e8]">
          <div className="text-center min-w-[30px]">
            <div className="text-[8px] font-bold uppercase tracking-wider text-[#b4aea2]">D10</div>
            <div className="font-mono-tabular text-xs font-bold text-[#f5c242]" data-testid="d10-result">
              {state.lastRoll ? state.lastRoll.agentFace.label : '--'}
            </div>
          </div>
          <div className="w-px h-6 bg-white/20" />
          <div className="text-center min-w-[22px]">
            <div className="text-[8px] font-bold uppercase tracking-wider text-[#b4aea2]">D6</div>
            <div className="font-mono-tabular text-xs font-bold text-[#f6f2e8]" data-testid="d6-result">
              {state.lastRoll ? state.lastRoll.securityDieValue : '--'}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
