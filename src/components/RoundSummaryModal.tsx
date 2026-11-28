import React from 'react';
import { MAP_CONFIGS } from '../game/scenarios';
import { GameState } from '../game/types';
import { ClanCrest } from './IllustratedArt';

interface RoundSummaryModalProps {
  state: GameState;
  onBeginNextRound: () => void;
}

export const RoundSummaryModal: React.FC<RoundSummaryModalProps> = ({
  state,
  onBeginNextRound,
}) => {
  const summary = state.lastRoundSummary;
  if (state.phase !== 'ROUND_SUMMARY' || !summary) return null;

  const ledgers =
    summary.familyLedgers && summary.familyLedgers.length > 0
      ? summary.familyLedgers
      : [summary.playerLedger, summary.rivalLedger];
  const mapInfo = MAP_CONFIGS[state.mapId];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#261914]/65 backdrop-blur-xs p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="round-summary-title"
    >
      <div className="w-full max-w-4xl rounded-2xl border border-[#DFCEBE] bg-[#FFF8F4] parchment-shadow-lg text-[#261914] my-auto overflow-hidden">
        <div className="px-6 py-4 bg-[#261914] text-white flex items-center justify-between gap-4">
          <div>
            <div className="text-xs text-[#F9EED4] font-semibold">
              End of Round {summary.round} Accounting · {mapInfo.name}
            </div>
            <h2 id="round-summary-title" className="font-headline text-2xl font-bold">
              Round {summary.round} Settlement &amp; Competing Houses
            </h2>
          </div>
          <ClanCrest clan={state.playerClan} size={34} />
        </div>

        <div className="p-6 space-y-4">
          {state.rulesNotice && (
            <div className="rounded-xl border border-[#B88A2C] bg-[#F9EED4]/75 p-3 text-xs text-[#2D1600]">
              <strong>Market &amp; Rival Rules Update:</strong> {state.rulesNotice}
            </div>
          )}

          {/* Rival Moves Section */}
          <div>
            <div className="text-xs font-bold text-[#5C0B1D] mb-2">
              Competing Houses’ Moves (Visible Actions)
            </div>
            <div className="space-y-2 max-h-56 overflow-y-auto">
              {summary.rivalMoves.map((move, idx) => (
                <div
                  key={idx}
                  className="rounded-xl bg-[#FFF1E6] border border-[#DFCEBE] p-3 text-xs"
                >
                  <div className="flex justify-between font-bold text-[#261914] gap-2">
                    <span>
                      {move.familyName ? `${move.familyName}: ` : ''}
                      {move.actionSummary}
                    </span>
                    <span className="font-mono text-[#BA1A1A] tabular-nums shrink-0">
                      {move.cost > 0 ? `-$${move.cost}` : '$0'}
                    </span>
                  </div>
                  <div className="text-[#4A3B34] mt-0.5">{move.boardEffect}</div>
                  {move.responseAvailable && (
                    <div className="text-[11px] text-[#5C0B1D] font-medium mt-1">
                      Response available: {move.responseAvailable}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Income & Operating Costs Comparison (2 or 4 Families) */}
          <div
            className={`grid grid-cols-1 gap-3 text-xs ${
              ledgers.length > 2 ? 'sm:grid-cols-2 lg:grid-cols-4' : 'sm:grid-cols-2'
            }`}
          >
            {ledgers.map((l, idx) => {
              const clanId = l.clanId ?? (idx === 0 ? state.playerClan : state.rivalClan);
              const isPlayer = clanId === state.playerClan;
              const label =
                l.familyName ??
                (isPlayer ? `${state.playerFamilyName} (You)` : state.rivalFamilyName);
              return (
                <div
                  key={`${clanId}_${idx}`}
                  className={`rounded-xl bg-white border p-3.5 space-y-1.5 ${
                    isPlayer ? 'border-[#B88A2C]' : 'border-[#DFCEBE]'
                  }`}
                >
                  <div
                    className={`font-bold flex items-center gap-1.5 mb-1 ${
                      isPlayer ? 'text-[#261914]' : 'text-[#5C0B1D]'
                    }`}
                  >
                    <ClanCrest clan={clanId} size={18} />
                    <span className="truncate">
                      {label}
                      {isPlayer ? ' (You)' : ''}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#615048]">Gross</span>
                    <span className="font-mono font-semibold text-[#2D6A4F] tabular-nums">
                      +${l.grossIncome}
                    </span>
                  </div>
                  {l.disruptionPenalties > 0 && (
                    <div className="flex justify-between">
                      <span className="text-[#615048]">Penalties</span>
                      <span className="font-mono font-semibold text-[#BA1A1A] tabular-nums">
                        -${l.disruptionPenalties}
                      </span>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <span className="text-[#615048]">Ops</span>
                    <span className="font-mono text-[#615048] tabular-nums">-${l.operatingCosts}</span>
                  </div>
                  {l.obligationsPaid > 0 && (
                    <div className="flex justify-between">
                      <span className="text-[#615048]">Oblig/Staff</span>
                      <span className="font-mono text-[#9A6700] tabular-nums">
                        -${l.obligationsPaid}
                      </span>
                    </div>
                  )}
                  <div className="flex justify-between pt-2 border-t border-[#DFCEBE] font-bold">
                    <span>Net</span>
                    <span
                      className={`font-mono tabular-nums ${
                        l.netCashChange >= 0 ? 'text-[#2D6A4F]' : 'text-[#BA1A1A]'
                      }`}
                    >
                      {l.netCashChange >= 0 ? '+' : '-'}${Math.abs(l.netCashChange)}
                    </span>
                  </div>
                  <div className="flex justify-between text-[#5C0B1D] font-bold">
                    <span>Cash</span>
                    <span className="font-mono tabular-nums">${l.endingCash.toLocaleString()}</span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Deadline & Events */}
          {summary.deadlineEvents.length > 0 && (
            <div className="rounded-xl border border-[#BA1A1A]/40 bg-[#FFE8E6] p-3.5 text-xs text-[#410002] space-y-1">
              {summary.deadlineEvents.map((ev, i) => (
                <div key={i}>{ev}</div>
              ))}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[#DFCEBE]">
            <span className="text-xs text-[#615048]">
              {summary.round === 1
                ? `Next: Round 2 opens with Nora Castell arriving about ${mapInfo.tacticalSiteName}.`
                : `Proceeding to Round ${summary.round + 1} of ${state.maxRounds}.`}
            </span>
            <button
              type="button"
              onClick={onBeginNextRound}
              className="px-5 py-2.5 bg-[#5C0B1D] hover:bg-[#400412] text-white text-xs font-bold rounded-xl transition-colors duration-150 cursor-pointer"
            >
              Begin Round {summary.round + 1}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
