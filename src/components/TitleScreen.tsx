/**
 * ============================================================================
 * TITLE SCREEN — Mid-Century Spy-Fi Mission Briefing Dossier
 * ============================================================================
 * Authentic cooperative Break the Safe mission configuration panel framed over
 * the live sunlit 3D architectural tabletop diorama:
 *  - Squad Size Selector (2 / 3 / 4 Agents — official 15m / 22m / 30m timers)
 *  - Sequential Facility Blueprint Selector (beat previous map to unlock next)
 *  - Customize Skins Locker (Agents, Guard, Dog, Dice)
 *  - Challenges & Official Mission Log
 *  - Authentic Break the Safe Field Manual
 */

import React from 'react';
import { Award, CheckCircle2, Lock, Moon, Palette, Play, Shield, Sun, Users } from 'lucide-react';
import {
  AGENT_LIST,
  AGENT_SKINS,
  CHALLENGES,
  DICE_SKINS,
  GUARD_SKINS,
  HOUND_SKINS,
} from '../game/catalog';
import { BOARD_MAP_LIST } from '../game/maps';
import { PlayerProgression } from '../game/types';
import { LightingMood } from '../scene/BoardScene3D';

interface TitleScreenProps {
  selectedMapId: string;
  squadSize: 2 | 3 | 4;
  lightingMood: LightingMood;
  progression: PlayerProgression;
  onSelectMap: (mapId: string) => void;
  onChangeSquadSize: (size: 2 | 3 | 4) => void;
  onToggleLightingMood: () => void;
  onStartMission: () => void;
  onOpenLocker: () => void;
  onOpenChallenges: () => void;
  onOpenRules: () => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  selectedMapId,
  squadSize,
  lightingMood,
  progression,
  onSelectMap,
  onChangeSquadSize,
  onToggleLightingMood,
  onStartMission,
  onOpenLocker,
  onOpenChallenges,
  onOpenRules,
}) => {
  const selectedMap = BOARD_MAP_LIST.find((m) => m.id === selectedMapId) ?? BOARD_MAP_LIST[0];
  const mapUnlocked = progression.unlockedMapIds.includes(selectedMap.id);

  const activeSquad = AGENT_LIST.slice(0, squadSize);
  const baseMinutes = squadSize === 2 ? 15 : squadSize === 3 ? 22 : 30;
  const scaledMinutes = Math.round(baseMinutes * selectedMap.timerScale);

  const totalUnlockedSkins =
    progression.unlockedAgentSkins.length +
    progression.unlockedGuardSkins.length +
    progression.unlockedHoundSkins.length +
    progression.unlockedDiceSkins.length;
  const totalSkins =
    AGENT_SKINS.length + GUARD_SKINS.length + HOUND_SKINS.length + DICE_SKINS.length;

  const equippedDiceName =
    DICE_SKINS.find((s) => s.id === progression.equippedSkins.diceSkin)?.name ?? 'Archival Ivory';
  const equippedAgentName =
    AGENT_SKINS.find((s) => s.id === progression.equippedSkins.agentSkin)?.name ?? 'Classic Enamel';

  return (
    <div className="fixed inset-0 z-20 pointer-events-none flex flex-col justify-between p-4 sm:p-6 lg:p-8 overflow-y-auto">
      {/* Top-Right Studio / Noir Lighting Mood Toggle over open diorama */}
      <div className="fixed top-4 right-4 sm:top-6 sm:right-6 pointer-events-auto z-30">
        <button
          type="button"
          data-testid="title-lighting-btn"
          onClick={onToggleLightingMood}
          aria-label={`Lighting Mood: ${lightingMood === 'noir' ? 'Noir Heist' : 'Studio Daylight'}`}
          title="Toggle Tabletop Lighting [L]"
          className={`dossier-btn h-9 px-3 rounded-[4px] border-2 border-[#181b20] shadow-[2px_2px_0px_#181b20] text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer ${
            lightingMood === 'noir'
              ? 'bg-[#181b20] text-[#f5c242] hover:bg-[#232730]'
              : 'bg-[#f6f2e8] text-[#16191d] hover:bg-[#e7e1d3]'
          }`}
        >
          {lightingMood === 'noir' ? (
            <Moon className="w-3.5 h-3.5 text-[#f5c242]" />
          ) : (
            <Sun className="w-3.5 h-3.5 text-[#c97810]" />
          )}
          <span>{lightingMood === 'noir' ? 'Noir Heist' : 'Studio Light'}</span>
        </button>
      </div>

      {/* Left-Anchored Tactile Spy Dossier leaving right side wide open for the 3D tabletop */}
      <div className="w-full max-w-[470px] pointer-events-auto flex flex-col gap-3.5 my-auto">
        {/* Bold Vintage Board Game Wordmark */}
        <div className="dossier-card-dark rounded-[4px] px-4 py-3.5 flex items-center gap-3.5 text-[#f6f2e8]">
          <svg viewBox="0 0 64 64" className="w-13 h-13 shrink-0" aria-hidden="true">
            <rect x="4" y="4" width="56" height="56" rx="4" fill="#d93829" stroke="#f6f2e8" strokeWidth="3" />
            <circle cx="32" cy="32" r="19" fill="#181b20" stroke="#f6f2e8" strokeWidth="3" />
            <circle cx="32" cy="32" r="7" fill="#f6f2e8" />
            <line x1="32" y1="9" x2="32" y2="21" stroke="#f6f2e8" strokeWidth="3" />
            <line x1="32" y1="43" x2="32" y2="55" stroke="#f6f2e8" strokeWidth="3" />
            <line x1="9" y1="32" x2="21" y2="32" stroke="#f6f2e8" strokeWidth="3" />
            <line x1="43" y1="32" x2="55" y2="32" stroke="#f6f2e8" strokeWidth="3" />
          </svg>
          <div>
            <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-wide uppercase leading-none text-[#f6f2e8]">
              BREAK THE SAFE <span className="text-[#f5c242]">3D</span>
            </h1>
            <p className="text-xs text-[#cbc4b4] mt-1 font-medium">
              Cooperative Espionage Board Game · {progression.completedMapIds.length}/{BOARD_MAP_LIST.length} Maps Cleared
            </p>
          </div>
        </div>

        {/* Archival Bone Mission Setup Card */}
        <div className="dossier-card rounded-[4px] p-4 sm:p-5 flex flex-col gap-4">
          {/* Row 1: Squad Size Selector (Blue Player + Cooperative CPU Helpers) */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#5b564c]">
                Squad Size (Co-Op Team)
              </span>
              <span className="font-mono-tabular text-xs font-bold text-[#d93829]">
                Safe Timer: {scaledMinutes}:00
              </span>
            </div>

            <div className="grid grid-cols-3 gap-1.5">
              {([2, 3, 4] as const).map((sz) => {
                const active = squadSize === sz;
                const mins = Math.round((sz === 2 ? 15 : sz === 3 ? 22 : 30) * selectedMap.timerScale);
                return (
                  <button
                    key={sz}
                    type="button"
                    aria-label={`${sz} Agents`}
                    onClick={() => onChangeSquadSize(sz)}
                    className={`p-2 rounded-[3px] border-2 text-center transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#181b20] border-[#181b20] text-[#f6f2e8]'
                        : 'bg-[#ebe5d8] border-[#181b20]/25 text-[#16191d] hover:border-[#181b20]'
                    }`}
                  >
                    <div className="font-display text-base font-extrabold leading-tight">
                      {sz} Agents
                    </div>
                    <div
                      className={`text-[10px] font-mono-tabular mt-0.5 ${
                        active ? 'text-[#f5c242]' : 'text-[#5b564c]'
                      }`}
                    >
                      {mins} min · {sz - 1} CPU
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Active Color-Coded Squad Lineup Strip */}
            <div className="mt-2 px-2.5 py-1.5 rounded-[3px] bg-[#ebe5d8] border border-[#181b20]/25 flex items-center justify-between gap-2 text-[11px]">
              <div className="flex items-center gap-2 flex-wrap">
                {activeSquad.map((ag, idx) => (
                  <span key={ag.id} className="inline-flex items-center gap-1 font-bold text-[#16191d]">
                    <span
                      className="w-2.5 h-2.5 rounded-[2px] border border-[#181b20]"
                      style={{ backgroundColor: ag.accentHex }}
                    />
                    {ag.name}
                    <span className="font-normal text-[#5b564c]">
                      {idx === 0 ? '(You)' : '(CPU)'}
                    </span>
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Row 2: Facility Blueprint Selector (Sequential Map Unlocks) */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#5b564c]">
                Facility Blueprint
              </span>
              <span className="text-[11px] font-semibold text-[#5b564c]">
                Beat maps in order to unlock
              </span>
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {BOARD_MAP_LIST.map((m) => {
                const unlocked = progression.unlockedMapIds.includes(m.id);
                const cleared = progression.completedMapIds.includes(m.id);
                const selected = m.id === selectedMapId;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => onSelectMap(m.id)}
                    className={`text-left p-2 rounded-[3px] border-2 transition-colors cursor-pointer ${
                      selected
                        ? 'bg-[#181b20] border-[#181b20] text-[#f6f2e8]'
                        : 'bg-[#ebe5d8] border-[#181b20]/25 text-[#16191d] hover:border-[#181b20]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-[11px] font-bold truncate">{m.name}</span>
                      {!unlocked ? (
                        <Lock className="w-3 h-3 text-[#d93829] shrink-0" />
                      ) : cleared ? (
                        <CheckCircle2 className="w-3 h-3 text-[#157f4d] shrink-0" />
                      ) : null}
                    </div>
                    <div
                      className={`text-[10px] mt-0.5 truncate ${
                        selected ? 'text-[#cbc4b4]' : 'text-[#5b564c]'
                      }`}
                    >
                      {unlocked ? m.difficultyLabel : 'Locked'}
                    </div>
                  </button>
                );
              })}
            </div>
            <p className="text-xs text-[#3b3832] mt-2 leading-snug">
              {mapUnlocked ? selectedMap.description : selectedMap.unlockHint}
            </p>
          </div>

          {/* Primary Action & Secondary Dossier Modals */}
          <div className="flex flex-col gap-2 pt-1">
            <button
              type="button"
              data-start="true"
              disabled={!mapUnlocked}
              onClick={onStartMission}
              className="dossier-btn w-full py-3 px-5 rounded-[3px] bg-[#d93829] hover:bg-[#b92b1d] disabled:opacity-45 text-[#f6f2e8] border-2 border-[#181b20] shadow-[3px_3px_0px_#181b20] font-display font-extrabold text-lg uppercase tracking-wider flex items-center justify-center gap-2 transition-all cursor-pointer"
            >
              <Play className="w-4 h-4 fill-current" />
              {mapUnlocked ? 'Start Mission' : `Beat Previous Map to Unlock`}
            </button>

            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                data-testid="open-skins-btn"
                onClick={onOpenLocker}
                className="py-2 px-3 rounded-[3px] bg-[#ebe5d8] hover:bg-[#dfd7c6] border border-[#181b20] text-xs font-bold text-[#16191d] flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
              >
                <Palette className="w-3.5 h-3.5 text-[#d93829]" />
                Skins ({totalUnlockedSkins}/{totalSkins})
              </button>
              <button
                type="button"
                data-testid="open-challenges-btn"
                onClick={onOpenChallenges}
                className="py-2 px-3 rounded-[3px] bg-[#ebe5d8] hover:bg-[#dfd7c6] border border-[#181b20] text-xs font-bold text-[#16191d] flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
              >
                <Award className="w-3.5 h-3.5 text-[#1e50a2]" />
                Challenges ({progression.unlockedChallengeIds.length}/{CHALLENGES.length})
              </button>
              <button
                type="button"
                onClick={onOpenRules}
                className="py-2 px-3 rounded-[3px] bg-[#ebe5d8] hover:bg-[#dfd7c6] border border-[#181b20] text-xs font-bold text-[#16191d] flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
              >
                <Shield className="w-3.5 h-3.5 text-[#157f4d]" />
                Rules
              </button>
            </div>
          </div>

          {/* Clean Metadata Footer */}
          <div className="flex items-center justify-between text-[11px] font-semibold text-[#5b564c] border-t border-[#181b20]/15 pt-2.5">
            <span className="flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5" />
              Agent Blue (You) + Cooperative CPU Helpers
            </span>
            <span className="font-mono-tabular">
              Wins: {progression.missionsWon} / {progression.missionsPlayed}
            </span>
          </div>
        </div>
      </div>

      {/* Bottom Clean Hint Bar */}
      <div className="hidden sm:flex items-center justify-between text-xs font-semibold text-[#181b20] pt-2">
        <span className="px-2.5 py-1 rounded-[3px] bg-[#f6f2e8]/92 border border-[#181b20]">
          Drag to orbit camera · Scroll to zoom · Enter or Space to start
        </span>
        <span className="px-2.5 py-1 rounded-[3px] bg-[#f6f2e8]/92 border border-[#181b20]">
          Agents: {equippedAgentName} · Dice: {equippedDiceName}
        </span>
      </div>
    </div>
  );
};
