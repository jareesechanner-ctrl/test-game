import {
  ArrowLeft,
  Box,
  Maximize2,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import harbourMapImg from '../assets/images/harbour_metropolis_map_1795867769273.jpg';
import { getBusinessIds, getDistrictIds, SECTOR_META } from '../game/data';
import {
  getBusinessAccounting,
  getDistrictControlClan,
  getOperatorClan,
  getOwnershipShare,
  getSectorMarketBreakdown,
} from '../game/economy';
import { CLAN_SPECS, MAP_CONFIGS } from '../game/scenarios';
import {
  BusinessCommercialState,
  BusinessId,
  BusinessSector,
  ClanId,
  DistrictId,
  GameState,
  ProposalKind,
} from '../game/types';
import { BusinessInspectorPanel } from './BusinessInspectorPanel';

interface TerritoryMapViewProps {
  state: GameState;
  onSelectBusiness: (id: BusinessId) => void;
  onBackToHq: () => void;
  onSwitchTo3D: () => void;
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

type MapFilter = 'all' | 'player' | 'independent' | 'competitors' | 'issues';

const THEME_PALETTE: Record<'tannery' | 'stoneworks' | 'waterfront', { stroke: string; text: string }> = {
  waterfront: { stroke: '#3A5A78', text: '#3A5A78' },
  stoneworks: { stroke: '#3F6A4E', text: '#3F6A4E' },
  tannery: { stroke: '#B85435', text: '#B85435' },
};

const HQ_ANCHORS: Record<ClanId, { leftPct: number; topPct: number }> = {
  bellini: { leftPct: 41, topPct: 52 },
  valenti: { leftPct: 86, topPct: 72 },
  ferraro: { leftPct: 86, topPct: 18 },
  moretti: { leftPct: 13, topPct: 14 },
};

export function TerritoryMapView({
  state,
  onSelectBusiness,
  onBackToHq,
  onSwitchTo3D,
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
}: TerritoryMapViewProps) {
  const [filter, setFilter] = useState<MapFilter>('all');
  const [zoom, setZoom] = useState<number>(1);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const [dragOrigin, setDragOrigin] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [imgFailed, setImgFailed] = useState(false);

  const isFourFamily = state.matchMode === 'four_family';
  const baseW = isFourFamily ? 1060 : 760;
  const baseH = isFourFamily ? 640 : 520;
  const mapBiome = MAP_CONFIGS[state.mapId];

  const businessIds = useMemo(() => getBusinessIds(state), [state]);
  const districtIds = useMemo(() => getDistrictIds(state), [state]);
  const activeClans = state.activeClanOrder ?? [state.playerClan, state.rivalClan];

  const matchesFilter = (id: BusinessId): boolean => {
    const b = state.businesses[id];
    const clan = getOperatorClan(b, state);
    if (filter === 'player') {
      return clan === state.playerClan || getOwnershipShare(b, state.playerClan, state) > 0;
    }
    if (filter === 'independent') return clan === 'independent';
    if (filter === 'competitors') return clan !== 'independent' && clan !== state.playerClan;
    if (filter === 'issues') return Boolean(b.disruption);
    return true;
  };

  return (
    <div className="max-w-[1400px] mx-auto px-4 py-5 space-y-4">
      {/* Top Map Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-xs text-[#615048]">
            <span>2D Illustrated Harbour &amp; Sector Map</span>
            <span aria-hidden="true">·</span>
            <span>
              {districtIds.length} Districts · {businessIds.length} Holdings · 6 Sectors
            </span>
          </div>
          <h1 className="font-headline text-2xl font-bold text-[#261914]">
            {mapBiome.name} — Territory &amp; Supply Corridors
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onSwitchTo3D}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#DFCEBE] bg-[#FFF8F4] hover:bg-[#F7E5D6] text-xs font-semibold text-[#261914] cursor-pointer"
          >
            <Box className="w-4 h-4 text-[#5C0B1D]" />
            Open 3D Port View
          </button>
          <button
            type="button"
            onClick={onBackToHq}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[#DFCEBE] bg-[#FFF8F4] hover:bg-[#F7E5D6] text-xs font-semibold text-[#261914] cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4 text-[#5C0B1D]" />
            Return to Headquarters
          </button>
        </div>
      </div>

      {/* Main Split: 2.5D Harbour Map Canvas (7 cols) + Semantic Inspector (5 cols) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        <div className="xl:col-span-7 rounded-2xl border border-[#DFCEBE] bg-[#FFF8F4] p-3 sm:p-4 parchment-shadow space-y-3">
          {/* Filter + Clan Legend + Zoom Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex flex-wrap gap-1">
              {(
                [
                  { id: 'all', label: `All (${businessIds.length})` },
                  { id: 'player', label: 'Yours / Equity' },
                  { id: 'independent', label: 'Independent' },
                  { id: 'competitors', label: 'Competitors' },
                  { id: 'issues', label: 'Disruptions' },
                ] as { id: MapFilter; label: string }[]
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setFilter(f.id)}
                  className={`px-2.5 py-1 rounded-lg font-semibold cursor-pointer transition-colors ${
                    filter === f.id
                      ? 'bg-[#5C0B1D] text-white'
                      : 'bg-[#FFF1E6] text-[#615048] hover:text-[#261914] border border-[#DFCEBE]'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                aria-label="Zoom out map"
                onClick={() => setZoom((z) => Math.max(1, Number((z - 0.2).toFixed(2))))}
                className="p-1.5 rounded-lg border border-[#DFCEBE] bg-[#FFF1E6] hover:bg-[#EFE0CF] cursor-pointer"
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </button>
              <span className="font-mono text-[11px] px-1.5 text-[#615048] tabular-nums">
                {Math.round(zoom * 100)}%
              </span>
              <button
                type="button"
                aria-label="Zoom in map"
                onClick={() => setZoom((z) => Math.min(2.0, Number((z + 0.2).toFixed(2))))}
                className="p-1.5 rounded-lg border border-[#DFCEBE] bg-[#FFF1E6] hover:bg-[#EFE0CF] cursor-pointer"
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                aria-label="Reset pan and zoom"
                onClick={() => {
                  setZoom(1);
                  setPan({ x: 0, y: 0 });
                }}
                className="p-1.5 rounded-lg border border-[#DFCEBE] bg-[#FFF1E6] hover:bg-[#EFE0CF] cursor-pointer"
              >
                <Maximize2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* 2.5D Illustrated Metropolis Backdrop + Interactive DOM Building Pins */}
          <div
            className={`relative rounded-xl overflow-hidden border border-[#DFCEBE] bg-[#E8D7C8] aspect-video select-none ${
              dragging ? 'cursor-grabbing' : 'cursor-grab'
            }`}
            onPointerDown={(e) => {
              if ((e.target as Element).closest('button')) return;
              setDragging(true);
              setDragOrigin({ x: e.clientX, y: e.clientY });
            }}
            onPointerMove={(e) => {
              if (!dragging) return;
              const dx = e.clientX - dragOrigin.x;
              const dy = e.clientY - dragOrigin.y;
              setDragOrigin({ x: e.clientX, y: e.clientY });
              setPan((prev) => ({
                x: Math.max(-240, Math.min(240, prev.x + dx)),
                y: Math.max(-160, Math.min(160, prev.y + dy)),
              }));
            }}
            onPointerUp={() => setDragging(false)}
            onPointerLeave={() => setDragging(false)}
          >
            <div
              className="relative w-full h-full origin-center"
              style={{
                transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoom})`,
                backgroundColor: mapBiome.parchmentTint,
              }}
            >
              {!imgFailed ? (
                <img
                  src={harbourMapImg}
                  alt={`Illustrated 2.5D ${mapBiome.name} map with river bridges, rail yards, and port sectors`}
                  onError={() => setImgFailed(true)}
                  draggable={false}
                  className="w-full h-full object-cover block pointer-events-none"
                />
              ) : (
                <div
                  className="w-full h-full"
                  style={{
                    background: `linear-gradient(160deg, ${mapBiome.parchmentTint} 0%, ${mapBiome.waterTint} 100%)`,
                  }}
                />
              )}

              {/* Subtle biome tint glaze for non-harbour maps */}
              <div
                className="absolute inset-0 pointer-events-none"
                style={{ backgroundColor: mapBiome.parchmentTint, opacity: 0.14 }}
              />

              {/* Family HQ Anchor Badges */}
              {activeClans.map((clanId) => {
                const pos = HQ_ANCHORS[clanId] ?? { leftPct: 50, topPct: 50 };
                const spec = CLAN_SPECS[clanId];
                const isPlayer = clanId === state.playerClan;
                return (
                  <button
                    key={`hq_${clanId}`}
                    type="button"
                    onClick={isPlayer ? onBackToHq : () => onOpenDiplomacyTarget?.(clanId)}
                    style={{
                      left: `${pos.leftPct}%`,
                      top: `${pos.topPct}%`,
                      backgroundColor: spec.primaryColor,
                    }}
                    className="map-bldg -translate-x-1/2 -translate-y-1/2 absolute z-10 inline-flex items-center gap-1 px-2 py-0.5 rounded border-2 border-[#FFF8F4] text-white text-[10px] font-bold shadow-sm cursor-pointer whitespace-nowrap"
                  >
                    <span>
                      {spec.familyName.replace('House ', '')} HQ{isPlayer ? ' (You)' : ''}
                    </span>
                  </button>
                );
              })}

              {/* Interactive Business Sector Pins */}
              {businessIds.map((id) => {
                const b = state.businesses[id];
                const clan = getOperatorClan(b, state);
                const bAcc = getBusinessAccounting(b, state);
                const sectorPool = getSectorMarketBreakdown(state, b.sector);
                const rivalCount = sectorPool.participants.filter(
                  (p) => p.businessId !== b.id
                ).length;
                const priceTag =
                  bAcc.priceMode === 'value'
                    ? 'Val'
                    : bAcc.priceMode === 'premium'
                      ? 'Prem'
                      : 'Std';
                const isSelected = state.selectedBusinessId === id;
                const visible = matchesFilter(id);
                const leftPct = Math.max(8, Math.min(92, (b.mapPos.x / baseW) * 100));
                const topPct = Math.max(10, Math.min(90, (b.mapPos.y / baseH) * 100));
                const badgeColor =
                  clan === 'independent'
                    ? '#615048'
                    : CLAN_SPECS[clan]?.primaryColor ?? '#5C0B1D';

                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => onSelectBusiness(id)}
                    style={{
                      left: `${leftPct.toFixed(2)}%`,
                      top: `${topPct.toFixed(2)}%`,
                      opacity: visible ? 1 : 0.25,
                    }}
                    className={`map-bldg -translate-x-1/2 -translate-y-1/2 absolute z-20 flex flex-col gap-0.5 px-2 py-1 rounded bg-[#FFF8F4]/95 shadow-sm text-left cursor-pointer whitespace-nowrap ${
                      isSelected
                        ? 'border-2 border-[#B88A2C] ring-2 ring-[#5C0B1D]/45 z-30 shadow-md'
                        : 'border border-[#DFCEBE] hover:border-[#B88A2C]'
                    }`}
                    title={`${b.name} (${SECTOR_META[b.sector].shortLabel}) · +$${bAcc.netIncome}/rd · ${bAcc.ordersFulfilled}/${bAcc.capacityOrders} orders · ${priceTag} $${bAcc.unitPrice}/ord · ${rivalCount} rival(s)`}
                  >
                    <div className="inline-flex items-center gap-1.5">
                      {b.disruption ? (
                        <span
                          className="inline-flex items-center justify-center w-3.5 h-3.5 rounded-full bg-[#BA1A1A] text-white text-[9px] font-bold shrink-0"
                          aria-label="Disrupted"
                        >
                          !
                        </span>
                      ) : (
                        <span
                          className="w-2 h-2 rounded-full shrink-0"
                          style={{ backgroundColor: badgeColor }}
                        />
                      )}
                      <span className="text-[11px] font-bold text-[#261914] leading-none">
                        {b.shortName}
                      </span>
                      <span
                        className={`font-mono text-[10px] font-bold leading-none tabular-nums ${
                          b.disruption ? 'text-[#9A6700]' : 'text-[#2D6A4F]'
                        }`}
                      >
                        +${bAcc.netIncome}
                      </span>
                    </div>
                    <div className="font-mono text-[9px] text-[#615048] leading-none tabular-nums">
                      {bAcc.ordersFulfilled}/{bAcc.capacityOrders} ord · {priceTag} · {rivalCount}r
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* House Territory Legend */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#615048]">
            <div className="flex flex-wrap items-center gap-3">
              {activeClans.map((c) => (
                <span key={c} className="inline-flex items-center gap-1.5 font-semibold text-[#261914]">
                  <span
                    className="w-2.5 h-2.5 rounded-full inline-block"
                    style={{ backgroundColor: CLAN_SPECS[c].primaryColor }}
                  />
                  {CLAN_SPECS[c].familyName.replace('House ', '')}
                  {c === state.playerClan ? ' (You)' : ''}
                </span>
              ))}
              <span className="inline-flex items-center gap-1.5 font-semibold text-[#615048]">
                <span className="w-2.5 h-2.5 rounded-full inline-block bg-[#615048]" />
                Independent
              </span>
            </div>
            <span>Click any building pin to inspect terms, pricing, or rival options.</span>
          </div>

          {/* Sector Market & Competitor Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 text-[11px]">
            {(
              ['shipping', 'storage', 'farming', 'construction', 'real_estate', 'retail'] as BusinessSector[]
            ).map((sector) => {
              const pool = getSectorMarketBreakdown(state, sector);
              if (pool.participants.length === 0) return null;
              const yourOrders = pool.participants
                .filter((p) => p.clanId === state.playerClan)
                .reduce((s, p) => s + p.ordersFulfilled, 0);
              const rivalOrders = pool.participants
                .filter((p) => p.clanId !== state.playerClan)
                .reduce((s, p) => s + p.ordersFulfilled, 0);
              return (
                <div
                  key={sector}
                  className="p-2 rounded-xl bg-white border border-[#DFCEBE] space-y-0.5"
                >
                  <div className="font-bold text-[#261914] truncate">
                    {SECTOR_META[sector].shortLabel}
                  </div>
                  <div className="font-mono text-[10px] text-[#615048] tabular-nums">
                    Pool {pool.marketDemand} · {pool.participants.length} firms
                  </div>
                  <div className="font-mono text-[10px] tabular-nums">
                    <span className="text-[#2D6A4F] font-bold">You {yourOrders}</span> ·{' '}
                    <span className="text-[#615048]">Others {rivalOrders}</span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* District Summary Strip Below Map */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs max-h-44 overflow-y-auto pr-1">
            {districtIds.map((dId) => {
              const d = state.districts[dId];
              const ctrlClan = getDistrictControlClan(state, dId);
              const color = THEME_PALETTE[d.themeColor].stroke;
              return (
                <div
                  key={dId}
                  className="p-2.5 rounded-xl bg-[#FFF1E6] border border-[#DFCEBE] flex flex-col justify-between gap-1"
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="font-bold text-[#261914]" style={{ color }}>
                      {d.name}
                    </span>
                    <span className="font-mono text-[10px] text-[#615048]">
                      {ctrlClan === state.playerClan
                        ? 'Yours (2/2)'
                        : ctrlClan === 'contested'
                          ? 'Contested'
                          : ctrlClan === 'independent'
                            ? 'Open'
                            : CLAN_SPECS[ctrlClan]?.familyName.replace('House ', '')}
                    </span>
                  </div>
                  <div className="text-[11px] text-[#615048]">
                    {d.sharedImprovementName}:{' '}
                    <span className="font-semibold text-[#261914]">
                      {d.improvementOwner === 'none'
                        ? `$${d.sharedImprovementCost}`
                        : d.improvementOwnerClan && d.improvementOwnerClan !== 'none'
                          ? `Built (${CLAN_SPECS[d.improvementOwnerClan]?.familyName.replace('House ', '')})`
                          : 'Built'}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right-Hand Business & Sector Inspector */}
        <BusinessInspectorPanel
          state={state}
          onSelectBusiness={onSelectBusiness}
          onOpenBuyModal={onOpenBuyModal}
          onOpenProposalModal={onOpenProposalModal}
          onOpenDiplomacyTarget={onOpenDiplomacyTarget}
          onBuyStake={onBuyStake}
          onSellBusiness={onSellBusiness}
          onSetSectorPosture={onSetSectorPosture}
          onUpdateCommercialControl={onUpdateCommercialControl}
          onContestBusiness={onContestBusiness}
          onOpenDisputeModal={onOpenDisputeModal}
          onOpenTacticalBriefing={onOpenTacticalBriefing}
          onUpgrade={onUpgrade}
          onRepair={onRepair}
          onInvestigate={onInvestigate}
          onBuildDistrictImprovement={onBuildDistrictImprovement}
        />
      </div>
    </div>
  );
}
