import { ArrowRight, CheckCircle2, FileWarning, ShieldAlert } from 'lucide-react';
import { GameState } from '../game/types';
import { CharacterPortrait } from './IllustratedArt';

interface TacticalResolutionModalProps {
  state: GameState;
  onReturnToHq: () => void;
}

export function TacticalResolutionModal({
  state,
  onReturnToHq,
}: TacticalResolutionModalProps) {
  const op = state.tactical;
  if (!op || op.step !== 'resolution' || !op.resolution) return null;

  const res = op.resolution;
  const badgeStyle =
    res.outcome === 'success'
      ? 'bg-[#D8F3DC] text-[#0B2E1E] border-[#2D6A4F]/40'
      : res.outcome === 'compromise'
        ? 'bg-[#F9EED4] text-[#2D1600] border-[#B88A2C]/50'
        : 'bg-[#EFE0CF] text-[#261914] border-[#8D7E74]/50';

  return (
    <div className="min-h-[calc(100dvh-64px)] bg-[#F5EDE0] px-4 py-6">
      <div className="max-w-4xl mx-auto rounded-2xl border border-[#DFCEBE] bg-[#FFF8F4] parchment-shadow-lg overflow-hidden">
        <div className="px-6 py-5 bg-[#261914] text-white flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <CharacterPortrait
              portrait="marcus"
              size={60}
              alt="Commander Marcus"
              className="border-[#B88A2C]"
            />
            <div>
              <div className="text-xs text-[#F9EED4] font-semibold">
                Tactical Resolution &amp; Return · {op.businessName}
              </div>
              <h1 className="font-headline text-2xl font-bold leading-snug">
                {res.headline}
              </h1>
            </div>
          </div>
          <span className={`px-3 py-1 rounded-lg border font-mono text-xs font-bold ${badgeStyle}`}>
            {res.outcome.toUpperCase()}
          </span>
        </div>

        <div className="p-5 sm:p-6 space-y-5">
          {/* Six Separate Reporting Fields */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 text-xs">
            <div className="p-3.5 rounded-xl bg-[#FFF1E6] border border-[#DFCEBE]">
              <div className="font-bold text-[#2D6A4F] flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4" />
                1. Workers Rescued
              </div>
              <p className="mt-1 text-[#261914] leading-relaxed">{res.workersRescued}</p>
            </div>

            <div className="p-3.5 rounded-xl bg-[#FFF1E6] border border-[#DFCEBE]">
              <div className="font-bold text-[#3A5A78]">2. Access &amp; Gate Status</div>
              <p className="mt-1 text-[#261914] leading-relaxed">{res.accessSecured}</p>
            </div>

            <div className="p-3.5 rounded-xl bg-[#FFF1E6] border border-[#DFCEBE]">
              <div className="font-bold text-[#261914]">3. Personnel Status</div>
              <p className="mt-1 text-[#261914] leading-relaxed">{res.personnelStatus}</p>
            </div>

            <div className="p-3.5 rounded-xl bg-[#FFF1E6] border border-[#DFCEBE]">
              <div className="font-bold text-[#835418]">4. Business Condition</div>
              <p className="mt-1 text-[#261914] leading-relaxed">{res.businessDamage}</p>
            </div>

            <div className="p-3.5 rounded-xl bg-[#F7E5D6] border border-[#DFCEBE]">
              <div className="font-bold text-[#5C0B1D]">5. Treasury &amp; Reserve Refund</div>
              <p className="mt-1 text-[#261914] leading-relaxed font-mono">
                {res.treasuryAndRefund}
              </p>
            </div>

            <div className="p-3.5 rounded-xl bg-[#F9EED4]/75 border border-[#B88A2C]/45">
              <div className="font-bold text-[#9A6700] flex items-center gap-1.5">
                <FileWarning className="w-4 h-4" />
                6. Separate Commercial Delivery Note
              </div>
              <p className="mt-1 text-[#261914] leading-relaxed">
                {res.commercialDeliveryNote}
              </p>
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-[#EFE0CF]/80 border border-[#DFCEBE] text-xs text-[#615048] flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-[#5C0B1D] shrink-0" />
            <span>
              Returning to Headquarters files Commander Marcus’s formal report and surfaces any
              follow-up decisions for your signature.
            </span>
          </div>

          <div className="flex justify-end pt-2 border-t border-[#DFCEBE]">
            <button
              type="button"
              onClick={onReturnToHq}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#5C0B1D] hover:bg-[#400412] text-white text-sm font-bold cursor-pointer transition-colors"
            >
              Return to Headquarters
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
