/**
 * ============================================================================
 * SPY-FI DOSSIER MODALS
 * ============================================================================
 *  - SkinsLockerModal: Cosmetic customization for Agents, Guard, Dog & Dice
 *    (earned strictly by beating maps, challenges, and time ranks — zero currency)
 *  - ChallengesModal: 10 Unlockable Challenges + Official Break the Safe Mission Log
 *  - RulesModal: Authentic Break the Safe Field Manual
 *  - PauseModal: Clean pause overlay (Resume, Restart Map, Return to Title — NO Armory)
 *  - GameOverModal: Victory / Defeat debrief with unlocked challenges, maps & skins
 */

import React, { useState } from 'react';
import {
  Award,
  Check,
  Lock,
  Palette,
  Play,
  RotateCcw,
  Shield,
  Sparkles,
  Trophy,
  X,
} from 'lucide-react';
import {
  AGENT_SKINS,
  CHALLENGES,
  DICE_SKINS,
  GUARD_SKINS,
  HOUND_SKINS,
} from '../game/catalog';
import {
  AgentSkinId,
  CosmeticCategory,
  DiceSkinId,
  GuardSkinId,
  HoundSkinId,
  MatchStats,
  PlayerProgression,
} from '../game/types';

interface SkinsLockerModalProps {
  progression: PlayerProgression;
  onClose: () => void;
  onEquipAgentSkin: (skin: AgentSkinId) => void;
  onEquipGuardSkin: (skin: GuardSkinId) => void;
  onEquipHoundSkin: (skin: HoundSkinId) => void;
  onEquipDiceSkin: (skin: DiceSkinId) => void;
}

