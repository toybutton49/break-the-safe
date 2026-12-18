/**
 * ============================================================================
 * ACTIVE GAMEPLAY HUD COMPOSITOR
 * ============================================================================
 * Orchestrates 7 cleanly separated, perimeter-mounted UI modules so the 3D
 * tabletop board remains the unmistakable center focus of the screen:
 *  1. Top-Left:      SafeClockWidget (Safe Countdown, 4 Key Slots, Facility)
 *  2. Top-Center:    SecurityStatusBar (GUARD OUT / DOG OUT threat board)
 *  3. Top-Right:     Utility Controls (Camera, Rules, Mute, Restart, Pause)
 *  4. Upper-Left:    MissionFeedPanel (Independent collapsible event log)
 *  5. Upper-Right:   SquadRosterWidget (Turn #, Active Agent & Squad stats)
 *  6. Bottom-Left:   TurnActionWidget (Roll/Crack/End, Dice, Move/Stay Put)
 *  7. Bottom-Right:  InventoryPanel (Dedicated standalone Tool Cards rack)
 */

import React, { useState } from 'react';
import {
  Camera,
  HelpCircle,
  Moon,
  Pause,
  RotateCcw,
  Send,
  Sun,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  canCrackSafe,
  canDisarmCurrentRoom,
  getTotalKeysCollected,
} from '../game/engine';
import { getMapById, getNodeMap } from '../game/maps';
import { AgentId, GameState } from '../game/types';
import { CameraPreset, LightingMood } from '../scene/BoardScene3D';
import { InventoryPanel } from './InventoryPanel';
import { MissionFeedPanel } from './MissionFeedPanel';
import { SafeClockWidget } from './SafeClockWidget';
import { SecurityStatusBar } from './SecurityStatusBar';
import { SquadRosterWidget } from './SquadRosterWidget';
import { TurnActionWidget } from './TurnActionWidget';
import { TurnFlowDirector } from './TurnFlowDirector';

interface GameHUDProps {
  state: GameState;
  muted: boolean;
  cameraPreset: CameraPreset;
  lightingMood: LightingMood;
  dockCollapsed: boolean;
  feedCollapsed: boolean;
  onToggleDock: () => void;
  onToggleFeed: () => void;
  onRollDice: () => void;
  onSelectDestination: (nodeId: string) => void;
  onSkipMove: () => void;
  onDisarmTrap: () => void;
  onPlayUtility: (cardUid: string) => void;
  onRobotRelay: (targetAgentId: AgentId, cardUid?: string) => void;
  onCrackSafe: () => void;
  onEndTurn: () => void;
  onCycleCamera: () => void;
  onToggleLightingMood: () => void;
  onToggleMute: () => void;
  onOpenRules: () => void;
  onPause: () => void;
  onRestart: () => void;
}

