import React from 'react';
import { GameState } from '../game/types';

interface DecisionLogModalProps {
  open: boolean;
  state: GameState;
  onClose: () => void;
}

export const DecisionLogModal: React.FC<DecisionLogModalProps> = ({
  open,
  state,
  onClose,
}) => {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#261914]/65 backdrop-blur-xs p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="decision-log-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-2xl rounded-2xl border border-[#DFCEBE] bg-[#FFF8F4] parchment-shadow-lg text-[#261914] my-auto overflow-hidden">
        <div className="px-6 py-4 bg-[#261914] text-white flex items-start justify-between gap-4">
          <div>
            <h2 id="decision-log-title" className="font-headline text-2xl font-bold">
              Decision Log
            </h2>
            <p className="text-xs text-[#DFCEBE] mt-0.5">
              Recorded choices, outcomes, supporting evidence, and round ledger notes.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-1.5 text-xs font-semibold bg-[#4A3B34] hover:bg-[#615048] text-white rounded-lg cursor-pointer"
          >
            Close
          </button>
        </div>

        <div className="p-6 space-y-4">
          {state.rulesNotice && (
            <div className="rounded-xl border border-[#B88A2C] bg-[#F9EED4]/75 p-3 text-xs text-[#2D1600]">
              <strong>Rules Notice (Forward Only):</strong> {state.rulesNotice}
            </div>
          )}

          {state.decisionHistory.length === 0 ? (
            <div className="rounded-xl border border-[#DFCEBE] bg-[#FFF1E6] p-4 text-xs text-[#4A3B34]">
              No actions committed yet. Decisions you make during the match will be logged here with
              their outcomes and reasoning.
            </div>
          ) : (
            <div className="space-y-3 max-h-[50vh] overflow-y-auto pr-1">
              {state.decisionHistory.map((dec) => (
                <div
                  key={dec.id}
                  className="rounded-xl border border-[#DFCEBE] bg-white p-3.5 text-xs space-y-1.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-bold text-[#5C0B1D]">
                      Round {dec.round} · {dec.title}
                    </span>
                    <span className="text-[11px] font-mono text-[#615048]">
                      Evidence: {dec.evidenceBasis}
                    </span>
                  </div>
                  <div className="text-[#261914]">
                    <strong>Your instruction:</strong> {dec.instruction}
                  </div>
                  <div className="text-[#4A3B34]">
                    <strong>What happened:</strong> {dec.whatHappened}
                  </div>
                  <div className="text-[#615048]">
                    <strong>Why:</strong> {dec.why}
                  </div>
                  <div className="text-[#2D6A4F] font-medium">
                    <strong>What changed:</strong> {dec.whatChanged}
                  </div>
                  {dec.opponentResponse && (
                    <div className="text-[#4A3B34]">
                      <strong>Opponent response:</strong> {dec.opponentResponse}
                    </div>
                  )}
                  {dec.remainingUncertainty && (
                    <div className="text-[#9A6700]">
                      <strong>Remaining uncertainty:</strong> {dec.remainingUncertainty}
                    </div>
                  )}
                  {dec.recordedExpectation && (
                    <div className="pt-1.5 border-t border-[#DFCEBE] text-[#9A6700]">
                      <strong>Recorded expectation:</strong> “
                      {dec.recordedExpectation.expected || '—'}”
                      {dec.recordedExpectation.evidence
                        ? ` · Evidence: “${dec.recordedExpectation.evidence}”`
                        : ''}
                      {dec.recordedExpectation.reconsiderIf
                        ? ` · Reconsider if: “${dec.recordedExpectation.reconsiderIf}”`
                        : ''}
                    </div>
                  )}
                  <div className="text-[11px] text-[#615048] pt-1 border-t border-[#DFCEBE]">
                    {dec.judgmentNote}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Recent Round Events */}
          <div className="pt-3 border-t border-[#DFCEBE] space-y-1.5">
            <div className="text-xs font-bold text-[#5C0B1D]">Recent Match Chronicle</div>
            <ul className="space-y-1 text-xs text-[#4A3B34] max-h-28 overflow-y-auto">
              {state.recentLog.slice(0, 8).map((line, i) => (
                <li key={i}>• {line}</li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};