export const SkinsLockerModal: React.FC<SkinsLockerModalProps> = ({
  progression,
  onClose,
  onEquipAgentSkin,
  onEquipGuardSkin,
  onEquipHoundSkin,
  onEquipDiceSkin,
}) => {
  const [tab, setTab] = useState<CosmeticCategory>('agent');

  const tabs: Array<{ id: CosmeticCategory; label: string; count: string }> = [
    {
      id: 'agent',
      label: 'Agents',
      count: `${progression.unlockedAgentSkins.length}/${AGENT_SKINS.length}`,
    },
    {
      id: 'guard',
      label: 'Guard',
      count: `${progression.unlockedGuardSkins.length}/${GUARD_SKINS.length}`,
    },
    {
      id: 'hound',
      label: 'Dog',
      count: `${progression.unlockedHoundSkins.length}/${HOUND_SKINS.length}`,
    },
    {
      id: 'dice',
      label: 'Dice',
      count: `${progression.unlockedDiceSkins.length}/${DICE_SKINS.length}`,
    },
  ];

  const renderSkinCards = () => {
    if (tab === 'agent') {
      return AGENT_SKINS.map((s) => {
        const unlocked = progression.unlockedAgentSkins.includes(s.id);
        const equipped = progression.equippedSkins.agentSkin === s.id;
        return (
          <SkinCard
            key={s.id}
            name={s.name}
            description={s.description}
            requirement={s.unlockRequirement}
            swatchHex={s.swatchHex}
            accentHex={s.accentHex}
            unlocked={unlocked}
            equipped={equipped}
            onEquip={() => onEquipAgentSkin(s.id)}
          />
        );
      });
    }
    if (tab === 'guard') {
      return GUARD_SKINS.map((s) => {
        const unlocked = progression.unlockedGuardSkins.includes(s.id);
        const equipped = progression.equippedSkins.guardSkin === s.id;
        return (
          <SkinCard
            key={s.id}
            name={s.name}
            description={s.description}
            requirement={s.unlockRequirement}
            swatchHex={s.swatchHex}
            accentHex={s.accentHex}
            unlocked={unlocked}
            equipped={equipped}
            onEquip={() => onEquipGuardSkin(s.id)}
          />
        );
      });
    }
    if (tab === 'hound') {
      return HOUND_SKINS.map((s) => {
        const unlocked = progression.unlockedHoundSkins.includes(s.id);
        const equipped = progression.equippedSkins.houndSkin === s.id;
        return (
          <SkinCard
            key={s.id}
            name={s.name}
            description={s.description}
            requirement={s.unlockRequirement}
            swatchHex={s.swatchHex}
            accentHex={s.accentHex}
            unlocked={unlocked}
            equipped={equipped}
            onEquip={() => onEquipHoundSkin(s.id)}
          />
        );
      });
    }
    return DICE_SKINS.map((s) => {
      const unlocked = progression.unlockedDiceSkins.includes(s.id);
      const equipped = progression.equippedSkins.diceSkin === s.id;
      return (
        <SkinCard
          key={s.id}
          name={s.name}
          description={s.description}
          requirement={s.unlockRequirement}
          swatchHex={s.swatchHex}
          accentHex={s.accentHex}
          unlocked={unlocked}
          equipped={equipped}
          onEquip={() => onEquipDiceSkin(s.id)}
        />
      );
    });
  };

  return (
    <div className="fixed inset-0 z-40 bg-[#14171c]/70 flex items-center justify-center p-4">
      <div
        role="dialog"
        aria-label="Tabletop Skins Locker"
        className="w-full max-w-2xl max-h-[86vh] overflow-y-auto dossier-card rounded-[4px] p-5 sm:p-6 flex flex-col gap-4"
      >
        <div className="flex items-center justify-between border-b-2 border-[#181b20] pb-3">
          <div>
            <h2 className="font-display text-2xl font-extrabold uppercase tracking-wide text-[#16191d] flex items-center gap-2">
              <Palette className="w-5 h-5 text-[#d93829]" />
              Tabletop Skins Locker
            </h2>
            <p className="text-xs text-[#5b564c] mt-0.5">
              Customize your 3D Agents, Guard, Dog, and Dice. Unlock new finishes by completing missions &amp; challenges.
            </p>
          </div>
          <button
            type="button"
            aria-label="Close Skins Locker"
            onClick={onClose}
            className="w-8 h-8 rounded-[3px] bg-[#ebe5d8] hover:bg-[#181b20] hover:text-[#f6f2e8] border border-[#181b20] text-[#16191d] flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Category Tabs */}
        <div className="grid grid-cols-4 gap-1.5 p-1 rounded-[3px] bg-[#e7e1d3] border border-[#181b20]">
          {tabs.map((t) => {
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`py-2 px-2 rounded-[2px] text-xs font-bold transition-colors flex items-center justify-center gap-1.5 cursor-pointer ${
                  active
                    ? 'bg-[#181b20] text-[#f6f2e8]'
                    : 'text-[#4c4840] hover:text-[#16191d]'
                }`}
              >
                <span>{t.label}</span>
                <span
                  className={`font-mono-tabular text-[10px] ${
                    active ? 'text-[#f5c242]' : 'text-[#6e685d]'
                  }`}
                >
                  {t.count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Skin Cards Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">{renderSkinCards()}</div>
      </div>
    </div>
  );
};

interface SkinCardProps {
  name: string;
  description: string;
  requirement: string;
  swatchHex: string;
  accentHex: string;
  unlocked: boolean;
  equipped: boolean;
  onEquip: () => void;
}

const SkinCard: React.FC<SkinCardProps> = ({
  name,
  description,
  requirement,
  swatchHex,
  accentHex,
  unlocked,
  equipped,
  onEquip,
}) => {
  return (
    <div
      className={`p-3.5 rounded-[3px] border-2 flex flex-col justify-between gap-3 ${
        equipped
          ? 'bg-[#e3f2ea] border-[#157f4d]'
          : unlocked
            ? 'bg-[#ebe5d8] border-[#181b20]'
            : 'bg-[#ebe5d8]/75 border-[#181b20]/30'
      }`}
    >
      <div className="flex items-start gap-3">
        <div
          className="w-10 h-10 rounded-[3px] border-2 border-[#181b20] shrink-0 flex items-end justify-end p-1"
          style={{ backgroundColor: swatchHex }}
        >
          <span
            className="w-3.5 h-3.5 rounded-[2px] border border-[#181b20]"
            style={{ backgroundColor: accentHex }}
          />
        </div>
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <span className="text-sm font-bold text-[#16191d] truncate">{name}</span>
            {!unlocked && <Lock className="w-3.5 h-3.5 text-[#c92a1e] shrink-0" />}
          </div>
          <p className="text-xs text-[#3b3832] mt-0.5 leading-snug">{description}</p>
        </div>
      </div>

      <div className="flex items-center justify-between gap-2 border-t border-[#181b20]/12 pt-2">
        <span className="text-[11px] font-semibold text-[#5b564c] leading-tight">
          {unlocked ? requirement : `Unlock: ${requirement}`}
        </span>
        {unlocked ? (
          <button
            type="button"
            onClick={onEquip}
            className={`shrink-0 px-3 py-1 rounded-[3px] text-xs font-bold border border-[#181b20] flex items-center gap-1 transition-colors cursor-pointer ${
              equipped
                ? 'bg-[#157f4d] text-[#f6f2e8]'
                : 'bg-[#f6f2e8] hover:bg-[#181b20] hover:text-[#f6f2e8] text-[#16191d]'
            }`}
          >
            {equipped && <Check className="w-3 h-3" />}
            {equipped ? 'Equipped' : 'Equip'}
          </button>
        ) : (
          <span className="shrink-0 px-2.5 py-1 rounded-[3px] bg-[#dcd5c5] border border-[#181b20]/30 text-[11px] font-bold text-[#5b564c]">
            Locked
          </span>
        )}
      </div>
    </div>
  );
};

interface ChallengesModalProps {
  progression: PlayerProgression;
  onClose: () => void;
}

export const ChallengesModal: React.FC<ChallengesModalProps> = ({
  progression,
  onClose,
}) => {
  return (
    <div className="fixed inset-0 z-40 bg-[#14171c]/70 flex items-center justify-center p-4">
      <div
        role="dialog"
        aria-label="Challenges and Mission Log"
        className="w-full max-w-xl max-h-[84vh] overflow-y-auto dossier-card rounded-[4px] p-5 sm:p-6 flex flex-col gap-4"
      >
        <div className="flex items-center justify-between border-b-2 border-[#181b20] pb-3">
          <div>
            <h2 className="font-display text-2xl font-extrabold uppercase tracking-wide text-[#16191d] flex items-center gap-2">
              <Award className="w-5 h-5 text-[#1e50a2]" />
              Challenges ({progression.unlockedChallengeIds.length}/{CHALLENGES.length})
            </h2>
            <p className="text-xs text-[#5b564c] mt-0.5">
              Beat maps, time ranks, and tactical challenges to unlock new maps &amp; tabletop skins.
            </p>
          </div>
          <button
            type="button"
            aria-label="Close Challenges"
            onClick={onClose}
            className="w-8 h-8 rounded-[3px] bg-[#ebe5d8] hover:bg-[#181b20] hover:text-[#f6f2e8] border border-[#181b20] text-[#16191d] flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex flex-col gap-2">
          {CHALLENGES.map((ch) => {
            const done = progression.unlockedChallengeIds.includes(ch.id);
            return (
              <div
                key={ch.id}
                className={`p-3 rounded-[3px] border flex items-center justify-between gap-3 ${
                  done
                    ? 'bg-[#e3f2ea] border-[#157f4d]'
                    : 'bg-[#ebe5d8] border-[#181b20]/30'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={`w-8 h-8 rounded-[3px] border border-[#181b20] flex items-center justify-center shrink-0 ${
                      done ? 'bg-[#157f4d] text-[#f6f2e8]' : 'bg-[#dcd5c5] text-[#5b564c]'
                    }`}
                  >
                    {done ? <Trophy className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-[#16191d]">{ch.title}</div>
                    <div className="text-xs text-[#4c4840]">{ch.description}</div>
                  </div>
                </div>
                <span className="text-[11px] font-bold text-[#1e50a2] text-right shrink-0 max-w-[140px]">
                  {ch.rewardLabel}
                </span>
              </div>
            );
          })}
        </div>

        <div className="border-t-2 border-[#181b20]/20 pt-3">
          <h3 className="text-xs font-bold uppercase tracking-wider text-[#5b564c] mb-2">
            Official Mission Log ({progression.missionLog.length} Recorded)
          </h3>
          {progression.missionLog.length === 0 ? (
            <p className="text-xs text-[#5b564c]">
              Complete missions to record your team, time remaining, and official Break the Safe ranking (Legend, Instructor, Special Agent, Trainee, Recruit).
            </p>
          ) : (
            <div className="flex flex-col gap-1.5 max-h-[160px] overflow-y-auto">
              {progression.missionLog.map((rec) => {
                const mm = String(Math.floor(rec.timeRemaining / 60)).padStart(2, '0');
                const ss = String(rec.timeRemaining % 60).padStart(2, '0');
                return (
                  <div
                    key={rec.id}
                    className="px-2.5 py-1.5 rounded-[3px] bg-[#ebe5d8] border border-[#181b20]/30 flex items-center justify-between text-xs"
                  >
                    <div className="truncate">
                      <span className="font-bold text-[#16191d]">{rec.mapName}</span>
                      <span className="text-[#5b564c]"> · {rec.agents.join(', ')}</span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0 font-mono-tabular">
                      <span className={rec.won ? 'text-[#157f4d] font-bold' : 'text-[#c92a1e] font-bold'}>
                        {rec.ranking}
                      </span>
                      <span className="text-[#16191d] font-bold">{mm}:{ss}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

interface RulesModalProps {
  onClose: () => void;
}

export const RulesModal: React.FC<RulesModalProps> = ({ onClose }) => {
  return (
    <div className="fixed inset-0 z-40 bg-[#14171c]/70 flex items-center justify-center p-4">
      <div
        role="dialog"
        aria-label="Mission Briefing"
        className="w-full max-w-xl max-h-[84vh] overflow-y-auto dossier-card rounded-[4px] p-5 sm:p-6 flex flex-col gap-4"
      >
        <div className="flex items-center justify-between border-b-2 border-[#181b20] pb-3">
          <h2 className="font-display text-2xl font-extrabold uppercase tracking-wide text-[#16191d] flex items-center gap-2">
            <Shield className="w-5 h-5 text-[#157f4d]" />
            Field Manual — Break the Safe
          </h2>
          <button
            type="button"
            aria-label="Close Rules"
            onClick={onClose}
            className="w-8 h-8 rounded-[3px] bg-[#ebe5d8] hover:bg-[#181b20] hover:text-[#f6f2e8] border border-[#181b20] text-[#16191d] flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-3 text-xs sm:text-sm text-[#2c2a25] leading-relaxed">
          <p>
            <strong className="text-[#c92a1e]">Objective &amp; Safe Clock:</strong> Work together as a team! Infiltrate the 8 red-bordered Vault Rooms, flip and disarm Booby Traps to uncover the Top Secret tiles beneath (<strong>4 Safe Keys</strong>, 2 Secret Passages, 1 Stun, 1 Empty Box), return ALL agents to Start / Finish, and turn the dial counter-clockwise before time expires (30m for 4 agents, 22m for 3, 15m for 2). The Safe beeps every minute, double-beeps every 5 minutes, ticks each second in the final minute, and double-beeps during the last 10 seconds.
          </p>
          <p>
            <strong className="text-[#c92a1e]">Rolling &amp; Moving:</strong> Agent Blue goes first, play moves clockwise, and the last Agent receives the Robot. Always roll both 3D dice: awake Guard (bright red arrows) and Dog (deep crimson arrows) move FIRST using the 6-sided die. Then move your agent using the 10-sided die (no reversing mid-move; exact roll not required to enter a room; entering a room or using a connected Secret Passage ends movement; you may choose <em>Stay Put</em>).
          </p>
          <p>
            <strong className="text-[#c92a1e]">Guard &amp; Dog Capture:</strong> When <strong>GUARD OUT</strong>, the Guard sees anyone in the same straight corridor (even behind him). When <strong>DOG OUT</strong>, the Dog smells anyone within 6 corridor spaces in either direction (even around corners). Rooms, <em>OUT OF JAIL</em>, and <em>AWAKE</em> spaces are safe. Any agent in range after Guard/Dog move—including via <em>Radio Jammer</em> or <em>Dog Whistle</em> pushbacks—is sent to Jail.
          </p>
          <p>
            <strong className="text-[#c92a1e]">Tool Cards &amp; Relay Robot:</strong> Each of the 6 Disarm Cards defeats its matching Booby Trap once. Use the <strong>Robot</strong> to pass 1 Tool Card (or just the Robot) to another non-jailed agent—or sacrifice the Robot to defeat the <em>Ring of Fire</em> (destroying the Robot for the match). The <strong>500-Pound Weight</strong> requires <strong>2 Agents</strong> in the room together.
          </p>
          <p>
            <strong className="text-[#c92a1e]">Jailbreak &amp; Stun:</strong> While in Jail, you still roll both dice and may not send/receive the Robot or play any card except <em>Lock Pick</em>. Free all jailed agents to <em>OUT OF JAIL</em> by rolling <em>UNLOCK</em> on the d10 (turn ends), playing <em>Lock Pick</em> from inside Jail (turn ends), or having a teammate enter any <em>Jail Release</em> room. Uncovering the <em>Stun</em> tile causes everyone in that room to lose their next turn.
          </p>

          {/* Official Page 8 Time Remaining Ranking Table */}
          <div className="pt-2 border-t border-[#181b20]/20">
            <div className="text-[11px] font-bold uppercase tracking-wider text-[#16191d] mb-1.5">
              Official Time Remaining Ranking (30-Min Standard · Scales for 22m / 15m)
            </div>
            <div className="grid grid-cols-5 gap-1.5 text-center font-mono-tabular">
              {[
                { band: '25–30m', rank: 'Legend', accent: 'text-[#157f4d]' },
                { band: '15–24m', rank: 'Instructor', accent: 'text-[#1e50a2]' },
                { band: '10–14m', rank: 'Special Agent', accent: 'text-[#16191d]' },
                { band: '5–9m', rank: 'Trainee', accent: 'text-[#c97810]' },
                { band: '1–4m', rank: 'Recruit', accent: 'text-[#c92a1e]' },
              ].map((row) => (
                <div
                  key={row.rank}
                  className="px-1.5 py-1.5 rounded-[3px] bg-[#ebe5d8] border border-[#181b20]/25"
                >
                  <div className="text-[10px] text-[#5b564c] font-semibold">{row.band}</div>
                  <div className={`text-[11px] font-bold leading-tight mt-0.5 ${row.accent}`}>
                    {row.rank}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

interface PauseModalProps {
  onResume: () => void;
  onRestart: () => void;
  onReturnTitle: () => void;
}

export const PauseModal: React.FC<PauseModalProps> = ({
  onResume,
  onRestart,
  onReturnTitle,
}) => {
  return (
    <div className="fixed inset-0 z-40 bg-[#14171c]/70 flex items-center justify-center p-4">
      <div
        role="dialog"
        aria-label="Game Paused"
        className="w-full max-w-sm dossier-card rounded-[4px] p-6 flex flex-col gap-4 text-center"
      >
        <div>
          <h2 className="font-display text-3xl font-extrabold uppercase tracking-wide text-[#16191d]">
            Mission Paused
          </h2>
          <p className="text-xs text-[#5b564c] mt-1">Safe countdown halted while standing by.</p>
        </div>
        <div className="flex flex-col gap-2">
          <button
            type="button"
            onClick={onResume}
            className="w-full py-2.5 rounded-[3px] bg-[#d93829] hover:bg-[#b92b1d] text-[#f6f2e8] border-2 border-[#181b20] font-display font-extrabold uppercase tracking-wider text-base flex items-center justify-center gap-2 cursor-pointer"
          >
            <Play className="w-4 h-4 fill-current" />
            Resume Mission
          </button>
          <button
            type="button"
            onClick={onRestart}
            className="w-full py-2.5 rounded-[3px] bg-[#ebe5d8] hover:bg-[#ded6c4] border border-[#181b20] text-[#16191d] text-sm font-bold flex items-center justify-center gap-2 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            Restart Map
          </button>
          <button
            type="button"
            onClick={onReturnTitle}
            className="w-full py-2 rounded-[3px] bg-transparent hover:bg-[#181b20]/8 text-[#5b564c] text-sm font-semibold cursor-pointer"
          >
            Return to Title Screen
          </button>
        </div>
      </div>
    </div>
  );
};

interface GameOverModalProps {
  stats: MatchStats;
  onPlayAgain: () => void;
  onReturnTitle: () => void;
}

export const GameOverModal: React.FC<GameOverModalProps> = ({
  stats,
  onPlayAgain,
  onReturnTitle,
}) => {
  const mm = String(Math.floor(stats.timeRemaining / 60)).padStart(2, '0');
  const ss = String(stats.timeRemaining % 60).padStart(2, '0');

  return (
    <div className="fixed inset-0 z-40 bg-[#14171c]/75 flex items-center justify-center p-4">
      <div
        role="dialog"
        aria-label={stats.won ? 'Mission Accomplished' : 'Mission Failed'}
        className="w-full max-w-md dossier-card rounded-[4px] p-6 flex flex-col gap-5"
      >
        <div className="text-center">
          <div
            className={`text-xs font-mono-tabular font-bold uppercase tracking-widest ${
              stats.won ? 'text-[#157f4d]' : 'text-[#c92a1e]'
            }`}
          >
            {stats.won ? `Rank: ${stats.ranking}` : 'Countdown Expired'}
          </div>
          <h2 className="font-display text-4xl font-extrabold uppercase tracking-wide text-[#16191d] mt-1">
            {stats.won ? 'Safe Cracked!' : 'Vault Compromised'}
          </h2>
          <p className="text-xs sm:text-sm text-[#4c4840] mt-1.5">{stats.reason}</p>
        </div>

        <div className="grid grid-cols-3 gap-2.5">
          <div className="p-3 rounded-[3px] bg-[#ebe5d8] border border-[#181b20] text-center">
            <div className="text-[10px] font-bold uppercase text-[#5b564c]">Time Left</div>
            <div className="font-mono-tabular text-lg font-bold text-[#16191d] mt-0.5">
              {mm}:{ss}
            </div>
          </div>
          <div className="p-3 rounded-[3px] bg-[#ebe5d8] border border-[#181b20] text-center">
            <div className="text-[10px] font-bold uppercase text-[#5b564c]">Keys</div>
            <div className="font-mono-tabular text-lg font-bold text-[#16191d] mt-0.5">
              {stats.keysFound}/4
            </div>
          </div>
          <div className="p-3 rounded-[3px] bg-[#ebe5d8] border border-[#181b20] text-center">
            <div className="text-[10px] font-bold uppercase text-[#5b564c]">Turns</div>
            <div className="font-mono-tabular text-lg font-bold text-[#16191d] mt-0.5">
              {stats.turnsTaken}
            </div>
          </div>
        </div>

        {(stats.newlyUnlockedRewards.length > 0 || stats.newlyUnlockedChallenges.length > 0) && (
          <div className="p-3 rounded-[3px] bg-[#e3f2ea] border border-[#157f4d]">
            <div className="text-[11px] font-bold uppercase tracking-wider text-[#157f4d] mb-1.5 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" />
              New Unlocks Earned
            </div>
            <div className="flex flex-col gap-1">
              {stats.newlyUnlockedRewards.map((reward) => (
                <div key={reward} className="text-xs font-bold text-[#16191d]">
                  • {reward}
                </div>
              ))}
              {stats.newlyUnlockedChallenges.map((c) => (
                <div key={c.id} className="text-[11px] text-[#3b3832]">
                  Challenge Completed: <strong>{c.title}</strong>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="flex flex-col gap-2">
          <button
            type="button"
            data-start="true"
            onClick={onPlayAgain}
            className="w-full py-3 rounded-[3px] bg-[#d93829] hover:bg-[#b92b1d] text-[#f6f2e8] border-2 border-[#181b20] font-display font-extrabold uppercase tracking-wider text-base cursor-pointer"
          >
            Play Again
          </button>
          <button
            type="button"
            onClick={onReturnTitle}
            className="w-full py-2.5 rounded-[3px] bg-[#ebe5d8] hover:bg-[#ded6c4] border border-[#181b20] text-[#16191d] text-sm font-bold cursor-pointer"
          >
            Title Screen &amp; Skins Locker
          </button>
        </div>
      </div>
    </div>
  );
};
