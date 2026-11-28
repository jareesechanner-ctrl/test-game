import {
  AlertTriangle,
  ArrowRight,
  Box,
  Briefcase,
  Building2,
  CheckCircle2,
  ChevronRight,
  Compass,
  Handshake,
  HelpCircle,
  Landmark,
  Megaphone,
  MessageSquareText,
  PackageCheck,
  ShieldAlert,
  Sparkles,
  TrendingUp,
  Users,
} from 'lucide-react';
import { useState } from 'react';
import { getBusinessIds, SECTOR_META } from '../game/data';
import { getAdviserBriefing } from '../game/engine';
import {
  getActionAvailability,
  getBusinessAccounting,
  getCompetitorComparison,
  getMarketIntelSnapshot,
  getOperatorClan,
  getOwnershipShare,
  getProjectedNextUpgradeNetDelta,
  previewCommercialChange,
  previewPostureChange,
} from '../game/economy';
import { CLAN_SPECS, FAMILY_PROFILES, MAP_CONFIGS } from '../game/scenarios';
import { getBusinessThinkThrough, getGuidancePrompt, getManagerBriefing } from '../game/teaching';
import {
  BusinessCommercialState,
  BusinessId,
  GameState,
  PriceMode,
  ReturningReportChoice,
  ServiceFocus,
  VisitorActionSpec,
} from '../game/types';
import { CharacterPortrait, ClanCrest, HeadquartersStudyBackdrop } from './IllustratedArt';
import { StrategicOpsTab } from './StrategicOpsModals';

interface HeadquartersViewProps {
  state: GameState;
  onSelectBusiness?: (id: BusinessId) => void;
  onUpdateCommercialControl?: (
    id: BusinessId,
    patch: Partial<Pick<BusinessCommercialState, 'priceMode' | 'outreachActive' | 'serviceFocus'>>
  ) => void;
  onSetSectorPosture?: (id: BusinessId, postureId: string) => void;
  onUpgrade?: (id: BusinessId) => void;
  onSelectVisitorIndex: (index: number) => void;
  onAskVisitorQuestion: (visitorId: string, questionId: string) => void;
  onDismissVisitor: (visitorId: string) => void;
  onExecuteVisitorAction: (action: VisitorActionSpec) => void;
  onResolveReturningReport: (reportId: string, choice: ReturningReportChoice) => void;
  onResolveEvent: (eventId: string, choiceId: string) => void;
  onOpenOps: (tab: StrategicOpsTab) => void;
  onSwitchToMap: (businessId?: BusinessId) => void;
  onSwitchTo3D: (businessId?: BusinessId) => void;
  onOpenAdvisers: () => void;
  onEndRound: () => void;
}

