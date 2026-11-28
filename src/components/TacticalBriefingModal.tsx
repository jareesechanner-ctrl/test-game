import { ArrowRight, HelpCircle, Shield, Swords, Users } from 'lucide-react';
import { useState } from 'react';
import { ROLE_RULES } from '../game/tactical';
import { getTacticalThinkThrough } from '../game/teaching';
import { GameState, PreCommitmentNote } from '../game/types';
import { CharacterPortrait } from './IllustratedArt';
import { PixelClanSprite } from './TacticalSprites';

interface TacticalBriefingModalProps {
  state: GameState;
  onSwapStaging: (
    slot: 'a1_alley_entry' | 'b1_front_approach' | 'c1_yard_approach',
    unitId: string
  ) => void;
  onConfirmDeployment: (reserveBudget: number, note?: PreCommitmentNote) => void;
  onOpenParleyFromBriefing: () => void;
  onStandDown: () => void;
}

const STAGING_SLOTS: Array<{
  key: 'a1_alley_entry' | 'b1_front_approach' | 'c1_yard_approach';
  coord: string;
  label: string;
  terrainNote: string;
}> = [
  {
    key: 'a1_alley_entry',
    coord: 'A1',
    label: 'North Service Alley Entry',
    terrainNote: 'Narrow corridor leading behind Front Gate straight to North Office door (Scouts & Specialists only).',
  },
  {
    key: 'b1_front_approach',
    coord: 'B1',
    label: 'Cobbled Front Gate Approach',
    terrainNote: 'Direct line to Chained Front Gate (B2). Needs Specialist to cut chains or Guard to screen.',
  },
  {
    key: 'c1_yard_approach',
    coord: 'C1',
    label: 'South Cargo Yard Entry',
    terrainNote: 'Open quay approach skirting South Cargo tarps toward the East Quay Crane.',
  },
];

