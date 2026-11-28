import React from 'react';
import { ADVISER_PROFILES } from '../game/data';
import { getEncounterOrderOptions } from '../game/encounter';
import { getTacticalThinkThrough } from '../game/teaching';
import { EncounterOrderId, GameState } from '../game/types';
import { CharacterPortrait } from './IllustratedArt';
import { ThinkThroughPanel } from './ThinkingTools';

interface EncounterModalProps {
  state: GameState;
  onSelectOrder: (order: EncounterOrderId) => void;
  onCompleteReturn: () => void;
}

export const EncounterModal: React.FC<EncounterModalProps> = ({
  state,
  onSelectOrder,
  onCompleteReturn,
}) => {
  const enc = state.encounter;
  if (state.phase !== 'ENCOUNTER' || !enc) return null;

  const marcus = ADVISER_PROFILES.marcus;
  const options = getEncounterOrderOptions(enc);
  const isFinished = enc.outcome !== 'ongoing';
  const thinkThrough = getTacticalThinkThrough(state);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#261914]/65 backdrop-blur-xs p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="encounter-title"
    >
      <div className="w-full max-w-3xl rounded-2xl border border-[#DFCEBE] bg-[#FFF8F4] parchment-shadow-lg text-[#261914] my-auto overflow-hidden">
        <div className="px-6 py-4 bg-[#261914] text-white flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <CharacterPortrait
              portrait={marcus.portraitKey}
              size={56}
              alt={marcus.name}
              className="border-[#B88A2C]"
            />
            <div>
              <div className="text-xs text-[#F9EED4] font-semibold">
                Legacy Field Encounter · {enc.businessName}
              </div>
              <h2 id="encounter-title" className="font-headline text-2xl font-bold">
                {enc.title}
              </h2>
              <p className="text-xs text-[#DFCEBE] mt-0.5">{enc.commercialStake}</p>
            </div>
          </div>

          <div className="text-right text-xs font-mono space-y-1">
            <div className="text-[#F9EED4]">
              Exchange {isFinished ? 'Resolved' : `${enc.exchange} / ${enc.maxExchanges}`}
            </div>
            <div className="text-[#D8F3DC]">Entry Cost: ${enc.entryCostPaid}</div>
          </div>
        </div>

        <div className="p-6 space-y-4">
          <div className="grid grid-cols-3 gap-2.5 text-xs">
            <div className="rounded-xl bg-[#FFF1E6] border border-[#DFCEBE] p-3">
              <div className="text-[#615048]">Your Leverage</div>
              <div className="font-mono text-base font-bold text-[#2D6A4F] mt-0.5">
                {enc.playerLeverage}
              </div>
            </div>
            <div className="rounded-xl bg-[#FFF1E6] border border-[#DFCEBE] p-3">
              <div className="text-[#615048]">Opposing Cohesion</div>
              <div className="font-mono text-base font-bold text-[#BA1A1A] mt-0.5">
                {enc.opposingCohesion} ({enc.exposure} exposure)
              </div>
            </div>
            <div className="rounded-xl bg-[#FFF1E6] border border-[#DFCEBE] p-3">
              <div className="text-[#615048]">Drydock Intel</div>
              <div className="text-sm font-bold text-[#261914] mt-0.5">
                {enc.intelVerified ? 'Verified' : 'Unverified'}
              </div>
            </div>
          </div>

          <div className="rounded-xl bg-white border border-[#DFCEBE] p-3.5 text-xs text-[#261914] space-y-1">
            <div>
              <strong className="text-[#5C0B1D]">Scene Update:</strong> {enc.currentReport}
            </div>
            <div className="text-[#615048]">{enc.remainingUncertainty}</div>
          </div>

          {!isFinished ? (
            <div className="space-y-3">
              {thinkThrough && (
                <ThinkThroughPanel
                  analysis={thinkThrough}
                  buttonLabel="Help me think through this exchange"
                />
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {options.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    disabled={Boolean(opt.disabledReason)}
                    onClick={() => onSelectOrder(opt.id)}
                    className="text-left p-3.5 rounded-xl border border-[#DFCEBE] bg-white hover:bg-[#F9EED4] hover:border-[#B88A2C] transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed space-y-1 text-xs"
                  >
                    <div className="font-bold text-[#5C0B1D]">{opt.label}</div>
                    <div className="text-[#261914]">{opt.achieves}</div>
                    <div className="text-[11px] text-[#615048]">
                      {opt.disabledReason ?? opt.risks}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="rounded-xl bg-[#FFF1E6] border border-[#B88A2C] p-4 text-xs text-[#261914]">
                <div className="font-bold text-[#5C0B1D] mb-1">
                  Outcome: {enc.outcome.toUpperCase()}
                </div>
                <p>{enc.outcomeSummary}</p>
              </div>
              <button
                type="button"
                onClick={onCompleteReturn}
                className="w-full py-3 rounded-xl bg-[#5C0B1D] hover:bg-[#400412] text-white text-xs font-bold cursor-pointer"
              >
                Return to Headquarters
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
