import { AlertCircle, ArrowRightLeft, Check, CheckCircle2, HelpCircle, Percent, RefreshCw, Scale, X, XCircle } from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  getActionAvailability,
  getOperatorClan,
} from '../game/economy';
import {
  buildNegotiationContext,
  evaluateNegotiationProposal,
} from '../game/engine';
import { CLAN_SPECS } from '../game/scenarios';
import { getBusinessThinkThrough } from '../game/teaching';
import { BusinessId, GameState, NegotiationDraft, PreCommitmentNote } from '../game/types';
import { CharacterPortrait, ClanCrest } from './IllustratedArt';

interface NegotiationModalProps {
  state: GameState;
  onUpdateDraft: (draft: NegotiationDraft | null) => void;
  onConfirmBuy: (
    mode: 'asking' | 'counter',
    customTerms?: { upfrontCash: number; recurringPerRound: number; rounds: number },
    note?: PreCommitmentNote
  ) => string | null;
  onConfirmDispute: (
    mode: 'settle' | 'counter',
    customTerms?: { upfrontCash: number; recurringPerRound: number; rounds: number },
    note?: PreCommitmentNote
  ) => string | null;
  onSubmitProposal?: (
    draft: NegotiationDraft,
    note?: PreCommitmentNote
  ) => {
    status: 'accepted' | 'rejected' | 'counteroffer';
    summary: string;
    counterTerms?: { upfrontCash: number; recurringPerRound: number; rounds: number };
  };
  onBuyStake?: (businessId: BusinessId, percent: 25 | 50) => string | null;
  onWalkAway: () => void;
}

