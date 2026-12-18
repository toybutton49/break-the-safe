/**
 * ============================================================================
 * STANDALONE UI MODULE: COMPACT SECURITY STATUS BAR (Top-Center)
 * ============================================================================
 * Minimal-footprint high-contrast status plaques for Patrol Guard (Bright
 * Signal Red) and Guard Dog (Deep Burgundy Crimson — distinct red shade).
 */

import React from 'react';
import { Dog, ShieldAlert, ShieldCheck } from 'lucide-react';
import { SecurityUnitState } from '../game/types';

interface SecurityStatusBarProps {
  guard: SecurityUnitState;
  dog: SecurityUnitState;
}

export const SecurityStatusBar: React.FC<SecurityStatusBarProps> = ({ guard, dog }) => {
  return (
    <section
      aria-label="Facility Security Status"
      data-testid="security-status-bar"
      className="fixed top-2.5 left-1/2 -translate-x-1/2 pointer-events-auto flex items-center gap-1.5 z-20"
    >
      {/* Patrol Guard Plaque — Bright Signal Red when OUT */}
      <div
        data-testid="guard-status"
        className={`flex items-center gap-1.5 px-2.5 py-1 rounded-[4px] border-2 border-[#181b20] shadow-[2px_2px_0px_#181b20] transition-colors ${
          guard.awake
            ? 'bg-[#e03124] text-[#f6f2e8]'
            : 'bg-[#f6f2e8] text-[#16191d]'
        }`}
      >
        {guard.awake ? (
          <ShieldAlert className="w-3.5 h-3.5 text-[#f6f2e8] shrink-0" />
        ) : (
          <ShieldCheck className="w-3.5 h-3.5 text-[#e03124] shrink-0" />
        )}
        <span className="font-display text-xs font-extrabold tracking-wide whitespace-nowrap">
          {guard.awake ? 'GUARD OUT' : 'GUARD AT DESK'}
        </span>
        <span
          className={`hidden sm:inline font-mono-tabular text-[9px] font-bold uppercase whitespace-nowrap ${
            guard.awake ? 'text-[#fde8e5]' : 'text-[#666055]'
          }`}
        >
          {guard.awake ? '· LOS' : '· Standby'}
        </span>
      </div>

      {/* Security Dog Plaque — Deep Burgundy Crimson (distinct red shade) when OUT */}
      <div
        data-testid="hound-status"
        className={`flex items-center gap-1.5 px-2.5 py-1 rounded-[4px] border-2 border-[#181b20] shadow-[2px_2px_0px_#181b20] transition-colors ${
          dog.awake
            ? 'bg-[#7c1030] text-[#f6f2e8]'
            : 'bg-[#f6f2e8] text-[#16191d]'
        }`}
      >
        <Dog
          className={`w-3.5 h-3.5 shrink-0 ${
            dog.awake ? 'text-[#f6f2e8]' : 'text-[#7c1030]'
          }`}
        />
        <span className="font-display text-xs font-extrabold tracking-wide whitespace-nowrap">
          {dog.awake ? 'DOG OUT' : 'DOG IN KENNEL'}
        </span>
        <span
          className={`hidden sm:inline font-mono-tabular text-[9px] font-bold uppercase whitespace-nowrap ${
            dog.awake ? 'text-[#f8d0db]' : 'text-[#666055]'
          }`}
        >
          {dog.awake ? '· 6-Tile Scent' : '· Standby'}
        </span>
      </div>
    </section>
  );
};
