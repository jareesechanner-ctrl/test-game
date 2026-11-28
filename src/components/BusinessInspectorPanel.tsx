import {
  AlertTriangle,
  ArrowRight,
  Building2,
  CheckCircle2,
  Compass,
  Hammer,
  Handshake,
  HelpCircle,
  MapPin,
  Megaphone,
  MessageSquareText,
  Percent,
  Search,
  Shield,
  Sliders,
  Sparkles,
  Swords,
  Tag,
  TrendingUp,
} from 'lucide-react';
import { useState } from 'react';
import { SECTOR_META, ZONE_LABELS } from '../game/data';
import {
  getActionAvailability,
  getBusinessAccounting,
  getBusinessPerformanceSnapshot,
  getCompetitorComparison,
  getDistrictControlClan,
  getDistrictImprovementAvailability,
  getMarketIntelSnapshot,
  getOperatorClan,
  getOwnershipShare,
  getProjectedNextUpgradeNetDelta,
  MarketIntelEntry,
  previewCommercialChange,
  previewPostureChange,
} from '../game/economy';
import { CLAN_SPECS } from '../game/scenarios';
import { getBusinessThinkThrough, getManagerBriefing } from '../game/teaching';
import {
  BusinessCommercialState,
  BusinessId,
  ClanId,
  DistrictId,
  GameState,
  PriceMode,
  ProposalKind,
  ServiceFocus,
} from '../game/types';
import { CharacterPortrait, ClanCrest } from './IllustratedArt';

export interface BusinessInspectorPanelProps {
  state: GameState;
  onSelectBusiness: (id: BusinessId) => void;
  onOpenBuyModal: (id: BusinessId) => void;
  onOpenProposalModal?: (
    kind: ProposalKind,
    businessId: BusinessId,
    options?: { targetClan?: ClanId; stakePercent?: 25 | 50; sector?: 'shipping' | 'storage' }
  ) => void;
  onOpenDiplomacyTarget?: (clanId: ClanId, businessId?: BusinessId) => void;
  onBuyStake: (id: BusinessId, percent: 25 | 50) => string | null;
  onSellBusiness: (id: BusinessId) => string | null;
  onSetSectorPosture: (id: BusinessId, postureId: string) => void;
  onUpdateCommercialControl?: (
    id: BusinessId,
    patch: Partial<Pick<BusinessCommercialState, 'priceMode' | 'outreachActive' | 'serviceFocus'>>
  ) => void;
  onContestBusiness: (id: BusinessId) => string | null;
  onOpenDisputeModal: (id: BusinessId) => void;
  onOpenTacticalBriefing: (id: BusinessId) => void;
  onUpgrade: (id: BusinessId) => void;
  onRepair: (id: BusinessId) => void;
  onInvestigate: (id: BusinessId) => void;
  onBuildDistrictImprovement: (id: DistrictId) => void;
}