export function HeadquartersView({
  state,
  onSelectBusiness,
  onUpdateCommercialControl,
  onSetSectorPosture,
  onUpgrade,
  onSelectVisitorIndex,
  onAskVisitorQuestion,
  onDismissVisitor,
  onExecuteVisitorAction,
  onResolveReturningReport,
  onResolveEvent,
  onOpenOps,
  onSwitchToMap,
  onSwitchTo3D,
  onOpenAdvisers,
  onEndRound,
}: HeadquartersViewProps) {
  const [thinkOpen, setThinkOpen] = useState(false);
  const [hqDeskTab, setHqDeskTab] = useState<'audience' | 'empire'>('audience');
  const [askedManagerQs, setAskedManagerQs] = useState<Record<string, boolean>>({});

  const playerOwnedIds = getBusinessIds(state).filter((id) => {
    const b = state.businesses[id];
    return (
      getOperatorClan(b, state) === state.playerClan ||
      getOwnershipShare(b, state.playerClan, state) > 0
    );
  });
  const managedBusinessId =
    playerOwnedIds.includes(state.selectedBusinessId)
      ? state.selectedBusinessId
      : playerOwnedIds[0] ?? state.selectedBusinessId;
  const managedBusiness = state.businesses[managedBusinessId] ?? Object.values(state.businesses)[0];

  const playerClan = CLAN_SPECS[state.playerClan];
  const profile = FAMILY_PROFILES[state.familyProfileId];
  const mapInfo = MAP_CONFIGS[state.mapId];
  const guidance = getGuidancePrompt(state);
  const claraCounsel = getAdviserBriefing(state, 'elena');

  const unresolvedReport = state.returningReports.find((r) => !r.resolved) ?? null;
  const visitors = state.hqVisitors;
  const selectedIndex = Math.min(
    Math.max(0, state.hqDraft.selectedVisitorIndex),
    Math.max(0, visitors.length - 1)
  );
  const activeVisitor = visitors[selectedIndex] ?? null;

  const visitorBusiness = activeVisitor?.businessId
    ? state.businesses[activeVisitor.businessId]
    : null;
  const visitorAvail = visitorBusiness
    ? getActionAvailability(state, visitorBusiness.id)
    : null;
  const thinkAnalysis = visitorBusiness
    ? getBusinessThinkThrough(state, visitorBusiness.id)
    : null;

  const isActionDisabled = (act: VisitorActionSpec): { disabled: boolean; reason: string } => {
    if (act.kind === 'dismiss_visitor' || act.kind === 'inspect_map') {
      return { disabled: false, reason: '' };
    }
    if (state.pendingFollowUpId) {
      return { disabled: true, reason: 'Answer your pending adviser council follow-up first.' };
    }
    if (unresolvedReport) {
      return { disabled: true, reason: 'Complete the returning field report first.' };
    }
    if (
      act.kind === 'open_contract' ||
      act.kind === 'open_politics' ||
      act.kind === 'open_personnel'
    ) {
      return { disabled: false, reason: '' };
    }
    if (act.actionCost > 0 && state.actionsRemaining < act.actionCost) {
      return { disabled: true, reason: 'No actions remaining this round.' };
    }
    if (act.cashCost > 0 && state.playerCash < act.cashCost) {
      return { disabled: true, reason: `Requires $${act.cashCost} liquid cash.` };
    }
    if (act.kind === 'open_buy' && visitorAvail) {
      return { disabled: !visitorAvail.canBuy.allowed, reason: visitorAvail.canBuy.reason };
    }
    if (act.kind === 'open_dispute' && visitorAvail) {
      return {
        disabled: !visitorAvail.canNegotiateDispute.allowed,
        reason: visitorAvail.canNegotiateDispute.reason,
      };
    }
    if (act.kind === 'open_tactical_briefing' && visitorAvail) {
      return {
        disabled: !visitorAvail.canDeployTeam.allowed,
        reason: visitorAvail.canDeployTeam.reason,
      };
    }
    if (act.kind === 'investigate_business' && visitorAvail) {
      return {
        disabled: !visitorAvail.canInvestigate.allowed,
        reason: visitorAvail.canInvestigate.reason,
      };
    }
    if (act.kind === 'repair_business' && visitorAvail) {
      return {
        disabled: !visitorAvail.canRepair.allowed,
        reason: visitorAvail.canRepair.reason,
      };
    }
    return { disabled: false, reason: '' };
  };

  return (
    <div className="max-w-[1280px] mx-auto px-4 py-5 space-y-5">
      {/* Study Scene Header: Family Head + Chief Adviser Clara + Round Control */}
      <section className="relative overflow-hidden rounded-2xl border border-[#DFCEBE] bg-[#261914] text-[#FFF8F4] parchment-shadow">
        <div className="absolute inset-0 opacity-45 pointer-events-none">
          <HeadquartersStudyBackdrop />
        </div>
        <div className="relative z-10 p-4 sm:p-5 bg-gradient-to-r from-[#261914]/95 via-[#261914]/82 to-[#261914]/90">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            {/* Family Head + Chief Adviser */}
            <div className="flex flex-col sm:flex-row sm:items-center gap-4">
              <div className="flex items-center gap-3">
                <CharacterPortrait
                  portrait={playerClan.portraitKey}
                  size={64}
                  alt={state.playerHeadName}
                  className="border-[#B88A2C]"
                />
                <div>
                  <div className="flex items-center gap-2 text-xs text-[#F9EED4]/85">
                    <ClanCrest clan={state.playerClan} size={18} />
                    <span>{profile.title}</span>
                    <span aria-hidden="true">·</span>
                    <span>{mapInfo.name}</span>
                  </div>
                  <h1 className="font-headline text-2xl font-bold text-[#FFF8F4] leading-snug">
                    {state.playerHeadName}’s Study
                  </h1>
                  <p className="text-xs text-[#EAE0D2]/85 mt-0.5 max-w-xl">
                    {guidance.nextStep}
                  </p>
                </div>
              </div>

              <div className="hidden xl:block h-12 w-px bg-[#DFCEBE]/25" aria-hidden="true" />

              {/* Chief Steward Clara Ashford counsel */}
              <div className="flex items-start gap-2.5 max-w-md bg-[#FFF8F4]/10 border border-[#DFCEBE]/20 rounded-xl px-3 py-2.5">
                <CharacterPortrait
                  portrait="clara"
                  size={44}
                  alt="Clara Ashford"
                  className="border-[#B88A2C]/60"
                />
                <div className="text-xs leading-relaxed">
                  <div className="flex items-center gap-2 font-semibold text-[#F9EED4]">
                    <span>Clara Ashford</span>
                    <span className="font-normal text-[#EAE0D2]/75">· Chief Steward</span>
                  </div>
                  <p className="text-[#FFF8F4]/90 mt-0.5 line-clamp-2">{claraCounsel}</p>
                </div>
              </div>
            </div>

            {/* Primary Round Controls */}
            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              {state.pendingFollowUpId && (
                <button
                  type="button"
                  onClick={onOpenAdvisers}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-[#F9EED4] text-[#2D1600] text-xs font-bold border border-[#B88A2C] hover:bg-[#FFF8F4] transition-colors cursor-pointer whitespace-nowrap"
                >
                  <ShieldAlert className="w-4 h-4 text-[#BA1A1A]" />
                  Answer Council Brief
                </button>
              )}

              <button
                type="button"
                onClick={() => onSwitchToMap()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-[#DFCEBE]/40 bg-[#FFF8F4]/10 hover:bg-[#FFF8F4]/20 text-xs font-semibold text-[#FFF8F4] transition-colors cursor-pointer whitespace-nowrap"
              >
                <Compass className="w-4 h-4 text-[#F9EED4]" />
                2D Map
              </button>

              <button
                type="button"
                onClick={() => onSwitchTo3D()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-[#DFCEBE]/40 bg-[#FFF8F4]/10 hover:bg-[#FFF8F4]/20 text-xs font-semibold text-[#FFF8F4] transition-colors cursor-pointer whitespace-nowrap"
              >
                <Box className="w-4 h-4 text-[#F9EED4]" />
                3D Port
              </button>

              <button
                type="button"
                onClick={onEndRound}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#5C0B1D] hover:bg-[#400412] text-white text-xs sm:text-sm font-semibold border border-[#B88A2C]/60 transition-colors cursor-pointer whitespace-nowrap"
              >
                End Round {state.round}
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Strategic Operations Quick-Access Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 text-xs">
        <button
          type="button"
          onClick={() => onOpenOps('contract')}
          className="p-3 rounded-xl border border-[#DFCEBE] bg-[#FFF8F4] hover:border-[#B88A2C] text-left parchment-shadow transition-colors cursor-pointer flex items-center justify-between gap-2"
        >
          <div className="min-w-0">
            <div className="font-bold text-[#261914] flex items-center gap-1.5">
              <PackageCheck className="w-3.5 h-3.5 text-[#5C0B1D]" />
              Supply-Chain Tender
            </div>
            <div className="text-[11px] text-[#615048] truncate mt-0.5">
              {state.connectedContract
                ? state.connectedContract.status === 'offered'
                  ? `+$${state.connectedContract.grossReward} Export Offer (Due Rd ${state.connectedContract.deadlineRound})`
                  : `${state.connectedContract.status.replace('_', ' ')} (${state.connectedContract.roundsRemaining} rds left)`
                : 'No active tender'}
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-[#615048] shrink-0" />
        </button>

        <button
          type="button"
          onClick={() => onOpenOps('diplomacy')}
          className="p-3 rounded-xl border border-[#DFCEBE] bg-[#FFF8F4] hover:border-[#B88A2C] text-left parchment-shadow transition-colors cursor-pointer flex items-center justify-between gap-2"
        >
          <div className="min-w-0">
            <div className="font-bold text-[#261914] flex items-center gap-1.5">
              <Handshake className="w-3.5 h-3.5 text-[#2D6A4F]" />
              Diplomacy &amp; Deals
            </div>
            <div className="text-[11px] text-[#615048] truncate mt-0.5">
              {state.agreements.filter((a) => a.status === 'active').length} active pact(s) · Leases &amp; JVs
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-[#615048] shrink-0" />
        </button>

        <button
          type="button"
          onClick={() => onOpenOps('personnel')}
          className="p-3 rounded-xl border border-[#DFCEBE] bg-[#FFF8F4] hover:border-[#B88A2C] text-left parchment-shadow transition-colors cursor-pointer flex items-center justify-between gap-2"
        >
          <div className="min-w-0">
            <div className="font-bold text-[#261914] flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5 text-[#835418]" />
              Staff &amp; Mandates
            </div>
            <div className="text-[11px] text-[#615048] truncate mt-0.5">
              {state.recruits.filter((r) => r.status === 'active').length} active ·{' '}
              {state.recruits.filter((r) => r.status === 'candidate').length} available
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-[#615048] shrink-0" />
        </button>

        <button
          type="button"
          onClick={() => onOpenOps('politics')}
          className={`p-3 rounded-xl border text-left parchment-shadow transition-colors cursor-pointer flex items-center justify-between gap-2 ${
            state.politics.policeAttention >= 50
              ? 'border-[#BA1A1A]/60 bg-[#FFE8E6]/60'
              : 'border-[#DFCEBE] bg-[#FFF8F4] hover:border-[#B88A2C]'
          }`}
        >
          <div className="min-w-0">
            <div className="font-bold text-[#261914] flex items-center gap-1.5">
              <Landmark className="w-3.5 h-3.5 text-[#3A5A78]" />
              Politics &amp; Attention
            </div>
            <div className="text-[11px] text-[#615048] truncate mt-0.5">
              Attention {state.politics.policeAttention}/100 · Permits &amp; Accord
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-[#615048] shrink-0" />
        </button>
      </section>

      {/* Active Seeded Port Events */}
      {state.activeEvents.some((e) => !e.resolved) && (
        <section className="space-y-2.5">
          {state.activeEvents
            .filter((e) => !e.resolved)
            .map((evt) => (
              <div
                key={evt.id}
                className="rounded-2xl border-2 border-[#B88A2C] bg-[#FFF8F4] p-4 parchment-shadow space-y-2.5 text-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="font-bold text-[#5C0B1D] flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4 text-[#B88A2C]" />
                    <span>
                      Port Circumstance Event (Round {evt.round}): {evt.title}
                    </span>
                  </div>
                  <span className="text-[11px] font-mono text-[#615048]">{evt.triggerContext}</span>
                </div>
                <p className="text-[#261914] leading-relaxed">{evt.summary}</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {evt.choices.map((ch) => {
                    const blocked = ch.cost > 0 && state.playerCash < ch.cost;
                    return (
                      <button
                        key={ch.id}
                        type="button"
                        disabled={blocked}
                        onClick={() => onResolveEvent(evt.id, ch.id)}
                        className="p-3 rounded-xl border border-[#DFCEBE] bg-[#FFF1E6] hover:border-[#5C0B1D] text-left disabled:opacity-45 cursor-pointer"
                      >
                        <div className="font-bold text-[#5C0B1D] flex items-center justify-between">
                          <span>{ch.label}</span>
                          <Briefcase className="w-3.5 h-3.5 shrink-0" />
                        </div>
                        <div className="text-[#261914] mt-0.5">{ch.effectSummary}</div>
                        <div className="text-[11px] text-[#615048] mt-0.5">{ch.tradeOff}</div>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
        </section>
      )}

      {/* Main Headquarters Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Column: Audience Queue / My Businesses Switcher + City Ledger */}
        <aside className="lg:col-span-4 space-y-4">
          <div className="rounded-2xl border border-[#DFCEBE] bg-[#FFF8F4] p-4 parchment-shadow space-y-3">
            {/* Desk Mode Tabs */}
            <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[#EFE0CF]/80 border border-[#DFCEBE] text-xs">
              <button
                type="button"
                onClick={() => setHqDeskTab('audience')}
                className={`py-1.5 px-2.5 rounded-lg font-bold transition-colors cursor-pointer ${
                  hqDeskTab === 'audience'
                    ? 'bg-[#5C0B1D] text-white'
                    : 'text-[#4A3B34] hover:text-[#261914]'
                }`}
              >
                Audience ({visitors.filter((v) => !v.resolved).length})
              </button>
              <button
                type="button"
                onClick={() => setHqDeskTab('empire')}
                className={`py-1.5 px-2.5 rounded-lg font-bold transition-colors cursor-pointer ${
                  hqDeskTab === 'empire'
                    ? 'bg-[#5C0B1D] text-white'
                    : 'text-[#4A3B34] hover:text-[#261914]'
                }`}
              >
                My Businesses ({playerOwnedIds.length})
              </button>
            </div>

            {hqDeskTab === 'audience' ? (
              <>
                <div className="flex items-center justify-between">
                  <h2 className="font-headline text-lg font-bold text-[#261914]">
                    Audience Queue
                  </h2>
                  <span className="font-mono text-xs text-[#615048] tabular-nums">
                    Round {state.round} · {visitors.filter((v) => !v.resolved).length} waiting
                  </span>
                </div>

                <div className="space-y-2">
                  {visitors.map((vis, idx) => {
                    const isSelected = !unresolvedReport && idx === selectedIndex;
                    return (
                      <button
                        key={vis.id}
                        type="button"
                        onClick={() => onSelectVisitorIndex(idx)}
                        className={`w-full text-left flex items-center gap-3 p-2.5 rounded-xl border transition-colors cursor-pointer ${
                          isSelected
                            ? 'bg-[#F9EED4]/70 border-[#B88A2C]'
                            : vis.resolved
                              ? 'bg-[#F7E5D6]/50 border-[#DFCEBE] opacity-70 hover:opacity-100'
                              : 'bg-[#FFF1E6] border-[#DFCEBE] hover:border-[#B88A2C]/70'
                        }`}
                      >
                        <CharacterPortrait
                          portrait={vis.portraitKey}
                          size={44}
                          alt={vis.visitorName}
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-bold text-[#261914] truncate">
                              {vis.visitorName}
                            </span>
                            <span className="font-mono text-[11px] text-[#615048] shrink-0">
                              {idx + 1} of {visitors.length}
                            </span>
                          </div>
                          <p className="text-[11px] text-[#615048] truncate mt-0.5">
                            {vis.headline}
                          </p>
                          <div className="text-[11px] mt-1 font-medium">
                            {vis.resolved ? (
                              <span className="text-[#2D6A4F] inline-flex items-center gap-1">
                                <CheckCircle2 className="w-3 h-3" /> Addressed
                              </span>
                            ) : vis.kind === 'tactical_incident' ? (
                              <span className="text-[#BA1A1A] inline-flex items-center gap-1">
                                <AlertTriangle className="w-3 h-3" /> Urgent Crisis
                              </span>
                            ) : (
                              <span className="text-[#835418]">Waiting in antechamber</span>
                            )}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </>
            ) : (
              <>
                <div className="flex items-center justify-between">
                  <h2 className="font-headline text-lg font-bold text-[#261914]">
                    Holdings &amp; Managers
                  </h2>
                  <span className="font-mono text-xs text-[#615048] tabular-nums">
                    {playerOwnedIds.length} active
                  </span>
                </div>
                <div className="space-y-2">
                  {playerOwnedIds.length === 0 ? (
                    <p className="text-xs text-[#615048]">
                      No operated holdings yet. Acquire a title or equity stake from the Map.
                    </p>
                  ) : (
                    playerOwnedIds.map((bId) => {
                      const b = state.businesses[bId];
                      const bAcc = getBusinessAccounting(b, state);
                      const isSel = b.id === managedBusiness?.id;
                      const share = getOwnershipShare(b, state.playerClan, state);
                      return (
                        <button
                          key={b.id}
                          type="button"
                          onClick={() => onSelectBusiness?.(b.id)}
                          className={`w-full text-left flex items-center gap-3 p-2.5 rounded-xl border transition-colors cursor-pointer ${
                            isSel
                              ? 'bg-[#F9EED4]/75 border-[#B88A2C]'
                              : 'bg-[#FFF1E6] border-[#DFCEBE] hover:border-[#B88A2C]/70'
                          }`}
                        >
                          <CharacterPortrait
                            portrait={b.proprietorPortrait}
                            size={42}
                            alt={b.proprietorName}
                          />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-1.5">
                              <span className="text-xs font-bold text-[#261914] truncate">
                                {b.shortName}
                              </span>
                              <span
                                className={`font-mono text-xs font-bold tabular-nums shrink-0 ${
                                  bAcc.netIncome >= 0 ? 'text-[#2D6A4F]' : 'text-[#BA1A1A]'
                                }`}
                              >
                                +${bAcc.netIncome}/rd
                              </span>
                            </div>
                            <div className="text-[11px] text-[#615048] truncate">
                              Mgr: {b.proprietorName} · {share}% equity
                            </div>
                            <div className="font-mono text-[10px] text-[#4A3B34] tabular-nums mt-0.5">
                              {bAcc.ordersFulfilled}/{bAcc.capacityOrders} ord · {bAcc.priceMode}
                              {b.disruption ? ' · DISRUPTED' : ''}
                            </div>
                          </div>
                        </button>
                      );
                    })
                  )}
                </div>
              </>
            )}
          </div>

          {/* Holdings Snapshot */}
          <div className="rounded-2xl border border-[#DFCEBE] bg-[#FFF8F4] p-4 parchment-shadow space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="font-headline text-base font-bold text-[#261914]">
                City Standing
              </h3>
              <button
                type="button"
                onClick={() => onSwitchToMap()}
                className="text-xs font-semibold text-[#5C0B1D] hover:underline cursor-pointer"
              >
                Open Map →
              </button>
            </div>
            <div className="divide-y divide-[#DFCEBE] text-xs max-h-72 overflow-y-auto pr-1">
              {getBusinessIds(state).map((bId) => {
                const b = state.businesses[bId];
                const acc = getBusinessAccounting(b, state);
                const opClan = getOperatorClan(b, state);
                const ownerLabel =
                  opClan === 'independent'
                    ? 'Independent'
                    : CLAN_SPECS[opClan]?.familyName.replace('House ', '') ?? 'Competitor';
                return (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => onSwitchToMap(b.id)}
                    className="w-full py-2 flex items-center justify-between gap-2 text-left hover:bg-[#FFF1E6] px-1.5 rounded transition-colors cursor-pointer"
                  >
                    <div className="min-w-0">
                      <div className="font-semibold text-[#261914] truncate">{b.shortName}</div>
                      <div className="text-[11px] text-[#615048]">
                        {ownerLabel} · {SECTOR_META[b.sector].shortLabel}
                        {b.disruption ? ` · ${b.disruption.title}` : ''}
                      </div>
                    </div>
                    <span
                      className={`font-mono font-semibold tabular-nums shrink-0 ${
                        b.disruption ? 'text-[#9A6700]' : 'text-[#2D6A4F]'
                      }`}
                    >
                      +${acc.netIncome}/rd
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </aside>

        {/* Right Dominant Anchor: Returning Field Report OR Active Visitor Audience */}
        <section className="lg:col-span-8">
          {unresolvedReport ? (
            <div className="rounded-2xl border-2 border-[#B88A2C] bg-[#FFF8F4] p-5 sm:p-6 parchment-shadow-lg space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-4 border-b border-[#DFCEBE]">
                <div className="flex items-start gap-4">
                  <CharacterPortrait
                    portrait={unresolvedReport.portraitKey}
                    size={72}
                    alt={unresolvedReport.senderName}
                    className="border-[#B88A2C]"
                  />
                  <div>
                    <div className="text-xs font-semibold text-[#5C0B1D]">
                      Returning Field Report · {unresolvedReport.senderRole}
                    </div>
                    <h2 className="font-headline text-2xl font-bold text-[#261914] mt-0.5">
                      {unresolvedReport.title}
                    </h2>
                    <div className="text-xs text-[#615048] mt-1">
                      Round {unresolvedReport.round} · Reported directly to Headquarters
                    </div>
                  </div>
                </div>
                <span
                  className={`font-mono text-xs font-bold px-2.5 py-1 rounded-lg border shrink-0 ${
                    unresolvedReport.outcomeTag === 'success'
                      ? 'bg-[#D8F3DC] text-[#0B2E1E] border-[#2D6A4F]/40'
                      : unresolvedReport.outcomeTag === 'compromise'
                        ? 'bg-[#F9EED4] text-[#2D1600] border-[#B88A2C]/50'
                        : 'bg-[#EFE0CF] text-[#261914] border-[#8D7E74]/40'
                  }`}
                >
                  {unresolvedReport.outcomeTag.toUpperCase()}
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 text-sm">
                <div className="p-3.5 rounded-xl bg-[#FFF1E6] border border-[#DFCEBE]">
                  <div className="text-[11px] font-bold text-[#615048] uppercase tracking-wide">
                    1. Original Instruction
                  </div>
                  <p className="mt-1 text-[#261914] text-xs leading-relaxed">
                    {unresolvedReport.originalInstruction}
                  </p>
                </div>
                <div className="p-3.5 rounded-xl bg-[#FFF1E6] border border-[#DFCEBE]">
                  <div className="text-[11px] font-bold text-[#2D6A4F] uppercase tracking-wide">
                    2. What Happened
                  </div>
                  <p className="mt-1 text-[#261914] text-xs leading-relaxed">
                    {unresolvedReport.whatHappened}
                  </p>
                </div>
                <div className="p-3.5 rounded-xl bg-[#FFF1E6] border border-[#DFCEBE]">
                  <div className="text-[11px] font-bold text-[#3A5A78] uppercase tracking-wide">
                    3. What Was Observed
                  </div>
                  <p className="mt-1 text-[#261914] text-xs leading-relaxed">
                    {unresolvedReport.whatIsObserved}
                  </p>
                </div>
                <div className="p-3.5 rounded-xl bg-[#F9EED4]/55 border border-[#B88A2C]/45">
                  <div className="text-[11px] font-bold text-[#9A6700] uppercase tracking-wide">
                    4. What Remains Uncertain
                  </div>
                  <p className="mt-1 text-[#261914] text-xs leading-relaxed">
                    {unresolvedReport.whatRemainsUncertain}
                  </p>
                </div>
              </div>

              {unresolvedReport.commercialDeliveryNote && (
                <div className="p-3 rounded-xl bg-[#EFE0CF]/70 border border-[#DFCEBE] text-xs text-[#615048]">
                  <strong className="text-[#261914]">Ledger Distinction: </strong>
                  {unresolvedReport.commercialDeliveryNote}
                </div>
              )}

              <div className="space-y-2.5 pt-2">
                <div className="text-xs font-bold text-[#261914]">
                  Follow-Up Decision Now Available
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {unresolvedReport.choices.map((choice) => {
                    const blocked =
                      (choice.actionCost > 0 && state.actionsRemaining < choice.actionCost) ||
                      (choice.cost > 0 && state.playerCash < choice.cost);
                    return (
                      <button
                        key={choice.id}
                        type="button"
                        disabled={blocked}
                        onClick={() => onResolveReturningReport(unresolvedReport.id, choice)}
                        className="text-left p-3.5 rounded-xl border border-[#DFCEBE] bg-[#FFF1E6] hover:border-[#5C0B1D] hover:bg-[#F9EED4]/50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer"
                      >
                        <div className="font-semibold text-sm text-[#5C0B1D] flex items-center justify-between gap-2">
                          <span>{choice.label}</span>
                          <ChevronRight className="w-4 h-4 shrink-0" />
                        </div>
                        <p className="text-xs text-[#261914] mt-1">{choice.effectSummary}</p>
                        <p className="text-[11px] text-[#615048] mt-1">{choice.tradeOff}</p>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          ) : hqDeskTab === 'empire' && managedBusiness ? (
            (() => {
              const mAcc = getBusinessAccounting(managedBusiness, state);
              const mComp = getCompetitorComparison(state, managedBusiness.id);
              const mIntel = getMarketIntelSnapshot(state, managedBusiness.id);
              const mBrief = getManagerBriefing(state, managedBusiness.id);
              const mNextUp = getProjectedNextUpgradeNetDelta(managedBusiness, state);
              const mAvail = getActionAvailability(state, managedBusiness.id);
              const isOperator = getOperatorClan(managedBusiness, state) === state.playerClan;
              const sectorMeta = SECTOR_META[managedBusiness.sector];

              return (
                <div className="rounded-2xl border border-[#DFCEBE] bg-[#FFF8F4] p-5 sm:p-6 parchment-shadow space-y-5">
                  {/* Manager & Holding Header */}
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-4 border-b border-[#DFCEBE]">
                    <div className="flex items-start gap-4">
                      <CharacterPortrait
                        portrait={managedBusiness.proprietorPortrait}
                        size={72}
                        alt={managedBusiness.proprietorName}
                        className="border-[#B88A2C]"
                      />
                      <div>
                        <div className="flex flex-wrap items-center gap-2 text-xs text-[#615048]">
                          <span
                            className="px-2 py-0.5 rounded font-mono text-[10px] font-bold"
                            style={{ backgroundColor: sectorMeta.bgTint, color: sectorMeta.color }}
                          >
                            {sectorMeta.shortLabel}
                          </span>
                          <span>
                            {managedBusiness.proprietorName} ({managedBusiness.proprietorRole})
                          </span>
                          <span>· Lv {managedBusiness.upgradeLevel}/2</span>
                        </div>
                        <h2 className="font-headline text-2xl font-bold text-[#261914] mt-0.5">
                          {managedBusiness.name}
                        </h2>
                        <div className="text-xs font-medium text-[#835418] mt-0.5">
                          Operational Status: {mBrief.moodLabel} · Reliability{' '}
                          {Math.round(mAcc.reliability * 100)}%
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onSwitchToMap(managedBusiness.id)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#DFCEBE] bg-[#FFF1E6] hover:bg-[#F7E5D6] text-xs font-semibold text-[#261914] cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <Compass className="w-3.5 h-3.5 text-[#3A5A78]" />
                      Inspect on Map
                    </button>
                  </div>

                  {/* Manager Live Diagnosis & Strategy Context */}
                  <div className="space-y-2">
                    <blockquote className="p-3.5 rounded-xl bg-[#FFF1E6] border border-[#DFCEBE] text-sm text-[#261914] leading-relaxed italic">
                      {mBrief.openingDiagnosis}
                    </blockquote>
                    <div className="p-3 rounded-xl bg-[#F9EED4]/65 border border-[#B88A2C]/40 text-xs text-[#4D3200]">
                      <strong>Why this matters:</strong> {mBrief.whyThisMatters}
                    </div>
                  </div>

                  {/* Sales, Capacity & P&L Breakdown */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-center text-xs">
                    <div className="p-2.5 rounded-xl bg-[#FFF1E6] border border-[#DFCEBE]">
                      <div className="text-[10px] text-[#615048]">Orders Won / Cap</div>
                      <div className="font-mono text-sm font-bold text-[#261914] tabular-nums">
                        {mAcc.ordersWon} / {mAcc.capacityOrders}
                      </div>
                      <div className="text-[10px] text-[#615048] tabular-nums">
                        of {mAcc.marketDemand} sector pool
                      </div>
                    </div>
                    <div className="p-2.5 rounded-xl bg-[#FFF1E6] border border-[#DFCEBE]">
                      <div className="text-[10px] text-[#615048]">Fulfilled Sales</div>
                      <div className="font-mono text-sm font-bold text-[#261914] tabular-nums">
                        ${mAcc.fulfilledSalesRevenue}
                      </div>
                      <div className="text-[10px] text-[#615048] tabular-nums">
                        {mAcc.ordersFulfilled} ord @ ${mAcc.unitPrice}
                      </div>
                    </div>
                    <div className="p-2.5 rounded-xl bg-[#FFF1E6] border border-[#DFCEBE]">
                      <div className="text-[10px] text-[#615048]">Operating Costs</div>
                      <div className="font-mono text-sm font-bold text-[#615048] tabular-nums">
                        -${mAcc.operatingCost}
                      </div>
                      <div className="text-[10px] text-[#615048] tabular-nums">
                        {mAcc.disruptionPenalty > 0 ? `-$${mAcc.disruptionPenalty} penalty` : 'Intact ops'}
                      </div>
                    </div>
                    <div className="p-2.5 rounded-xl bg-[#D8F3DC]/55 border border-[#2D6A4F]/35">
                      <div className="text-[10px] text-[#0B2E1E]">Net Profit/rd</div>
                      <div
                        className={`font-mono text-sm font-bold tabular-nums ${
                          mAcc.netIncome >= 0 ? 'text-[#2D6A4F]' : 'text-[#BA1A1A]'
                        }`}
                      >
                        {mAcc.netIncome >= 0 ? '+' : '-'}${Math.abs(mAcc.netIncome)}
                      </div>
                      <div className="text-[10px] text-[#0B2E1E] tabular-nums">
                        Resale ${mAcc.resaleTotal}
                      </div>
                    </div>
                  </div>

                  {/* Direct Pricing, Outreach & Posture Controls */}
                  {isOperator && onUpdateCommercialControl && (
                    <div className="p-3.5 rounded-xl bg-[#F7E5D6]/65 border border-[#DFCEBE] space-y-3 text-xs">
                      <div className="flex items-center justify-between font-bold text-[#261914]">
                        <span className="inline-flex items-center gap-1.5">
                          <Megaphone className="w-3.5 h-3.5 text-[#5C0B1D]" />
                          Commercial Desk &amp; Operating Posture (Live Forecast)
                        </span>
                        <span className="font-mono text-[10px] text-[#615048]">$0 · 0 actions</span>
                      </div>

                      <div className="grid grid-cols-3 gap-2">
                        {(
                          [
                            { id: 'value', label: 'Value -15%', sub: 'Undercut rivals (+28% draw)' },
                            { id: 'standard', label: 'Standard', sub: 'Balanced price' },
                            { id: 'premium', label: 'Premium +15%', sub: 'Higher unit margin' },
                          ] as { id: PriceMode; label: string; sub: string }[]
                        ).map((pm) => {
                          const prev = previewCommercialChange(state, managedBusiness.id, {
                            priceMode: pm.id,
                          });
                          const active = mAcc.priceMode === pm.id;
                          return (
                            <button
                              key={pm.id}
                              type="button"
                              onClick={() =>
                                onUpdateCommercialControl(managedBusiness.id, { priceMode: pm.id })
                              }
                              className={`p-2 rounded-lg border text-left cursor-pointer transition-colors ${
                                active
                                  ? 'bg-[#5C0B1D] text-white border-[#5C0B1D]'
                                  : 'bg-white hover:bg-[#F9EED4] text-[#261914] border-[#DFCEBE]'
                              }`}
                            >
                              <div className="font-bold">{pm.label}</div>
                              <div className="text-[10px] opacity-85">{pm.sub}</div>
                              {!active && (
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

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {(() => {
                          const outPrev = previewCommercialChange(state, managedBusiness.id, {
                            outreachActive: !mAcc.outreachActive,
                          });
                          const qNext: ServiceFocus =
                            mAcc.serviceFocus === 'quality_first' ? 'standard' : 'quality_first';
                          const qPrev = previewCommercialChange(state, managedBusiness.id, {
                            serviceFocus: qNext,
                          });
                          return (
                            <>
                              <button
                                type="button"
                                onClick={() =>
                                  onUpdateCommercialControl(managedBusiness.id, {
                                    outreachActive: !mAcc.outreachActive,
                                  })
                                }
                                className={`p-2 rounded-lg border text-left cursor-pointer transition-colors ${
                                  mAcc.outreachActive
                                    ? 'bg-[#2D6A4F] text-white border-[#2D6A4F]'
                                    : 'bg-white hover:bg-[#F9EED4] text-[#261914] border-[#DFCEBE]'
                                }`}
                              >
                                <div className="font-bold">
                                  {mAcc.outreachActive
                                    ? 'Outreach Active (-$35/rd)'
                                    : 'Run Outreach ($35/rd)'}
                                </div>
                                <div className="text-[10px] opacity-85">
                                  Est. {outPrev.netDelta >= 0 ? '+' : '-'}$
                                  {Math.abs(outPrev.netDelta)}/rd · {outPrev.ordersFulfilled}/
                                  {outPrev.capacityOrders} orders
                                </div>
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  onUpdateCommercialControl(managedBusiness.id, {
                                    serviceFocus: qNext,
                                  })
                                }
                                className={`p-2 rounded-lg border text-left cursor-pointer transition-colors ${
                                  mAcc.serviceFocus === 'quality_first'
                                    ? 'bg-[#835418] text-white border-[#835418]'
                                    : 'bg-white hover:bg-[#F9EED4] text-[#261914] border-[#DFCEBE]'
                                }`}
                              >
                                <div className="font-bold">
                                  {mAcc.serviceFocus === 'quality_first'
                                    ? 'Quality-First Active (-$20/rd)'
                                    : 'Quality-First Service ($20/rd)'}
                                </div>
                                <div className="text-[10px] opacity-85">
                                  +4% reliability/rd · Est. {qPrev.netDelta >= 0 ? '+' : '-'}$
                                  {Math.abs(qPrev.netDelta)}/rd
                                </div>
                              </button>
                            </>
                          );
                        })()}
                      </div>

                      {onSetSectorPosture && managedBusiness.sectorPostures.length > 0 && (
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5 pt-1 border-t border-[#DFCEBE]">
                          {managedBusiness.sectorPostures.map((pos) => {
                            const active = managedBusiness.activePostureId === pos.id;
                            const prev = !active
                              ? previewPostureChange(state, managedBusiness.id, pos.id)
                              : null;
                            return (
                              <button
                                key={pos.id}
                                type="button"
                                onClick={() => onSetSectorPosture(managedBusiness.id, pos.id)}
                                className={`p-2 rounded-lg border text-left cursor-pointer ${
                                  active
                                    ? 'bg-[#5C0B1D] text-white border-[#5C0B1D]'
                                    : 'bg-white hover:bg-[#F9EED4] text-[#261914] border-[#DFCEBE]'
                                }`}
                              >
                                <div className="font-bold text-[11px]">{pos.label}</div>
                                <div className="text-[10px] opacity-85 mt-0.5">{pos.summary}</div>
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
                      )}

                      {onUpgrade && mNextUp && (
                        <button
                          type="button"
                          disabled={!mAvail.canUpgrade.allowed}
                          onClick={() => onUpgrade(managedBusiness.id)}
                          className="w-full p-2.5 rounded-xl bg-[#5C0B1D] hover:bg-[#400412] text-white text-left disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer flex flex-wrap items-center justify-between gap-2"
                        >
                          <div>
                            <div className="font-bold flex items-center gap-1.5">
                              <Sparkles className="w-3.5 h-3.5" />
                              Build {mNextUp.name} (${mNextUp.cost} · 1 action)
                            </div>
                            <div className="text-[11px] opacity-90">{mNextUp.marketNote}</div>
                          </div>
                          <span className="font-mono font-bold text-xs tabular-nums">
                            +${mNextUp.netDelta}/rd net
                          </span>
                        </button>
                      )}
                    </div>
                  )}

                  {/* Side-by-Side Market Intel Benchmark */}
                  <div className="p-3.5 rounded-xl bg-white border border-[#DFCEBE] space-y-2 text-xs">
                    <div className="flex items-center justify-between font-bold text-[#261914]">
                      <span className="inline-flex items-center gap-1.5">
                        <TrendingUp className="w-3.5 h-3.5 text-[#5C0B1D]" />
                        Market Intel: Your Holding vs. {sectorMeta.shortLabel} Rivals ({mIntel.sectorRivals.length})
                      </span>
                      <span className="font-mono text-[11px] text-[#615048]">
                        {mComp.marketDemand}-Order Shared Pool
                      </span>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full border-collapse text-[11px]">
                        <thead>
                          <tr className="border-b border-[#DFCEBE] text-[#615048]">
                            <th className="py-1.5 pr-2 text-left font-semibold">Holding</th>
                            <th className="py-1.5 px-2 text-left font-semibold">Current Price Index</th>
                            <th className="py-1.5 px-2 text-left font-semibold">Service Rating</th>
                            <th className="py-1.5 pl-2 text-right font-semibold">Share / Orders</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#DFCEBE]">
                          {[mIntel.selectedEntry, ...mIntel.sectorRivals].map((row) => {
                            const isSelf = row.businessId === managedBusiness.id;
                            return (
                              <tr key={row.businessId} className={isSelf ? 'bg-[#FFF1E6]/80 font-medium' : ''}>
                                <td className="py-1.5 pr-2">
                                  <strong className="text-[#261914]">{row.shortName}</strong>{' '}
                                  <span className="text-[#615048]">
                                    ({isSelf ? 'You' : row.familyName})
                                  </span>
                                </td>
                                <td className="py-1.5 px-2 font-mono text-[#261914] tabular-nums">
                                  {row.priceIndex} (${row.unitPrice}/ord · {row.priceMode})
                                </td>
                                <td className="py-1.5 px-2 font-mono text-[#261914] tabular-nums">
                                  {row.serviceRating}/100 ({row.serviceFocus === 'quality_first' ? 'Quality-First' : 'Standard'}
                                  {row.outreachActive ? ' + Outreach' : ''})
                                </td>
                                <td className="py-1.5 pl-2 text-right font-mono text-[#4A3B34] tabular-nums">
                                  {row.sharePct}% · {row.ordersFulfilled}/{row.capacityOrders}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                    <p className="text-[11px] text-[#615048] pt-1 border-t border-[#DFCEBE]">
                      {mComp.unrelatedNote}
                    </p>
                  </div>

                  {/* Interactive Manager Q&A */}
                  <div className="space-y-2">
                    <h3 className="text-xs font-bold text-[#615048] flex items-center gap-1.5">
                      <MessageSquareText className="w-3.5 h-3.5 text-[#5C0B1D]" />
                      Talk to {mBrief.managerName} (Strategy Briefing · $0 / 0 actions)
                    </h3>
                    {mBrief.questions.map((q) => {
                      const key = `${managedBusiness.id}_${q.id}`;
                      const asked = Boolean(askedManagerQs[key]);
                      return (
                        <div
                          key={q.id}
                          className="rounded-xl border border-[#DFCEBE] bg-[#FFF1E6]/80 p-3 text-xs"
                        >
                          <button
                            type="button"
                            onClick={() =>
                              setAskedManagerQs((prev) => ({ ...prev, [key]: !prev[key] }))
                            }
                            className="w-full text-left flex items-center justify-between gap-2 font-semibold text-[#5C0B1D] cursor-pointer"
                          >
                            <span>“{q.question}”</span>
                            <span className="font-mono text-[11px] text-[#615048] shrink-0">
                              {asked ? 'Hide' : 'Ask ($0)'}
                            </span>
                          </button>
                          {asked && (
                            <div className="mt-2 space-y-1.5 text-[#261914]">
                              <p className="leading-relaxed">{q.answer}</p>
                              <p className="text-[#2D6A4F] font-semibold">{q.actionableTip}</p>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })()
          ) : activeVisitor ? (
            <div className="rounded-2xl border border-[#DFCEBE] bg-[#FFF8F4] p-5 sm:p-6 parchment-shadow space-y-5">
              {/* Visitor Header */}
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-4 border-b border-[#DFCEBE]">
                <div className="flex items-start gap-4">
                  <CharacterPortrait
                    portrait={activeVisitor.portraitKey}
                    size={76}
                    alt={activeVisitor.visitorName}
                  />
                  <div>
                    <div className="text-xs font-medium text-[#615048]">
                      Audience {selectedIndex + 1} of {visitors.length}
                      <span aria-hidden="true"> · </span>
                      <span>{activeVisitor.visitorRole}</span>
                    </div>
                    <h2 className="font-headline text-2xl font-bold text-[#261914] mt-0.5">
                      {activeVisitor.headline}
                    </h2>
                    {activeVisitor.resolved && activeVisitor.resolvedSummary && (
                      <div className="mt-1.5 text-xs font-medium text-[#2D6A4F]">
                        Resolved: {activeVisitor.resolvedSummary}
                      </div>
                    )}
                  </div>
                </div>
                {activeVisitor.businessId && (
                  <button
                    type="button"
                    onClick={() => onSwitchToMap(activeVisitor.businessId)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#DFCEBE] bg-[#FFF1E6] hover:bg-[#F7E5D6] text-xs font-semibold text-[#261914] cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <Compass className="w-3.5 h-3.5 text-[#3A5A78]" />
                    Show on Map
                  </button>
                )}
              </div>

              {/* Visitor Plea */}
              <blockquote className="p-4 rounded-xl bg-[#FFF1E6] border border-[#DFCEBE] text-sm text-[#261914] leading-relaxed italic">
                {activeVisitor.plea}
              </blockquote>

              {/* Confirmed Facts vs Uncertainties */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-3.5 rounded-xl bg-[#D8F3DC]/45 border border-[#2D6A4F]/25 space-y-1.5">
                  <div className="text-xs font-bold text-[#0B2E1E]">
                    Confirmed Facts
                  </div>
                  <ul className="space-y-1.5 text-xs text-[#261914]">
                    {activeVisitor.confirmedFacts.map((f, i) => (
                      <li key={i} className="leading-relaxed">
                        • {f}
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="p-3.5 rounded-xl bg-[#F9EED4]/60 border border-[#9A6700]/30 space-y-1.5">
                  <div className="text-xs font-bold text-[#9A6700]">
                    Unverified &amp; Uncertain
                  </div>
                  <ul className="space-y-1.5 text-xs text-[#261914]">
                    {activeVisitor.uncertainties.map((u, i) => (
                      <li key={i} className="leading-relaxed">
                        • {u}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Free Clarifying Questions */}
              {activeVisitor.questions.length > 0 && (
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-bold text-[#615048] flex items-center gap-1.5">
                      <MessageSquareText className="w-3.5 h-3.5 text-[#5C0B1D]" />
                      Clarifying Questions (Free · $0 / 0 actions)
                    </h3>
                  </div>
                  <div className="space-y-2">
                    {activeVisitor.questions.map((q) => {
                      const asked = activeVisitor.askedQuestionIds.includes(q.id);
                      return (
                        <div
                          key={q.id}
                          className="rounded-xl border border-[#DFCEBE] bg-[#FFF1E6]/80 p-3"
                        >
                          {!asked ? (
                            <button
                              type="button"
                              onClick={() => onAskVisitorQuestion(activeVisitor.id, q.id)}
                              className="w-full text-left flex items-center justify-between gap-2 text-xs font-semibold text-[#5C0B1D] hover:text-[#400412] cursor-pointer"
                            >
                              <span>“{q.label}”</span>
                              <span className="font-mono text-[11px] text-[#615048] shrink-0">
                                Ask ($0)
                              </span>
                            </button>
                          ) : (
                            <div className="space-y-1 text-xs">
                              <div className="font-semibold text-[#615048]">
                                Asked: {q.label}
                              </div>
                              <p className="text-[#261914] leading-relaxed">{q.answer}</p>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Actions */}
              <div className="space-y-2.5 pt-2 border-t border-[#DFCEBE]">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold text-[#261914]">
                    Commitments &amp; Responses
                  </h3>
                  <span className="font-mono text-xs text-[#615048]">
                    {state.actionsRemaining} action{state.actionsRemaining === 1 ? '' : 's'} remaining
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {activeVisitor.actions.map((act) => {
                    const check = isActionDisabled(act);
                    const btnStyle =
                      act.variant === 'primary'
                        ? 'bg-[#5C0B1D] text-white border-[#5C0B1D] hover:bg-[#400412]'
                        : act.variant === 'secondary'
                          ? 'bg-[#F9EED4] text-[#2D1600] border-[#B88A2C] hover:bg-[#EFE0CF]'
                          : 'bg-[#FFF8F4] text-[#261914] border-[#DFCEBE] hover:bg-[#F7E5D6]';

                    return (
                      <button
                        key={act.id}
                        type="button"
                        disabled={check.disabled}
                        onClick={() =>
                          act.kind === 'dismiss_visitor'
                            ? onDismissVisitor(activeVisitor.id)
                            : onExecuteVisitorAction(act)
                        }
                        className={`text-left p-3 rounded-xl border transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed flex flex-col justify-between gap-1.5 ${btnStyle}`}
                      >
                        <div>
                          <div className="text-xs font-bold leading-snug">{act.label}</div>
                          <div className="text-[11px] opacity-85 mt-1 leading-snug">
                            {check.disabled ? check.reason : act.detail}
                          </div>
                        </div>
                        <div className="font-mono text-[10px] opacity-80 pt-1">
                          {act.cashCost > 0 ? `$${act.cashCost}` : '$0 upfront'} · {act.actionCost}{' '}
                          {act.actionCost === 1 ? 'action' : 'actions'}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Optional Collapsed Teaching Help */}
              {thinkAnalysis && (
                <div className="pt-2 border-t border-[#DFCEBE]">
                  <button
                    type="button"
                    onClick={() => setThinkOpen((prev) => !prev)}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#5C0B1D] hover:underline cursor-pointer"
                  >
                    <HelpCircle className="w-3.5 h-3.5" />
                    {thinkOpen ? 'Hide thinking aid' : 'Help me think this through'}
                  </button>

                  {thinkOpen && (
                    <div className="mt-3 p-4 rounded-xl bg-[#F7E5D6]/80 border border-[#DFCEBE] space-y-2.5 text-xs text-[#261914]">
                      <div className="font-bold text-sm">{thinkAnalysis.headline}</div>
                      <div className="text-[#615048] font-medium">{thinkAnalysis.principle}</div>
                      <ul className="space-y-1">
                        {thinkAnalysis.factsAndFigures.map((line, i) => (
                          <li key={i}>• {line}</li>
                        ))}
                      </ul>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                        {thinkAnalysis.alternatives.map((alt) => (
                          <div
                            key={alt.label}
                            className="p-2.5 rounded-lg bg-[#FFF8F4] border border-[#DFCEBE]"
                          >
                            <div className="font-semibold text-[#5C0B1D]">{alt.label}</div>
                            <div className="text-[11px] text-[#615048] mt-0.5">{alt.tradeOff}</div>
                          </div>
                        ))}
                      </div>
                      <div className="text-[11px] font-medium text-[#9A6700]">
                        Watch out: {thinkAnalysis.watchOut}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          ) : null}
        </section>
      </div>
    </div>
  );
}