export function TacticalBriefingModal({
  state,
  onSwapStaging,
  onConfirmDeployment,
  onOpenParleyFromBriefing,
  onStandDown,
}: TacticalBriefingModalProps) {
  const op = state.tactical;
  const [reserveBudget, setReserveBudget] = useState(op?.entryCostPaid ?? 180);
  const [selectedToSwap, setSelectedToSwap] = useState<string | null>(null);
  const [thinkOpen, setThinkOpen] = useState(false);

  if (!op || op.step !== 'briefing') return null;

  const playerUnits = op.units.filter((u) => u.side === 'player');
  const maxAllowedReserve = Math.min(op.reserveBudgetMax, state.playerCash);
  const canAffordEntry = state.playerCash >= op.entryCostPaid && state.playerTeamsAvailable > 0;
  const thinkAnalysis = getTacticalThinkThrough(state);

  return (
    <div className="min-h-[calc(100dvh-64px)] bg-[#F5EDE0] px-4 py-6">
      <div className="max-w-5xl mx-auto rounded-2xl border border-[#DFCEBE] bg-[#FFF8F4] parchment-shadow-lg overflow-hidden">
        {/* Briefing Header */}
        <div className="px-6 py-4 bg-[#261914] text-[#FFF8F4] flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <CharacterPortrait
              portrait="nora"
              size={58}
              alt="Nora Castell"
              className="border-[#B88A2C]"
            />
            <div>
              <div className="text-[11px] uppercase tracking-wider text-[#F9EED4] font-semibold">
                Tactical Briefing &amp; Deployment · {op.businessName}
              </div>
              <h1 className="font-headline text-2xl font-bold leading-snug">
                {op.title}
              </h1>
              <div className="text-xs text-[#DFCEBE]">
                Primary Objective: {op.commercialStake}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onStandDown}
            className="px-3.5 py-2 rounded-xl border border-[#DFCEBE]/40 bg-white/10 hover:bg-white/20 text-xs font-semibold text-white cursor-pointer"
          >
            Stand Down ($0 · 0 actions)
          </button>
        </div>

        <div className="p-5 sm:p-6 space-y-5">
          {/* Nora's Plea */}
          <blockquote className="p-4 rounded-xl bg-[#FFF1E6] border border-[#DFCEBE] text-sm text-[#261914] italic leading-relaxed">
            <strong>Nora Castell: </strong>“{op.noraPlea}”
          </blockquote>

          {/* Confirmed vs Unverified */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div className="p-3.5 rounded-xl bg-[#D8F3DC]/45 border border-[#2D6A4F]/30 space-y-1.5">
              <div className="font-bold text-[#0B2E1E]">Confirmed Intelligence</div>
              {op.confirmedFacts.map((f, i) => (
                <div key={i} className="text-[#261914]">
                  • {f}
                </div>
              ))}
            </div>
            <div className="p-3.5 rounded-xl bg-[#F9EED4]/60 border border-[#9A6700]/30 space-y-1.5">
              <div className="font-bold text-[#9A6700]">Uncertain Conditions</div>
              {op.uncertainties.map((u, i) => (
                <div key={i} className="text-[#261914]">
                  • {u}
                </div>
              ))}
            </div>
          </div>

          {/* West Approach Staging Slots (A1, B1, C1) */}
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-headline text-lg font-bold text-[#261914] flex items-center gap-2">
                <Users className="w-4 h-4 text-[#5C0B1D]" />
                West Approach Deployment Lanes (Click a Squad, Then a Slot to Swap)
              </h2>
              <span className="text-xs text-[#615048]">
                3 Operational Squads Ready · Teams Available: {state.playerTeamsAvailable}/{state.playerTeamsMax}
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {STAGING_SLOTS.map((slot) => {
                const assignedId = op.stagingAssignments[slot.key];
                const unit = playerUnits.find((u) => u.id === assignedId);
                const roleRule = unit ? ROLE_RULES[unit.role] : null;
                const alleyWarning =
                  slot.key === 'a1_alley_entry' && unit && !roleRule?.canEnterNarrowAlley;
                const isSelected = unit && selectedToSwap === unit.id;

                return (
                  <div
                    key={slot.key}
                    onClick={() => {
                      if (selectedToSwap && unit && selectedToSwap !== unit.id) {
                        onSwapStaging(slot.key, selectedToSwap);
                        setSelectedToSwap(null);
                      } else if (unit) {
                        setSelectedToSwap(isSelected ? null : unit.id);
                      }
                    }}
                    className={`p-3.5 rounded-xl border transition-colors cursor-pointer space-y-2 ${
                      isSelected
                        ? 'border-2 border-[#5C0B1D] bg-[#F9EED4]/75'
                        : alleyWarning
                          ? 'border-[#9A6700] bg-[#F9EED4]/45'
                          : 'border-[#DFCEBE] bg-[#FFF1E6] hover:border-[#B88A2C]'
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-mono font-bold text-[#5C0B1D]">
                        {slot.coord} · {slot.label}
                      </span>
                      <span className="text-[10px] text-[#615048]">
                        {isSelected ? 'Selected' : selectedToSwap ? 'Click to Swap' : 'Click'}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#615048] leading-snug">{slot.terrainNote}</p>

                    {unit && roleRule && (
                      <div className="pt-2 border-t border-[#DFCEBE] flex items-center gap-3">
                        <div className="p-1.5 rounded-lg bg-[#FFF8F4] border border-[#DFCEBE]">
                          <PixelClanSprite role={unit.role} clan={unit.clan} size={34} />
                        </div>
                        <div className="text-xs min-w-0">
                          <div className="font-bold text-[#261914] truncate">{unit.name}</div>
                          <div className="text-[11px] text-[#615048]">
                            {roleRule.label} · {unit.personnel} men · Cohesion {unit.cohesion}/{unit.maxCohesion}
                          </div>
                          {alleyWarning && (
                            <div className="text-[11px] text-[#BA1A1A] font-semibold mt-0.5">
                              Too bulky for Service Alley—swap a Scout or Specialist here!
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Reserve Budget Allocation */}
          <div className="p-4 rounded-xl bg-[#F7E5D6]/85 border border-[#DFCEBE] flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="text-xs font-bold text-[#261914]">
                Operation Charter &amp; Tactical Reserve (${op.entryCostPaid} entry · ${op.reserveBudgetMax} max cap)
              </div>
              <p className="text-xs text-[#615048]">
                Entry charter costs ${op.entryCostPaid}. Optional extra reserve covers parley settlement without waiting;{' '}
                <strong className="text-[#2D6A4F]">all unused reserve refunds automatically on resolution</strong>.
              </p>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <input
                type="range"
                min={op.entryCostPaid}
                max={Math.max(op.entryCostPaid, maxAllowedReserve)}
                step={10}
                value={reserveBudget}
                onChange={(e) => setReserveBudget(Number(e.target.value))}
                className="w-36 accent-[#5C0B1D]"
              />
              <div className="font-mono text-sm font-bold text-[#261914] tabular-nums w-20 text-right">
                ${reserveBudget}
              </div>
            </div>
          </div>

          {/* Confirmation Actions */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#DFCEBE]">
            <div className="flex flex-wrap items-center gap-3">
              {thinkAnalysis && (
                <button
                  type="button"
                  onClick={() => setThinkOpen((p) => !p)}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#5C0B1D] hover:underline cursor-pointer"
                >
                  <HelpCircle className="w-3.5 h-3.5" />
                  {thinkOpen ? 'Hide thinking aid' : 'Help me think this through'}
                </button>
              )}
              <button
                type="button"
                onClick={onOpenParleyFromBriefing}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#B88A2C] bg-[#F9EED4] hover:bg-[#EFE0CF] text-xs font-bold text-[#2D1600] cursor-pointer"
              >
                <Shield className="w-3.5 h-3.5" />
                Open Parley First (Inspect Dante’s Terms)
              </button>
            </div>

            <button
              type="button"
              disabled={!canAffordEntry}
              onClick={() => onConfirmDeployment(reserveBudget)}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#5C0B1D] hover:bg-[#400412] text-white text-xs sm:text-sm font-bold disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
            >
              <Swords className="w-4 h-4" />
              Confirm Deployment (${reserveBudget} · 1 action · 1 team)
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          {thinkOpen && thinkAnalysis && (
            <div className="p-4 rounded-xl bg-[#FFF1E6] border border-[#DFCEBE] space-y-1.5 text-xs">
              <div className="font-bold text-[#261914]">{thinkAnalysis.headline}</div>
              {thinkAnalysis.factsAndFigures.map((f, i) => (
                <p key={i} className="text-[#615048]">
                  • {f}
                </p>
              ))}
              <p className="text-[#9A6700] font-medium">Watch out: {thinkAnalysis.watchOut}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