export function BusinessInspectorPanel({
  state,
  onSelectBusiness,
  onOpenBuyModal,
  onOpenProposalModal,
  onOpenDiplomacyTarget,
  onBuyStake,
  onSellBusiness,
  onSetSectorPosture,
  onUpdateCommercialControl,
  onContestBusiness,
  onOpenDisputeModal,
  onOpenTacticalBriefing,
  onUpgrade,
  onRepair,
  onInvestigate,
  onBuildDistrictImprovement,
}: BusinessInspectorPanelProps) {
  const [inspectorTab, setInspectorTab] = useState<'overview' | 'market_intel'>('overview');
  const [intelScope, setIntelScope] = useState<'sector' | 'nearby'>('sector');
  const [thinkOpen, setThinkOpen] = useState(false);
  const [managerOpen, setManagerOpen] = useState(false);
  const [askedManagerQs, setAskedManagerQs] = useState<Record<string, boolean>>({});
  const [actionNotice, setActionNotice] = useState<string | null>(null);

  const selected = state.businesses[state.selectedBusinessId] ?? Object.values(state.businesses)[0];
  if (!selected) return null;

  const selectedDistrict = state.districts[selected.districtId];
  const acc = getBusinessAccounting(selected, state);
  const avail = getActionAvailability(state, selected.id);
  const comp = getCompetitorComparison(state, selected.id);
  const intel = getMarketIntelSnapshot(state, selected.id);
  const perf = getBusinessPerformanceSnapshot(state, selected.id);
  const distControlClan = getDistrictControlClan(state, selectedDistrict.id);
  const distImproveAvail = getDistrictImprovementAvailability(state, selectedDistrict);
  const nextUpgrade = getProjectedNextUpgradeNetDelta(selected, state);
  const thinkAnalysis = getBusinessThinkThrough(state, selected.id);
  const opClan = getOperatorClan(selected, state);
  const managerBriefing = opClan === state.playerClan ? getManagerBriefing(state, selected.id) : null;
  const myShare = getOwnershipShare(selected, state.playerClan, state);
  const sectorMeta = SECTOR_META[selected.sector];
  const isRivalOwned = opClan !== 'independent' && opClan !== state.playerClan;
  const rel = isRivalOwned ? state.diplomacy?.[opClan] : undefined;
  const clanAgreements = isRivalOwned
    ? (state.agreements ?? []).filter(
        (ag) =>
          ag.status === 'active' &&
          ag.clans.includes(opClan) &&
          (!ag.businessId || ag.businessId === selected.id)
      )
    : [];

  const playerSectorCompetitor = comp.directCompetitors.find((c) => c.clanId === state.playerClan);
  const strategicTarget = intel.playerCounterpartId ? state.businesses[intel.playerCounterpartId] : null;
  const strategicAcc = strategicTarget ? getBusinessAccounting(strategicTarget, state) : null;
  const otherRivalTargets = Object.values(state.businesses).filter(
    (b) => getOperatorClan(b, state) === opClan
  ).length;

  const openProposal = (
    kind: ProposalKind,
    options?: { targetClan?: ClanId; stakePercent?: 25 | 50; sector?: 'shipping' | 'storage' }
  ) => {
    setActionNotice(null);
    if (onOpenProposalModal) {
      onOpenProposalModal(kind, selected.id, options);
    } else if (kind === 'buy') {
      onOpenBuyModal(selected.id);
    } else if (kind === 'dispute') {
      onOpenDisputeModal(selected.id);
    }
  };

  return (
    <aside className="xl:col-span-5 rounded-2xl border border-[#DFCEBE] bg-[#FFF8F4] p-5 parchment-shadow space-y-4">
      {/* Header */}
      <div className="flex items-start justify-between gap-3 pb-3 border-b border-[#DFCEBE]">
        <div className="flex items-start gap-3">
          <CharacterPortrait
            portrait={selected.proprietorPortrait}
            size={56}
            alt={selected.proprietorName}
          />
          <div>
            <div className="flex flex-wrap items-center gap-1.5 text-xs font-medium text-[#615048]">
              <span
                className="px-2 py-0.5 rounded font-mono text-[10px] font-bold"
                style={{ backgroundColor: sectorMeta.bgTint, color: sectorMeta.color }}
              >
                {sectorMeta.shortLabel}
              </span>
              <span>
                {selectedDistrict.name} · {ZONE_LABELS[selected.zoneKind]}
              </span>
            </div>
            <h2 className="font-headline text-xl font-bold text-[#261914] mt-0.5">
              {selected.name}
            </h2>
            <div className="text-xs text-[#615048]">
              {selected.proprietorName} ({selected.proprietorRole}) · Lv {selected.upgradeLevel}/2
            </div>
          </div>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          {opClan !== 'independent' && <ClanCrest clan={opClan} size={24} />}
          <span className="font-mono text-xs font-bold text-[#261914]">
            {opClan === 'independent' ? 'Independent' : CLAN_SPECS[opClan].familyName}
          </span>
        </div>
      </div>

      {/* Inspector View Tabs */}
      <div
        role="tablist"
        aria-label="Business inspector sections"
        className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[#F3E5D8] border border-[#DFCEBE]"
      >
        <button
          type="button"
          role="tab"
          aria-selected={inspectorTab === 'overview'}
          onClick={() => setInspectorTab('overview')}
          className={`px-3 py-2 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
            inspectorTab === 'overview'
              ? 'bg-[#5C0B1D] text-white shadow-sm'
              : 'text-[#4A3B34] hover:text-[#261914] hover:bg-[#FFF8F4]/70'
          }`}
        >
          <Building2 className="w-3.5 h-3.5 shrink-0" />
          Overview &amp; Actions
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={inspectorTab === 'market_intel'}
          onClick={() => setInspectorTab('market_intel')}
          className={`px-3 py-2 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
            inspectorTab === 'market_intel'
              ? 'bg-[#5C0B1D] text-white shadow-sm'
              : 'text-[#4A3B34] hover:text-[#261914] hover:bg-[#FFF8F4]/70'
          }`}
        >
          <Compass className="w-3.5 h-3.5 shrink-0" />
          Market Intel ({intel.sectorRivals.length})
        </button>
      </div>

      {actionNotice && (
        <div className="p-2.5 rounded-xl bg-[#FFDAD6] border border-[#BA1A1A]/35 text-xs text-[#410002]">
          {actionNotice}
        </div>
      )}

      {inspectorTab === 'overview' && (
        <>

      {/* Proprietor Quote */}
      <p className="text-xs text-[#615048] italic bg-[#FFF1E6] p-3 rounded-xl border border-[#DFCEBE]">
        “{selected.proprietorReaction}”
      </p>

      {/* Rival Diplomatic Context Banner */}
      {isRivalOwned && rel && (
        <div className="p-3 rounded-xl bg-[#F7E5D6]/85 border border-[#DFCEBE] space-y-1.5 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-bold text-[#261914]">
              {CLAN_SPECS[opClan].familyName} Envoy: {rel.envoyName}
            </span>
            <div className="flex items-center gap-2 font-mono text-[11px]">
              <span
                className={`font-bold ${
                  rel.standing >= 15
                    ? 'text-[#2D6A4F]'
                    : rel.standing < 0
                      ? 'text-[#BA1A1A]'
                      : 'text-[#261914]'
                }`}
              >
                Standing {rel.standing >= 0 ? '+' : ''}
                {rel.standing}
              </span>
              {rel.truceRoundsRemaining > 0 && (
                <span className="text-[#9A6700] font-bold">
                  · Truce {rel.truceRoundsRemaining} rds
                </span>
              )}
            </div>
          </div>
          <div className="text-[11px] text-[#4A3B34]">
            House operates {otherRivalTargets} holding(s) · Treasury $
            {(state.families[opClan]?.cash ?? 0).toLocaleString()}
          </div>
          {clanAgreements.length > 0 && (
            <div className="text-[11px] text-[#2D6A4F] font-medium pt-0.5">
              Active pacts: {clanAgreements.map((a) => `${a.title} (${a.roundsRemaining}r)`).join(' · ')}
            </div>
          )}
        </div>
      )}

      {/* Economics & Finite Market Breakdown */}
      <div className="space-y-2">
        <div className="grid grid-cols-4 gap-2 text-center">
          <div className="p-2 rounded-xl bg-[#FFF1E6] border border-[#DFCEBE]">
            <div className="text-[10px] text-[#615048]">Gross</div>
            <div className="font-mono text-sm font-bold text-[#261914] tabular-nums">
              ${acc.grossIncome}
            </div>
          </div>
          <div className="p-2 rounded-xl bg-[#FFF1E6] border border-[#DFCEBE]">
            <div className="text-[10px] text-[#615048]">Ops Cost</div>
            <div className="font-mono text-sm font-bold text-[#615048] tabular-nums">
              -${acc.operatingCost}
            </div>
          </div>
          <div className="p-2 rounded-xl bg-[#D8F3DC]/50 border border-[#2D6A4F]/30">
            <div className="text-[10px] text-[#0B2E1E]">Net/rd</div>
            <div
              className={`font-mono text-sm font-bold tabular-nums ${
                acc.netIncome >= 0 ? 'text-[#2D6A4F]' : 'text-[#BA1A1A]'
              }`}
            >
              {acc.netIncome >= 0 ? '+' : '-'}${Math.abs(acc.netIncome)}
            </div>
          </div>
          <div className="p-2 rounded-xl bg-[#FFF1E6] border border-[#DFCEBE]">
            <div className="text-[10px] text-[#615048]">Your Share</div>
            <div className="font-mono text-sm font-bold text-[#5C0B1D] tabular-nums">
              {myShare}%
            </div>
          </div>
        </div>

        {/* Shared Sector Demand Funnel */}
        <div className="p-2.5 rounded-xl bg-[#FFF1E6] border border-[#DFCEBE] text-[11px] space-y-1">
          <div className="flex flex-wrap items-center justify-between gap-1 font-bold text-[#261914]">
            <span className="inline-flex items-center gap-1">
              <TrendingUp className="w-3.5 h-3.5 text-[#5C0B1D]" />
              {sectorMeta.shortLabel} Shared Market Funnel
            </span>
            <span className="font-mono text-[#615048] tabular-nums">
              Reliability {Math.round(acc.reliability * 100)}% · ${acc.unitPrice}/order
            </span>
          </div>
          <div className="font-mono text-[#4A3B34] tabular-nums">
            Pool {acc.marketDemand} → Won {acc.ordersWon} → Cap {acc.capacityOrders} → Fulfilled{' '}
            <strong className="text-[#261914]">{acc.ordersFulfilled}</strong> → Sales $
            {acc.fulfilledSalesRevenue}
          </div>
          {acc.unfulfilledOrders > 0 && (
            <div className="text-[#BA1A1A] font-medium">
              {acc.unfulfilledOrders} won order(s) exceed capacity ($0 earned; reduces reliability).
            </div>
          )}
        </div>

        {/* Performance Snapshot: Current Fulfillment & Previous Round Price/Service Impact */}
        <div className="p-3 rounded-xl bg-white border border-[#DFCEBE] space-y-2.5 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-bold text-[#261914]">Performance Snapshot</h3>
            <span
              className={`inline-flex items-center gap-1 font-mono text-[10px] font-bold ${
                perf.statusCode === 'overflow' || perf.statusCode === 'disrupted'
                  ? 'text-[#BA1A1A]'
                  : perf.statusCode === 'underutilized'
                    ? 'text-[#835418]'
                    : 'text-[#2D6A4F]'
              }`}
            >
              {perf.statusCode === 'overflow' || perf.statusCode === 'disrupted' ? (
                <AlertTriangle className="w-3 h-3 shrink-0" />
              ) : perf.statusCode === 'underutilized' ? (
                <TrendingUp className="w-3 h-3 shrink-0" />
              ) : (
                <CheckCircle2 className="w-3 h-3 shrink-0" />
              )}
              {perf.statusLabel}
            </span>
          </div>

          <div className="space-y-1">
            <div className="flex items-center justify-between text-[11px] font-mono text-[#4A3B34] tabular-nums">
              <span>
                Fulfillment {perf.fulfillmentPct}% ({acc.ordersFulfilled}/{acc.ordersWon} won)
              </span>
              <span>
                Cap used {perf.utilizationPct}% · {perf.currentSharePct}% share
              </span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-[#EFE3D8] overflow-hidden">
              <div
                className={`h-full rounded-full ${
                  perf.statusCode === 'overflow' || perf.statusCode === 'disrupted'
                    ? 'bg-[#BA1A1A]'
                    : perf.statusCode === 'underutilized'
                      ? 'bg-[#835418]'
                      : 'bg-[#2D6A4F]'
                }`}
                style={{ width: `${perf.utilizationPct}%` }}
              />
            </div>
            <p className="text-[11px] text-[#4A3B34] leading-snug pt-0.5">{perf.currentSummary}</p>
          </div>

          <div className="pt-2 border-t border-[#EFE3D8] space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-1 text-[11px]">
              <span className="font-bold text-[#261914]">
                {perf.hasPreviousRound && perf.previousRoundNumber !== null
                  ? `Round ${perf.previousRoundNumber} Price & Service Attribution`
                  : `Round ${state.round} Opening Attribution`}
              </span>
              {perf.hasPreviousRound && perf.previousMetrics && (
                <span className="font-mono text-[10px] text-[#615048] tabular-nums">
                  {perf.previousMetrics.sharePct}% share · {perf.previousMetrics.ordersFulfilled}/
                  {perf.previousMetrics.ordersWon} ord · ${perf.previousMetrics.fulfilledSalesRevenue} sales
                </span>
              )}
            </div>
            <p className="text-[11px] text-[#4A3B34] leading-snug">
              <strong className="text-[#261914]">Price Effect: </strong>
              {perf.priceImpactSummary}
            </p>
            <p className="text-[11px] text-[#4A3B34] leading-snug">
              <strong className="text-[#261914]">Service &amp; Outreach Effect: </strong>
              {perf.serviceImpactSummary}
            </p>
            <p className="text-[11px] text-[#2D6A4F] font-medium leading-snug">
              <strong className="text-[#0B2E1E]">Takeaway: </strong>
              {perf.strategicTakeaway}
            </p>
          </div>
        </div>
      </div>

      {/* 0-Action Commercial Desk Controls (Player-Owned) */}
      {opClan === state.playerClan && onUpdateCommercialControl && (
        <div className="p-3 rounded-xl bg-[#F7E5D6]/65 border border-[#DFCEBE] space-y-2.5 text-xs">
          <div className="flex items-center justify-between font-bold text-[#261914]">
            <span className="inline-flex items-center gap-1.5">
              <Megaphone className="w-3.5 h-3.5 text-[#5C0B1D]" />
              Commercial Pricing &amp; Outreach
            </span>
            <span className="font-mono text-[10px] text-[#615048]">0 actions · Live projection</span>
          </div>

          <div className="grid grid-cols-3 gap-1.5">
            {(
              [
                { id: 'value', label: 'Value -15%', sub: '+28% draw' },
                { id: 'standard', label: 'Standard', sub: 'Base rate' },
                { id: 'premium', label: 'Premium +15%', sub: 'High margin' },
              ] as { id: PriceMode; label: string; sub: string }[]
            ).map((pm) => {
              const prev = previewCommercialChange(state, selected.id, { priceMode: pm.id });
              const active = acc.priceMode === pm.id;
              return (
                <button
                  key={pm.id}
                  type="button"
                  onClick={() => onUpdateCommercialControl(selected.id, { priceMode: pm.id })}
                  title={prev.warning ?? pm.sub}
                  className={`p-1.5 rounded-lg border text-left cursor-pointer transition-colors ${
                    active
                      ? 'bg-[#5C0B1D] text-white border-[#5C0B1D]'
                      : 'bg-white hover:bg-[#F9EED4] text-[#261914] border-[#DFCEBE]'
                  }`}
                >
                  <div className="font-bold text-[11px] leading-tight">{pm.label}</div>
                  <div className="text-[10px] opacity-85">{pm.sub}</div>
                  {!active && (
                    <div
                      className={`font-mono text-[10px] font-bold mt-0.5 tabular-nums ${
                        prev.netDelta >= 0 ? 'text-[#2D6A4F]' : 'text-[#BA1A1A]'
                      }`}
                    >
                      {prev.netDelta >= 0 ? '+' : '-'}${Math.abs(prev.netDelta)}/rd
                      {prev.ordersDelta !== 0 ? ` (${prev.ordersDelta > 0 ? '+' : ''}${prev.ordersDelta} ord)` : ''}
                    </div>
                  )}
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-2 gap-1.5">
            {(() => {
              const outPrev = previewCommercialChange(state, selected.id, {
                outreachActive: !acc.outreachActive,
              });
              const qNext: ServiceFocus =
                acc.serviceFocus === 'quality_first' ? 'standard' : 'quality_first';
              const qPrev = previewCommercialChange(state, selected.id, {
                serviceFocus: qNext,
              });
              return (
                <>
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateCommercialControl(selected.id, { outreachActive: !acc.outreachActive })
                    }
                    className={`p-2 rounded-lg border text-left cursor-pointer transition-colors ${
                      acc.outreachActive
                        ? 'bg-[#2D6A4F] text-white border-[#2D6A4F]'
                        : 'bg-white hover:bg-[#F9EED4] text-[#261914] border-[#DFCEBE]'
                    }`}
                  >
                    <div className="font-bold text-[11px]">
                      {acc.outreachActive ? 'Outreach Active (-$35/rd)' : 'Activate Outreach ($35/rd)'}
                    </div>
                    <div className="text-[10px] opacity-85">
                      +20% draw · Est.{' '}
                      <span className="font-mono font-bold tabular-nums">
                        {outPrev.netDelta >= 0 ? '+' : '-'}${Math.abs(outPrev.netDelta)}/rd
                      </span>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      onUpdateCommercialControl(selected.id, { serviceFocus: qNext })
                    }
                    className={`p-2 rounded-lg border text-left cursor-pointer transition-colors ${
                      acc.serviceFocus === 'quality_first'
                        ? 'bg-[#835418] text-white border-[#835418]'
                        : 'bg-white hover:bg-[#F9EED4] text-[#261914] border-[#DFCEBE]'
                    }`}
                  >
                    <div className="font-bold text-[11px]">
                      {acc.serviceFocus === 'quality_first'
                        ? 'Quality-First (-$20/rd)'
                        : 'Quality-First ($20/rd)'}
                    </div>
                    <div className="text-[10px] opacity-85">
                      +4% rel/rd · Est.{' '}
                      <span className="font-mono font-bold tabular-nums">
                        {qPrev.netDelta >= 0 ? '+' : '-'}${Math.abs(qPrev.netDelta)}/rd
                      </span>
                    </div>
                  </button>
                </>
              );
            })()}
          </div>
        </div>
      )}

      {/* Sector Operational Posture Switcher */}
      {opClan === state.playerClan && selected.sectorPostures.length > 0 && (
        <div className="p-3 rounded-xl bg-[#FFF1E6] border border-[#DFCEBE] space-y-2 text-xs">
          <div className="flex items-center justify-between font-bold text-[#261914]">
            <span>{sectorMeta.shortLabel} Operating Posture</span>
            <span className="font-mono text-[10px] text-[#615048]">$0 · 0 actions</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5">
            {selected.sectorPostures.map((pos) => {
              const active = selected.activePostureId === pos.id;
              const prev = !active ? previewPostureChange(state, selected.id, pos.id) : null;
              return (
                <button
                  key={pos.id}
                  type="button"
                  onClick={() => onSetSectorPosture(selected.id, pos.id)}
                  className={`p-2 rounded-lg border text-left cursor-pointer transition-colors ${
                    active
                      ? 'bg-[#5C0B1D] text-white border-[#5C0B1D]'
                      : 'bg-white hover:bg-[#F9EED4] text-[#261914] border-[#DFCEBE]'
                  }`}
                >
                  <div className="font-bold text-[11px] leading-tight">{pos.label}</div>
                  <div className="text-[10px] opacity-85 mt-0.5 leading-snug">{pos.summary}</div>
                  {prev && (
                    <div
                      className={`font-mono text-[10px] font-bold mt-1 tabular-nums ${
                        prev.netDelta >= 0 ? 'text-[#2D6A4F]' : 'text-[#BA1A1A]'
                      }`}
                    >
                      Est. {prev.netDelta >= 0 ? '+' : '-'}${Math.abs(prev.netDelta)}/rd
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Interactive Talk to Manager Coaching Drawer (Player-Owned) */}
      {managerBriefing && (
        <div className="rounded-xl border border-[#B88A2C]/60 bg-[#FFFDF9] p-3 space-y-2 text-xs">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <MessageSquareText className="w-4 h-4 text-[#5C0B1D] shrink-0" />
              <span className="font-bold text-[#261914] truncate">
                Consult Manager: {managerBriefing.managerName}
              </span>
              <span className="font-mono text-[10px] text-[#835418] shrink-0">
                ({managerBriefing.moodLabel})
              </span>
            </div>
            <button
              type="button"
              onClick={() => setManagerOpen((v) => !v)}
              className="px-2.5 py-1 rounded-lg bg-[#FFF1E6] hover:bg-[#F9EED4] border border-[#DFCEBE] text-[11px] font-semibold text-[#5C0B1D] cursor-pointer shrink-0"
            >
              {managerOpen ? 'Hide Brief' : 'Ask Manager ($0)'}
            </button>
          </div>
          <p className="text-[11px] text-[#4A3B34] italic leading-snug">
            {managerBriefing.openingDiagnosis}
          </p>
          {managerOpen && (
            <div className="space-y-2 pt-1.5 border-t border-[#DFCEBE]">
              <div className="p-2 rounded-lg bg-[#F9EED4]/55 text-[11px] text-[#4D3200]">
                <strong>Why this matters:</strong> {managerBriefing.whyThisMatters}
              </div>
              {managerBriefing.questions.map((q) => {
                const key = `${selected.id}_${q.id}`;
                const opened = Boolean(askedManagerQs[key]);
                return (
                  <div
                    key={q.id}
                    className="rounded-lg border border-[#DFCEBE] bg-[#FFF1E6]/70 p-2"
                  >
                    <button
                      type="button"
                      onClick={() =>
                        setAskedManagerQs((prev) => ({ ...prev, [key]: !prev[key] }))
                      }
                      className="w-full text-left flex items-center justify-between gap-2 text-[11px] font-semibold text-[#5C0B1D] cursor-pointer"
                    >
                      <span>“{q.question}”</span>
                      <span className="font-mono text-[10px] text-[#615048] shrink-0">
                        {opened ? 'Hide' : 'Ask ($0)'}
                      </span>
                    </button>
                    {opened && (
                      <div className="mt-1.5 space-y-1 text-[11px] text-[#261914]">
                        <p>{q.answer}</p>
                        <p className="text-[#2D6A4F] font-semibold">{q.actionableTip}</p>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Direct Sector Competitors vs Complementary Partners */}
      <div className="p-3 rounded-xl bg-white border border-[#DFCEBE] space-y-1.5 text-[11px]">
        <div className="flex items-center justify-between gap-2">
          <span className="font-bold text-[#261914]">
            Direct {sectorMeta.shortLabel} Rivals ({comp.directCompetitors.length})
          </span>
          <button
            type="button"
            onClick={() => setInspectorTab('market_intel')}
            className="text-[11px] font-semibold text-[#5C0B1D] hover:underline inline-flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
          >
            Open Market Intel
            <ArrowRight className="w-3 h-3" />
          </button>
        </div>
        {comp.directCompetitors.length > 0 ? (
          <div className="space-y-1">
            {comp.directCompetitors.map((dc) => (
              <div key={dc.businessId} className="flex items-center justify-between gap-2 text-[#4A3B34]">
                <span className="truncate">
                  <strong>{dc.shortName}</strong> ({dc.familyName}) · {dc.priceMode}
                  {dc.outreachActive ? ' + Outreach' : ''}
                </span>
                <span className="font-mono shrink-0 tabular-nums">{dc.ordersWon} ord</span>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-[#615048]">Competes against regional baseline carrier pool.</div>
        )}
        <div className="text-[#615048] pt-1 border-t border-[#DFCEBE]">
          {comp.complementaryPartners.length > 0
            ? `Synergy partners: ${comp.complementaryPartners.map((p) => p.shortName).join(', ')}. `
            : ''}
          {comp.unrelatedNote}
        </div>
      </div>

      {/* Confirmed Facts vs Remaining Unknowns */}
      {(selected.verifiedFacts.length > 0 || selected.unknowns.length > 0) && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
          <div className="p-2.5 rounded-xl bg-[#FFF1E6] border border-[#DFCEBE] space-y-1">
            <div className="font-bold text-[#261914]">Confirmed Facts</div>
            <ul className="list-disc pl-4 space-y-0.5 text-[#4A3B34]">
              {selected.verifiedFacts.slice(0, 3).map((fact, idx) => (
                <li key={idx}>{fact}</li>
              ))}
            </ul>
          </div>
          <div className="p-2.5 rounded-xl bg-[#F9EED4]/55 border border-[#B88A2C]/45 space-y-1">
            <div className="font-bold text-[#4D3200]">Remaining Unknowns</div>
            <ul className="list-disc pl-4 space-y-0.5 text-[#4D3200]">
              {(selected.unknowns.length > 0
                ? selected.unknowns.slice(0, 2)
                : ['No active operational blind spots logged.']
              ).map((u, idx) => (
                <li key={idx}>{u}</li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {/* Active Disruption Banner */}
      {selected.disruption && (
        <div className="p-3.5 rounded-xl bg-[#FFDAD6]/45 border border-[#BA1A1A]/35 space-y-1.5 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-1 font-bold text-[#BA1A1A]">
            <span className="inline-flex items-center gap-1.5">
              <AlertTriangle className="w-4 h-4" />
              {selected.disruption.title}
              {selected.disruption.category === 'commercial' ? ' (Commercial)' : ''}
            </span>
            <span className="font-mono text-[11px]">
              {selected.disruption.expiresAtRound
                ? `Expires Rd ${selected.disruption.expiresAtRound}`
                : selected.disruption.deadlineRound
                  ? `Due Rd ${selected.disruption.deadlineRound}`
                  : ''}
            </span>
          </div>
          <p className="text-[#261914] leading-relaxed">{selected.disruption.summary}</p>
          {selected.disruption.defenderResponseLog && (
            <p className="text-[#410002] font-medium">{selected.disruption.defenderResponseLog}</p>
          )}
          {selected.disruption.investigated && (
            <p className="text-[#2D6A4F] font-medium">
              Silas’s Proof: {selected.disruption.investigationFinding}
            </p>
          )}
        </div>
      )}

      {/* Action Grid — Always Visible With Concise Disabled Reasons */}
      <div className="space-y-2.5 pt-2 border-t border-[#DFCEBE]">
        <div className="flex items-center justify-between text-xs">
          <span className="font-bold text-[#261914]">Strategic &amp; Commercial Actions</span>
          <span className="font-mono text-[#615048] tabular-nums">
            Resale: ${acc.resaleTotal.toLocaleString()} · Actions: {state.actionsRemaining}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
          {opClan === 'independent' && (
            <>
              <button
                type="button"
                disabled={!avail.canBuy.allowed}
                onClick={() => openProposal('buy')}
                className="p-2.5 rounded-xl bg-[#5C0B1D] hover:bg-[#400412] text-white text-left disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer"
              >
                <div className="font-bold flex items-center gap-1.5">
                  <Building2 className="w-3.5 h-3.5" />
                  Negotiate Full Deed (${avail.canBuy.price})
                </div>
                <div className="text-[11px] opacity-85 mt-0.5">
                  {avail.canBuy.allowed ? 'Open two-sided deed talks (1 action).' : avail.canBuy.reason}
                </div>
              </button>

              <button
                type="button"
                disabled={!avail.canBuyStake.allowed}
                onClick={() => setActionNotice(onBuyStake(selected.id, 25))}
                className="p-2.5 rounded-xl bg-[#FFF1E6] hover:bg-[#F9EED4] text-[#261914] border border-[#B88A2C] text-left disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer"
              >
                <div className="font-bold flex items-center gap-1.5">
                  <Percent className="w-3.5 h-3.5 text-[#835418]" />
                  Buy 25% Equity (${avail.canBuyStake.price25})
                </div>
                <div className="text-[11px] text-[#615048] mt-0.5">
                  {avail.canBuyStake.allowed
                    ? 'Proportional profit & resale share (1 action).'
                    : avail.canBuyStake.reason}
                </div>
              </button>

              <button
                type="button"
                disabled={!avail.canBuyStake.allowed || state.playerCash < avail.canBuyStake.price50}
                onClick={() => setActionNotice(onBuyStake(selected.id, 50))}
                className="p-2.5 rounded-xl bg-[#FFF1E6] hover:bg-[#F9EED4] text-[#261914] border border-[#B88A2C] text-left disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer"
              >
                <div className="font-bold flex items-center gap-1.5">
                  <Percent className="w-3.5 h-3.5 text-[#835418]" />
                  Buy 50% Equity (${avail.canBuyStake.price50})
                </div>
                <div className="text-[11px] text-[#615048] mt-0.5">
                  {!avail.canBuyStake.allowed
                    ? avail.canBuyStake.reason
                    : state.playerCash < avail.canBuyStake.price50
                      ? `Need $${avail.canBuyStake.price50.toLocaleString()} cash.`
                      : '50% stake; 51%+ transfers full control.'}
                </div>
              </button>

              <button
                type="button"
                disabled={state.actionsRemaining <= 0}
                onClick={() => openProposal('rival_jv', { targetClan: state.rivalClan })}
                className="p-2.5 rounded-xl bg-[#FFF1E6] hover:bg-[#F9EED4] text-[#261914] border border-[#DFCEBE] text-left disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer"
              >
                <div className="font-bold flex items-center gap-1.5">
                  <Handshake className="w-3.5 h-3.5 text-[#5C0B1D]" />
                  Co-Fund 50/50 Joint Venture
                </div>
                <div className="text-[11px] text-[#615048] mt-0.5">
                  {state.actionsRemaining <= 0
                    ? 'No actions remaining this round.'
                    : `Split purchase 50/50 with ${CLAN_SPECS[state.rivalClan].familyName}.`}
                </div>
              </button>
            </>
          )}

          {opClan === state.playerClan && (
            <>
              {nextUpgrade ? (
                <button
                  type="button"
                  disabled={!avail.canUpgrade.allowed}
                  onClick={() => onUpgrade(selected.id)}
                  className="p-2.5 rounded-xl bg-[#5C0B1D] hover:bg-[#400412] text-white text-left disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer"
                >
                  <div className="font-bold flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5" />
                    Upgrade: {nextUpgrade.name} (${nextUpgrade.cost})
                  </div>
                  <div className="text-[11px] opacity-90 mt-0.5">
                    {avail.canUpgrade.allowed
                      ? `+$${nextUpgrade.netDelta}/rd market net (+3 cap${nextUpgrade.recoveredOrders > 0 ? `, +${nextUpgrade.recoveredOrders} ord served` : ''}) · +$${nextUpgrade.resaleDelta} resale`
                      : avail.canUpgrade.reason}
                  </div>
                </button>
              ) : (
                <div className="p-2.5 rounded-xl bg-[#D8F3DC]/45 border border-[#2D6A4F]/30 text-[#0B2E1E]">
                  <div className="font-bold">Maximum Upgrade Reached (2/2)</div>
                  <div className="text-[11px] mt-0.5">Full expansion installed here.</div>
                </div>
              )}

              <button
                type="button"
                disabled={!avail.canSell.allowed}
                onClick={() => setActionNotice(onSellBusiness(selected.id))}
                className="p-2.5 rounded-xl bg-[#FFF1E6] hover:bg-[#F7E5D6] text-[#261914] border border-[#DFCEBE] text-left disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer"
              >
                <div className="font-bold flex items-center gap-1.5">
                  <Tag className="w-3.5 h-3.5 text-[#5C0B1D]" />
                  Sell / Liquidate (+${avail.canSell.value})
                </div>
                <div className="text-[11px] text-[#615048] mt-0.5">
                  {avail.canSell.allowed
                    ? `Convert ${myShare}% equity into liquid cash (1 action).`
                    : avail.canSell.reason}
                </div>
              </button>
            </>
          )}

          {/* Always-visible Rival Interaction Matrix */}
          {isRivalOwned && (
            <>
              <button
                type="button"
                disabled={!avail.canProposeAcquisition.allowed}
                onClick={() => openProposal('rival_acquire', { targetClan: opClan })}
                className="p-2.5 rounded-xl bg-[#5C0B1D] hover:bg-[#400412] text-white text-left disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer"
              >
                <div className="font-bold flex items-center gap-1.5">
                  <Building2 className="w-3.5 h-3.5" />
                  Propose Acquisition (~${avail.canProposeAcquisition.referenceValue})
                </div>
                <div className="text-[11px] opacity-85 mt-0.5">
                  {avail.canProposeAcquisition.allowed
                    ? 'Open buyout & installment negotiation (1 action).'
                    : avail.canProposeAcquisition.reason}
                </div>
              </button>

              <button
                type="button"
                disabled={!avail.canBuyStake.allowed}
                onClick={() =>
                  openProposal('rival_stake', { targetClan: opClan, stakePercent: 25 })
                }
                className="p-2.5 rounded-xl bg-[#FFF1E6] hover:bg-[#F9EED4] text-[#261914] border border-[#B88A2C] text-left disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer"
              >
                <div className="font-bold flex items-center gap-1.5">
                  <Percent className="w-3.5 h-3.5 text-[#835418]" />
                  Negotiate 25% Stake (~${avail.canBuyStake.price25})
                </div>
                <div className="text-[11px] text-[#615048] mt-0.5">
                  {avail.canBuyStake.allowed
                    ? 'Earn 25% profit & resale dividends (1 action).'
                    : avail.canBuyStake.reason}
                </div>
              </button>

              <button
                type="button"
                disabled={!avail.canBuyStake.allowed || state.playerCash < avail.canBuyStake.price50}
                onClick={() =>
                  openProposal('rival_stake', { targetClan: opClan, stakePercent: 50 })
                }
                className="p-2.5 rounded-xl bg-[#FFF1E6] hover:bg-[#F9EED4] text-[#261914] border border-[#B88A2C] text-left disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer"
              >
                <div className="font-bold flex items-center gap-1.5">
                  <Percent className="w-3.5 h-3.5 text-[#835418]" />
                  Negotiate 50% Stake (~${avail.canBuyStake.price50})
                </div>
                <div className="text-[11px] text-[#615048] mt-0.5">
                  {!avail.canBuyStake.allowed
                    ? avail.canBuyStake.reason
                    : state.playerCash < avail.canBuyStake.price50
                      ? `Need ~$${avail.canBuyStake.price50.toLocaleString()} cash.`
                      : '50% stake; 51%+ transfers operator control.'}
                </div>
              </button>

              <button
                type="button"
                disabled={!avail.canProposeJV.allowed}
                onClick={() => openProposal('rival_jv', { targetClan: opClan })}
                className="p-2.5 rounded-xl bg-[#FFF1E6] hover:bg-[#F9EED4] text-[#261914] border border-[#DFCEBE] text-left disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer"
              >
                <div className="font-bold flex items-center gap-1.5">
                  <Handshake className="w-3.5 h-3.5 text-[#5C0B1D]" />
                  Propose 50/50 Joint Venture
                </div>
                <div className="text-[11px] text-[#615048] mt-0.5">
                  {avail.canProposeJV.allowed
                    ? `Ref ~$${avail.canProposeJV.cost}; share upside amicably.`
                    : avail.canProposeJV.reason}
                </div>
              </button>

              <button
                type="button"
                disabled={!avail.canProposeJV.allowed}
                onClick={() => openProposal('rival_merger', { targetClan: opClan })}
                className="p-2.5 rounded-xl bg-[#FFF1E6] hover:bg-[#F9EED4] text-[#261914] border border-[#DFCEBE] text-left disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer"
              >
                <div className="font-bold flex items-center gap-1.5">
                  <Building2 className="w-3.5 h-3.5 text-[#2D6A4F]" />
                  Propose 75/25 Merger
                </div>
                <div className="text-[11px] text-[#615048] mt-0.5">
                  {avail.canProposeJV.allowed
                    ? 'Take 75% control with staff covenant (needs +5 standing).'
                    : avail.canProposeJV.reason}
                </div>
              </button>

              <button
                type="button"
                disabled={!avail.canProposeAccessLease.allowed}
                onClick={() =>
                  openProposal('rival_lease', {
                    targetClan: opClan,
                    sector: selected.sector === 'storage' ? 'storage' : 'shipping',
                  })
                }
                className="p-2.5 rounded-xl bg-[#E5EFF6] hover:bg-[#D5E6F2] text-[#1F4B6E] border border-[#1F4B6E]/30 text-left disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer"
              >
                <div className="font-bold flex items-center gap-1.5">
                  <Handshake className="w-3.5 h-3.5" />
                  Negotiate Access / Berth Lease
                </div>
                <div className="text-[11px] opacity-85 mt-0.5">
                  {avail.canProposeAccessLease.allowed
                    ? '0 actions · Unlock +2 capacity units for export tenders.'
                    : avail.canProposeAccessLease.reason}
                </div>
              </button>

              <button
                type="button"
                disabled={!avail.canContest.allowed}
                onClick={() => setActionNotice(onContestBusiness(selected.id))}
                className="p-2.5 rounded-xl bg-[#BA1A1A] hover:bg-[#8C1111] text-white text-left disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer"
              >
                <div className="font-bold flex items-center gap-1.5">
                  <Swords className="w-3.5 h-3.5" />
                  Commercial Disruption (${avail.canContest.cost})
                </div>
                <div className="text-[11px] opacity-90 mt-0.5">
                  {avail.canContest.allowed
                    ? '-$85/rd · 3-rd expiry & cooldown · +12 Police · -18 Standing · Defender may Repair/Investigate.'
                    : avail.canContest.reason}
                </div>
              </button>

              {onOpenDiplomacyTarget && (
                <button
                  type="button"
                  onClick={() => onOpenDiplomacyTarget(opClan, selected.id)}
                  className="p-2.5 rounded-xl bg-[#261914] hover:bg-[#3A2820] text-white text-left transition-colors cursor-pointer"
                >
                  <div className="font-bold flex items-center gap-1.5">
                    <Handshake className="w-3.5 h-3.5 text-[#F9EED4]" />
                    Operations → Diplomacy Desk
                  </div>
                  <div className="text-[11px] text-[#DFCEBE] mt-0.5">
                    0 actions · Manage truces, leases &amp; house standing with {CLAN_SPECS[opClan].familyName}.
                  </div>
                </button>
              )}

              {playerSectorCompetitor && (
                <button
                  type="button"
                  onClick={() => onSelectBusiness(playerSectorCompetitor.businessId)}
                  className="sm:col-span-2 p-2.5 rounded-xl bg-[#D8F3DC]/45 hover:bg-[#D8F3DC]/70 border border-[#2D6A4F]/35 text-[#0B2E1E] text-left cursor-pointer"
                >
                  <div className="font-bold">
                    Compete via Pricing &amp; Outreach ($0 actions) → Jump to {playerSectorCompetitor.shortName}
                  </div>
                  <div className="text-[11px] opacity-90">
                    Undercut {selected.shortName} directly inside the shared {comp.marketDemand}-order {sectorMeta.shortLabel} market without Police Attention.
                  </div>
                </button>
              )}
            </>
          )}

          {/* Disruption Resolution & Tactical Controls */}
          {selected.disruption && selected.disruption.supportsTeamDeployment && (
            <button
              type="button"
              disabled={!avail.canDeployTeam.allowed}
              onClick={() => onOpenTacticalBriefing(selected.id)}
              className="p-2.5 rounded-xl bg-[#BA1A1A] hover:bg-[#8C1111] text-white text-left disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              <div className="font-bold flex items-center gap-1.5">
                <Swords className="w-3.5 h-3.5" />
                Brief &amp; Deploy Squads (${avail.canDeployTeam.cost})
              </div>
              <div className="text-[11px] opacity-85 mt-0.5">
                {avail.canDeployTeam.allowed ? 'Stage squads on site.' : avail.canDeployTeam.reason}
              </div>
            </button>
          )}

          {selected.disruption && (
            <button
              type="button"
              disabled={!avail.canNegotiateDispute.allowed}
              onClick={() => openProposal('dispute')}
              className="p-2.5 rounded-xl bg-[#F9EED4] hover:bg-[#EFE0CF] text-[#2D1600] border border-[#B88A2C] text-left disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              <div className="font-bold flex items-center gap-1.5">
                <Shield className="w-3.5 h-3.5" />
                Resolve Dispute (${selected.disruption.counterSettleCost}–${selected.disruption.settleCost})
              </div>
              <div className="text-[11px] opacity-85 mt-0.5">
                {avail.canNegotiateDispute.allowed
                  ? 'Settle peacefully at negotiation table.'
                  : avail.canNegotiateDispute.reason}
              </div>
            </button>
          )}

          {selected.disruption && !selected.disruption.investigated && (
            <button
              type="button"
              disabled={!avail.canInvestigate.allowed}
              onClick={() => onInvestigate(selected.id)}
              className="p-2.5 rounded-xl bg-[#FFF1E6] hover:bg-[#F7E5D6] text-[#261914] border border-[#DFCEBE] text-left disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              <div className="font-bold flex items-center gap-1.5">
                <Search className="w-3.5 h-3.5 text-[#3A5A78]" />
                Investigate with Silas (${avail.canInvestigate.cost})
              </div>
              <div className="text-[11px] text-[#615048] mt-0.5">
                {avail.canInvestigate.allowed
                  ? 'Verify root cause and lower settlement cost.'
                  : avail.canInvestigate.reason}
              </div>
            </button>
          )}

          {selected.disruption && opClan === state.playerClan && (
            <button
              type="button"
              disabled={!avail.canRepair.allowed}
              onClick={() => onRepair(selected.id)}
              className="p-2.5 rounded-xl bg-[#FFF1E6] hover:bg-[#F7E5D6] text-[#261914] border border-[#DFCEBE] text-left disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              <div className="font-bold flex items-center gap-1.5">
                <Hammer className="w-3.5 h-3.5 text-[#5C0B1D]" />
                Direct Repair (${avail.canRepair.cost})
              </div>
              <div className="text-[11px] text-[#615048] mt-0.5">
                {avail.canRepair.allowed ? 'Restore full income immediately.' : avail.canRepair.reason}
              </div>
            </button>
          )}
        </div>

        {/* District Shared Improvement Box */}
        <div className="mt-2 p-3 rounded-xl bg-[#F7E5D6]/75 border border-[#DFCEBE] flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs">
          <div>
            <div className="font-bold text-[#261914]">
              {selectedDistrict.name}: {selectedDistrict.sharedImprovementName}
            </div>
            <div className="text-[11px] text-[#615048] mt-0.5">
              {selectedDistrict.sharedImprovementDescription}
            </div>
          </div>
          {selectedDistrict.improvementOwner === 'none' ? (
            <button
              type="button"
              disabled={!distImproveAvail.allowed}
              onClick={() => onBuildDistrictImprovement(selectedDistrict.id)}
              title={distImproveAvail.reason}
              className="px-3 py-2 rounded-lg bg-[#2D6A4F] hover:bg-[#1E4A36] text-white font-semibold whitespace-nowrap shrink-0 disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
            >
              {distControlClan === state.playerClan
                ? `Build ($${selectedDistrict.sharedImprovementCost})`
                : 'Need 2/2 Deeds'}
            </button>
          ) : (
            <span className="font-mono text-[11px] font-bold text-[#2D6A4F] shrink-0">BUILT</span>
          )}
        </div>

        {/* Collapsed Help */}
        <div className="pt-1">
          <button
            type="button"
            onClick={() => setThinkOpen((p) => !p)}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#5C0B1D] hover:underline cursor-pointer"
          >
            <HelpCircle className="w-3.5 h-3.5" />
            {thinkOpen ? 'Hide thinking aid' : 'Help me think this through'}
          </button>
          {thinkOpen && (
            <div className="mt-2.5 p-3.5 rounded-xl bg-[#FFF1E6] border border-[#DFCEBE] space-y-2 text-xs">
              <div className="font-bold text-[#261914]">{thinkAnalysis.headline}</div>
              {thinkAnalysis.factsAndFigures.map((line, idx) => (
                <p key={idx} className="text-[#615048]">
                  • {line}
                </p>
              ))}
              <p className="text-[#9A6700] font-medium">Watch out: {thinkAnalysis.watchOut}</p>
            </div>
          )}
        </div>
      </div>
        </>
      )}

      {inspectorTab === 'market_intel' && (() => {
        const visibleCompetitors: MarketIntelEntry[] =
          intelScope === 'sector'
            ? intel.sectorRivals
            : intel.nearbyHoldings.slice(0, 6);
        const plottedEntries: MarketIntelEntry[] = [
          intel.selectedEntry,
          ...visibleCompetitors,
        ];

        const priceLabel = (pm: PriceMode) =>
          pm === 'value' ? 'Value -15%' : pm === 'premium' ? 'Premium +15%' : 'Standard';
        const serviceTier = (e: MarketIntelEntry): 'high_touch' | 'standard' =>
          e.serviceFocus === 'quality_first' || e.outreachActive ? 'high_touch' : 'standard';

        return (
          <div className="space-y-4">
            {/* Scope Filter & Summary Line */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs text-[#4A3B34]">
                <span className="font-semibold text-[#261914]">{intel.sectorLabel} Pool</span>
                <span className="mx-1.5 text-[#9C8B80]" aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">{intel.marketDemand} total orders/rd</span>
              </div>
              <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#F3E5D8] border border-[#DFCEBE]">
                <button
                  type="button"
                  onClick={() => setIntelScope('sector')}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                    intelScope === 'sector'
                      ? 'bg-[#261914] text-white'
                      : 'text-[#4A3B34] hover:text-[#261914]'
                  }`}
                >
                  Sector Rivals ({intel.sectorRivals.length})
                </button>
                <button
                  type="button"
                  onClick={() => setIntelScope('nearby')}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                    intelScope === 'nearby'
                      ? 'bg-[#261914] text-white'
                      : 'text-[#4A3B34] hover:text-[#261914]'
                  }`}
                >
                  Nearby Map ({intel.nearbyHoldings.slice(0, 6).length})
                </button>
              </div>
            </div>

            {/* Side-by-Side Comparison: Your Business vs. Nearby Same-Sector Competitors */}
            {(() => {
              const baseline = intel.playerCounterpartEntry ?? intel.selectedEntry;
              const benchmarkRows = [
                baseline,
                ...intel.sectorRivals.filter((r) => r.businessId !== baseline.businessId),
              ];
              return (
                <div className="rounded-xl border border-[#DFCEBE] bg-white p-3 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-xs font-bold text-[#261914]">
                      Side-by-Side Sector Benchmark ({intel.sectorLabel})
                    </h3>
                    <span className="font-mono text-[10px] text-[#615048]">
                      Base 100 = Standard Price
                    </span>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full border-collapse text-[11px]">
                      <thead>
                        <tr className="border-b border-[#DFCEBE] text-[#615048]">
                          <th className="py-1.5 pr-2 text-left font-semibold">Holding</th>
                          <th className="py-1.5 px-2 text-left font-semibold">Current Price Index</th>
                          <th className="py-1.5 px-2 text-left font-semibold">Service Rating</th>
                          <th className="py-1.5 pl-2 text-right font-semibold">Share / Cap</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#EFE3D8]">
                        {benchmarkRows.map((row) => {
                          const isBaseline = row.businessId === baseline.businessId;
                          const isPlayer = row.clanId === state.playerClan;
                          const isPool = row.businessId === '__regional_pool__';
                          const priceDelta = row.priceIndex - baseline.priceIndex;
                          const serviceDelta = row.serviceRating - baseline.serviceRating;

                          return (
                            <tr
                              key={row.businessId}
                              className={isBaseline ? 'bg-[#FFF1E6]/85 font-medium' : 'hover:bg-[#FFFDF9]'}
                            >
                              <td className="py-2 pr-2 align-top">
                                <button
                                  type="button"
                                  disabled={isPool}
                                  onClick={() => !isPool && onSelectBusiness(row.businessId)}
                                  className={`text-left ${isPool ? 'cursor-default' : 'hover:underline cursor-pointer'}`}
                                >
                                  <div className="font-bold text-[#261914] leading-tight">
                                    {row.shortName}
                                  </div>
                                  <div className="text-[10px] text-[#615048]">
                                    {isPlayer
                                      ? `${row.familyName} (You)`
                                      : isBaseline
                                        ? `${row.familyName} (Scouted)`
                                        : row.familyName}
                                  </div>
                                </button>
                              </td>

                              <td className="py-2 px-2 align-top min-w-[110px]">
                                <div className="flex items-center justify-between gap-1 font-mono tabular-nums">
                                  <span className="font-bold text-[#261914]">
                                    {row.priceIndex}
                                  </span>
                                  <span className="text-[10px] text-[#615048]">
                                    ${row.unitPrice}/ord
                                  </span>
                                </div>
                                <div className="mt-1 h-1.5 w-full rounded-full bg-[#EFE3D8] overflow-hidden">
                                  <div
                                    className={`h-full rounded-full ${
                                      row.priceIndex < 100
                                        ? 'bg-[#2D6A4F]'
                                        : row.priceIndex > 100
                                          ? 'bg-[#5C0B1D]'
                                          : 'bg-[#835418]'
                                    }`}
                                    style={{ width: `${Math.min(100, Math.round((row.priceIndex / 120) * 100))}%` }}
                                  />
                                </div>
                                <div className="mt-0.5 text-[10px] text-[#615048]">
                                  {priceLabel(row.priceMode)}
                                  {!isBaseline && priceDelta !== 0 && (
                                    <span className="font-mono tabular-nums ml-1">
                                      ({priceDelta > 0 ? `+${priceDelta}` : priceDelta} vs you)
                                    </span>
                                  )}
                                </div>
                              </td>

                              <td className="py-2 px-2 align-top min-w-[115px]">
                                <div className="flex items-center justify-between gap-1 font-mono tabular-nums">
                                  <span className="font-bold text-[#261914]">
                                    {row.serviceRating}/100
                                  </span>
                                  <span className="text-[10px] text-[#615048]">
                                    {Math.round(row.reliability * 100)}% rel
                                  </span>
                                </div>
                                <div className="mt-1 h-1.5 w-full rounded-full bg-[#EFE3D8] overflow-hidden">
                                  <div
                                    className={`h-full rounded-full ${
                                      row.serviceRating >= 95
                                        ? 'bg-[#2D6A4F]'
                                        : row.serviceRating >= 80
                                          ? 'bg-[#835418]'
                                          : 'bg-[#BA1A1A]'
                                    }`}
                                    style={{ width: `${row.serviceRating}%` }}
                                  />
                                </div>
                                <div className="mt-0.5 text-[10px] text-[#615048]">
                                  {row.serviceFocus === 'quality_first' ? 'Quality-First' : 'Standard'}
                                  {row.outreachActive ? ' + Outreach' : ''}
                                  {!isBaseline && serviceDelta !== 0 && (
                                    <span className="font-mono tabular-nums ml-1">
                                      ({serviceDelta > 0 ? `+${serviceDelta}` : serviceDelta})
                                    </span>
                                  )}
                                </div>
                              </td>

                              <td className="py-2 pl-2 align-top text-right font-mono tabular-nums">
                                <div className="font-bold text-[#261914]">{row.sharePct}%</div>
                                <div className="text-[10px] text-[#615048]">
                                  {row.ordersFulfilled}/{row.capacityOrders} ord
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              );
            })()}

            {/* Price vs. Service Posture Positioning Matrix */}
            <div className="rounded-xl border border-[#DFCEBE] bg-white p-3 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs font-bold text-[#261914]">
                  Price vs. Service Positioning Matrix
                </h3>
                <span className="text-[11px] text-[#615048]">Click any holding to inspect</span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-[11px] table-fixed">
                  <thead>
                    <tr className="border-b border-[#DFCEBE] text-[#615048]">
                      <th className="w-24 py-1.5 pr-2 text-left font-semibold">Service / Price</th>
                      <th className="py-1.5 px-1.5 text-center font-semibold">Value (Idx 85)</th>
                      <th className="py-1.5 px-1.5 text-center font-semibold">Standard (Idx 100)</th>
                      <th className="py-1.5 px-1.5 text-center font-semibold">Premium (Idx 115)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(
                      [
                        {
                          key: 'high_touch' as const,
                          title: 'High-Touch',
                          sub: 'Quality-First / Outreach',
                        },
                        {
                          key: 'standard' as const,
                          title: 'Baseline',
                          sub: 'Standard Service',
                        },
                      ]
                    ).map((row) => (
                      <tr key={row.key} className="border-b last:border-b-0 border-[#EFE3D8]">
                        <td className="py-2 pr-2 align-top">
                          <div className="font-semibold text-[#261914] leading-tight">{row.title}</div>
                          <div className="text-[10px] text-[#615048] leading-tight">{row.sub}</div>
                        </td>
                        {(['value', 'standard', 'premium'] as PriceMode[]).map((col) => {
                          const cellItems = plottedEntries.filter(
                            (e) => e.priceMode === col && serviceTier(e) === row.key
                          );
                          return (
                            <td
                              key={col}
                              className="p-1.5 align-top border-l border-[#EFE3D8] bg-[#FFFDF9]"
                            >
                              {cellItems.length === 0 ? (
                                <div className="min-h-[42px] flex items-center justify-center text-[10px] text-[#B8A79D]">
                                  Open slot
                                </div>
                              ) : (
                                <div className="space-y-1">
                                  {cellItems.map((item) => {
                                    const isSelf = item.businessId === selected.id;
                                    const isPlayer = item.clanId === state.playerClan;
                                    const isPool = item.businessId === '__regional_pool__';
                                    return (
                                      <button
                                        key={item.businessId}
                                        type="button"
                                        disabled={isPool}
                                        onClick={() => !isPool && onSelectBusiness(item.businessId)}
                                        className={`w-full p-1.5 rounded-lg border text-left transition-colors ${
                                          isPool
                                            ? 'bg-[#F5ECE4] border-[#DFCEBE] text-[#4A3B34] cursor-default'
                                            : isSelf
                                              ? 'bg-[#5C0B1D] text-white border-[#5C0B1D] cursor-pointer'
                                              : isPlayer
                                                ? 'bg-[#D8F3DC]/65 text-[#0B2E1E] border-[#2D6A4F]/50 hover:bg-[#D8F3DC] cursor-pointer'
                                                : 'bg-[#FFF1E6] text-[#261914] border-[#DFCEBE] hover:bg-[#F7E5D6] cursor-pointer'
                                        }`}
                                      >
                                        <div className="font-bold text-[10px] leading-tight truncate">
                                          {isSelf ? `Selected: ${item.shortName}` : item.shortName}
                                        </div>
                                        <div className="font-mono text-[10px] tabular-nums opacity-90 truncate">
                                          {isPlayer ? 'You' : item.familyName.replace('House ', '')} · Svc {item.serviceRating}
                                          {item.sector === selected.sector ? ` · ${item.sharePct}%` : ''}
                                        </div>
                                        {item.unfulfilledOrders > 0 && (
                                          <div
                                            className={`text-[9px] font-semibold inline-flex items-center gap-0.5 ${
                                              isSelf ? 'text-[#FFDAD6]' : 'text-[#BA1A1A]'
                                            }`}
                                          >
                                            <AlertTriangle className="w-2.5 h-2.5 shrink-0" />
                                            Overbooked ({item.unfulfilledOrders})
                                          </div>
                                        )}
                                      </button>
                                    );
                                  })}
                                </div>
                              )}
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Detailed Competitor Posture Cards */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-[#261914]">
                  {intelScope === 'sector'
                    ? `Direct ${intel.sectorLabel} Competitors`
                    : `Closest Holdings Around ${selected.shortName}`}
                </span>
                <span className="font-mono text-[10px] text-[#615048] tabular-nums">
                  Your cap {acc.ordersFulfilled}/{acc.capacityOrders} ord
                </span>
              </div>

              <div className="space-y-2">
                {visibleCompetitors.map((entry) => {
                  const isPlayer = entry.clanId === state.playerClan;
                  const isPool = entry.businessId === '__regional_pool__';
                  const capPct =
                    entry.capacityOrders > 0
                      ? Math.min(100, Math.round((entry.ordersFulfilled / entry.capacityOrders) * 100))
                      : 0;
                  const capacityStatus =
                    entry.unfulfilledOrders > 0
                      ? `Overbooked (+${entry.unfulfilledOrders} lost)`
                      : entry.ordersFulfilled >= entry.capacityOrders
                        ? 'At Capacity'
                        : `${entry.capacityOrders - entry.ordersFulfilled} open slots`;
                  const relationText =
                    entry.relationKind === 'direct_rival'
                      ? 'Direct Sector Rival'
                      : entry.relationKind === 'synergy_partner'
                        ? 'Synergy Partner'
                        : 'Nearby District';

                  return (
                    <div
                      key={entry.businessId}
                      className="p-3 rounded-xl bg-white border border-[#DFCEBE] space-y-2 text-xs"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="font-bold text-[#261914] truncate">{entry.name}</span>
                            {entry.disrupted && (
                              <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-[#BA1A1A] shrink-0">
                                <AlertTriangle className="w-3 h-3" />
                                Disrupted
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-[#615048] truncate">
                            {isPlayer ? `${entry.familyName} (You)` : entry.familyName}
                            <span className="mx-1" aria-hidden="true">·</span>
                            {relationText}
                            <span className="mx-1" aria-hidden="true">·</span>
                            {isPool
                              ? 'Port-wide'
                              : entry.sameDistrict
                                ? 'Same district'
                                : `${entry.distanceUnits}u away`}
                          </div>
                        </div>

                        {!isPool && (
                          <button
                            type="button"
                            onClick={() => onSelectBusiness(entry.businessId)}
                            className="px-2.5 py-1 rounded-lg bg-[#FFF1E6] hover:bg-[#F7E5D6] border border-[#DFCEBE] text-[11px] font-semibold text-[#5C0B1D] whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            Inspect
                          </button>
                        )}
                      </div>

                      {/* Price & Service Posture Breakdown */}
                      <div className="grid grid-cols-2 gap-2 pt-1.5 border-t border-[#EFE3D8] text-[11px]">
                        <div>
                          <div className="text-[10px] text-[#615048]">Current Price Index</div>
                          <div className="font-semibold text-[#261914] font-mono tabular-nums">
                            {entry.priceIndex} ({priceLabel(entry.priceMode)}) · ${entry.unitPrice}/ord
                          </div>
                        </div>
                        <div>
                          <div className="text-[10px] text-[#615048]">Service Rating</div>
                          <div className="font-semibold text-[#261914] truncate">
                            <span className="font-mono tabular-nums">{entry.serviceRating}/100</span>
                            <span className="mx-1 text-[#9C8B80]" aria-hidden="true">·</span>
                            {entry.serviceFocus === 'quality_first' ? 'Quality-First' : 'Standard'}
                            {entry.outreachActive ? ' + Outreach' : ''}
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#4A3B34]">
                        <span className="truncate">
                          Operating mode: <strong className="text-[#261914]">{entry.postureLabel}</strong>
                        </span>
                        <span
                          className={`font-mono text-[10px] font-semibold tabular-nums shrink-0 ${
                            entry.unfulfilledOrders > 0
                              ? 'text-[#BA1A1A]'
                              : entry.ordersFulfilled >= entry.capacityOrders
                                ? 'text-[#835418]'
                                : 'text-[#2D6A4F]'
                          }`}
                        >
                          {capacityStatus}
                        </span>
                      </div>

                      {/* Capacity & Order Share Bar */}
                      <div className="space-y-1">
                        <div className="h-1.5 w-full rounded-full bg-[#EFE3D8] overflow-hidden">
                          <div
                            className={`h-full rounded-full ${
                              entry.unfulfilledOrders > 0
                                ? 'bg-[#BA1A1A]'
                                : isPlayer
                                  ? 'bg-[#2D6A4F]'
                                  : 'bg-[#835418]'
                            }`}
                            style={{ width: `${capPct}%` }}
                          />
                        </div>
                        <div className="flex items-center justify-between text-[10px] font-mono text-[#615048] tabular-nums">
                          <span>
                            Fulfilled {entry.ordersFulfilled}/{entry.capacityOrders} cap (Won {entry.ordersWon})
                          </span>
                          <span>
                            {entry.sector === selected.sector
                              ? `${entry.sharePct}% sector share`
                              : `${entry.sectorLabel}`}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Rivalry Signals */}
            <div className="p-3 rounded-xl bg-[#F9EED4]/65 border border-[#B88A2C]/45 space-y-1.5 text-xs">
              <div className="font-bold text-[#4D3200] flex items-center gap-1.5">
                <TrendingUp className="w-3.5 h-3.5 shrink-0" />
                Live Rivalry Readout
              </div>
              {intel.rivalrySignals.map((sig, idx) => (
                <p key={idx} className="text-[11px] text-[#4D3200] leading-snug">
                  • {sig}
                </p>
              ))}
            </div>

            {/* Rivalry Strategy Adjustment Desk */}
            {strategicTarget && strategicAcc && onUpdateCommercialControl ? (
              <div className="p-3.5 rounded-xl bg-[#F7E5D6]/75 border border-[#DFCEBE] space-y-3 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="font-bold text-[#261914] inline-flex items-center gap-1.5">
                      <Sliders className="w-3.5 h-3.5 text-[#5C0B1D]" />
                      {strategicTarget.id === selected.id
                        ? `Adjust ${strategicTarget.shortName} Strategy`
                        : `Counter via Your ${strategicTarget.shortName}`}
                    </div>
                    <div className="text-[11px] text-[#615048] font-mono tabular-nums">
                      Net {strategicAcc.netIncome >= 0 ? '+' : '-'}${Math.abs(strategicAcc.netIncome)}/rd ·{' '}
                      {strategicAcc.ordersFulfilled}/{strategicAcc.capacityOrders} ord ·{' '}
                      {Math.round(strategicAcc.reliability * 100)}% rel
                    </div>
                  </div>
                  <span className="font-mono text-[10px] font-semibold text-[#2D6A4F] inline-flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3" />
                    $0 · 0 actions
                  </span>
                </div>

                {/* Price Counter-Moves */}
                <div className="grid grid-cols-3 gap-1.5">
                  {(
                    [
                      { id: 'value', label: 'Value -15%', sub: '+28% demand' },
                      { id: 'standard', label: 'Standard', sub: 'Base rate' },
                      { id: 'premium', label: 'Premium +15%', sub: 'High margin' },
                    ] as { id: PriceMode; label: string; sub: string }[]
                  ).map((pm) => {
                    const prev = previewCommercialChange(state, strategicTarget.id, { priceMode: pm.id });
                    const active = strategicAcc.priceMode === pm.id;
                    return (
                      <button
                        key={pm.id}
                        type="button"
                        onClick={() =>
                          onUpdateCommercialControl(strategicTarget.id, { priceMode: pm.id })
                        }
                        title={prev.warning ?? pm.sub}
                        className={`p-2 rounded-lg border text-left cursor-pointer transition-colors ${
                          active
                            ? 'bg-[#5C0B1D] text-white border-[#5C0B1D]'
                            : 'bg-white hover:bg-[#F9EED4] text-[#261914] border-[#DFCEBE]'
                        }`}
                      >
                        <div className="font-bold text-[11px] leading-tight">{pm.label}</div>
                        <div className="text-[10px] opacity-85">{pm.sub}</div>
                        {!active && (
                          <div
                            className={`font-mono text-[10px] font-bold mt-0.5 tabular-nums ${
                              prev.netDelta >= 0 ? 'text-[#2D6A4F]' : 'text-[#BA1A1A]'
                            }`}
                          >
                            {prev.netDelta >= 0 ? '+' : '-'}${Math.abs(prev.netDelta)}/rd ·{' '}
                            {prev.shareDelta >= 0 ? '+' : ''}
                            {prev.shareDelta}% sh
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* Service & Demand Levers */}
                {(() => {
                  const outPrev = previewCommercialChange(state, strategicTarget.id, {
                    outreachActive: !strategicAcc.outreachActive,
                  });
                  const qNext: ServiceFocus =
                    strategicAcc.serviceFocus === 'quality_first' ? 'standard' : 'quality_first';
                  const qPrev = previewCommercialChange(state, strategicTarget.id, {
                    serviceFocus: qNext,
                  });
                  return (
                    <div className="grid grid-cols-2 gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateCommercialControl(strategicTarget.id, {
                            outreachActive: !strategicAcc.outreachActive,
                          })
                        }
                        className={`p-2 rounded-lg border text-left cursor-pointer transition-colors ${
                          strategicAcc.outreachActive
                            ? 'bg-[#2D6A4F] text-white border-[#2D6A4F]'
                            : 'bg-white hover:bg-[#F9EED4] text-[#261914] border-[#DFCEBE]'
                        }`}
                      >
                        <div className="font-bold text-[11px]">
                          {strategicAcc.outreachActive ? 'Outreach On (-$35/rd)' : 'Run Outreach ($35/rd)'}
                        </div>
                        <div className="text-[10px] font-mono tabular-nums opacity-90">
                          {outPrev.netDelta >= 0 ? '+' : '-'}${Math.abs(outPrev.netDelta)}/rd ·{' '}
                          {outPrev.shareDelta >= 0 ? '+' : ''}
                          {outPrev.shareDelta}% sh
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          onUpdateCommercialControl(strategicTarget.id, { serviceFocus: qNext })
                        }
                        className={`p-2 rounded-lg border text-left cursor-pointer transition-colors ${
                          strategicAcc.serviceFocus === 'quality_first'
                            ? 'bg-[#835418] text-white border-[#835418]'
                            : 'bg-white hover:bg-[#F9EED4] text-[#261914] border-[#DFCEBE]'
                        }`}
                      >
                        <div className="font-bold text-[11px]">
                          {strategicAcc.serviceFocus === 'quality_first'
                            ? 'Quality-First On (-$20)'
                            : 'Quality-First ($20/rd)'}
                        </div>
                        <div className="text-[10px] font-mono tabular-nums opacity-90">
                          {qPrev.netDelta >= 0 ? '+' : '-'}${Math.abs(qPrev.netDelta)}/rd · +4% rel/rd
                        </div>
                      </button>
                    </div>
                  );
                })()}

                {/* Operating Posture Switcher */}
                {strategicTarget.sectorPostures.length > 0 && (
                  <div className="space-y-1.5">
                    <div className="text-[11px] font-bold text-[#261914]">
                      Operating Posture ({SECTOR_META[strategicTarget.sector].shortLabel})
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5">
                      {strategicTarget.sectorPostures.map((pos) => {
                        const active = strategicTarget.activePostureId === pos.id;
                        const prev = !active
                          ? previewPostureChange(state, strategicTarget.id, pos.id)
                          : null;
                        return (
                          <button
                            key={pos.id}
                            type="button"
                            onClick={() => onSetSectorPosture(strategicTarget.id, pos.id)}
                            className={`p-2 rounded-lg border text-left cursor-pointer transition-colors ${
                              active
                                ? 'bg-[#261914] text-white border-[#261914]'
                                : 'bg-white hover:bg-[#F9EED4] text-[#261914] border-[#DFCEBE]'
                            }`}
                          >
                            <div className="font-bold text-[11px] leading-tight">{pos.label}</div>
                            <div className="text-[10px] opacity-85 mt-0.5 leading-snug">{pos.summary}</div>
                            {prev && (
                              <div
                                className={`font-mono text-[10px] font-bold mt-1 tabular-nums ${
                                  prev.netDelta >= 0 ? 'text-[#2D6A4F]' : 'text-[#BA1A1A]'
                                }`}
                              >
                                Est. {prev.netDelta >= 0 ? '+' : '-'}${Math.abs(prev.netDelta)}/rd
                              </div>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="p-3.5 rounded-xl bg-[#FFF1E6] border border-[#DFCEBE] space-y-2.5 text-xs">
                <div className="font-bold text-[#261914] flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-[#5C0B1D]" />
                  No {intel.sectorLabel} Holding Operated Yet
                </div>
                <p className="text-[11px] text-[#4A3B34] leading-snug">
                  You do not currently operate a holding in {intel.sectorLabel}. Enter this sector to adjust pricing, outreach, and service posture against these competitors directly.
                </p>
                <div className="flex flex-wrap gap-2">
                  {opClan === 'independent' ? (
                    <button
                      type="button"
                      disabled={!avail.canBuy.allowed}
                      onClick={() => openProposal('buy')}
                      className="px-3 py-2 rounded-lg bg-[#5C0B1D] hover:bg-[#400412] text-white font-semibold text-[11px] disabled:opacity-45 cursor-pointer"
                    >
                      Negotiate Full Deed (${avail.canBuy.price})
                    </button>
                  ) : isRivalOwned ? (
                    <>
                      <button
                        type="button"
                        disabled={!avail.canProposeAcquisition.allowed}
                        onClick={() => openProposal('rival_acquire', { targetClan: opClan })}
                        className="px-3 py-2 rounded-lg bg-[#5C0B1D] hover:bg-[#400412] text-white font-semibold text-[11px] disabled:opacity-45 cursor-pointer"
                      >
                        Propose Acquisition (~${avail.canProposeAcquisition.referenceValue})
                      </button>
                      <button
                        type="button"
                        disabled={!avail.canBuyStake.allowed}
                        onClick={() =>
                          openProposal('rival_stake', { targetClan: opClan, stakePercent: 25 })
                        }
                        className="px-3 py-2 rounded-lg bg-white hover:bg-[#F9EED4] text-[#261914] border border-[#B88A2C] font-semibold text-[11px] disabled:opacity-45 cursor-pointer"
                      >
                        25% Stake (~${avail.canBuyStake.price25})
                      </button>
                    </>
                  ) : null}
                </div>
              </div>
            )}
          </div>
        );
      })()}
    </aside>
  );
}