export function NegotiationModal({
  state,
  onUpdateDraft,
  onConfirmBuy,
  onConfirmDispute,
  onSubmitProposal,
  onBuyStake,
  onWalkAway,
}: NegotiationModalProps) {
  const [thinkOpen, setThinkOpen] = useState(false);
  const [noteOpen, setNoteOpen] = useState(false);
  const [feedback, setFeedback] = useState<{
    status: 'rejected' | 'counteroffer';
    summary: string;
    counterTerms?: { upfrontCash: number; recurringPerRound: number; rounds: number };
  } | null>(null);
  const [note, setNote] = useState<PreCommitmentNote>(state.hqDraft.expectationNote);

  const pending = state.pendingModal;
  useEffect(() => {
    setFeedback(null);
  }, [pending?.businessId, pending?.kind, pending?.targetClan, pending?.stakePercent]);

  if (!pending) return null;

  const business = state.businesses[pending.businessId] ?? Object.values(state.businesses)[0];
  if (!business) return null;

  const ctx = buildNegotiationContext(state, pending);
  const avail = getActionAvailability(state, business.id);
  const isBuy = pending.kind === 'buy';
  const isDispute = pending.kind === 'dispute';
  const isRival = !isBuy && !isDispute;

  const existing = state.hqDraft.negotiationDraft;
  const activeDraft: NegotiationDraft =
    existing &&
    existing.businessId === business.id &&
    existing.kind === pending.kind &&
    existing.targetClan === (pending.targetClan ?? existing.targetClan) &&
    existing.stakePercent === (pending.stakePercent ?? existing.stakePercent)
      ? existing
      : {
          businessId: business.id,
          kind: pending.kind,
          upfrontCash: ctx.theirAskingTerms.upfrontCash,
          recurringPerRound: ctx.theirAskingTerms.recurringPerRound,
          rounds: ctx.theirAskingTerms.rounds,
          targetClan: pending.targetClan ?? (ctx.counterpartClan !== 'independent' ? ctx.counterpartClan : undefined),
          stakePercent: pending.stakePercent,
          sector: pending.sector,
        };

  const setTerm = (patch: Partial<NegotiationDraft>) => {
    setFeedback(null);
    onUpdateDraft({
      ...activeDraft,
      ...patch,
      lastStatus: undefined,
      lastSummary: undefined,
      lastCounterTerms: undefined,
    });
  };

  const liveEval = evaluateNegotiationProposal(state, activeDraft);
  const cashAfterTheir = state.playerCash - ctx.theirAskingTerms.upfrontCash;
  const cashAfterYour = state.playerCash - activeDraft.upfrontCash;
  const thinkAnalysis = getBusinessThinkThrough(state, business.id, activeDraft);

  const minSliderUpfront = isDispute
    ? 60
    : pending.kind === 'rival_lease' || pending.kind === 'rival_truce'
      ? 40
      : pending.kind === 'rival_stake'
        ? Math.max(120, Math.round(ctx.theirAskingTerms.upfrontCash * 0.65))
        : Math.max(180, Math.round(ctx.theirAskingTerms.upfrontCash * 0.55));
  const maxSliderUpfront = Math.max(
    ctx.theirAskingTerms.upfrontCash + 250,
    activeDraft.upfrontCash + 150,
    400
  );

  const supportsRecurring =
    pending.kind === 'buy' ||
    pending.kind === 'dispute' ||
    pending.kind === 'rival_acquire' ||
    pending.kind === 'rival_merger' ||
    pending.kind === 'rival_lease';

  const submitTerms = (draftToSend: NegotiationDraft) => {
    if (onSubmitProposal) {
      const res = onSubmitProposal(draftToSend, noteOpen ? note : undefined);
      if (res.status !== 'accepted') {
        setFeedback({
          status: res.status,
          summary: res.summary,
          counterTerms: res.counterTerms,
        });
      }
      return;
    }
    // Legacy fallback if onSubmitProposal isn't wired
    if (isBuy) {
      const err = onConfirmBuy(
        draftToSend.upfrontCash >= ctx.theirAskingTerms.upfrontCash && draftToSend.recurringPerRound === 0
          ? 'asking'
          : 'counter',
        {
          upfrontCash: draftToSend.upfrontCash,
          recurringPerRound: draftToSend.recurringPerRound,
          rounds: draftToSend.rounds,
        },
        noteOpen ? note : undefined
      );
      if (err) setFeedback({ status: 'rejected', summary: err });
    } else if (isDispute) {
      const err = onConfirmDispute(
        draftToSend.upfrontCash >= ctx.theirAskingTerms.upfrontCash && draftToSend.recurringPerRound === 0
          ? 'settle'
          : 'counter',
        {
          upfrontCash: draftToSend.upfrontCash,
          recurringPerRound: draftToSend.recurringPerRound,
          rounds: draftToSend.rounds,
        },
        noteOpen ? note : undefined
      );
      if (err) setFeedback({ status: 'rejected', summary: err });
    }
  };

  const handleAcceptTheirs = () => {
    submitTerms({
      ...activeDraft,
      upfrontCash: ctx.theirAskingTerms.upfrontCash,
      recurringPerRound: ctx.theirAskingTerms.recurringPerRound,
      rounds: ctx.theirAskingTerms.rounds,
    });
  };

  const handleProposeYours = () => {
    submitTerms(activeDraft);
  };

  const activeBanner =
    feedback ??
    (activeDraft.lastStatus && activeDraft.lastStatus !== 'accepted' && activeDraft.lastSummary
      ? {
          status: activeDraft.lastStatus,
          summary: activeDraft.lastSummary,
          counterTerms: activeDraft.lastCounterTerms,
        }
      : null);

  const portraitKey =
    ctx.counterpartClan !== 'independent'
      ? CLAN_SPECS[ctx.counterpartClan]?.portraitKey ?? business.proprietorPortrait
      : business.proprietorPortrait;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#261914]/65 backdrop-blur-xs p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label={ctx.subjectLabel}
    >
      <div className="w-full max-w-4xl rounded-2xl border border-[#DFCEBE] bg-[#FFF8F4] parchment-shadow-lg overflow-hidden my-auto">
        {/* Top Purpose Banner */}
        <div className="px-6 py-4 bg-[#5C0B1D] text-white flex items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <CharacterPortrait
              portrait={portraitKey}
              size={54}
              alt={ctx.counterpartName}
              className="border-[#B88A2C]"
            />
            <div>
              <div className="text-[11px] uppercase tracking-wider text-[#F9EED4] font-semibold flex items-center gap-2">
                {ctx.counterpartClan !== 'independent' && (
                  <ClanCrest clan={ctx.counterpartClan} size={16} />
                )}
                <span>{ctx.subjectLabel}</span>
              </div>
              <h2 className="font-headline text-2xl font-bold leading-tight">
                {ctx.counterpartName} — {ctx.counterpartRole}
              </h2>
              <div className="text-xs text-[#F7E5D6] font-mono tabular-nums">
                Treasury: ${state.playerCash.toLocaleString()} · Action Cost: {ctx.actionCost}
                {isRival && ` · Standing: ${ctx.standing >= 0 ? '+' : ''}${ctx.standing}`}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onWalkAway}
            aria-label="Leave negotiation table"
            className="p-2 rounded-lg hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 sm:p-6 space-y-4 max-h-[82vh] overflow-y-auto">
          {/* Ownership / Control Transfer & Valuation Reference */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
            <div className="p-3.5 rounded-xl bg-[#FFF1E6] border border-[#DFCEBE] space-y-1">
              <div className="font-bold text-[#5C0B1D] flex items-center gap-1.5">
                <ArrowRightLeft className="w-3.5 h-3.5" />
                Ownership &amp; Control Before Signing
              </div>
              <p className="text-[#261914] leading-snug">{liveEval.valuation.controlOutcome || ctx.ownershipControlTransfer}</p>
              <div className="pt-1 font-mono text-[11px] text-[#615048] tabular-nums">
                Your Terms: ${activeDraft.upfrontCash.toLocaleString()} upfront
                {activeDraft.recurringPerRound > 0 && activeDraft.rounds > 0
                  ? ` + $${activeDraft.recurringPerRound}/rd × ${activeDraft.rounds} rds ($${(activeDraft.recurringPerRound * activeDraft.rounds).toLocaleString()} future)`
                  : ' + $0 future payments'}
              </div>
            </div>
            <div className="p-3.5 rounded-xl bg-[#FFF1E6] border border-[#DFCEBE] space-y-1">
              <div className="font-bold text-[#261914]">Disclosed Valuation Reference</div>
              <p className="font-mono text-[11px] text-[#4A3B34] tabular-nums">
                {ctx.disclosedValuationReference}
              </p>
            </div>
          </div>

          {/* Visual Counterpart Valuation Indicator */}
          {(() => {
            const val = liveEval.valuation;
            const maxRef = Math.max(1, val.acceptanceFloor * 1.2, val.yourWeightedOffer);
            const offerPct = Math.max(4, Math.min(100, Math.round((val.yourWeightedOffer / maxRef) * 100)));
            const counterPct = Math.max(0, Math.min(100, Math.round((val.counterFloor / maxRef) * 100)));
            const acceptPct = Math.max(0, Math.min(100, Math.round((val.acceptanceFloor / maxRef) * 100)));
            const isAcc = liveEval.status === 'accepted';
            const isCounter = liveEval.status === 'counteroffer';
            return (
              <div className="rounded-xl border border-[#DFCEBE] bg-white p-4 space-y-3 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Scale className="w-4 h-4 text-[#5C0B1D]" />
                    <span className="font-headline text-base font-bold text-[#261914]">
                      Counterpart Valuation
                    </span>
                    <span className="font-mono text-[11px] text-[#615048]">
                      · {val.strategyLabel}
                    </span>
                  </div>
                  <span
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border font-mono text-[11px] font-bold tabular-nums ${
                      isAcc
                        ? 'bg-[#D8F3DC] text-[#0B2E1E] border-[#2D6A4F]/40'
                        : isCounter
                          ? 'bg-[#F9EED4] text-[#4D3200] border-[#B88A2C]/50'
                          : 'bg-[#FFDAD6] text-[#410002] border-[#BA1A1A]/40'
                    }`}
                  >
                    {isAcc ? (
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#2D6A4F]" />
                    ) : isCounter ? (
                      <AlertCircle className="w-3.5 h-3.5 text-[#9A6700]" />
                    ) : (
                      <XCircle className="w-3.5 h-3.5 text-[#BA1A1A]" />
                    )}
                    {isAcc
                      ? `Likely Accepted (${val.likelihoodPct}%)`
                      : isCounter
                        ? `Expect Counter-Offer (${val.likelihoodPct}%)`
                        : `Likely Rejected (${val.likelihoodPct}%)`}
                  </span>
                </div>

                {/* Spectrum Bar */}
                <div className="space-y-1.5">
                  <div className="relative h-3 rounded-full bg-[#EFE0CF] overflow-hidden border border-[#DFCEBE]">
                    <div
                      className={`h-full transition-all duration-200 ${
                        isAcc ? 'bg-[#2D6A4F]' : isCounter ? 'bg-[#B88A2C]' : 'bg-[#BA1A1A]'
                      }`}
                      style={{ width: `${offerPct}%` }}
                    />
                    {val.counterFloor > 0 && (
                      <div
                        className="absolute top-0 bottom-0 w-0.5 bg-[#261914]/55"
                        style={{ left: `${counterPct}%` }}
                        title={`Counter Floor: $${val.counterFloor}`}
                      />
                    )}
                    {val.acceptanceFloor > 0 && (
                      <div
                        className="absolute top-0 bottom-0 w-0.5 bg-[#2D6A4F]"
                        style={{ left: `${acceptPct}%` }}
                        title={`Accept Floor: $${val.acceptanceFloor}`}
                      />
                    )}
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] text-[#615048] tabular-nums">
                    <span>
                      Your Weighted Offer:{' '}
                      <strong className="text-[#261914]">
                        ${val.yourWeightedOffer.toLocaleString()}
                      </strong>
                    </span>
                    <span>
                      Counter Floor:{' '}
                      <strong className="text-[#835418]">
                        ${val.counterFloor.toLocaleString()}
                      </strong>
                    </span>
                    <span>
                      Accept Threshold:{' '}
                      <strong className="text-[#2D6A4F]">
                        ${val.acceptanceFloor.toLocaleString()}
                      </strong>
                    </span>
                  </div>
                </div>

                {/* Strategy Factors */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pt-1 border-t border-[#DFCEBE] text-[11px] text-[#4A3B34]">
                  {val.strategyFactors.map((factor, idx) => (
                    <div key={idx} className="leading-snug">
                      • {factor}
                    </div>
                  ))}
                </div>
              </div>
            );
          })()}

          {!ctx.canSubmitNow && ctx.blockedReason && (
            <div className="p-3 rounded-xl bg-[#F9EED4] border border-[#B88A2C] text-xs text-[#4D3200]">
              <strong>Note:</strong> {ctx.blockedReason} You can still draft terms or leave the table ($0 · 0 actions).
            </div>
          )}

          {/* Counteroffer or Refusal Banner */}
          {activeBanner && (
            <div
              className={`p-3.5 rounded-xl border text-xs flex flex-wrap items-start justify-between gap-3 ${
                activeBanner.status === 'counteroffer'
                  ? 'bg-[#F9EED4] border-[#B88A2C] text-[#2D1600]'
                  : 'bg-[#FFDAD6] border-[#BA1A1A]/40 text-[#410002]'
              }`}
            >
              <div className="flex items-start gap-2 flex-1 min-w-[220px]">
                <AlertCircle
                  className={`w-4 h-4 shrink-0 mt-0.5 ${
                    activeBanner.status === 'counteroffer' ? 'text-[#9A6700]' : 'text-[#BA1A1A]'
                  }`}
                />
                <div>
                  <strong>
                    {activeBanner.status === 'counteroffer'
                      ? 'Counteroffer Issued ($0 spent · 0 actions used): '
                      : 'Offer Declined ($0 spent · 0 actions used): '}
                  </strong>
                  {activeBanner.summary}
                </div>
              </div>
              {activeBanner.counterTerms && (
                <button
                  type="button"
                  onClick={() => {
                    setTerm({
                      upfrontCash: activeBanner.counterTerms!.upfrontCash,
                      recurringPerRound: activeBanner.counterTerms!.recurringPerRound,
                      rounds: activeBanner.counterTerms!.rounds,
                    });
                  }}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#5C0B1D] hover:bg-[#400412] text-white font-semibold cursor-pointer shrink-0"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  Apply Counter-Terms (${activeBanner.counterTerms.upfrontCash}
                  {activeBanner.counterTerms.recurringPerRound > 0
                    ? ` + $${activeBanner.counterTerms.recurringPerRound}/rd × ${activeBanner.counterTerms.rounds}`
                    : ''}
                  )
                </button>
              )}
            </div>
          )}

          {/* Side-by-Side Comparison: Their Reference vs Your Proposal */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Left: Their Terms & What Each Party Receives */}
            <div className="rounded-xl border border-[#DFCEBE] bg-[#FFF1E6] p-4 space-y-3 flex flex-col justify-between">
              <div className="space-y-3">
                <div className="flex items-center justify-between pb-2 border-b border-[#DFCEBE]">
                  <h3 className="font-headline text-lg font-bold text-[#261914]">
                    Their Reference Terms
                  </h3>
                  <span className="font-mono text-xs text-[#615048]">
                    {ctx.actionCost === 0 ? '0 Actions' : `${ctx.actionCost} Action`}
                  </span>
                </div>

                <p className="text-xs text-[#4A3B34]">{ctx.theirAskingTerms.summary}</p>

                <div className="space-y-1.5 text-xs border-t border-[#DFCEBE] pt-2">
                  <div className="flex justify-between">
                    <span className="text-[#615048]">Reference Upfront</span>
                    <span className="font-mono font-bold text-[#261914] tabular-nums">
                      ${ctx.theirAskingTerms.upfrontCash.toLocaleString()}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#615048]">Recurring / Covenant</span>
                    <span className="font-mono font-semibold text-[#261914] tabular-nums">
                      {ctx.theirAskingTerms.recurringPerRound > 0
                        ? `$${ctx.theirAskingTerms.recurringPerRound}/rd × ${ctx.theirAskingTerms.rounds} rds`
                        : '$0 / round'}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#615048]">Cash Left After Sign</span>
                    <span
                      className={`font-mono font-bold tabular-nums ${
                        cashAfterTheir < 150 ? 'text-[#BA1A1A]' : 'text-[#2D6A4F]'
                      }`}
                    >
                      ${cashAfterTheir.toLocaleString()}
                    </span>
                  </div>
                </div>

                <div className="pt-2 border-t border-[#DFCEBE] space-y-1 text-xs">
                  <div className="font-bold text-[#261914]">What Each Party Receives:</div>
                  {ctx.whatEachPartyReceives.map((line, i) => (
                    <div key={i} className="text-[11px] text-[#4A3B34]">
                      • {line}
                    </div>
                  ))}
                </div>
              </div>

              <button
                type="button"
                disabled={cashAfterTheir < 0 || !ctx.canSubmitNow}
                onClick={handleAcceptTheirs}
                className="w-full py-2.5 px-4 rounded-xl bg-[#5C0B1D] hover:bg-[#400412] text-white text-xs font-bold flex items-center justify-center gap-2 disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
              >
                <Check className="w-4 h-4" />
                {cashAfterTheir < 0
                  ? `Need $${ctx.theirAskingTerms.upfrontCash} Cash`
                  : `Accept Asking Terms ($${ctx.theirAskingTerms.upfrontCash}${
                      ctx.theirAskingTerms.recurringPerRound > 0
                        ? ` + $${ctx.theirAskingTerms.recurringPerRound}/rd`
                        : ''
                    } · ${ctx.actionCost} act)`}
              </button>
            </div>

            {/* Right: Your Proposal / Counterproposal */}
            <div className="rounded-xl border-2 border-[#B88A2C] bg-[#FFF8F4] p-4 space-y-3 flex flex-col justify-between">
              <div className="space-y-3">
                <div className="flex items-center justify-between pb-2 border-b border-[#DFCEBE]">
                  <h3 className="font-headline text-lg font-bold text-[#261914]">
                    Your Structured Proposal
                  </h3>
                  <span
                    className={`font-mono text-xs font-semibold ${
                      liveEval.status === 'accepted'
                        ? 'text-[#2D6A4F]'
                        : liveEval.status === 'counteroffer'
                          ? 'text-[#9A6700]'
                          : 'text-[#BA1A1A]'
                    }`}
                  >
                    {liveEval.status === 'accepted'
                      ? 'Workable Terms'
                      : liveEval.status === 'counteroffer'
                        ? 'May Trigger Counter'
                        : 'Likely Rejected'}
                  </span>
                </div>

                {/* Editable Upfront Cash */}
                <div className="p-2.5 rounded-lg border bg-[#FFF1E6] border-[#DFCEBE] text-xs space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-[#261914]">Upfront Cash</span>
                    <span className="font-mono font-bold text-[#261914] tabular-nums">
                      ${activeDraft.upfrontCash.toLocaleString()}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setTerm({ upfrontCash: Math.max(40, activeDraft.upfrontCash - 25) })
                      }
                      className="px-2 py-1 rounded border border-[#DFCEBE] bg-[#FFF8F4] font-mono text-xs cursor-pointer"
                    >
                      -$25
                    </button>
                    <input
                      type="range"
                      min={minSliderUpfront}
                      max={maxSliderUpfront}
                      step={5}
                      value={Math.min(maxSliderUpfront, Math.max(minSliderUpfront, activeDraft.upfrontCash))}
                      onChange={(e) => setTerm({ upfrontCash: Number(e.target.value) })}
                      className="flex-1 accent-[#5C0B1D]"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setTerm({
                          upfrontCash: Math.min(maxSliderUpfront, activeDraft.upfrontCash + 25),
                        })
                      }
                      className="px-2 py-1 rounded border border-[#DFCEBE] bg-[#FFF8F4] font-mono text-xs cursor-pointer"
                    >
                      +$25
                    </button>
                  </div>
                </div>

                {/* Editable Recurring Stipend / Rent / Covenant */}
                {supportsRecurring && (
                  <div className="p-2.5 rounded-lg border bg-[#FFF1E6] border-[#DFCEBE] text-xs space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-[#261914]">
                        {pending.kind === 'rival_lease'
                          ? 'Rent per Round × Duration'
                          : pending.kind === 'rival_merger'
                            ? 'Staff Covenant × Duration'
                            : 'Recurring Stipend × Duration'}
                      </span>
                      <span className="font-mono font-bold text-[#9A6700] tabular-nums">
                        ${activeDraft.recurringPerRound}/rd × {activeDraft.rounds} rds
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setTerm({
                            recurringPerRound: Math.max(0, activeDraft.recurringPerRound - 5),
                          })
                        }
                        className="px-2 py-1 rounded border border-[#DFCEBE] bg-[#FFF8F4] font-mono text-xs cursor-pointer"
                      >
                        -$5/rd
                      </button>
                      <input
                        type="range"
                        min={0}
                        max={120}
                        step={5}
                        value={Math.min(120, activeDraft.recurringPerRound)}
                        onChange={(e) =>
                          setTerm({
                            recurringPerRound: Number(e.target.value),
                            rounds:
                              Number(e.target.value) > 0 && activeDraft.rounds === 0
                                ? 3
                                : activeDraft.rounds,
                          })
                        }
                        className="flex-1 accent-[#835418]"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setTerm({
                            recurringPerRound: Math.min(120, activeDraft.recurringPerRound + 5),
                            rounds: activeDraft.rounds === 0 ? 3 : activeDraft.rounds,
                          })
                        }
                        className="px-2 py-1 rounded border border-[#DFCEBE] bg-[#FFF8F4] font-mono text-xs cursor-pointer"
                      >
                        +$5/rd
                      </button>
                    </div>
                    <div className="flex items-center justify-between text-[11px] pt-1">
                      <span className="text-[#615048]">Installment Rounds:</span>
                      <div className="flex gap-1">
                        {[0, 2, 3, 4].map((rds) => (
                          <button
                            key={rds}
                            type="button"
                            onClick={() =>
                              setTerm({
                                rounds: rds,
                                recurringPerRound: rds === 0 ? 0 : Math.max(25, activeDraft.recurringPerRound),
                              })
                            }
                            className={`px-2 py-0.5 rounded font-mono border cursor-pointer ${
                              activeDraft.rounds === rds
                                ? 'bg-[#835418] text-white border-[#835418]'
                                : 'bg-white text-[#261914] border-[#DFCEBE]'
                            }`}
                          >
                            {rds}r
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                <div className="space-y-1 text-xs pt-1 border-t border-[#DFCEBE]">
                  <div className="flex justify-between">
                    <span className="text-[#615048]">Cash Remaining Today</span>
                    <span
                      className={`font-mono font-bold tabular-nums ${
                        cashAfterYour < 120 ? 'text-[#BA1A1A]' : 'text-[#261914]'
                      }`}
                    >
                      ${cashAfterYour.toLocaleString()}
                    </span>
                  </div>
                  <div className="text-[11px] text-[#4A3B34] leading-snug pt-0.5">
                    {liveEval.status === 'accepted'
                      ? liveEval.headline
                      : 'Adjust upfront/installments or submit to hear their counteroffer ($0 risk on refusal).'}
                  </div>
                </div>
              </div>

              <button
                type="button"
                disabled={cashAfterYour < 0 || !ctx.canSubmitNow}
                onClick={handleProposeYours}
                className="w-full py-2.5 px-4 rounded-xl bg-[#B88A2C] hover:bg-[#835418] text-white text-xs font-bold disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer transition-colors"
              >
                Propose Terms (${activeDraft.upfrontCash}
                {activeDraft.recurringPerRound > 0
                  ? ` + $${activeDraft.recurringPerRound}/rd × ${activeDraft.rounds}r`
                  : ''}{' '}
                · {ctx.actionCost} act)
              </button>
            </div>
          </div>

          {/* Optional Partial Equity Stake Alternative (Independent Buying) */}
          {isBuy && onBuyStake && getOperatorClan(business, state) === 'independent' && (
            <div className="p-3.5 rounded-xl bg-[#F7E5D6]/75 border border-[#DFCEBE] flex flex-wrap items-center justify-between gap-3 text-xs">
              <div>
                <div className="font-bold text-[#261914] flex items-center gap-1.5">
                  <Percent className="w-3.5 h-3.5 text-[#5C0B1D]" />
                  Alternative: Acquire Partial Equity Stake (Keep Cash Liquid)
                </div>
                <div className="text-[11px] text-[#615048]">
                  Receive proportional net profits &amp; final resale value; 51%+ transfers full control.
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={!avail.canBuyStake.allowed}
                  onClick={() => {
                    const err = onBuyStake(business.id, 25);
                    if (err) setFeedback({ status: 'rejected', summary: err });
                  }}
                  className="px-3 py-1.5 rounded-lg bg-white hover:bg-[#F9EED4] border border-[#B88A2C] font-semibold text-[#261914] disabled:opacity-45 cursor-pointer"
                >
                  Buy 25% (${avail.canBuyStake.price25})
                </button>
                <button
                  type="button"
                  disabled={!avail.canBuyStake.allowed || state.playerCash < avail.canBuyStake.price50}
                  onClick={() => {
                    const err = onBuyStake(business.id, 50);
                    if (err) setFeedback({ status: 'rejected', summary: err });
                  }}
                  className="px-3 py-1.5 rounded-lg bg-white hover:bg-[#F9EED4] border border-[#B88A2C] font-semibold text-[#261914] disabled:opacity-45 cursor-pointer"
                >
                  Buy 50% (${avail.canBuyStake.price50})
                </button>
              </div>
            </div>
          )}

          {/* Optional Pre-Commitment Expectation & Help Me Think This Through */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#DFCEBE]">
            <div className="flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => setThinkOpen((p) => !p)}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#5C0B1D] hover:underline cursor-pointer"
              >
                <HelpCircle className="w-3.5 h-3.5" />
                {thinkOpen ? 'Hide thinking aid' : 'Help me think this through'}
              </button>
              <button
                type="button"
                onClick={() => setNoteOpen((p) => !p)}
                className="text-xs font-semibold text-[#615048] hover:text-[#261914] underline cursor-pointer"
              >
                {noteOpen ? 'Hide expectation note' : 'Record expectation (optional)'}
              </button>
            </div>

            <button
              type="button"
              onClick={onWalkAway}
              className="px-4 py-2 rounded-xl border border-[#DFCEBE] bg-[#FFF1E6] hover:bg-[#EFE0CF] text-xs font-semibold text-[#261914] cursor-pointer"
            >
              Leave Table ($0 · 0 actions)
            </button>
          </div>

          {thinkOpen && (
            <div className="p-4 rounded-xl bg-[#F7E5D6]/85 border border-[#DFCEBE] space-y-2 text-xs">
              <div className="font-bold text-[#261914]">{thinkAnalysis.headline}</div>
              {thinkAnalysis.factsAndFigures.map((f, i) => (
                <p key={i} className="text-[#261914]">
                  • {f}
                </p>
              ))}
              <p className="text-[#9A6700] font-medium">Watch out: {thinkAnalysis.watchOut}</p>
            </div>
          )}

          {noteOpen && (
            <div className="p-4 rounded-xl bg-[#FFF1E6] border border-[#DFCEBE] grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <label className="space-y-1">
                <span className="font-semibold text-[#615048]">Expected outcome</span>
                <input
                  type="text"
                  value={note.expected}
                  onChange={(e) => setNote({ ...note, expected: e.target.value })}
                  placeholder="e.g., Payback in 4 rounds"
                  className="w-full px-2.5 py-1.5 rounded-lg border border-[#DFCEBE] bg-white text-[#261914]"
                />
              </label>
              <label className="space-y-1">
                <span className="font-semibold text-[#615048]">Supporting evidence</span>
                <input
                  type="text"
                  value={note.evidence}
                  onChange={(e) => setNote({ ...note, evidence: e.target.value })}
                  placeholder="e.g., Leaves $600 buffer"
                  className="w-full px-2.5 py-1.5 rounded-lg border border-[#DFCEBE] bg-white text-[#261914]"
                />
              </label>
              <label className="space-y-1">
                <span className="font-semibold text-[#615048]">Reconsider if</span>
                <input
                  type="text"
                  value={note.reconsiderIf}
                  onChange={(e) => setNote({ ...note, reconsiderIf: e.target.value })}
                  placeholder="e.g., Rival disrupts quay"
                  className="w-full px-2.5 py-1.5 rounded-lg border border-[#DFCEBE] bg-white text-[#261914]"
                />
              </label>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