export const GameHUD: React.FC<GameHUDProps> = ({
  state,
  muted,
  cameraPreset,
  lightingMood,
  dockCollapsed,
  feedCollapsed,
  onToggleDock,
  onToggleFeed,
  onRollDice,
  onSelectDestination,
  onSkipMove,
  onDisarmTrap,
  onPlayUtility,
  onRobotRelay,
  onCrackSafe,
  onEndTurn,
  onCycleCamera,
  onToggleLightingMood,
  onToggleMute,
  onOpenRules,
  onPause,
  onRestart,
}) => {
  const [robotModalOpen, setRobotModalOpen] = useState(false);
  const [relayTarget, setRelayTarget] = useState<AgentId | ''>('');
  const [relayCardUid, setRelayCardUid] = useState<string>('');
  const [rosterCollapsed, setRosterCollapsed] = useState(false);

  const mapDef = getMapById(state.config.mapId);
  const nodeMap = getNodeMap(mapDef);
  const activeAgent = state.agents[state.activeAgentIndex];
  const humanAgent = state.agents.find((a) => !a.isCpu) ?? state.agents[0];
  const isHumanTurn = !activeAgent.isCpu && !state.matchOver;
  const keysFound = getTotalKeysCollected(state);
  const safeCheck = canCrackSafe(state);
  const disarmCheck = isHumanTurn
    ? canDisarmCurrentRoom(state, state.activeAgentIndex)
    : { canDisarm: false, method: null };
  const currentRoom = state.rooms[activeAgent.nodeId];

  const nonRobotCards = humanAgent.cards.filter((c) => c.type !== 'robot');
  const eligibleRelayTargets = state.agents.filter((a) => a.id !== humanAgent.id && !a.inJail);

  const reachableRoomNodes = state.reachableNodes
    .map((id) => nodeMap.get(id))
    .filter((n): n is NonNullable<typeof n> => Boolean(n))
    .filter(
      (n) =>
        n.kind === 'vault_room' ||
        n.kind === 'safe_room' ||
        n.kind === 'secret_room' ||
        n.kind === 'jail_release',
    );

  const canSkipMoveNow =
    isHumanTurn &&
    state.phase === 'agent_action' &&
    !state.hasMovedThisTurn &&
    state.reachableNodes.length > 0;

  const utilBtnClass =
    'h-8 rounded-[4px] bg-[#f6f2e8] hover:bg-[#e7e1d3] border-2 border-[#181b20] shadow-[2px_2px_0px_#181b20] text-[#16191d] flex items-center justify-center transition-colors cursor-pointer';

  return (
    <div className="fixed inset-0 z-20 pointer-events-none select-none">
      {/* 1. Top-Left: Compact Safe Countdown Clock & 4 Key Slots */}
      <SafeClockWidget
        timerSeconds={state.timerSeconds}
        keysFound={keysFound}
        mapName={mapDef.name}
      />

      {/* 2. Top-Center: Compact Guard & Dog Status + Live Turn Flow Director */}
      <SecurityStatusBar guard={state.guard} dog={state.dog} />
      <TurnFlowDirector state={state} />

      {/* 3. Top-Right: Compact System Controls */}
      <nav
        aria-label="Game Controls"
        className="fixed top-2.5 right-2.5 sm:right-3 pointer-events-auto flex items-center gap-1 z-20"
      >
        <button
          type="button"
          tabIndex={-1}
          onClick={(e) => {
            e.currentTarget.blur();
            onCycleCamera();
          }}
          aria-label={`Camera View: ${cameraPreset}`}
          title={`Camera: ${cameraPreset}`}
          className={`${utilBtnClass} dossier-btn px-2 gap-1 text-[11px] font-bold`}
        >
          <Camera className="w-3.5 h-3.5 text-[#d93829]" />
          <span className="hidden md:inline capitalize">{cameraPreset}</span>
        </button>

        <button
          type="button"
          tabIndex={-1}
          data-testid="toggle-lighting-btn"
          onClick={(e) => {
            e.currentTarget.blur();
            onToggleLightingMood();
          }}
          aria-label={`Lighting Mood: ${lightingMood === 'noir' ? 'Noir Heist' : 'Studio Daylight'}`}
          title="Toggle Lighting [L]"
          className={`${utilBtnClass} dossier-btn px-2 gap-1 text-[11px] font-bold ${
            lightingMood === 'noir' ? '!bg-[#181b20] !text-[#f5c242]' : ''
          }`}
        >
          {lightingMood === 'noir' ? (
            <Moon className="w-3.5 h-3.5 text-[#f5c242]" />
          ) : (
            <Sun className="w-3.5 h-3.5 text-[#c97810]" />
          )}
          <span className="hidden lg:inline">{lightingMood === 'noir' ? 'Noir' : 'Studio'}</span>
        </button>

        <button
          type="button"
          tabIndex={-1}
          onClick={(e) => {
            e.currentTarget.blur();
            onOpenRules();
          }}
          aria-label="Mission Rules"
          title="Mission Rules"
          className={`${utilBtnClass} w-8`}
        >
          <HelpCircle className="w-3.5 h-3.5" />
        </button>

        <button
          type="button"
          tabIndex={-1}
          onClick={(e) => {
            e.currentTarget.blur();
            onToggleMute();
          }}
          aria-label={muted ? 'Unmute Audio' : 'Mute Audio'}
          title="Mute [M]"
          className={`${utilBtnClass} w-8`}
        >
          {muted ? <VolumeX className="w-3.5 h-3.5 text-[#c92a1e]" /> : <Volume2 className="w-3.5 h-3.5" />}
        </button>

        <button
          type="button"
          tabIndex={-1}
          onClick={(e) => {
            e.currentTarget.blur();
            onRestart();
          }}
          aria-label="Restart Mission"
          title="Restart [R]"
          className={`${utilBtnClass} w-8`}
        >
          <RotateCcw className="w-3.5 h-3.5" />
        </button>

        <button
          type="button"
          tabIndex={-1}
          onClick={(e) => {
            e.currentTarget.blur();
            onPause();
          }}
          aria-label="Pause Game"
          title="Pause [P / Esc]"
          className={`${utilBtnClass} w-8`}
        >
          <Pause className="w-3.5 h-3.5" />
        </button>
      </nav>

      {/* 4. Upper-Left: Independent Undocked Mission Feed */}
      <MissionFeedPanel
        logs={state.logs}
        collapsed={feedCollapsed}
        onToggleCollapse={onToggleFeed}
      />

      {/* 5. Upper-Right: Independent Agent Squad Roster & Active Turn Identifier */}
      <SquadRosterWidget
        agents={state.agents}
        activeAgentIndex={state.activeAgentIndex}
        turnNumber={state.turnNumber}
        nodeMap={nodeMap}
        collapsed={rosterCollapsed}
        onToggleCollapse={() => setRosterCollapsed((v) => !v)}
      />

      {/* 6. Bottom-Left: Independent Turn Controls, Dice & Movement Prompts */}
      <TurnActionWidget
        state={state}
        isHumanTurn={isHumanTurn}
        safeReady={safeCheck.ready}
        canSkipMoveNow={canSkipMoveNow}
        reachableRoomNodes={reachableRoomNodes}
        currentRoom={currentRoom}
        disarmCheck={disarmCheck}
        onRollDice={onRollDice}
        onSelectDestination={onSelectDestination}
        onSkipMove={onSkipMove}
        onDisarmTrap={onDisarmTrap}
        onCrackSafe={onCrackSafe}
        onEndTurn={onEndTurn}
      />

      {/* 7. Bottom-Right: Dedicated Standalone Agent Inventory Panel */}
      <InventoryPanel
        state={state}
        humanAgent={humanAgent}
        isHumanTurn={isHumanTurn}
        currentRoom={currentRoom}
        collapsed={dockCollapsed}
        onToggleCollapse={onToggleDock}
        onDisarmTrap={onDisarmTrap}
        onPlayUtility={onPlayUtility}
        onOpenRobotModal={() => setRobotModalOpen(true)}
      />

      {/* Relay Robot Dispatch Popover */}
      {robotModalOpen && (
        <div className="fixed bottom-36 right-6 pointer-events-auto w-[330px] dossier-card rounded-[4px] p-4 z-30">
          <div className="flex items-center justify-between mb-2.5 border-b border-[#181b20]/15 pb-2">
            <h3 className="font-display text-base font-extrabold uppercase tracking-wide text-[#16191d]">
              Dispatch Relay Robot
            </h3>
            <button
              type="button"
              onClick={() => setRobotModalOpen(false)}
              className="text-xs font-bold text-[#5b564c] hover:text-[#16191d] cursor-pointer"
            >
              Close
            </button>
          </div>
          <label className="block text-[11px] font-bold uppercase tracking-wider text-[#5b564c] mb-1">
            Recipient Agent
          </label>
          <select
            aria-label="Robot Recipient"
            value={relayTarget}
            onChange={(e) => setRelayTarget(e.target.value as AgentId)}
            className="w-full mb-3 bg-[#ebe5d8] border-2 border-[#181b20] rounded-[3px] px-2.5 py-1.5 text-xs font-semibold text-[#16191d]"
          >
            <option value="">Choose recipient...</option>
            {eligibleRelayTargets.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name} ({nodeMap.get(a.nodeId)?.label ?? a.nodeId})
              </option>
            ))}
          </select>

          <label className="block text-[11px] font-bold uppercase tracking-wider text-[#5b564c] mb-1">
            Attach Tool Card (Optional)
          </label>
          <select
            aria-label="Attach Tool Card"
            value={relayCardUid}
            onChange={(e) => setRelayCardUid(e.target.value)}
            className="w-full mb-3.5 bg-[#ebe5d8] border-2 border-[#181b20] rounded-[3px] px-2.5 py-1.5 text-xs font-semibold text-[#16191d]"
          >
            <option value="">Send Robot Only</option>
            {nonRobotCards.map((c) => (
              <option key={c.uid} value={c.uid}>
                {c.name}
              </option>
            ))}
          </select>

          <button
            type="button"
            disabled={!relayTarget}
            onClick={() => {
              if (!relayTarget) return;
              onRobotRelay(relayTarget, relayCardUid || undefined);
              setRobotModalOpen(false);
              setRelayTarget('');
              setRelayCardUid('');
            }}
            className="w-full py-2 rounded-[3px] bg-[#d93829] hover:bg-[#b92b1d] disabled:opacity-40 text-[#f6f2e8] border-2 border-[#181b20] text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Send className="w-3.5 h-3.5" />
            Send Relay Robot
          </button>
        </div>
      )}
    </div>
  );
};
