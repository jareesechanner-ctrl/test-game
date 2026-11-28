import React, { useState } from 'react';
import { computeEndgameComparison } from '../game/economy';
import { ENDGAME_TRANSFER_CASE, selectEndgameReviewDecisions } from '../game/teaching';
import { GameState } from '../game/types';
import { ClanCrest } from './IllustratedArt';

interface EndgameModalProps {
  state: GameState;
  onPlayAgain: () => void;
}

export const EndgameModal: React.FC<EndgameModalProps> = ({ state, onPlayAgain }) => {
  const [activeTab, setActiveTab] = useState<'ledger' | 'decisions' | 'transfer'>('ledger');
  const [selectedCaseOption, setSelectedCaseOption] = useState<string | null>(null);

  if (state.phase !== 'GAME_OVER') return null;

  const comparison = computeEndgameComparison(state);
  const { winner, winnerClan, player, rival, standings, personnelConsequences } = comparison;
  const reviewDecisions = selectEndgameReviewDecisions(state);
  const leaderLabel =
    winnerClan === 'tie' ? 'Stalemate' : standings[0]?.label.replace(' (You)', '') ?? state.rivalFamilyName;

  const headline =
    winner === 'player'
      ? `${state.playerFamilyName} Prevails`
      : winner === 'rival'
        ? `${leaderLabel} Takes the City Ledger`
        : 'Stalemate — Tied City Ledger';

  const subtitle =
    winner === 'player'
      ? `After ${state.maxRounds} rounds, ${state.playerFamilyName} leads by $${(
          player.totalNetWorth - rival.totalNetWorth
        ).toLocaleString()} in combined cash and resale valuation.`
      : winner === 'rival'
        ? `After ${state.maxRounds} rounds, ${leaderLabel} leads by $${(
            rival.totalNetWorth - player.totalNetWorth
          ).toLocaleString()} in combined cash and resale valuation.`
        : `After ${state.maxRounds} rounds, top houses stand tied at $${player.totalNetWorth.toLocaleString()}. Neither side holds a decisive majority.`;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#261914]/70 backdrop-blur-xs p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="endgame-title"
    >
      <div className="w-full max-w-4xl rounded-2xl border border-[#DFCEBE] bg-[#FFF8F4] parchment-shadow-lg text-[#261914] my-auto overflow-hidden">
        <div className="bg-[#261914] text-white px-6 py-5 flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="text-xs text-[#F9EED4] font-semibold">
              Round {state.maxRounds} Final Settlement
            </div>
            <h2 id="endgame-title" className="font-headline text-3xl font-bold">
              {headline}
            </h2>
            <p className="text-xs text-[#DFCEBE]">{subtitle}</p>
          </div>
          <button
            type="button"
            onClick={onPlayAgain}
            className="px-5 py-2.5 bg-[#B88A2C] hover:bg-[#D1A23F] text-[#261914] text-xs font-bold rounded-xl transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0"
          >
            New Match Setup
          </button>
        </div>

        <div className="p-6 space-y-5">
          {/* Endgame Navigation Tabs */}
          <div className="flex flex-wrap items-center gap-1.5 bg-[#EFE0CF] p-1 rounded-xl border border-[#DFCEBE] w-fit">
            <button
              type="button"
              onClick={() => setActiveTab('ledger')}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg cursor-pointer ${
                activeTab === 'ledger'
                  ? 'bg-[#5C0B1D] text-white'
                  : 'text-[#615048] hover:text-[#261914]'
              }`}
            >
              1. Valuation &amp; Consequences
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('decisions')}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg cursor-pointer ${
                activeTab === 'decisions'
                  ? 'bg-[#5C0B1D] text-white'
                  : 'text-[#615048] hover:text-[#261914]'
              }`}
            >
              2. Decision Review ({reviewDecisions.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('transfer')}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg cursor-pointer ${
                activeTab === 'transfer'
                  ? 'bg-[#5C0B1D] text-white'
                  : 'text-[#615048] hover:text-[#261914]'
              }`}
            >
              3. Optional Transfer Case
            </button>
          </div>

          {activeTab === 'ledger' && (
            <div className="space-y-4">
              {/* Itemized Valuation Comparison (2 or 4 Families) */}
              <div
                className={`grid grid-cols-1 gap-4 text-xs ${
                  standings.length > 2 ? 'md:grid-cols-2' : 'md:grid-cols-2'
                }`}
              >
                {standings.map((side, rank) => {
                  const isPlayer = side.clanId === state.playerClan;
                  return (
                    <div
                      key={side.clanId}
                      className={`rounded-xl border p-4 space-y-2 bg-white ${
                        isPlayer ? 'border-[#B88A2C]' : 'border-[#DFCEBE]'
                      }`}
                    >
                      <div className="flex items-center justify-between pb-2 border-b border-[#DFCEBE]">
                        <span
                          className={`font-headline text-base font-bold inline-flex items-center gap-1.5 ${
                            isPlayer ? 'text-[#261914]' : 'text-[#5C0B1D]'
                          }`}
                        >
                          <span className="font-mono text-xs text-[#615048]">#{rank + 1}</span>
                          <ClanCrest clan={side.clanId} size={20} />
                          {side.label}
                        </span>
                        <span className="font-mono text-base font-bold text-[#261914] tabular-nums">
                          ${side.totalNetWorth.toLocaleString()}
                        </span>
                      </div>

                      <div className="flex justify-between">
                        <span className="text-[#615048]">Cash on Hand</span>
                        <span className="font-mono tabular-nums">${side.cash.toLocaleString()}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[#615048]">Business Base Resale</span>
                        <span className="font-mono tabular-nums">
                          ${side.businessBaseResale.toLocaleString()}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[#615048]">Upgrade Resale Value</span>
                        <span className="font-mono tabular-nums">
                          ${side.upgradeResale.toLocaleString()}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[#615048]">District Improvements Resale</span>
                        <span className="font-mono tabular-nums">
                          ${side.districtImprovementResale.toLocaleString()}
                        </span>
                      </div>
                      {side.obligationEndgamePenalty > 0 && (
                        <div className="flex justify-between text-[#BA1A1A]">
                          <span>Remaining Obligations Settled</span>
                          <span className="font-mono tabular-nums">
                            -${side.obligationEndgamePenalty.toLocaleString()}
                          </span>
                        </div>
                      )}

                      <div className="pt-2 border-t border-[#DFCEBE]">
                        <div className="text-[11px] font-bold text-[#261914] mb-1">
                          Holdings Breakdown
                        </div>
                        {side.ownedBusinesses.length === 0 ? (
                          <div className="text-[#615048]">No businesses owned.</div>
                        ) : (
                          <ul className="space-y-1">
                            {side.ownedBusinesses.map((b) => (
                              <li key={b.id} className="flex justify-between gap-2 text-[11px]">
                                <span className="text-[#4A3B34]">
                                  {b.name} (Lv {b.upgradeLevel}/2)
                                </span>
                                <span className="font-mono text-[#615048] tabular-nums">
                                  ${b.baseResale} + ${b.upgradeResale} upg
                                </span>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Separate Condition, Obligations, and Personnel Consequences Panels */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                <div className="rounded-xl border border-[#DFCEBE] bg-[#FFF1E6] p-3.5">
                  <div className="font-bold text-[#5C0B1D] mb-2">Business Condition</div>
                  <ul className="space-y-1.5 text-[11px] text-[#4A3B34] max-h-44 overflow-y-auto">
                    {Array.from(
                      new Map(
                        standings.flatMap((s) => s.ownedBusinesses).map((b) => [b.id, b])
                      ).values()
                    ).map((b) => (
                      <li key={b.id} className="flex justify-between gap-2">
                        <span>{b.name}</span>
                        <span
                          className={`font-semibold shrink-0 ${
                            b.condition === 'INTACT' ? 'text-[#2D6A4F]' : 'text-[#BA1A1A]'
                          }`}
                        >
                          {b.condition}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="rounded-xl border border-[#DFCEBE] bg-[#FFF1E6] p-3.5">
                  <div className="font-bold text-[#5C0B1D] mb-2">Obligations &amp; Promises</div>
                  {player.obligationsSummary.length === 0 && rival.obligationsSummary.length === 0 ? (
                    <p className="text-[11px] text-[#615048]">
                      No outstanding commercial obligations or deferred stipends recorded.
                    </p>
                  ) : (
                    <ul className="space-y-1.5 text-[11px] text-[#4A3B34]">
                      {player.obligationsSummary.map((o, i) => (
                        <li key={i}>
                          <div className="font-semibold text-[#261914]">{o.title}</div>
                          <div className="text-[#615048]">{o.status}</div>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <div className="rounded-xl border border-[#DFCEBE] bg-[#FFF1E6] p-3.5">
                  <div className="font-bold text-[#5C0B1D] mb-2">Personnel Consequences</div>
                  <ul className="space-y-1.5 text-[11px] text-[#4A3B34]">
                    {personnelConsequences.map((line, i) => (
                      <li key={i} className="leading-relaxed">
                        • {line}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'decisions' && (
            <div className="space-y-3 text-xs">
              <p className="text-[#4A3B34]">
                Review of up to three consequential moves from your actual match ledger. A
                favorable final score does not by itself validate risky unsupported moves, and a
                loss can still contain sound judgment under uncertainty.
              </p>
              {reviewDecisions.map((dec) => (
                <div
                  key={dec.id}
                  className="rounded-xl border border-[#DFCEBE] bg-white p-4 space-y-1.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-headline text-base font-bold text-[#5C0B1D]">
                      Round {dec.round}: {dec.title}
                    </span>
                    <span className="text-[11px] font-mono text-[#615048]">
                      Evidence basis: {dec.evidenceBasis}
                    </span>
                  </div>
                  <div className="text-[#261914]">
                    <strong>Your instruction:</strong> {dec.instruction}
                  </div>
                  <div className="text-[#4A3B34]">
                    <strong>What happened &amp; why:</strong> {dec.whatHappened} {dec.why}
                  </div>
                  <div className="text-[#2D6A4F] font-medium">
                    <strong>What changed:</strong> {dec.whatChanged}
                  </div>
                  {dec.recordedExpectation && (
                    <div className="pt-1.5 border-t border-[#DFCEBE] text-[#9A6700]">
                      <strong>Recorded expectation:</strong> “
                      {dec.recordedExpectation.expected || 'None'}”
                      {dec.recordedExpectation.evidence
                        ? ` · Cited evidence: “${dec.recordedExpectation.evidence}”`
                        : ''}
                      {dec.recordedExpectation.reconsiderIf
                        ? ` · Reconsider trigger: “${dec.recordedExpectation.reconsiderIf}”`
                        : ''}
                    </div>
                  )}
                  <div className="pt-1.5 border-t border-[#DFCEBE] text-[#4A3B34]">
                    <strong>Judgment note:</strong> {dec.judgmentNote}
                  </div>
                </div>
              ))}
            </div>
          )}

          {activeTab === 'transfer' && (
            <div className="space-y-4 text-xs">
              <div className="rounded-xl border border-[#DFCEBE] bg-[#FFF1E6] p-4 space-y-2">
                <div className="font-headline text-lg font-bold text-[#5C0B1D]">
                  {ENDGAME_TRANSFER_CASE.title}
                </div>
                <p className="text-[#261914] leading-relaxed">{ENDGAME_TRANSFER_CASE.context}</p>
                <div className="pt-1">
                  <div className="font-bold text-[#261914] mb-1">Disclosed Facts:</div>
                  <ul className="space-y-1 text-[#4A3B34]">
                    {ENDGAME_TRANSFER_CASE.disclosedFacts.map((f, i) => (
                      <li key={i}>• {f}</li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="space-y-2">
                <div className="font-bold text-[#261914]">{ENDGAME_TRANSFER_CASE.question}</div>
                {ENDGAME_TRANSFER_CASE.alternatives.map((alt) => {
                  const chosen = selectedCaseOption === alt.id;
                  return (
                    <button
                      key={alt.id}
                      type="button"
                      onClick={() => setSelectedCaseOption(alt.id)}
                      className={`w-full text-left p-3.5 rounded-xl border transition-colors duration-150 cursor-pointer ${
                        chosen
                          ? 'bg-[#F9EED4] border-2 border-[#5C0B1D]'
                          : 'bg-white hover:bg-[#FFF1E6] border-[#DFCEBE]'
                      }`}
                    >
                      <div className="font-bold text-[#5C0B1D]">{alt.label}</div>
                      {selectedCaseOption && (
                        <div className="mt-1.5 space-y-1 text-[#261914]">
                          <div>{alt.analysis}</div>
                          <div className="text-[11px] font-semibold text-[#2D6A4F]">
                            Principles: {alt.principlesApplied}
                          </div>
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
