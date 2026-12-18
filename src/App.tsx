/**
 * ============================================================================
 * BREAK THE SAFE 3D — Application Root & Match Coordinator
 * ============================================================================
 * Connects the single-mounted 3D Three.js BoardScene3D canvas, deterministic
 * Break the Safe game engine, automated cooperative CPU Helper sequencer,
 * procedural Web Audio foley, Safe countdown clock, challenge-based cosmetic
 * & map progression, and React HUD/Modal overlays.
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { GameHUD } from './components/GameHUD';
import {
  ChallengesModal,
  GameOverModal,
  PauseModal,
  RulesModal,
  SkinsLockerModal,
} from './components/Modals';
import { TitleScreen } from './components/TitleScreen';
import { soundEngine } from './game/audio';
import { chooseCpuAction } from './game/cpuAi';
import {
  crackSafeAndFinish,
  createInitialGameState,
  disarmCurrentRoomTrap,
  endCurrentTurn,
  moveActiveAgent,
  playUtilityCard,
  resolveDiceRoll,
  rollDice,
  skipActiveAgentMove,
  triggerTimeOutDefeat,
  useRobotRelay,
} from './game/engine';
import {
  equipAgentSkin,
  equipDiceSkin,
  equipGuardSkin,
  equipHoundSkin,
  evaluateMatchProgression,
  loadProgression,
  saveProgression,
} from './game/progression';
import {
  AgentSkinId,
  DiceRollResult,
  DiceSkinId,
  GameConfig,
  GameState,
  GuardSkinId,
  HoundSkinId,
  PlayerProgression,
  ShellState,
} from './game/types';
import { BoardScene3D, CameraPreset, LightingMood } from './scene/BoardScene3D';

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<BoardScene3D | null>(null);

  const [progression, setProgression] = useState<PlayerProgression>(() => loadProgression());
  const [shellState, setShellState] = useState<ShellState>('title');

  // Authentic Break the Safe Setup selections (Map + Squad Size)
  const [selectedMapId, setSelectedMapId] = useState<string>('bedrock_complex');
  const [squadSize, setSquadSize] = useState<2 | 3 | 4>(3);

  // Active Match State
  const [gameState, setGameState] = useState<GameState | null>(null);
  const gameStateRef = useRef<GameState | null>(null);
  const shellStateRef = useRef<ShellState>('title');

  // UI overlays & preferences
  const [activeModal, setActiveModal] = useState<'none' | 'locker' | 'challenges' | 'rules'>('none');
  const [muted, setMuted] = useState(false);
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>('tactical');
  const [lightingMood, setLightingMood] = useState<LightingMood>('studio');
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [feedCollapsed, setFeedCollapsed] = useState(true);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const progressionRef = useRef(progression);
  useEffect(() => {
    progressionRef.current = progression;
    saveProgression(progression);
  }, [progression]);

  useEffect(() => {
    gameStateRef.current = gameState;
    if (gameState && sceneRef.current) {
      sceneRef.current.syncGameState(gameState);
    }
  }, [gameState]);

  useEffect(() => {
    shellStateRef.current = shellState;
    document.body.dataset.state = shellState;
    if (sceneRef.current) {
      sceneRef.current.setShellState(shellState, selectedMapId);
    }
  }, [shellState, selectedMapId]);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
  }, []);

  useEffect(() => {
    if (!toastMessage) return;
    const t = window.setTimeout(() => setToastMessage(null), 3200);
    return () => window.clearTimeout(t);
  }, [toastMessage]);

  // Finalize progression, sequential map unlocks, cosmetic skin unlocks & Mission Log
  const finalizeMatchIfOver = useCallback(
    (next: GameState): GameState => {
      if (!next.matchOver || !next.matchStats) return next;
      const {
        progression: updatedProg,
        newlyUnlockedChallenges,
        newlyUnlockedRewards,
      } = evaluateMatchProgression(progressionRef.current, next, next.matchStats.won);

      setProgression(updatedProg);
      setShellState('gameover');

      if (newlyUnlockedRewards.length > 0) {
        showToast(`Unlocked: ${newlyUnlockedRewards[0]}!`);
      }
      if (next.matchStats.won) {
        soundEngine.playVictory();
      } else {
        soundEngine.playDefeat();
      }

      return {
        ...next,
        matchStats: {
          ...next.matchStats,
          newlyUnlockedChallenges,
          newlyUnlockedRewards,
        },
      };
    },
    [showToast],
  );

  const applyStateUpdate = useCallback(
    (updater: (prev: GameState) => GameState) => {
      setGameState((prev) => {
        if (!prev) return prev;
        const prevEventSeq = prev.lastVisualEvent?.seq ?? 0;
        const next = updater(prev);
        if (next.lastVisualEvent && next.lastVisualEvent.seq !== prevEventSeq) {
          const t = next.lastVisualEvent.type;
          if (t === 'trap_reveal') soundEngine.playTrapReveal();
          else if (t === 'trap_disarm') soundEngine.playDisarm();
          else if (t === 'key_found') soundEngine.playKeyFound();
          else if (t === 'caught' || t === 'stun') soundEngine.playCaughtSiren();
          else if (t === 'jailbreak') soundEngine.playJailbreak();
        }
        if (next.matchOver && !prev.matchOver) {
          return finalizeMatchIfOver(next);
        }
        return next;
      });
    },
    [finalizeMatchIfOver],
  );

  // Stable refs for 3D scene callbacks so WebGL canvas mounts exactly once
  const handleSelectNodeRef = useRef<(nodeId: string) => void>(() => {});
  const handleDiceSettledRef = useRef<(roll: DiceRollResult) => void>(() => {});

  handleSelectNodeRef.current = (nodeId: string) => {
    const cur = gameStateRef.current;
    if (!cur || cur.matchOver || shellStateRef.current !== 'playing') return;
    if (cur.agents[cur.activeAgentIndex].isCpu) return;
    soundEngine.playStep();
    applyStateUpdate((s) => moveActiveAgent(s, nodeId));
  };

  handleDiceSettledRef.current = (roll: DiceRollResult) => {
    applyStateUpdate((s) => resolveDiceRoll(s, roll));
  };

  // Mount Three.js BoardScene3D ONCE for the lifetime of the app
  useEffect(() => {
    const mount = canvasMountRef.current;
    if (!mount) return;
    const scene3d = new BoardScene3D(mount, {
      onSelectNode: (nodeId) => handleSelectNodeRef.current(nodeId),
      onDiceBounce: () => soundEngine.playDiceClack(0.95 + Math.random() * 0.15),
      onDiceSettled: (roll) => handleDiceSettledRef.current(roll),
    });
    sceneRef.current = scene3d;
    scene3d.setShellState(shellStateRef.current, selectedMapId);
    scene3d.applySkins(progressionRef.current.equippedSkins);
    if (gameStateRef.current) {
      scene3d.syncGameState(gameStateRef.current);
    }

    return () => {
      scene3d.dispose();
      sceneRef.current = null;
    };
  }, []);

  // Preview map & equipped Agent/Guard/Dog/Dice skins live on Title screen
  useEffect(() => {
    if (sceneRef.current) {
      if (shellState === 'title') {
        sceneRef.current.loadMap(selectedMapId);
      }
      sceneRef.current.applySkins(progression.equippedSkins);
    }
  }, [selectedMapId, progression.equippedSkins, shellState]);

  useEffect(() => {
    sceneRef.current?.setLightingMood(lightingMood);
  }, [lightingMood]);

  const handleToggleLightingMood = useCallback(() => {
    setLightingMood((prev) => (prev === 'studio' ? 'noir' : 'studio'));
    soundEngine.playUiClick();
  }, []);

  const startMission = useCallback(
    (overrideConfig?: Partial<GameConfig>) => {
      const prog = progressionRef.current;
      const mapId = overrideConfig?.mapId ?? selectedMapId;
      if (!prog.unlockedMapIds.includes(mapId)) return;

      const config: GameConfig = {
        mapId,
        squadSize: overrideConfig?.squadSize ?? squadSize,
        skins: prog.equippedSkins,
      };
      const fresh = createInitialGameState(config);
      document.body.dataset.state = 'playing';
      (document.activeElement as HTMLElement | null)?.blur?.();
      setActiveModal('none');
      setDockCollapsed(false);
      setFeedCollapsed(true);
      setGameState(fresh);
      setShellState('playing');
      soundEngine.playUiClick();
    },
    [selectedMapId, squadSize],
  );

  // Support ?autostart=1 for rapid testing
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      startMission();
    }
  }, [startMission]);

  // Launch 3D Physics Dice Roll
  const triggerRoll = useCallback(() => {
    const cur = gameStateRef.current;
    if (!cur || cur.matchOver || cur.phase !== 'await_roll') return;
    const result = rollDice();
    soundEngine.playDiceClack(1.1);
    setGameState((prev) => (prev ? { ...prev, phase: 'rolling_dice' } : prev));
    if (sceneRef.current) {
      sceneRef.current.launchPhysicsDice(result);
    } else {
      handleDiceSettledRef.current(result);
    }
  }, []);

  // Safe Countdown Timer (1Hz with official Page 2 Mattel Electronic Safe beep cadence)
  useEffect(() => {
    if (shellState !== 'playing') return;
    const interval = window.setInterval(() => {
      setGameState((prev) => {
        if (!prev || prev.matchOver) return prev;
        const nextSec = prev.timerSeconds - 1;
        if (nextSec <= 0) {
          return finalizeMatchIfOver(triggerTimeOutDefeat(prev));
        }
        if (nextSec <= 10) {
          // Final 10 seconds: double beep every second
          soundEngine.playSafeDoubleTick(true);
        } else if (nextSec <= 60) {
          // Final minute: single beep every second
          soundEngine.playSafeTick(true);
        } else if (nextSec % 300 === 0) {
          // Every 5 minutes: double beep
          soundEngine.playSafeDoubleTick(false);
        } else if (nextSec % 60 === 0) {
          // Every 1 minute: single beep
          soundEngine.playSafeTick(false);
        }
        return { ...prev, timerSeconds: nextSec };
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [shellState, finalizeMatchIfOver]);

  // Automated Cooperative CPU Helper Turn Sequencer
  useEffect(() => {
    if (shellState !== 'playing' || !gameState || gameState.matchOver) return;
    const active = gameState.agents[gameState.activeAgentIndex];
    if (!active || !active.isCpu) return;

    if (gameState.phase === 'await_roll') {
      const t = window.setTimeout(() => {
        triggerRoll();
      }, 850);
      return () => window.clearTimeout(t);
    }

    if (gameState.phase === 'agent_action') {
      const t = window.setTimeout(() => {
        const decision = chooseCpuAction(gameState);
        if (decision.kind === 'crack_safe') {
          applyStateUpdate((s) => crackSafeAndFinish(s));
        } else if (decision.kind === 'disarm') {
          applyStateUpdate((s) => disarmCurrentRoomTrap(s));
        } else if (decision.kind === 'utility') {
          soundEngine.playUiClick();
          applyStateUpdate((s) => playUtilityCard(s, decision.cardUid));
        } else if (decision.kind === 'robot_relay') {
          soundEngine.playUiClick();
          applyStateUpdate((s) => useRobotRelay(s, decision.targetAgentId, decision.cardUid));
        } else if (decision.kind === 'move') {
          soundEngine.playStep();
          applyStateUpdate((s) => moveActiveAgent(s, decision.destinationNodeId));
        } else if (decision.kind === 'skip_move') {
          applyStateUpdate((s) => skipActiveAgentMove(s));
        } else {
          applyStateUpdate((s) => endCurrentTurn(s));
        }
      }, 950);
      return () => window.clearTimeout(t);
    }
  }, [shellState, gameState, triggerRoll, applyStateUpdate]);

  const handleCycleCamera = useCallback(() => {
    setCameraPreset((prev) => {
      const order: CameraPreset[] = ['tactical', 'overhead', 'cinematic'];
      const next = order[(order.indexOf(prev) + 1) % order.length];
      sceneRef.current?.setCameraPreset(next);
      return next;
    });
    soundEngine.playUiClick();
  }, []);

  // Unified Keyboard Shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) return;
      const key = e.key.toLowerCase();

      if (shellStateRef.current === 'title' && activeModal === 'none') {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          startMission();
        }
        return;
      }

      if (e.key === 'Escape') {
        if (activeModal !== 'none') {
          setActiveModal('none');
          return;
        }
        if (shellStateRef.current === 'playing') {
          setShellState('paused');
        } else if (shellStateRef.current === 'paused') {
          setShellState('playing');
        }
        return;
      }

      if (key === 'm') {
        setMuted(soundEngine.toggleMute());
        return;
      }

      if (key === 'l' && activeModal === 'none') {
        handleToggleLightingMood();
        return;
      }

      if (shellStateRef.current !== 'playing' || activeModal !== 'none') return;

      if (key === 'c') {
        handleCycleCamera();
        return;
      }
      if (key === 'p') {
        setShellState('paused');
        return;
      }
      if (key === 'h') {
        setDockCollapsed((v) => !v);
        return;
      }
      if (key === 'r') {
        startMission();
        return;
      }

      const cur = gameStateRef.current;
      if (!cur || cur.matchOver || cur.agents[cur.activeAgentIndex].isCpu) return;

      if (e.key === ' ' && cur.phase === 'await_roll') {
        e.preventDefault();
        triggerRoll();
      } else if (key === 'e' && cur.phase === 'agent_action') {
        applyStateUpdate((s) => endCurrentTurn(s));
      } else if (
        (key === 'w' || key === 'a' || key === 's' || key === 'd' || e.key.startsWith('Arrow')) &&
        cur.phase === 'agent_action' &&
        !cur.hasMovedThisTurn &&
        !cur.turnActionsLocked &&
        cur.reachableNodes.length > 0
      ) {
        e.preventDefault();
        handleSelectNodeRef.current(cur.reachableNodes[0]);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    activeModal,
    startMission,
    triggerRoll,
    applyStateUpdate,
    handleToggleLightingMood,
    handleCycleCamera,
  ]);

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#ddd6c7]">
      {/* Isolated WebGL Mount Container — Never re-mounts on React HUD updates */}
      <div
        ref={canvasMountRef}
        data-testid="board-canvas-mount"
        className="fixed inset-0 w-full h-full"
      />

      {/* Toast Notification Banner */}
      {toastMessage && (
        <div className="fixed top-[68px] left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-md bg-[#181b20] border-2 border-[#181b20] text-[#f6f2e8] text-xs font-bold tracking-wide shadow-[3px_3px_0px_#d93829] pointer-events-none">
          {toastMessage}
        </div>
      )}

      {/* Title Screen */}
      {shellState === 'title' && (
        <TitleScreen
          selectedMapId={selectedMapId}
          squadSize={squadSize}
          lightingMood={lightingMood}
          progression={progression}
          onSelectMap={setSelectedMapId}
          onChangeSquadSize={setSquadSize}
          onToggleLightingMood={handleToggleLightingMood}
          onStartMission={() => startMission()}
          onOpenLocker={() => setActiveModal('locker')}
          onOpenChallenges={() => setActiveModal('challenges')}
          onOpenRules={() => setActiveModal('rules')}
        />
      )}

      {/* Active Gameplay HUD */}
      {shellState === 'playing' && gameState && (
        <GameHUD
          state={gameState}
          muted={muted}
          cameraPreset={cameraPreset}
          lightingMood={lightingMood}
          dockCollapsed={dockCollapsed}
          feedCollapsed={feedCollapsed}
          onToggleDock={() => setDockCollapsed((v) => !v)}
          onToggleFeed={() => setFeedCollapsed((v) => !v)}
          onRollDice={triggerRoll}
          onSelectDestination={(nodeId) => handleSelectNodeRef.current(nodeId)}
          onSkipMove={() => {
            soundEngine.playUiClick();
            applyStateUpdate((s) => skipActiveAgentMove(s));
          }}
          onDisarmTrap={() => applyStateUpdate((s) => disarmCurrentRoomTrap(s))}
          onPlayUtility={(uid) => {
            soundEngine.playUiClick();
            applyStateUpdate((s) => playUtilityCard(s, uid));
          }}
          onRobotRelay={(targetId, cardUid) => {
            soundEngine.playUiClick();
            applyStateUpdate((s) => useRobotRelay(s, targetId, cardUid));
          }}
          onCrackSafe={() => applyStateUpdate((s) => crackSafeAndFinish(s))}
          onEndTurn={() => {
            soundEngine.playUiClick();
            applyStateUpdate((s) => endCurrentTurn(s));
          }}
          onCycleCamera={handleCycleCamera}
          onToggleLightingMood={handleToggleLightingMood}
          onToggleMute={() => setMuted(soundEngine.toggleMute())}
          onOpenRules={() => setActiveModal('rules')}
          onPause={() => setShellState('paused')}
          onRestart={() => startMission()}
        />
      )}

      {/* Pause Modal — Cleanly excludes Armory */}
      {shellState === 'paused' && activeModal === 'none' && (
        <PauseModal
          onResume={() => setShellState('playing')}
          onRestart={() => startMission()}
          onReturnTitle={() => {
            setShellState('title');
            setGameState(null);
          }}
        />
      )}

      {/* Game Over Modal */}
      {shellState === 'gameover' && gameState?.matchStats && (
        <GameOverModal
          stats={gameState.matchStats}
          onPlayAgain={() => startMission()}
          onReturnTitle={() => {
            setShellState('title');
            setGameState(null);
          }}
        />
      )}

      {/* Skins Locker / Challenges / Field Manual Modals */}
      {activeModal === 'locker' && (
        <SkinsLockerModal
          progression={progression}
          onClose={() => setActiveModal('none')}
          onEquipAgentSkin={(skin: AgentSkinId) => {
            soundEngine.playUiClick();
            setProgression((p) => equipAgentSkin(p, skin));
          }}
          onEquipGuardSkin={(skin: GuardSkinId) => {
            soundEngine.playUiClick();
            setProgression((p) => equipGuardSkin(p, skin));
          }}
          onEquipHoundSkin={(skin: HoundSkinId) => {
            soundEngine.playUiClick();
            setProgression((p) => equipHoundSkin(p, skin));
          }}
          onEquipDiceSkin={(skin: DiceSkinId) => {
            soundEngine.playUiClick();
            setProgression((p) => equipDiceSkin(p, skin));
          }}
        />
      )}

      {activeModal === 'challenges' && (
        <ChallengesModal
          progression={progression}
          onClose={() => setActiveModal('none')}
        />
      )}

      {activeModal === 'rules' && <RulesModal onClose={() => setActiveModal('none')} />}
    </div>
  );
}
