import { AlertCircle, Check, X } from 'lucide-react';
import { useState } from 'react';
import { GameState } from '../game/types';
import { CharacterPortrait, ClanCrest } from './IllustratedArt';

interface TacticalParleyModalProps {
  state: GameState;
  onUpdateCounter: (cash: number, mooringRounds: number) => void;
  onAcceptParley: (mode: 'their_offer' | 'counter') => string | null;
  onCloseParley: () => void;
}

export function TacticalParleyModal({
  state,
  onUpdateCounter,
  onAcceptParley,
  onCloseParley,
}: TacticalParleyModalProps) {
  const [rejection, setRejection] = useState<string | null>(null);
  const op = state.tactical;
  if (!op || op.step !== 'parley') return null;

  const p = op.danteParley;
  const unusedReserve = Math.max(0, op.reserveCommitted - op.reserveSpent);
  const effectiveCashPool = state.playerCash + unusedReserve;

  const cashChanged = p.counterCash !== p.theirOfferCash;
  const mooringChanged = p.counterMooringRounds !== p.theirOfferMooringRounds;

  const handleAccept = (mode: 'their_offer' | 'counter') => {
    const err = onAcceptParley(mode);
    if (err) setRejection(err);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#261914]/65 backdrop-blur-xs p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Conflict Parley with Dante Reyes"
    >
      <div className="w-full max-w-4xl rounded-2xl border border-[#DFCEBE] bg-[#FFF8F4] parchment-shadow-lg overflow-hidden my-auto">
        <div className="px-6 py-4 bg-[#261914] text-white flex items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <CharacterPortrait
              portrait="dante"
              size={58}
              alt={p.counterpartName}
              className="border-[#B88A2C]"
            />
            <div>
              <div className="flex items-center gap-2 text-xs text-[#F9EED4]">
                <ClanCrest clan={p.counterpartClan} size={18} />
                <span>Conflict Parley · 0 Exchange Cost to Inspect or Leave</span>
              </div>
              <h2 className="font-headline text-2xl font-bold">
                {p.counterpartName} — {p.counterpartRole}
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onCloseParley}
            aria-label="Return without signing"
            className="p-2 rounded-lg hover:bg-white/10 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 sm:p-6 space-y-5">
          {rejection && (
            <div className="p-3.5 rounded-xl bg-[#FFDAD6] border border-[#BA1A1A]/40 text-xs text-[#410002] flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#BA1A1A]" />
              <div>
                <strong>Dante Reyes Declined ($0 spent · 0 exchanges lost): </strong>
                {rejection}
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Their Offer */}
            <div className="rounded-xl border border-[#DFCEBE] bg-[#FFF1E6] p-4 space-y-3 flex flex-col justify-between">
              <div className="space-y-2.5 text-xs">
                <div className="flex items-center justify-between pb-2 border-b border-[#DFCEBE]">
                  <h3 className="font-headline text-lg font-bold text-[#261914]">
                    Their Offer
                  </h3>
                  <span className="font-mono text-[#615048]">Full Clearance</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#615048]">Quay Clearance Payment</span>
                  <span className="font-mono font-bold text-[#261914]">${p.theirOfferCash}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#615048]">Mooring Rights ($25/rd)</span>
                  <span className="font-mono font-bold text-[#261914]">
                    {p.theirOfferMooringRounds} rounds
                  </span>
                </div>
                <p className="text-[#615048] pt-1">{p.theirOfferSummary}</p>
              </div>
              <button
                type="button"
                disabled={effectiveCashPool < p.theirOfferCash}
                onClick={() => handleAccept('their_offer')}
                className="w-full py-2.5 px-4 rounded-xl bg-[#5C0B1D] hover:bg-[#400412] text-white text-xs font-bold flex items-center justify-center gap-1.5 disabled:opacity-45 cursor-pointer"
              >
                <Check className="w-4 h-4" />
                Accept Their Offer (${p.theirOfferCash})
              </button>
            </div>

            {/* Your Counter-Proposal */}
            <div className="rounded-xl border-2 border-[#B88A2C] bg-[#FFF8F4] p-4 space-y-3 flex flex-col justify-between">
              <div className="space-y-3 text-xs">
                <div className="flex items-center justify-between pb-2 border-b border-[#DFCEBE]">
                  <h3 className="font-headline text-lg font-bold text-[#261914]">
                    Your Counter-Proposal
                  </h3>
                  <span className="font-mono text-[#9A6700] font-semibold">Editable Terms</span>
                </div>

                <div
                  className={`p-2.5 rounded-lg border space-y-1.5 ${
                    cashChanged
                      ? 'bg-[#F9EED4]/75 border-[#B88A2C]'
                      : 'bg-[#FFF1E6] border-[#DFCEBE]'
                  }`}
                >
                  <div className="flex justify-between font-semibold">
                    <span>Clearance Payment</span>
                    <span className="font-mono font-bold">${p.counterCash}</span>
                  </div>
                  <input
                    type="range"
                    min={80}
                    max={260}
                    step={10}
                    value={p.counterCash}
                    onChange={(e) => onUpdateCounter(Number(e.target.value), p.counterMooringRounds)}
                    className="w-full accent-[#5C0B1D]"
                  />
                </div>

                <div
                  className={`p-2.5 rounded-lg border space-y-1.5 ${
                    mooringChanged
                      ? 'bg-[#F9EED4]/75 border-[#B88A2C]'
                      : 'bg-[#FFF1E6] border-[#DFCEBE]'
                  }`}
                >
                  <div className="flex justify-between font-semibold">
                    <span>Daylight Mooring Duration</span>
                    <span className="font-mono font-bold">{p.counterMooringRounds} rounds</span>
                  </div>
                  <input
                    type="range"
                    min={1}
                    max={4}
                    step={1}
                    value={p.counterMooringRounds}
                    onChange={(e) => onUpdateCounter(p.counterCash, Number(e.target.value))}
                    className="w-full accent-[#835418]"
                  />
                </div>
              </div>

              <button
                type="button"
                disabled={effectiveCashPool < p.counterCash}
                onClick={() => handleAccept('counter')}
                className="w-full py-2.5 px-4 rounded-xl bg-[#B88A2C] hover:bg-[#835418] text-white text-xs font-bold disabled:opacity-45 cursor-pointer"
              >
                Propose Counterterms (${p.counterCash} + {p.counterMooringRounds} rds)
              </button>
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-[#EFE0CF]/80 border border-[#DFCEBE] text-xs text-[#261914]">
            <strong>Commercial Ledger Notice: </strong>
            {p.commercialDeliveryNote}
          </div>

          <div className="flex items-center justify-between pt-1">
            <span className="text-xs text-[#615048]">
              Available pool incl. reserve refund: ${effectiveCashPool.toLocaleString()}
            </span>
            <button
              type="button"
              onClick={onCloseParley}
              className="px-4 py-2 rounded-xl border border-[#DFCEBE] bg-[#FFF1E6] hover:bg-[#EFE0CF] text-xs font-semibold text-[#261914] cursor-pointer"
            >
              Return Without Signing (0 exch)
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
