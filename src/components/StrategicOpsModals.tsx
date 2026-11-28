import {
  AlertCircle,
  Anchor,
  Award,
  Briefcase,
  CheckCircle2,
  Handshake,
  Landmark,
  PackageCheck,
  ShieldAlert,
  Users,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { getBusinessIds, SECTOR_META } from '../game/data';
import { getOperatorClan, getSectorCapacitySummary } from '../game/economy';
import { CLAN_SPECS } from '../game/scenarios';
import {
  BusinessId,
  ClanId,
  GameState,
  MandateDiscretion,
  ProposalKind,
} from '../game/types';
import { CharacterPortrait, ClanCrest } from './IllustratedArt';

export type StrategicOpsTab = 'contract' | 'diplomacy' | 'personnel' | 'politics';

interface StrategicOpsModalsProps {
  open: boolean;
  initialTab: StrategicOpsTab;
  initialTargetClan?: ClanId;
  initialTargetBusinessId?: BusinessId;
  state: GameState;
  onClose: () => void;
  onAcceptContract: (
    shippingSource: 'owned' | 'agreement' | 'spot_charter',
    storageSource: 'owned' | 'agreement' | 'spot_lease'
  ) => string | null;
  onProposeDiplomacy: (
    targetClan: ClanId,
    kind: 'truce' | 'service_lease' | 'joint_venture' | 'merger',
    options?: { businessId?: BusinessId; sector?: 'shipping' | 'storage' }
  ) => string | null;
  onOpenProposal?: (
    kind: ProposalKind,
    businessId: BusinessId,
    options?: { targetClan?: ClanId; stakePercent?: 25 | 50; sector?: 'shipping' | 'storage' }
  ) => void;
  onHireRecruit: (recruitId: string, assignBusinessId?: BusinessId | null) => string | null;
  onAssignRecruit: (recruitId: string, businessId: BusinessId | null) => void;
  onPromoteRecruit: (recruitId: string) => string | null;
  onManageRecruit: (recruitId: string, action: 'rest' | 'bonus' | 'dismiss') => string | null;
  onUpdateRecruitMandate: (
    recruitId: string,
    mandate: {
      discretion: MandateDiscretion;
      prohibitUnlicensedForce: boolean;
      reportingCadence: 'every_round' | 'exceptions_only';
    }
  ) => void;
  onRequestPermit: (officialId: string) => string | null;
  onCommitStoryline: () => string | null;
  onChallengePolitics: () => string | null;
}

export function StrategicOpsModals({
  open,
  initialTab,
  initialTargetClan,
  initialTargetBusinessId,
  state,
  onClose,
  onAcceptContract,
  onProposeDiplomacy,
  onOpenProposal,
  onHireRecruit,
  onAssignRecruit,
  onPromoteRecruit,
  onManageRecruit,
  onUpdateRecruitMandate,
  onRequestPermit,
  onCommitStoryline,
  onChallengePolitics,
}: StrategicOpsModalsProps) {
  const [tab, setTab] = useState<StrategicOpsTab>(initialTab);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [shipSource, setShipSource] = useState<'owned' | 'agreement' | 'spot_charter'>('spot_charter');
  const [storeSource, setStoreSource] = useState<'owned' | 'agreement' | 'spot_lease'>('owned');
  const [jvBizId, setJvBizId] = useState<Record<string, BusinessId>>({});
  const [mergerBizId, setMergerBizId] = useState<Record<string, BusinessId>>({});

  useEffect(() => {
    if (open) {
      setTab(initialTab);
      setErrorMsg(null);
      if (initialTargetClan && initialTargetBusinessId) {
        setMergerBizId((prev) => ({ ...prev, [initialTargetClan]: initialTargetBusinessId }));
      }
    }
  }, [open, initialTab, initialTargetClan, initialTargetBusinessId]);

  if (!open) return null;

  const businessIds = getBusinessIds(state);
  const playerHoldings = businessIds
    .map((id) => state.businesses[id])
    .filter((b) => getOperatorClan(b, state) === state.playerClan);
  const independentHoldings = businessIds
    .map((id) => state.businesses[id])
    .filter((b) => getOperatorClan(b, state) === 'independent');

  const rawRivals = (state.activeClanOrder ?? [state.playerClan, state.rivalClan]).filter(
    (c) => c !== state.playerClan
  );
  const rivalClans =
    initialTargetClan && rawRivals.includes(initialTargetClan)
      ? [initialTargetClan, ...rawRivals.filter((c) => c !== initialTargetClan)]
      : rawRivals;

  const shipCap = getSectorCapacitySummary(state, state.playerClan, 'shipping');
  const storeCap = getSectorCapacitySummary(state, state.playerClan, 'storage');
  const contract = state.connectedContract;

  const contractUpfront =
    contract &&
    (shipSource === 'spot_charter' ? contract.spotShippingCost : 0) +
      (storeSource === 'spot_lease' ? contract.spotStorageCost : 0);

  const handleActionResult = (err: string | null) => {
    setErrorMsg(err);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#261914]/65 backdrop-blur-xs p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Port Operations, Diplomacy, Personnel & Municipal Politics"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-5xl rounded-2xl border border-[#DFCEBE] bg-[#FFF8F4] parchment-shadow-lg text-[#261914] my-auto overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 bg-[#261914] text-white flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-[11px] font-mono text-[#F9EED4]">
              {state.playerFamilyName} · Treasury ${state.playerCash.toLocaleString()} ·{' '}
              {state.actionsRemaining} Action{state.actionsRemaining === 1 ? '' : 's'} Left
            </div>
            <h2 className="font-headline text-2xl font-bold">
              Operations, Diplomacy, Staff &amp; Municipal Desk
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close operations desk"
            className="p-2 rounded-lg hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="px-6 pt-4 pb-2 border-b border-[#DFCEBE] bg-[#FFF1E6] flex flex-wrap gap-2">
          {(
            [
              { id: 'contract', label: 'Supply-Chain Tender', icon: PackageCheck },
              { id: 'diplomacy', label: `Diplomacy (${rivalClans.length})`, icon: Handshake },
              {
                id: 'personnel',
                label: `Staff & Mandates (${state.recruits.filter((r) => r.status === 'active').length})`,
                icon: Users,
              },
              {
                id: 'politics',
                label: `Politics & Attention (${state.politics.policeAttention}/100)`,
                icon: Landmark,
              },
            ] as { id: StrategicOpsTab; label: string; icon: typeof PackageCheck }[]
          ).map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setTab(item.id);
                  setErrorMsg(null);
                }}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#5C0B1D] text-white shadow-sm'
                    : 'bg-white text-[#615048] hover:text-[#261914] border border-[#DFCEBE]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {item.label}
              </button>
            );
          })}
        </div>

        <div className="p-6 max-h-[75vh] overflow-y-auto space-y-5 text-xs">
          {errorMsg && (
            <div className="p-3 rounded-xl bg-[#FFDAD6] border border-[#BA1A1A]/40 text-[#410002] flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#BA1A1A]" />
              <div>
                <strong>Unable to Execute: </strong>
                {errorMsg}
              </div>
            </div>
          )}

          {/* TAB 1: CONNECTED SUPPLY-CHAIN CONTRACT */}
          {tab === 'contract' && (
            <div className="space-y-4">
              {contract ? (
                <div className="rounded-2xl border border-[#DFCEBE] bg-white p-5 space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-[#DFCEBE]">
                    <div>
                      <div className="text-[11px] font-bold text-[#5C0B1D] uppercase tracking-wide">
                        Connected Multi-Sector Export Tender · {contract.clientName}
                      </div>
                      <h3 className="font-headline text-xl font-bold text-[#261914] mt-0.5">
                        {contract.title}
                      </h3>
                      <p className="text-[#4A3B34] mt-1">{contract.spoilageRiskNote}</p>
                    </div>
                    <span
                      className={`font-mono text-xs font-bold px-3 py-1 rounded-lg border ${
                        contract.status === 'offered'
                          ? 'bg-[#F9EED4] text-[#835418] border-[#B88A2C]'
                          : contract.status === 'active' || contract.status === 'completed'
                            ? 'bg-[#D8F3DC] text-[#0B2E1E] border-[#2D6A4F]/40'
                            : 'bg-[#FFDAD6] text-[#BA1A1A] border-[#BA1A1A]/40'
                      }`}
                    >
                      {contract.status.replace('_', ' ').toUpperCase()}
                    </span>
                  </div>

                  {/* Requirement vs Current Family Capacity */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="p-3 rounded-xl bg-[#FFF1E6] border border-[#DFCEBE]">
                      <div className="text-[#615048]">Required Shipping</div>
                      <div className="font-mono text-base font-bold text-[#261914] mt-0.5">
                        {contract.requiredShippingUnits} units
                      </div>
                      <div className="text-[11px] text-[#4A3B34] mt-1">
                        Owned: {shipCap.ownedUnits} · Leased: {shipCap.leasedUnits}
                      </div>
                    </div>
                    <div className="p-3 rounded-xl bg-[#FFF1E6] border border-[#DFCEBE]">
                      <div className="text-[#615048]">Required Cold Storage</div>
                      <div className="font-mono text-base font-bold text-[#261914] mt-0.5">
                        {contract.requiredStorageUnits} units
                      </div>
                      <div className="text-[11px] text-[#4A3B34] mt-1">
                        Owned: {storeCap.ownedUnits} · Leased: {storeCap.leasedUnits}
                      </div>
                    </div>
                    <div className="p-3 rounded-xl bg-[#D8F3DC]/45 border border-[#2D6A4F]/30">
                      <div className="text-[#0B2E1E]">Gross Settlement Reward</div>
                      <div className="font-mono text-base font-bold text-[#2D6A4F] mt-0.5">
                        +${contract.grossReward} ({contract.deliveryRounds} rds)
                      </div>
                      <div className="text-[11px] text-[#4A3B34] mt-1">
                        Deadline to bid: Round {contract.deadlineRound}
                      </div>
                    </div>
                  </div>

                  {contract.status === 'offered' && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                      {/* Choose Shipping Source */}
                      <div className="p-3.5 rounded-xl bg-[#FFF1E6] border border-[#DFCEBE] space-y-2">
                        <div className="font-bold text-[#261914]">1. Select Shipping Source</div>
                        {(
                          [
                            {
                              id: 'owned',
                              label: `Owned Shipping (${shipCap.ownedUnits}/2 ready)`,
                              cost: '$0',
                              ok: shipCap.ownedUnits >= contract.requiredShippingUnits,
                            },
                            {
                              id: 'agreement',
                              label: `Commercial Lease (${shipCap.leasedUnits}/2 ready)`,
                              cost: 'From Diplomacy',
                              ok: shipCap.leasedUnits >= contract.requiredShippingUnits,
                            },
                            {
                              id: 'spot_charter',
                              label: 'Spot Coastal Charter',
                              cost: `$${contract.spotShippingCost} upfront`,
                              ok: true,
                            },
                          ] as const
                        ).map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => setShipSource(opt.id)}
                            className={`w-full text-left p-2.5 rounded-lg border flex items-center justify-between cursor-pointer ${
                              shipSource === opt.id
                                ? 'bg-[#5C0B1D] text-white border-[#5C0B1D]'
                                : 'bg-white text-[#261914] border-[#DFCEBE]'
                            } ${!opt.ok ? 'opacity-60' : ''}`}
                          >
                            <span>{opt.label}</span>
                            <span className="font-mono font-bold">{opt.cost}</span>
                          </button>
                        ))}
                      </div>

                      {/* Choose Storage Source */}
                      <div className="p-3.5 rounded-xl bg-[#FFF1E6] border border-[#DFCEBE] space-y-2">
                        <div className="font-bold text-[#261914]">2. Select Cold Storage Source</div>
                        {(
                          [
                            {
                              id: 'owned',
                              label: `Owned Cold Vaults (${storeCap.ownedUnits}/2 ready)`,
                              cost: '$0',
                              ok: storeCap.ownedUnits >= contract.requiredStorageUnits,
                            },
                            {
                              id: 'agreement',
                              label: `Commercial Lease (${storeCap.leasedUnits}/2 ready)`,
                              cost: 'From Diplomacy',
                              ok: storeCap.leasedUnits >= contract.requiredStorageUnits,
                            },
                            {
                              id: 'spot_lease',
                              label: 'Spot Reefer Lease',
                              cost: `$${contract.spotStorageCost} upfront`,
                              ok: true,
                            },
                          ] as const
                        ).map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => setStoreSource(opt.id)}
                            className={`w-full text-left p-2.5 rounded-lg border flex items-center justify-between cursor-pointer ${
                              storeSource === opt.id
                                ? 'bg-[#5C0B1D] text-white border-[#5C0B1D]'
                                : 'bg-white text-[#261914] border-[#DFCEBE]'
                            } ${!opt.ok ? 'opacity-60' : ''}`}
                          >
                            <span>{opt.label}</span>
                            <span className="font-mono font-bold">{opt.cost}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {contract.status === 'offered' && (
                    <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#DFCEBE]">
                      <div>
                        <span className="font-semibold text-[#261914]">
                          Upfront Spot Fee: ${(contractUpfront ?? 0).toLocaleString()}
                        </span>
                        <span className="text-[#615048] ml-2">
                          · Projected Contract Gain: +${(contract.grossReward - (contractUpfront ?? 0)).toLocaleString()}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleActionResult(onAcceptContract(shipSource, storeSource))}
                        className="px-5 py-2.5 rounded-xl bg-[#5C0B1D] hover:bg-[#400412] text-white font-bold cursor-pointer"
                      >
                        Commit Export Contract (1 action)
                      </button>
                    </div>
                  )}

                  {contract.status === 'active' && (
                    <div className="p-3 rounded-xl bg-[#D8F3DC]/50 border border-[#2D6A4F]/35 text-[#0B2E1E] font-medium">
                      Active under {CLAN_SPECS[contract.awardedClan ?? state.playerClan].familyName}:{' '}
                      {contract.roundsRemaining} round(s) remaining until +${contract.grossReward} harvest
                      payout. Keep assigned holdings undisrupted!
                    </div>
                  )}
                </div>
              ) : (
                <div className="p-4 rounded-xl bg-white border border-[#DFCEBE] text-[#615048]">
                  No supply-chain export tender active in this scenario.
                </div>
              )}

              {/* Active Commercial Agreements */}
              {state.agreements.length > 0 && (
                <div className="rounded-2xl border border-[#DFCEBE] bg-white p-4 space-y-2">
                  <div className="font-bold text-[#261914]">Active Commercial Agreements &amp; Pacts</div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                    {state.agreements.map((ag) => (
                      <div key={ag.id} className="p-3 rounded-xl bg-[#FFF1E6] border border-[#DFCEBE]">
                        <div className="flex justify-between font-bold text-[#261914]">
                          <span>{ag.title}</span>
                          <span className="font-mono text-[11px] text-[#5C0B1D]">
                            {ag.status.toUpperCase()} · {ag.roundsRemaining} rds
                          </span>
                        </div>
                        <p className="text-[#4A3B34] mt-1">{ag.description}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 2: DIPLOMACY, SERVICE LEASES, JOINT VENTURES & MERGERS */}
          {tab === 'diplomacy' && (
            <div className="space-y-4">
              <div className="p-3.5 rounded-xl bg-[#F7E5D6]/75 border border-[#DFCEBE] text-[#4A3B34]">
                Negotiate truces ($0 actions), sign 3-round Shipping or Cold Storage leases ($60 +
                $65/rd), co-fund 50/50 Joint Ventures on independent holdings, or propose friendly
                75/25 Mergers when standing reaches +15.
              </div>

              <div className="grid grid-cols-1 gap-4">
                {rivalClans.map((clanId) => {
                  const spec = CLAN_SPECS[clanId];
                  const rel = state.diplomacy[clanId];
                  const clanHoldings = businessIds
                    .map((id) => state.businesses[id])
                    .filter((b) => getOperatorClan(b, state) === clanId);
                  const selectedJv = jvBizId[clanId] || independentHoldings[0]?.id || '';
                  const selectedMerge =
                    (initialTargetClan === clanId &&
                      initialTargetBusinessId &&
                      clanHoldings.some((h) => h.id === initialTargetBusinessId)
                      ? initialTargetBusinessId
                      : undefined) ||
                    mergerBizId[clanId] ||
                    clanHoldings[0]?.id ||
                    '';
                  const isFocused = initialTargetClan === clanId;
                  const mergerBlockedReason =
                    clanHoldings.length <= 1
                      ? 'Refuses merger of their final operating holding.'
                      : (rel?.standing ?? 0) < 5
                        ? `Requires +5 standing (now ${rel?.standing ?? 0}).`
                        : '';
                  const truceActive = (rel?.truceRoundsRemaining ?? 0) > 0;
                  const activeShipLease = (state.agreements ?? []).some(
                    (ag) =>
                      ag.status === 'active' &&
                      ag.kind === 'service_lease' &&
                      ag.payerClan === state.playerClan &&
                      ag.receiverClan === clanId &&
                      ag.providesCapacitySector === 'shipping'
                  );
                  const activeStoreLease = (state.agreements ?? []).some(
                    (ag) =>
                      ag.status === 'active' &&
                      ag.kind === 'service_lease' &&
                      ag.payerClan === state.playerClan &&
                      ag.receiverClan === clanId &&
                      ag.providesCapacitySector === 'storage'
                  );

                  return (
                    <div
                      key={clanId}
                      className={`rounded-2xl bg-white p-4 space-y-3 ${
                        isFocused
                          ? 'border-2 border-[#B88A2C] shadow-sm'
                          : 'border border-[#DFCEBE]'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-3 pb-2.5 border-b border-[#DFCEBE]">
                        <div className="flex items-center gap-3">
                          <ClanCrest clan={clanId} size={34} />
                          <div>
                            <div className="font-headline text-lg font-bold text-[#261914]">
                              {spec.familyName} · {spec.headName}
                            </div>
                            <div className="text-[11px] text-[#615048]">
                              {rel?.envoyNote} · Holdings: {clanHoldings.length} · Treasury: $
                              {(state.families[clanId]?.cash ?? 0).toLocaleString()}
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 font-mono text-xs">
                          <span
                            className={`px-2.5 py-1 rounded-lg border font-bold ${
                              (rel?.standing ?? 0) >= 15
                                ? 'bg-[#D8F3DC] text-[#0B2E1E] border-[#2D6A4F]/40'
                                : (rel?.standing ?? 0) < 0
                                  ? 'bg-[#FFDAD6] text-[#BA1A1A] border-[#BA1A1A]/40'
                                  : 'bg-[#FFF1E6] text-[#261914] border-[#DFCEBE]'
                            }`}
                          >
                            Standing: {(rel?.standing ?? 0) >= 0 ? '+' : ''}
                            {rel?.standing ?? 0}
                          </span>
                          {truceActive && (
                            <span className="px-2.5 py-1 rounded-lg bg-[#F9EED4] border border-[#B88A2C] text-[#835418] font-bold">
                              Truce {rel.truceRoundsRemaining} rds
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Quick Diplomatic Pacts (0 actions) + Negotiate Desk */}
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          disabled={truceActive}
                          onClick={() => handleActionResult(onProposeDiplomacy(clanId, 'truce'))}
                          className="px-3 py-2 rounded-xl bg-[#FFF1E6] hover:bg-[#F9EED4] border border-[#B88A2C] font-semibold disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
                        >
                          {truceActive
                            ? `Truce Active (${rel.truceRoundsRemaining}r)`
                            : `Sign 3-Rd Truce ($${(rel?.standing ?? 0) >= 20 ? 60 : 120} · 0 actions)`}
                        </button>
                        <button
                          type="button"
                          disabled={activeShipLease}
                          onClick={() =>
                            handleActionResult(
                              onProposeDiplomacy(clanId, 'service_lease', { sector: 'shipping' })
                            )
                          }
                          className="px-3 py-2 rounded-xl bg-[#E5EFF6] hover:bg-[#D5E6F2] border border-[#1F4B6E]/35 text-[#1F4B6E] font-semibold disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
                        >
                          {activeShipLease
                            ? 'Shipping Lease Active'
                            : 'Lease +2 Shipping ($60 + $65/rd × 3 · 0 actions)'}
                        </button>
                        <button
                          type="button"
                          disabled={activeStoreLease}
                          onClick={() =>
                            handleActionResult(
                              onProposeDiplomacy(clanId, 'service_lease', { sector: 'storage' })
                            )
                          }
                          className="px-3 py-2 rounded-xl bg-[#E5F2F4] hover:bg-[#D3EAEF] border border-[#2B5E68]/35 text-[#2B5E68] font-semibold disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
                        >
                          {activeStoreLease
                            ? 'Storage Lease Active'
                            : 'Lease +2 Cold Storage ($60 + $65/rd × 3 · 0 actions)'}
                        </button>
                      </div>

                      {/* Equity Joint Venture & Consolidation Merger (1 action) */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                        <div className="p-3 rounded-xl bg-[#FFF1E6] border border-[#DFCEBE] space-y-2">
                          <div className="font-bold text-[#261914]">
                            50/50 Joint Venture (Independent Holding)
                          </div>
                          {independentHoldings.length > 0 ? (
                            <div className="flex flex-wrap gap-2">
                              <select
                                value={selectedJv}
                                onChange={(e) =>
                                  setJvBizId((prev) => ({ ...prev, [clanId]: e.target.value }))
                                }
                                className="flex-1 min-w-[140px] px-2.5 py-1.5 rounded-lg border border-[#DFCEBE] bg-white text-xs"
                              >
                                {independentHoldings.map((b) => (
                                  <option key={b.id} value={b.id}>
                                    {b.shortName} (~${Math.round(b.purchasePrice * 0.52)} your half)
                                  </option>
                                ))}
                              </select>
                              <button
                                type="button"
                                onClick={() =>
                                  handleActionResult(
                                    onProposeDiplomacy(clanId, 'joint_venture', {
                                      businessId: selectedJv,
                                    })
                                  )
                                }
                                className="px-3 py-1.5 rounded-lg bg-[#5C0B1D] text-white font-semibold whitespace-nowrap cursor-pointer"
                              >
                                Co-Buy (1 act)
                              </button>
                              {onOpenProposal && selectedJv && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    onClose();
                                    onOpenProposal('rival_jv', selectedJv, { targetClan: clanId });
                                  }}
                                  className="px-2.5 py-1.5 rounded-lg border border-[#B88A2C] bg-white font-semibold cursor-pointer"
                                >
                                  Negotiate
                                </button>
                              )}
                            </div>
                          ) : (
                            <div className="text-[#615048]">No independent holdings remaining.</div>
                          )}
                        </div>

                        <div className="p-3 rounded-xl bg-[#FFF1E6] border border-[#DFCEBE] space-y-2">
                          <div className="font-bold text-[#261914]">
                            Consolidation Merger (Needs +5 Standing &amp; 2+ Holdings)
                          </div>
                          {clanHoldings.length > 0 ? (
                            <div className="space-y-1.5">
                              <div className="flex flex-wrap gap-2">
                                <select
                                  value={selectedMerge}
                                  onChange={(e) =>
                                    setMergerBizId((prev) => ({ ...prev, [clanId]: e.target.value }))
                                  }
                                  className="flex-1 min-w-[140px] px-2.5 py-1.5 rounded-lg border border-[#DFCEBE] bg-white text-xs"
                                >
                                  {clanHoldings.map((b) => (
                                    <option key={b.id} value={b.id}>
                                      {b.shortName} (75% takeover + $30/rd × 3)
                                    </option>
                                  ))}
                                </select>
                                <button
                                  type="button"
                                  disabled={Boolean(mergerBlockedReason)}
                                  onClick={() =>
                                    handleActionResult(
                                      onProposeDiplomacy(clanId, 'merger', {
                                        businessId: selectedMerge,
                                      })
                                    )
                                  }
                                  className="px-3 py-1.5 rounded-lg bg-[#2D6A4F] text-white font-semibold whitespace-nowrap disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
                                >
                                  Merge (1 act)
                                </button>
                                {onOpenProposal && selectedMerge && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      onClose();
                                      onOpenProposal('rival_merger', selectedMerge, {
                                        targetClan: clanId,
                                      });
                                    }}
                                    className="px-2.5 py-1.5 rounded-lg border border-[#B88A2C] bg-white font-semibold cursor-pointer"
                                  >
                                    Negotiate
                                  </button>
                                )}
                              </div>
                              {mergerBlockedReason && (
                                <div className="text-[11px] text-[#9A6700]">{mergerBlockedReason}</div>
                              )}
                            </div>
                          ) : (
                            <div className="text-[#615048]">{spec.familyName} operates 0 holdings.</div>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 3: PERSONNEL RECRUITMENT & MANDATES */}
          {tab === 'personnel' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {state.recruits.map((rec) => {
                const secMeta = SECTOR_META[rec.specialtySector];
                const isHired = rec.status === 'active' || rec.status === 'resting';
                return (
                  <div
                    key={rec.id}
                    className="rounded-2xl border border-[#DFCEBE] bg-white p-4 space-y-3 flex flex-col justify-between"
                  >
                    <div className="space-y-2.5">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-start gap-3">
                          <CharacterPortrait
                            portrait={rec.portraitKey}
                            size={50}
                            alt={rec.name}
                          />
                          <div>
                            <div className="font-headline text-base font-bold text-[#261914]">
                              {rec.name}{' '}
                              {isHired && (
                                <span className="font-mono text-xs text-[#5C0B1D]">
                                  (Lv {rec.level})
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] text-[#615048]">
                              {rec.role} ·{' '}
                              <span style={{ color: secMeta.color }} className="font-semibold">
                                {secMeta.shortLabel}
                              </span>
                            </div>
                          </div>
                        </div>
                        <span className="font-mono text-[11px] font-bold px-2 py-0.5 rounded bg-[#FFF1E6] border border-[#DFCEBE]">
                          {rec.status.toUpperCase()}
                        </span>
                      </div>

                      <div className="p-2.5 rounded-xl bg-[#D8F3DC]/40 border border-[#2D6A4F]/25 text-[#0B2E1E]">
                        <strong>Benefit:</strong> {rec.strengthSummary} (Fee ${rec.hireCost} · Wage $
                        {rec.wagePerRound}/rd)
                      </div>
                      <div className="p-2.5 rounded-xl bg-[#F9EED4]/65 border border-[#B88A2C]/40 text-[#2D1600]">
                        <strong>Disclosed Risk:</strong> {rec.riskDescription}
                      </div>

                      {isHired && (
                        <div className="space-y-2 pt-1">
                          <div className="flex items-center justify-between font-mono text-[11px]">
                            <span>Loyalty: {rec.loyalty}/100</span>
                            <span>Fatigue: {rec.fatigue}/100</span>
                          </div>

                          <label className="block space-y-1">
                            <span className="font-semibold text-[#615048]">Assigned Holding</span>
                            <select
                              value={rec.assignedBusinessId ?? ''}
                              onChange={(e) =>
                                onAssignRecruit(rec.id, e.target.value ? e.target.value : null)
                              }
                              className="w-full px-2.5 py-1.5 rounded-lg border border-[#DFCEBE] bg-[#FFF8F4]"
                            >
                              <option value="">Unassigned (Standby)</option>
                              {playerHoldings.map((h) => (
                                <option key={h.id} value={h.id}>
                                  {h.shortName} ({SECTOR_META[h.sector].shortLabel})
                                </option>
                              ))}
                            </select>
                          </label>

                          <div className="grid grid-cols-2 gap-2 pt-1">
                            <label className="space-y-1">
                              <span className="font-semibold text-[#615048]">Written Mandate</span>
                              <select
                                value={rec.mandate.discretion}
                                onChange={(e) =>
                                  onUpdateRecruitMandate(rec.id, {
                                    ...rec.mandate,
                                    discretion: e.target.value as MandateDiscretion,
                                  })
                                }
                                className="w-full px-2 py-1 rounded-lg border border-[#DFCEBE] bg-[#FFF8F4]"
                              >
                                <option value="strict_charter">Strict Charter</option>
                                <option value="balanced">Balanced</option>
                                <option value="aggressive_margin">Aggressive Margin</option>
                              </select>
                            </label>
                            <label className="flex items-center gap-1.5 pt-4 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={rec.mandate.prohibitUnlicensedForce}
                                onChange={(e) =>
                                  onUpdateRecruitMandate(rec.id, {
                                    ...rec.mandate,
                                    prohibitUnlicensedForce: e.target.checked,
                                  })
                                }
                                className="accent-[#5C0B1D]"
                              />
                              <span className="text-[11px] font-medium">No Unlicensed Force</span>
                            </label>
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="pt-2 border-t border-[#DFCEBE] flex flex-wrap gap-1.5">
                      {rec.status === 'candidate' && (
                        <button
                          type="button"
                          onClick={() => handleActionResult(onHireRecruit(rec.id))}
                          className="w-full py-2 rounded-xl bg-[#5C0B1D] hover:bg-[#400412] text-white font-bold cursor-pointer"
                        >
                          Hire {rec.name} (${rec.hireCost} fee · ${rec.wagePerRound}/rd · 0 actions)
                        </button>
                      )}
                      {isHired && (
                        <>
                          {rec.level < 2 && rec.status === 'active' && (
                            <button
                              type="button"
                              onClick={() => handleActionResult(onPromoteRecruit(rec.id))}
                              className="px-2.5 py-1.5 rounded-lg bg-[#2D6A4F] text-white font-semibold cursor-pointer"
                            >
                              Promote Lv 2 ($130)
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleActionResult(onManageRecruit(rec.id, 'rest'))}
                            className="px-2.5 py-1.5 rounded-lg bg-[#FFF1E6] border border-[#DFCEBE] font-semibold cursor-pointer"
                          >
                            Rest (-35 Fatigue)
                          </button>
                          <button
                            type="button"
                            onClick={() => handleActionResult(onManageRecruit(rec.id, 'bonus'))}
                            className="px-2.5 py-1.5 rounded-lg bg-[#F9EED4] border border-[#B88A2C] font-semibold cursor-pointer"
                          >
                            Bonus ($70 · +16 Loyalty)
                          </button>
                          <button
                            type="button"
                            onClick={() => handleActionResult(onManageRecruit(rec.id, 'dismiss'))}
                            className="px-2.5 py-1.5 rounded-lg bg-[#FFDAD6] text-[#BA1A1A] font-semibold cursor-pointer"
                          >
                            Release
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* TAB 4: MUNICIPAL POLITICS, OFFICIALS & POLICE ATTENTION */}
          {tab === 'politics' && (
            <div className="space-y-4">
              {/* Police Attention Meter */}
              <div className="rounded-2xl border border-[#DFCEBE] bg-white p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="font-headline text-lg font-bold text-[#261914] flex items-center gap-2">
                      <ShieldAlert className="w-5 h-5 text-[#BA1A1A]" />
                      Port &amp; Police Attention: {state.politics.policeAttention} / 100
                    </div>
                    <p className="text-[#4A3B34] mt-0.5">{state.politics.lastCauseNote}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleActionResult(onChallengePolitics())}
                    className="px-4 py-2 rounded-xl bg-[#5C0B1D] hover:bg-[#400412] text-white font-bold cursor-pointer"
                  >
                    File Compliance Petition ($125 · -18 Attention)
                  </button>
                </div>

                <div className="w-full h-3 rounded-full bg-[#EFE0CF] overflow-hidden relative">
                  <div
                    className={`h-full transition-all ${
                      state.politics.policeAttention >= 75
                        ? 'bg-[#BA1A1A]'
                        : state.politics.policeAttention >= 50
                          ? 'bg-[#C77D1A]'
                          : 'bg-[#2D6A4F]'
                    }`}
                    style={{ width: `${Math.min(100, state.politics.policeAttention)}%` }}
                  />
                </div>
                <div className="flex justify-between text-[11px] font-mono text-[#615048]">
                  <span>0 (Clear)</span>
                  <span className={state.politics.policeAttention >= 50 ? 'text-[#C77D1A] font-bold' : ''}>
                    50+: +$35/rd Surcharge per Holding
                  </span>
                  <span className={state.politics.policeAttention >= 75 ? 'text-[#BA1A1A] font-bold' : ''}>
                    75+: Municipal Hearing Fine ($140)
                  </span>
                </div>
              </div>

              {/* Official Permits */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {state.politics.officials.map((off) => (
                  <div
                    key={off.id}
                    className="rounded-2xl border border-[#DFCEBE] bg-white p-4 flex flex-col justify-between space-y-3"
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-[#5C0B1D]">{off.department}</span>
                        <span className="font-mono text-[11px] text-[#615048]">
                          Standing {off.standing >= 0 ? '+' : ''}
                          {off.standing}
                        </span>
                      </div>
                      <div className="font-headline text-base font-bold text-[#261914]">
                        {off.name}
                      </div>
                      <div className="text-[11px] text-[#615048]">{off.role}</div>
                      <p className="text-[#4A3B34] leading-snug pt-1">{off.stanceNote}</p>
                    </div>
                    {off.activePermitRounds > 0 ? (
                      <div className="px-3 py-2 rounded-xl bg-[#D8F3DC] text-[#0B2E1E] font-mono font-bold text-center">
                        <CheckCircle2 className="w-3.5 h-3.5 inline mr-1" />
                        Permit Active ({off.activePermitRounds} rds left)
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleActionResult(onRequestPermit(off.id))}
                        className="w-full py-2 rounded-xl bg-[#FFF1E6] hover:bg-[#F9EED4] border border-[#B88A2C] font-bold text-[#261914] cursor-pointer"
                      >
                        License 4-Rd Permit (${off.permitFee} · 0 actions)
                      </button>
                    )}
                  </div>
                ))}
              </div>

              {/* Official Storyline Accord */}
              <div className="rounded-2xl border-2 border-[#B88A2C] bg-[#F9EED4]/55 p-4 flex flex-wrap items-center justify-between gap-4">
                <div className="space-y-1 max-w-2xl">
                  <div className="font-bold text-[#5C0B1D] flex items-center gap-1.5">
                    <Award className="w-4 h-4" />
                    {state.politics.storyline.title} ({state.politics.storyline.officialName})
                  </div>
                  <p className="text-[#261914]">{state.politics.storyline.summary}</p>
                  <div className="font-mono text-[11px] text-[#615048]">
                    Your Holdings: {playerHoldings.length}/{state.politics.storyline.targetOwnedHoldings}{' '}
                    · Police Attention: {state.politics.policeAttention}/45 max · Due Rd{' '}
                    {state.politics.storyline.deadlineRound}
                  </div>
                </div>
                {state.politics.storyline.stage === 'offered' ? (
                  <button
                    type="button"
                    onClick={() => handleActionResult(onCommitStoryline())}
                    className="px-4 py-2.5 rounded-xl bg-[#2D6A4F] hover:bg-[#1E4A36] text-white font-bold cursor-pointer"
                  >
                    Commit to Accord (0 actions)
                  </button>
                ) : (
                  <span className="font-mono text-xs font-bold px-3 py-1.5 rounded-lg bg-white border border-[#DFCEBE]">
                    {state.politics.storyline.stage.replace('_', ' ').toUpperCase()}
                  </span>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
