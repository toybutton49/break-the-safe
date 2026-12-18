/**
 * ============================================================================
 * DYNAMIC TURN FLOW DIRECTOR (Top-Center Slim Guidance Strip)
 * ============================================================================
 * Gives players instant, effortless situational awareness of the Break the Safe
 * turn loop without having to read a scrolling log:
 *  - Shows whose turn it is (color swatch + Agent name)
 *  - Shows a crisp 3-stage Break the Safe stepper: ROLL -> MOVE -> ACT
 *  - Displays a dynamic 1-line live callout describing what just happened
 *    (during CPU turns / Security moves / trap flips) or what to do next.
 */

import React from 'react';
import { ArrowRight, Check } from 'lucide-react';
import { BOOBY_TRAP_INFO, TOOL_CARD_DEFS } from '../game/catalog';
import { canCrackSafe, canDisarmCurrentRoom, getTotalKeysCollected } from '../game/engine';
import { GameState } from '../game/types';

interface TurnFlowDirectorProps {
  state: GameState;
}

export const TurnFlowDirector: React.FC<TurnFlowDirectorProps> = ({ state }) => {
  const activeAgent = state.agents[state.activeAgentIndex];
  const isHuman = !activeAgent.isCpu;
  const currentRoom = state.rooms[activeAgent.nodeId];
  const keysFound = getTotalKeysCollected(state);
  const safeCheck = canCrackSafe(state);
  const disarmCheck = canDisarmCurrentRoom(state, state.activeAgentIndex);
  const latestLog = state.logs[0];

  // Determine current step index: 0 = Roll, 1 = Move, 2 = Act / End Turn
  const stepIndex: 0 | 1 | 2 =
    state.phase === 'await_roll' || state.phase === 'rolling_dice'
      ? 0
      : !state.hasMovedThisTurn && state.reachableNodes.length > 0
        ? 1
        : 2;

  // Compute crisp, dynamic 1-line live guidance / narration
  let callout = '';
  let tone: 'neutral' | 'action' | 'warn' | 'good' | 'danger' = 'neutral';

  if (state.matchOver) {
    callout = state.matchStats?.won
      ? 'Safe disarmed — Mission Accomplished!'
      : 'Safe countdown expired — Mission Failed.';
    tone = state.matchStats?.won ? 'good' : 'danger';
  } else if (!isHuman) {
    // Live narration of what the CPU helper is doing right now
    if (state.phase === 'await_roll') {
      callout = `${activeAgent.name} (CPU) preparing to roll dice...`;
    } else if (state.phase === 'rolling_dice') {
      callout = `${activeAgent.name} (CPU) rolling D10 & D6...`;
    } else if (stepIndex === 1 && state.remainingSteps > 0) {
      callout = `${activeAgent.name} rolled ${state.remainingSteps} — choosing a move...`;
    } else if (latestLog && latestLog.turn === state.turnNumber) {
      callout = `${latestLog.actor}: ${latestLog.text}`;
      tone =
        latestLog.tone === 'danger'
          ? 'danger'
          : latestLog.tone === 'success'
            ? 'good'
            : latestLog.tone === 'warning'
              ? 'warn'
              : 'neutral';
    } else {
      callout = `${activeAgent.name} (CPU) planning next move...`;
    }
  } else if (state.phase === 'await_roll') {
    if (activeAgent.inJail) {
      callout = 'In Jail — Roll dice (Guard/Dog still move, UNLOCK frees all!)';
      tone = 'warn';
    } else if (safeCheck.ready) {
      callout = 'All 4 Keys at Start/Finish — Roll or Crack Safe!';
      tone = 'good';
    } else if (state.guard.awake || state.dog.awake) {
      callout = 'Roll Dice — Active Guard/Dog moves FIRST, then you move.';
      tone = 'action';
    } else {
      callout = 'Roll Dice [Space] to begin your turn.';
      tone = 'action';
    }
  } else if (state.phase === 'rolling_dice') {
    callout = 'Rolling 3D Agent (D10) & Security (D6) dice...';
  } else if (safeCheck.ready) {
    callout = 'All 4 Keys & every Agent at Start/Finish — Click Crack Safe!';
    tone = 'good';
  } else if (state.turnActionsLocked) {
    callout = latestLog
      ? `${latestLog.text} · Click End Turn [E].`
      : 'Turn over per official rules — Click End Turn [E].';
    tone = 'warn';
  } else if (stepIndex === 1) {
    callout = `Rolled ${state.remainingSteps} — Click a glowing tile to move, or Stay Put.`;
    tone = 'action';
  } else if (currentRoom && currentRoom.trapRevealed && !currentRoom.trapDisarmed) {
    const trapInfo = BOOBY_TRAP_INFO[currentRoom.trap];
    if (disarmCheck.canDisarm) {
      callout = `Disarm ${trapInfo.name} now to flip the Top Secret tile!`;
      tone = 'good';
    } else if (trapInfo.requiredTool === 'two_agents') {
      callout = `${trapInfo.name} needs a 2nd Agent in ${currentRoom.label} — End Turn [E].`;
      tone = 'warn';
    } else {
      const toolName = TOOL_CARD_DEFS[trapInfo.requiredTool].name;
      callout = `${trapInfo.name} needs ${toolName} — Relay via Robot or End Turn [E].`;
      tone = 'warn';
    }
  } else if (activeAgent.inJail) {
    callout = 'In Jail — Play Lock Pick or End Turn [E] (allies can enter Jail Release).';
    tone = 'warn';
  } else if (keysFound >= 4) {
    callout = 'All 4 Keys recovered! Regroup all Agents at Start/Finish · End Turn [E].';
    tone = 'good';
  } else if (latestLog && latestLog.turn === state.turnNumber && latestLog.tone === 'danger') {
    callout = `${latestLog.text} · End Turn [E]`;
    tone = 'danger';
  } else {
    callout = 'Use a highlighted Tool Card or click End Turn [E].';
  }

  const toneBorder =
    tone === 'danger'
      ? 'border-[#d93829] bg-[#fdf2f0]'
      : tone === 'good'
        ? 'border-[#157f4d] bg-[#effaf3]'
        : tone === 'warn'
          ? 'border-[#c97810] bg-[#fef9ee]'
          : tone === 'action'
            ? 'border-[#181b20] bg-[#f6f2e8]'
            : 'border-[#181b20]/80 bg-[#f6f2e8]/95';

  const steps = ['Roll', 'Move', 'Act'];

  return (
    <div
      role="status"
      aria-live="polite"
      data-testid="turn-flow-director"
      className={`fixed top-[50px] left-1/2 -translate-x-1/2 z-20 pointer-events-none flex items-center gap-2.5 px-2.5 py-1 rounded-[4px] border-2 shadow-[2px_2px_0px_#181b20] max-w-[min(680px,62vw)] transition-colors ${toneBorder}`}
    >
      {/* Active Agent Identity Chip */}
      <div className="flex items-center gap-1.5 shrink-0 pr-2 border-r border-[#181b20]/20">
        <span
          className="w-2.5 h-2.5 rounded-[2px] border border-[#181b20] shrink-0"
          style={{ backgroundColor: activeAgent.accentHex }}
        />
        <span className="font-display text-xs font-extrabold uppercase tracking-wide text-[#16191d] whitespace-nowrap">
          {activeAgent.name}
        </span>
      </div>

      {/* Crisp 3-Step Turn Progress Stepper */}
      <div className="hidden md:flex items-center gap-1 shrink-0 pr-2 border-r border-[#181b20]/20">
        {steps.map((label, idx) => {
          const done = idx < stepIndex;
          const current = idx === stepIndex;
          return (
            <React.Fragment key={label}>
              <span
                className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-[2px] font-mono-tabular text-[10px] font-bold uppercase ${
                  current
                    ? 'bg-[#181b20] text-[#f5c242]'
                    : done
                      ? 'bg-[#157f4d]/15 text-[#157f4d]'
                      : 'text-[#7c766a]'
                }`}
              >
                {done && <Check className="w-2.5 h-2.5" />}
                {label}
              </span>
              {idx < steps.length - 1 && <ArrowRight className="w-2.5 h-2.5 text-[#9a9386]" />}
            </React.Fragment>
          );
        })}
      </div>

      {/* Live 1-Line Contextual Flow Callout */}
      <span
        data-testid="flow-callout"
        className="text-[11px] font-semibold text-[#16191d] truncate"
      >
        {callout}
      </span>
    </div>
  );
};
