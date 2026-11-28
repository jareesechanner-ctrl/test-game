import React, { useState } from 'react';
import { ADVISER_PROFILES } from '../game/data';
import { getAdviserDisagreements, getFollowUpThinkThrough } from '../game/teaching';
import { AdviserId, GameState, PreCommitmentNote } from '../game/types';
import { CharacterPortrait } from './IllustratedArt';
import { PreCommitmentForm, ThinkThroughPanel } from './ThinkingTools';

interface AdviserModalProps {
  open: boolean;
  state: GameState;
  onClose: () => void;
  onSelectAdviser: (adviserId: AdviserId) => void;
  onResolveFollowUp: (
    followUpId: string,
    choiceId: string,
    note?: PreCommitmentNote
  ) => void;
}

export const AdviserModal: React.FC<AdviserModalProps> = ({
  open,
  state,
  onClose,
  onSelectAdviser,
  onResolveFollowUp,
}) => {
  const [note, setNote] = useState<PreCommitmentNote>({
    expected: '',
    evidence: '',
    reconsiderIf: '',
  });
  const [compareAll, setCompareAll] = useState(false);

  if (!open) return null;

  const stances = getAdviserDisagreements(state);
  const activeStance =
    stances.find((s) => s.adviserId === state.activeAdviserId) ?? stances[0];
  const activeProfile = ADVISER_PROFILES[activeStance.adviserId];
  const pendingFollowUp = state.pendingFollowUpId
    ? state.adviserFollowUps.find((f) => f.id === state.pendingFollowUpId) ?? null
    : null;
  const followUpAnalysis = pendingFollowUp
    ? getFollowUpThinkThrough(state, pendingFollowUp.id)
    : null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#261914]/65 backdrop-blur-xs p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="advisers-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-2xl rounded-2xl border border-[#DFCEBE] bg-[#FFF8F4] parchment-shadow-lg text-[#261914] my-auto overflow-hidden">
        <div className="px-6 py-4 bg-[#261914] text-white flex items-start justify-between gap-4">
          <div>
            <h2 id="advisers-title" className="font-headline text-2xl font-bold">
              Family Council &amp; Adviser Perspectives
            </h2>
            <p className="text-xs text-[#DFCEBE] mt-0.5">
              Compare Clara Ashford, Commander Marcus, and Silas Thorne on verified facts,
              interpretations, and unknowns.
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
          {/* Pending Consequential Follow-Up */}
          {pendingFollowUp && !pendingFollowUp.resolved && (
            <div className="rounded-xl border-2 border-[#B88A2C] bg-[#FFF1E6] p-4 space-y-3">
              <div className="text-sm font-bold text-[#5C0B1D]">{pendingFollowUp.title}</div>
              <p className="text-xs text-[#261914] leading-relaxed">{pendingFollowUp.prompt}</p>

              {followUpAnalysis && <ThinkThroughPanel analysis={followUpAnalysis} />}

              <PreCommitmentForm
                note={note}
                onChange={setNote}
                presets={{
                  expected: [
                    'Lower recurring costs over remaining rounds',
                    'Keep cash reserve above $350',
                  ],
                  evidence: [
                    'Remaining rounds & owned business count',
                    'Verified ledger cash flow',
                  ],
                  reconsiderIf: [
                    'If cash drops under $250',
                    `If ${state.rivalFamilyName} contests another district`,
                  ],
                }}
              />

              <div className="space-y-2">
                {pendingFollowUp.choices.map((choice) => {
                  const disabled = choice.cost > 0 && state.playerCash < choice.cost;
                  return (
                    <div key={choice.id} className="space-y-1">
                      <button
                        type="button"
                        disabled={disabled}
                        onClick={() => {
                          onResolveFollowUp(pendingFollowUp.id, choice.id, note);
                          setNote({ expected: '', evidence: '', reconsiderIf: '' });
                          onClose();
                        }}
                        className={`w-full text-left p-3.5 rounded-xl border text-xs transition-colors duration-150 ${
                          disabled
                            ? 'bg-[#EFE0CF]/50 border-[#DFCEBE] text-[#8D7E74] cursor-not-allowed'
                            : 'bg-white hover:bg-[#F9EED4] border-[#B88A2C] text-[#261914] cursor-pointer'
                        }`}
                      >
                        <div className="font-bold text-[#5C0B1D] mb-0.5">{choice.label}</div>
                        <div className="text-[#261914]">{choice.effectSummary}</div>
                        <div className="text-[11px] text-[#615048] mt-0.5">
                          Trade-off: {choice.tradeOffSummary}
                        </div>
                      </button>
                      {disabled && (
                        <div className="text-[11px] text-[#BA1A1A]">
                          Requires ${choice.cost} cash (short ${choice.cost - state.playerCash}).
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Adviser Selector Tabs */}
          <div className="flex flex-wrap items-center gap-1.5 bg-[#EFE0CF] p-1 rounded-xl border border-[#DFCEBE] w-fit">
            {stances.map((st) => {
              const isActive = state.activeAdviserId === st.adviserId && !compareAll;
              return (
                <button
                  key={st.adviserId}
                  type="button"
                  onClick={() => {
                    setCompareAll(false);
                    onSelectAdviser(st.adviserId);
                  }}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors duration-150 cursor-pointer ${
                    isActive
                      ? 'bg-[#5C0B1D] text-white'
                      : 'text-[#615048] hover:text-[#261914]'
                  }`}
                >
                  {st.name}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => setCompareAll((v) => !v)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors duration-150 cursor-pointer ${
                compareAll
                  ? 'bg-[#B88A2C] text-[#261914]'
                  : 'text-[#615048] hover:text-[#261914]'
              }`}
            >
              Compare All
            </button>
          </div>

          {!compareAll ? (
            <div className="space-y-3">
              <div className="flex items-start gap-3.5">
                <CharacterPortrait
                  portrait={activeProfile.portraitKey}
                  size={68}
                  alt={activeProfile.name}
                />
                <div>
                  <div className="font-headline text-lg font-bold text-[#261914]">
                    {activeProfile.name}
                  </div>
                  <div className="text-xs font-semibold text-[#5C0B1D]">
                    Priority: {activeStance.priority}
                  </div>
                  <p className="text-xs text-[#261914] mt-1 leading-relaxed">
                    {activeStance.stance}
                  </p>
                </div>
              </div>

              <div className="rounded-xl bg-[#FFF1E6] border border-[#DFCEBE] p-4 space-y-2 text-xs">
                <div>
                  <strong className="text-[#2D6A4F]">Verified fact: </strong>
                  <span className="text-[#261914]">{activeStance.verifiedFact}</span>
                </div>
                <div>
                  <strong className="text-[#9A6700]">Interpretation: </strong>
                  <span className="text-[#261914]">{activeStance.interpretation}</span>
                </div>
                <div>
                  <strong className="text-[#BA1A1A]">Unknown: </strong>
                  <span className="text-[#261914]">{activeStance.unknown}</span>
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-2.5 max-h-[45vh] overflow-y-auto pr-1">
              {stances.map((st) => (
                <div
                  key={st.adviserId}
                  className="rounded-xl bg-white border border-[#DFCEBE] p-3.5 text-xs space-y-1"
                >
                  <div className="flex justify-between font-bold text-[#5C0B1D]">
                    <span>{st.name}</span>
                    <span className="text-[#615048] font-normal">{st.priority}</span>
                  </div>
                  <div className="text-[#261914] font-medium">{st.stance}</div>
                  <div className="text-[#4A3B34]">
                    <strong className="text-[#2D6A4F]">Fact:</strong> {st.verifiedFact}
                  </div>
                  <div className="text-[#4A3B34]">
                    <strong className="text-[#9A6700]">Interpretation:</strong> {st.interpretation}
                  </div>
                  <div className="text-[#4A3B34]">
                    <strong className="text-[#BA1A1A]">Unknown:</strong> {st.unknown}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
