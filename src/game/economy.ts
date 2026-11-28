import { getBusinessIds, getDistrictIds } from './data';
import { CLAN_SPECS } from './scenarios';
import {
  Business,
  BusinessCommercialState,
  BusinessId,
  BusinessSector,
  ClanId,
  District,
  DistrictId,
  GameState,
  OpportunityItem,
  Owner,
  PriceMode,
  ServiceFocus,
} from './types';

export interface BusinessAccounting {
  grossIncome: number;
  disruptionPenalty: number;
  effectiveGross: number;
  operatingCost: number;
  netIncome: number;
  resaleTotal: number;
  upgradeResaleTotal: number;
  effectiveCapacity: number;
  postureLabel: string;
  recruitBonus: number;
  officialRelief: number;
  complianceSurcharge: number;
  marketDemand: number;
  ordersWon: number;
  ordersFulfilled: number;
  unfulfilledOrders: number;
  capacityOrders: number;
  unitPrice: number;
  priceMode: PriceMode;
  outreachActive: boolean;
  serviceFocus: ServiceFocus;
  reliability: number;
  fulfilledSalesRevenue: number;
  commercialOpsCost: number;
}

export interface SectorMarketParticipant {
  businessId: BusinessId;
  shortName: string;
  clanId: ClanId | 'independent' | 'regional_pool';
  familyName: string;
  priceMode: PriceMode;
  outreachActive: boolean;
  serviceFocus: ServiceFocus;
  reliability: number;
  appealWeight: number;
  sharePct: number;
  ordersWon: number;
  capacityOrders: number;
  ordersFulfilled: number;
  unfulfilledOrders: number;
  unitPrice: number;
  fulfilledSalesRevenue: number;
}

export interface SectorMarketBreakdown {
  sector: BusinessSector;
  marketDemand: number;
  outreachCompetitorCount: number;
  participants: SectorMarketParticipant[];
}

export interface CompetitorComparison {
  sector: BusinessSector;
  marketDemand: number;
  directCompetitors: SectorMarketParticipant[];
  complementaryPartners: {
    businessId: BusinessId;
    shortName: string;
    sector: BusinessSector;
    ownerClan: ClanId | 'independent';
    familyName: string;
    note: string;
  }[];
  unrelatedNote: string;
}

export function getOperatorClan(business: Business, state: GameState): ClanId | 'independent' {
  if (business.operatorClan && business.operatorClan !== 'independent') {
    return business.operatorClan;
  }
  if (business.ownerClan && business.ownerClan !== 'independent') {
    return business.ownerClan;
  }
  if (business.owner === 'player') return state.playerClan;
  if (business.owner === 'rival') return state.rivalClan;
  return 'independent';
}

export function getOwnershipShare(business: Business, clanId: ClanId, state: GameState): number {
  const stakes = business.ownershipStakes ?? {};
  const entries = Object.entries(stakes).filter(([, pct]) => (pct ?? 0) > 0);
  if (entries.length > 0) {
    return stakes[clanId] ?? 0;
  }
  const op = getOperatorClan(business, state);
  return op === clanId ? 100 : 0;
}

export function getDefaultCommercialState(business?: Business): BusinessCommercialState {
  return {
    priceMode: business?.commercial?.priceMode ?? 'standard',
    outreachActive: business?.commercial?.outreachActive ?? false,
    serviceFocus: business?.commercial?.serviceFocus ?? 'standard',
    reliability: Math.max(0.45, Math.min(1.15, business?.commercial?.reliability ?? 1.0)),
    lastOrdersWon: business?.commercial?.lastOrdersWon,
    lastOrdersFulfilled: business?.commercial?.lastOrdersFulfilled,
    lastRoundSnapshot: business?.commercial?.lastRoundSnapshot,
  };
}

function allocateFiniteOrders(totalDemand: number, weights: number[]): number[] {
  const sum = weights.reduce((acc, w) => acc + Math.max(0.01, w), 0);
  if (totalDemand <= 0 || sum <= 0) return weights.map(() => 0);
  const raw = weights.map((w) => (Math.max(0.01, w) / sum) * totalDemand);
  const floored = raw.map((v) => Math.floor(v));
  let remainder = totalDemand - floored.reduce((a, b) => a + b, 0);
  const indexed = raw
    .map((v, idx) => ({ idx, frac: v - floored[idx], weight: weights[idx] }))
    .sort((a, b) => (b.frac !== a.frac ? b.frac - a.frac : b.weight - a.weight));
  let i = 0;
  while (remainder > 0 && indexed.length > 0) {
    floored[indexed[i % indexed.length].idx] += 1;
    remainder -= 1;
    i += 1;
  }
  return floored;
}

export function getSectorMarketBreakdown(
  state: GameState,
  sector: BusinessSector
): SectorMarketBreakdown {
  const sectorBusinesses = getBusinessIds(state)
    .map((id) => state.businesses[id])
    .filter((b) => b && b.sector === sector);

  if (sectorBusinesses.length === 0) {
    return { sector, marketDemand: 0, outreachCompetitorCount: 0, participants: [] };
  }

  const hasSingleFirm = sectorBusinesses.length === 1;
  const marketDemand = hasSingleFirm ? 20 : sectorBusinesses.length * 10;

  const entries = sectorBusinesses.map((b) => {
    const comm = getDefaultCommercialState(b);
    const posture =
      b.sectorPostures?.find((p) => p.id === b.activePostureId) ?? b.sectorPostures?.[0];
    const effectiveCapacity = Math.max(0, (b.capacityUnits ?? 2) + (posture?.capacityDelta ?? 0));
    const capacityOrders = Math.max(2, effectiveCapacity * 6 + b.upgradeLevel * 3);
    const priceMultiplier =
      comm.priceMode === 'value' ? 0.85 : comm.priceMode === 'premium' ? 1.15 : 1.0;
    const priceAppeal =
      comm.priceMode === 'value' ? 1.28 : comm.priceMode === 'premium' ? 0.82 : 1.0;
    const outreachAppeal = comm.outreachActive ? 1.2 : 1.0;
    const serviceAppeal = comm.serviceFocus === 'quality_first' ? 1.08 : 1.0;
    const appealWeight = Number(
      (priceAppeal * outreachAppeal * serviceAppeal * comm.reliability).toFixed(4)
    );
    const opClan = getOperatorClan(b, state);
    const familyName =
      opClan === 'independent' ? 'Independent' : CLAN_SPECS[opClan]?.familyName ?? opClan;
    return {
      business: b,
      comm,
      capacityOrders,
      priceMultiplier,
      appealWeight,
      opClan,
      familyName,
    };
  });

  const weights = entries.map((e) => e.appealWeight);
  if (hasSingleFirm) {
    weights.push(1.0); // Regional baseline competitor pool sharing fixed 20-order demand
  }
  const wonList = allocateFiniteOrders(marketDemand, weights);
  const totalAppeal = weights.reduce((s, w) => s + w, 0);

  const participants: SectorMarketParticipant[] = entries.map((e, idx) => {
    const ordersWon = wonList[idx] ?? 0;
    const ordersFulfilled = Math.min(ordersWon, e.capacityOrders);
    const unfulfilledOrders = Math.max(0, ordersWon - ordersFulfilled);
    const unitPrice = Number(((e.business.baseGrossIncome / 10) * e.priceMultiplier).toFixed(2));
    const fulfilledSalesRevenue = Math.round(ordersFulfilled * unitPrice);
    return {
      businessId: e.business.id,
      shortName: e.business.shortName,
      clanId: e.opClan,
      familyName: e.familyName,
      priceMode: e.comm.priceMode,
      outreachActive: e.comm.outreachActive,
      serviceFocus: e.comm.serviceFocus,
      reliability: Number(e.comm.reliability.toFixed(2)),
      appealWeight: e.appealWeight,
      sharePct: totalAppeal > 0 ? Math.round((e.appealWeight / totalAppeal) * 100) : 0,
      ordersWon,
      capacityOrders: e.capacityOrders,
      ordersFulfilled,
      unfulfilledOrders,
      unitPrice,
      fulfilledSalesRevenue,
    };
  });

  if (hasSingleFirm) {
    const poolWon = wonList[1] ?? 10;
    participants.push({
      businessId: '__regional_pool__',
      shortName: 'Regional Independent Carriers',
      clanId: 'regional_pool',
      familyName: 'Port Market Baseline',
      priceMode: 'standard',
      outreachActive: false,
      serviceFocus: 'standard',
      reliability: 1.0,
      appealWeight: 1.0,
      sharePct: totalAppeal > 0 ? Math.round((1.0 / totalAppeal) * 100) : 50,
      ordersWon: poolWon,
      capacityOrders: 16,
      ordersFulfilled: Math.min(poolWon, 16),
      unfulfilledOrders: Math.max(0, poolWon - 16),
      unitPrice: Number((entries[0].business.baseGrossIncome / 10).toFixed(2)),
      fulfilledSalesRevenue: Math.round(Math.min(poolWon, 16) * (entries[0].business.baseGrossIncome / 10)),
    });
  }

  return {
    sector,
    marketDemand,
    outreachCompetitorCount: entries.filter((e) => e.comm.outreachActive).length,
    participants,
  };
}

const COMPLEMENTARY_SECTORS: Record<BusinessSector, BusinessSector[]> = {
  shipping: ['storage', 'farming'],
  storage: ['shipping', 'farming'],
  farming: ['shipping', 'storage', 'retail'],
  construction: ['real_estate'],
  real_estate: ['construction', 'retail'],
  retail: ['farming', 'storage'],
};

const SECTOR_LABEL: Record<BusinessSector, string> = {
  real_estate: 'Real Estate',
  shipping: 'Shipping',
  farming: 'Farming',
  storage: 'Warehousing & Cold Storage',
  construction: 'Construction',
  retail: 'Retail & Wholesale',
};

export function getCompetitorComparison(
  state: GameState,
  businessId: BusinessId
): CompetitorComparison {
  const b = state.businesses[businessId];
  const market = getSectorMarketBreakdown(state, b.sector);
  const directCompetitors = market.participants.filter((p) => p.businessId !== businessId);
  const pairedSectors = COMPLEMENTARY_SECTORS[b.sector] ?? [];
  const all = getBusinessIds(state).map((id) => state.businesses[id]);
  const complementaryPartners = all
    .filter((other) => other.id !== businessId && pairedSectors.includes(other.sector))
    .slice(0, 4)
    .map((other) => {
      const opClan = getOperatorClan(other, state);
      return {
        businessId: other.id,
        shortName: other.shortName,
        sector: other.sector,
        ownerClan: opClan,
        familyName: opClan === 'independent' ? 'Independent' : CLAN_SPECS[opClan]?.familyName ?? opClan,
        note: `${SECTOR_LABEL[other.sector]} feeds supply/lease synergy, not direct ${SECTOR_LABEL[b.sector]} order rivalry.`,
      };
    });

  return {
    sector: b.sector,
    marketDemand: market.marketDemand,
    directCompetitors,
    complementaryPartners,
    unrelatedNote: `Only ${SECTOR_LABEL[b.sector]} holdings compete for this ${market.marketDemand}-order pool; other districts/sectors do not cannibalize these customers.`,
  };
}

export interface MarketIntelEntry {
  businessId: BusinessId;
  name: string;
  shortName: string;
  sector: BusinessSector;
  sectorLabel: string;
  districtId: DistrictId;
  districtName: string;
  sameDistrict: boolean;
  distanceUnits: number;
  clanId: ClanId | 'independent' | 'regional_pool';
  familyName: string;
  relationKind: 'self' | 'direct_rival' | 'synergy_partner' | 'nearby_firm';
  priceMode: PriceMode;
  outreachActive: boolean;
  serviceFocus: ServiceFocus;
  postureLabel: string;
  reliability: number;
  priceIndex: number;
  serviceRating: number;
  sharePct: number;
  ordersWon: number;
  ordersFulfilled: number;
  unfulfilledOrders: number;
  capacityOrders: number;
  unitPrice: number;
  netIncome: number;
  upgradeLevel: 0 | 1 | 2;
  disrupted: boolean;
}

export interface MarketIntelSnapshot {
  sector: BusinessSector;
  sectorLabel: string;
  marketDemand: number;
  selectedEntry: MarketIntelEntry;
  sectorRivals: MarketIntelEntry[];
  nearbyHoldings: MarketIntelEntry[];
  playerCounterpartId: BusinessId | null;
  playerCounterpartEntry: MarketIntelEntry | null;
  rivalrySignals: string[];
}

export function getMarketIntelSnapshot(
  state: GameState,
  businessId: BusinessId
): MarketIntelSnapshot {
  const b = state.businesses[businessId] ?? Object.values(state.businesses)[0];
  const market = getSectorMarketBreakdown(state, b.sector);
  const sectorCache = new Map<BusinessSector, SectorMarketBreakdown>();
  sectorCache.set(b.sector, market);
  const getMarket = (sec: BusinessSector): SectorMarketBreakdown => {
    let cached = sectorCache.get(sec);
    if (!cached) {
      cached = getSectorMarketBreakdown(state, sec);
      sectorCache.set(sec, cached);
    }
    return cached;
  };

  const pairedSectors = COMPLEMENTARY_SECTORS[b.sector] ?? [];
  const toEntry = (target: Business): MarketIntelEntry => {
    const secMarket = getMarket(target.sector);
    const part = secMarket.participants.find((p) => p.businessId === target.id);
    const acc = getBusinessAccounting(target, state);
    const opClan = getOperatorClan(target, state);
    const dist = state.districts[target.districtId];
    const dx = (target.mapPos?.x ?? 0) - (b.mapPos?.x ?? 0);
    const dy = (target.mapPos?.y ?? 0) - (b.mapPos?.y ?? 0);
    const distanceUnits = Math.round(Math.hypot(dx, dy));
    const relationKind: MarketIntelEntry['relationKind'] =
      target.id === b.id
        ? 'self'
        : target.sector === b.sector
          ? 'direct_rival'
          : pairedSectors.includes(target.sector)
            ? 'synergy_partner'
            : 'nearby_firm';

    return {
      businessId: target.id,
      name: target.name,
      shortName: target.shortName,
      sector: target.sector,
      sectorLabel: SECTOR_LABEL[target.sector],
      districtId: target.districtId,
      districtName: dist?.name ?? target.districtId,
      sameDistrict: target.districtId === b.districtId,
      distanceUnits,
      clanId: opClan,
      familyName: opClan === 'independent' ? 'Independent' : CLAN_SPECS[opClan]?.familyName ?? opClan,
      relationKind,
      priceMode: acc.priceMode,
      outreachActive: acc.outreachActive,
      serviceFocus: acc.serviceFocus,
      postureLabel: acc.postureLabel,
      reliability: acc.reliability,
      priceIndex: acc.priceMode === 'value' ? 85 : acc.priceMode === 'premium' ? 115 : 100,
      serviceRating: Math.max(
        35,
        Math.min(
          100,
          Math.round(acc.reliability * 90 + (acc.serviceFocus === 'quality_first' ? 10 : 0))
        )
      ),
      sharePct: part?.sharePct ?? 0,
      ordersWon: acc.ordersWon,
      ordersFulfilled: acc.ordersFulfilled,
      unfulfilledOrders: acc.unfulfilledOrders,
      capacityOrders: acc.capacityOrders,
      unitPrice: acc.unitPrice,
      netIncome: acc.netIncome,
      upgradeLevel: target.upgradeLevel,
      disrupted: Boolean(target.disruption),
    };
  };

  const selectedEntry = toEntry(b);
  const allOtherReal = getBusinessIds(state)
    .filter((id) => id !== b.id)
    .map((id) => toEntry(state.businesses[id]));

  const sectorRivals: MarketIntelEntry[] = allOtherReal
    .filter((e) => e.sector === b.sector)
    .sort((a, z) => z.sharePct - a.sharePct);

  const regionalPool = market.participants.find((p) => p.businessId === '__regional_pool__');
  if (regionalPool) {
    sectorRivals.push({
      businessId: '__regional_pool__',
      name: regionalPool.shortName,
      shortName: regionalPool.shortName,
      sector: b.sector,
      sectorLabel: SECTOR_LABEL[b.sector],
      districtId: b.districtId,
      districtName: 'Port-Wide Baseline',
      sameDistrict: false,
      distanceUnits: 99,
      clanId: 'regional_pool',
      familyName: regionalPool.familyName,
      relationKind: 'direct_rival',
      priceMode: regionalPool.priceMode,
      outreachActive: regionalPool.outreachActive,
      serviceFocus: regionalPool.serviceFocus,
      postureLabel: 'Baseline Pool',
      reliability: regionalPool.reliability,
      priceIndex: 100,
      serviceRating: 90,
      sharePct: regionalPool.sharePct,
      ordersWon: regionalPool.ordersWon,
      ordersFulfilled: regionalPool.ordersFulfilled,
      unfulfilledOrders: regionalPool.unfulfilledOrders,
      capacityOrders: regionalPool.capacityOrders,
      unitPrice: regionalPool.unitPrice,
      netIncome: regionalPool.fulfilledSalesRevenue,
      upgradeLevel: 0,
      disrupted: false,
    });
  }

  const nearbyHoldings = [...allOtherReal].sort((a, z) => {
    if (a.sameDistrict !== z.sameDistrict) return a.sameDistrict ? -1 : 1;
    if (a.distanceUnits !== z.distanceUnits) return a.distanceUnits - z.distanceUnits;
    return z.sharePct - a.sharePct;
  });

  const selectedOp = getOperatorClan(b, state);
  const playerCounterpartId: BusinessId | null =
    selectedOp === state.playerClan
      ? b.id
      : sectorRivals.find((r) => r.clanId === state.playerClan)?.businessId ?? null;

  const activeBusinessForSignals =
    playerCounterpartId && state.businesses[playerCounterpartId]
      ? toEntry(state.businesses[playerCounterpartId])
      : selectedEntry;

  const rivalrySignals: string[] = [];
  const discountingRivals = sectorRivals.filter(
    (r) => r.businessId !== activeBusinessForSignals.businessId && (r.priceMode === 'value' || r.outreachActive)
  );
  const overbookedRivals = sectorRivals.filter((r) => r.unfulfilledOrders > 0);
  const weakReliabilityRivals = sectorRivals.filter((r) => r.reliability < 0.9);

  if (discountingRivals.length > 0) {
    const names = discountingRivals.map((r) => r.shortName).join(', ');
    rivalrySignals.push(
      `${names} ${discountingRivals.length === 1 ? 'is' : 'are'} running aggressive demand capture (Value -15% or Outreach). Match only if your capacity has room.`
    );
  } else {
    rivalrySignals.push(
      `No direct ${SECTOR_LABEL[b.sector]} competitor is discounting right now—Premium (+15%) or Quality-First protects margins cleanly.`
    );
  }

  if (overbookedRivals.length > 0) {
    const totalSpill = overbookedRivals.reduce((s, r) => s + r.unfulfilledOrders, 0);
    rivalrySignals.push(
      `${overbookedRivals[0].shortName} is overbooked (${totalSpill} unfulfilled ord across rivals)—their reliability will erode next settlement.`
    );
  }

  if (weakReliabilityRivals.length > 0) {
    rivalrySignals.push(
      `${weakReliabilityRivals[0].shortName} has weakened customer reliability (${Math.round(weakReliabilityRivals[0].reliability * 100)}%)—Quality-First service wins share reliably.`
    );
  }

  if (activeBusinessForSignals.clanId === state.playerClan) {
    const headroom = activeBusinessForSignals.capacityOrders - activeBusinessForSignals.ordersFulfilled;
    if (activeBusinessForSignals.unfulfilledOrders > 0) {
      rivalrySignals.push(
        `${activeBusinessForSignals.shortName} is capped out (+${activeBusinessForSignals.unfulfilledOrders} unserved ord). Switch to Premium (+15%), a +Cap posture, or Upgrade.`
      );
    } else if (headroom >= 3) {
      rivalrySignals.push(
        `${activeBusinessForSignals.shortName} has ${headroom} spare order slots—Value pricing or Outreach can pull orders from rivals.`
      );
    }
  }

  const playerCounterpartEntry =
    playerCounterpartId && state.businesses[playerCounterpartId]
      ? playerCounterpartId === b.id
        ? selectedEntry
        : toEntry(state.businesses[playerCounterpartId])
      : null;

  return {
    sector: b.sector,
    sectorLabel: SECTOR_LABEL[b.sector],
    marketDemand: market.marketDemand,
    selectedEntry,
    sectorRivals,
    nearbyHoldings,
    playerCounterpartId,
    playerCounterpartEntry,
    rivalrySignals,
  };
}

export interface BusinessPerformanceSnapshot {
  businessId: BusinessId;
  statusCode: 'overflow' | 'at_capacity' | 'healthy' | 'underutilized' | 'disrupted';
  statusLabel: string;
  fulfillmentPct: number;
  utilizationPct: number;
  currentSharePct: number;
  currentSummary: string;
  hasPreviousRound: boolean;
  previousRoundNumber: number | null;
  previousMetrics: {
    priceMode: PriceMode;
    priceIndex: number;
    serviceFocus: ServiceFocus;
    outreachActive: boolean;
    serviceRating: number;
    sharePct: number;
    ordersWon: number;
    ordersFulfilled: number;
    unfulfilledOrders: number;
    capacityOrders: number;
    marketDemand: number;
    unitPrice: number;
    fulfilledSalesRevenue: number;
    netIncome: number;
    commercialOpsCost: number;
    reliabilityBefore: number;
    reliabilityAfter: number;
  } | null;
  priceImpactSummary: string;
  serviceImpactSummary: string;
  strategicTakeaway: string;
}

export function getBusinessPerformanceSnapshot(
  state: GameState,
  businessId: BusinessId
): BusinessPerformanceSnapshot {
  const b = state.businesses[businessId] ?? Object.values(state.businesses)[0];
  const acc = getBusinessAccounting(b, state);
  const market = getSectorMarketBreakdown(state, b.sector);
  const currentPart = market.participants.find((p) => p.businessId === b.id);
  const currentSharePct = currentPart?.sharePct ?? 0;

  const fulfillmentPct =
    acc.ordersWon > 0 ? Math.min(100, Math.round((acc.ordersFulfilled / acc.ordersWon) * 100)) : 100;
  const utilizationPct =
    acc.capacityOrders > 0
      ? Math.min(100, Math.round((acc.ordersFulfilled / acc.capacityOrders) * 100))
      : 0;
  const headroom = Math.max(0, acc.capacityOrders - acc.ordersFulfilled);

  let statusCode: BusinessPerformanceSnapshot['statusCode'] = 'healthy';
  let statusLabel = 'Balanced Demand';
  if (b.disruption) {
    statusCode = 'disrupted';
    statusLabel = 'Disruption Drag';
  } else if (acc.unfulfilledOrders > 0) {
    statusCode = 'overflow';
    statusLabel = 'Capacity Bottleneck';
  } else if (headroom === 0) {
    statusCode = 'at_capacity';
    statusLabel = 'At Full Capacity';
  } else if (headroom >= 3) {
    statusCode = 'underutilized';
    statusLabel = 'Spare Capacity Open';
  }

  const currentSummary = b.disruption
    ? `Winning ${acc.ordersWon} of ${acc.marketDemand} ${SECTOR_LABEL[b.sector]} orders (${currentSharePct}% share) and fulfilling ${acc.ordersFulfilled}/${acc.capacityOrders} cap, while "${b.disruption.title}" deducts -$${b.disruption.incomePenalty}/rd and erodes reliability (-5%/rd) until cleared.`
    : acc.unfulfilledOrders > 0
      ? `Winning ${acc.ordersWon} of ${acc.marketDemand} sector orders (${currentSharePct}% share), which exceeds your ${acc.capacityOrders}-order cap by ${acc.unfulfilledOrders} order(s). Excess orders generate $0 revenue and reduce customer reliability (-4%/rd).`
      : headroom === 0
        ? `Winning ${acc.ordersWon} of ${acc.marketDemand} sector orders (${currentSharePct}% share) and fulfilling 100% at capacity (${acc.ordersFulfilled}/${acc.capacityOrders} cap) for $${acc.fulfilledSalesRevenue} sales ($${acc.unitPrice}/ord).`
        : `Fulfilling all ${acc.ordersFulfilled} won orders (${currentSharePct}% of ${acc.marketDemand} pool) with ${headroom} spare slot(s) left in your ${acc.capacityOrders}-order cap ($${acc.fulfilledSalesRevenue} sales at $${acc.unitPrice}/ord).`;

  const snap = b.commercial?.lastRoundSnapshot;
  if (!snap) {
    return {
      businessId: b.id,
      statusCode,
      statusLabel,
      fulfillmentPct,
      utilizationPct,
      currentSharePct,
      currentSummary,
      hasPreviousRound: false,
      previousRoundNumber: null,
      previousMetrics: null,
      priceImpactSummary: `Round ${state.round} opening baseline: ${acc.priceMode === 'value' ? 'Value (-15% unit rate, +28% customer draw)' : acc.priceMode === 'premium' ? 'Premium (+15% unit rate, -18% customer draw)' : 'Standard (100% baseline rate & draw)'} projects $${acc.fulfilledSalesRevenue} fulfilled sales at $${acc.unitPrice}/order.`,
      serviceImpactSummary: `Reliability starts at ${Math.round(acc.reliability * 100)}% with ${acc.serviceFocus === 'quality_first' ? 'Quality-First (+8% draw, +4% rel/rd, -$20/rd)' : 'Standard service'}${acc.outreachActive ? ' + Outreach (+20% draw, -$35/rd)' : ''}. End Round ${state.round} to record realized attribution.`,
      strategicTakeaway:
        acc.unfulfilledOrders > 0
          ? 'Your opening demand exceeds capacity—raise price to Premium (+15%) or upgrade before settlement so orders are not lost.'
          : headroom >= 3
            ? 'You have spare order headroom this round; test Value pricing or Outreach to pull share before rivals lock in customers.'
            : 'Demand and capacity are balanced cleanly for Round 1 settlement.',
    };
  }

  const prevPriceIndex = snap.priceMode === 'value' ? 85 : snap.priceMode === 'premium' ? 115 : 100;
  const prevServiceRating = Math.max(
    35,
    Math.min(
      100,
      Math.round(snap.reliabilityAfter * 90 + (snap.serviceFocus === 'quality_first' ? 10 : 0))
    )
  );
  const relDeltaPct = Math.round((snap.reliabilityAfter - snap.reliabilityBefore) * 100);
  const standardUnit = Number((b.baseGrossIncome / 10).toFixed(2));
  const rateDiffTotal = Math.round((snap.unitPrice - standardUnit) * snap.ordersFulfilled);

  const priceImpactSummary =
    snap.priceMode === 'value'
      ? `Value Pricing (Index 85, -15%) lifted demand draw by +28%, capturing ${snap.ordersWon} of ${snap.marketDemand} sector orders (${snap.sharePct}% share). Discounting trimmed ~$${Math.abs(rateDiffTotal)} off unit pricing across ${snap.ordersFulfilled} fulfilled orders ($${snap.fulfilledSalesRevenue} sales${snap.unfulfilledOrders > 0 ? `, with ${snap.unfulfilledOrders} extra orders lost to capacity` : ''}).`
      : snap.priceMode === 'premium'
        ? `Premium Pricing (Index 115, +15%) traded -18% demand draw (${snap.ordersWon} orders won, ${snap.sharePct}% share) for +$${Math.max(0, rateDiffTotal)} higher unit margin across ${snap.ordersFulfilled} fulfilled orders ($${snap.fulfilledSalesRevenue} total sales).`
        : `Standard Pricing (Index 100, $${snap.unitPrice}/ord) held neutral demand draw, winning ${snap.ordersWon} of ${snap.marketDemand} sector orders (${snap.sharePct}% share) for $${snap.fulfilledSalesRevenue} fulfilled sales.`;

  const serviceBits: string[] = [];
  if (snap.serviceFocus === 'quality_first') {
    serviceBits.push('Quality-First (-$20/rd) added +8% customer appeal');
  } else {
    serviceBits.push('Standard service spent $0 extra');
  }
  if (snap.outreachActive) {
    serviceBits.push('Outreach (-$35/rd) boosted demand pull +20%');
  }
  if (relDeltaPct < 0) {
    serviceBits.push(
      `reliability slipped ${relDeltaPct}% (to ${Math.round(snap.reliabilityAfter * 100)}%) from ${snap.unfulfilledOrders > 0 ? `${snap.unfulfilledOrders} unfulfilled overflow order(s)` : 'active disruption'}`
    );
  } else if (relDeltaPct > 0) {
    serviceBits.push(
      `reliability rose +${relDeltaPct}% (to ${Math.round(snap.reliabilityAfter * 100)}%)`
    );
  } else {
    serviceBits.push(`reliability held steady at ${Math.round(snap.reliabilityAfter * 100)}%`);
  }

  const serviceImpactSummary = `Round ${snap.round} service execution: ${serviceBits.join('; ')}. Total commercial spend was $${snap.commercialOpsCost}/rd toward $${snap.netIncome >= 0 ? '+' : '-'}$${Math.abs(snap.netIncome)} net.`;

  const strategicTakeaway =
    snap.unfulfilledOrders > 0
      ? `Last round left ${snap.unfulfilledOrders} order(s) unfulfilled ($0 earned on overflow). Shift to Premium (+15%) or expand capacity so extra demand turns into revenue instead of reliability loss.`
      : acc.ordersFulfilled < acc.capacityOrders - 2 && snap.priceMode !== 'value'
        ? `With ${headroom} open order slot(s) now, Value pricing (-15%) or Outreach can win back share without hitting your capacity ceiling.`
        : snap.reliabilityAfter < 0.95 && snap.serviceFocus !== 'quality_first'
          ? `Reliability is ${Math.round(snap.reliabilityAfter * 100)}%. Enabling Quality-First ($20/rd) rebuilds trust (+4%/rd) and steadies future market share.`
          : `Previous settings delivered ${snap.ordersFulfilled}/${snap.capacityOrders} fulfilled capacity (${snap.sharePct}% share). Compare against sector rivals in Market Intel to defend margin.`;

  return {
    businessId: b.id,
    statusCode,
    statusLabel,
    fulfillmentPct,
    utilizationPct,
    currentSharePct,
    currentSummary,
    hasPreviousRound: true,
    previousRoundNumber: snap.round,
    previousMetrics: {
      priceMode: snap.priceMode,
      priceIndex: prevPriceIndex,
      serviceFocus: snap.serviceFocus,
      outreachActive: snap.outreachActive,
      serviceRating: prevServiceRating,
      sharePct: snap.sharePct,
      ordersWon: snap.ordersWon,
      ordersFulfilled: snap.ordersFulfilled,
      unfulfilledOrders: snap.unfulfilledOrders,
      capacityOrders: snap.capacityOrders,
      marketDemand: snap.marketDemand,
      unitPrice: snap.unitPrice,
      fulfilledSalesRevenue: snap.fulfilledSalesRevenue,
      netIncome: snap.netIncome,
      commercialOpsCost: snap.commercialOpsCost,
      reliabilityBefore: snap.reliabilityBefore,
      reliabilityAfter: snap.reliabilityAfter,
    },
    priceImpactSummary,
    serviceImpactSummary,
    strategicTakeaway,
  };
}

export function getBusinessAccounting(
  business: Business,
  state: GameState
): BusinessAccounting {
  const district = state.districts[business.districtId];
  const opClan = getOperatorClan(business, state);
  const isPlayerControlled = opClan === state.playerClan || business.owner === 'player';

  const market = getSectorMarketBreakdown(state, business.sector);
  const participant = market.participants.find((p) => p.businessId === business.id);
  const comm = getDefaultCommercialState(business);

  let gross = participant ? participant.fulfilledSalesRevenue : business.baseGrossIncome;
  let opCost = business.baseOperatingCost;
  let capacity = business.capacityUnits ?? 2;

  if (business.upgradeLevel >= 1) {
    gross += business.upgrades[0].grossDelta;
    opCost += business.upgrades[0].costDelta;
  }
  if (business.upgradeLevel >= 2) {
    gross += business.upgrades[1].grossDelta;
    opCost += business.upgrades[1].costDelta;
  }

  // Sector operational posture
  const posture =
    business.sectorPostures?.find((p) => p.id === business.activePostureId) ??
    business.sectorPostures?.[0];
  if (posture) {
    gross += posture.grossDelta;
    opCost += posture.opCostDelta;
    capacity = Math.max(0, capacity + posture.capacityDelta);
  }

  // Commercial outreach & quality service operating outlays
  const commercialOpsCost =
    (comm.outreachActive ? 35 : 0) + (comm.serviceFocus === 'quality_first' ? 20 : 0);
  opCost += commercialOpsCost;

  // Operator-level bonuses
  if (isPlayerControlled) {
    gross += business.playerLoyaltyBonus;
    opCost -= state.playerOpCostReduction;
  } else if (opClan !== 'independent') {
    const actor = state.families?.[opClan];
    if (actor) {
      opCost -= actor.opCostReduction;
    }
  }

  // Shared district improvement bonus
  const impClan =
    district?.improvementOwnerClan && district.improvementOwnerClan !== 'none'
      ? district.improvementOwnerClan
      : district?.improvementOwner === 'player'
        ? state.playerClan
        : district?.improvementOwner === 'rival'
          ? state.rivalClan
          : 'none';
  if (district && impClan !== 'none' && impClan === opClan) {
    gross += district.sharedImprovementGrossPerBusiness;
    opCost -= district.sharedImprovementCostReductionPerBusiness;
  }

  // Assigned active recruit bonus (only for player-controlled holdings)
  let recruitBonus = 0;
  if (isPlayerControlled && Array.isArray(state.recruits)) {
    for (const r of state.recruits) {
      if (r.status === 'active' && r.assignedBusinessId === business.id) {
        const sectorMultiplier = r.specialtySector === business.sector ? 1 : 0.6;
        const levelMultiplier = r.level === 2 ? 1.25 : 1;
        recruitBonus += Math.round(r.netBonusPerRound * sectorMultiplier * levelMultiplier);
      }
    }
  }
  gross += recruitBonus;

  // Official municipal permit reductions
  let officialRelief = 0;
  if (isPlayerControlled && state.politics?.officials) {
    const harborPermit = state.politics.officials.find(
      (o) => o.id === 'off_harbormaster' && o.activePermitRounds > 0
    );
    const aldermanPermit = state.politics.officials.find(
      (o) => o.id === 'off_alderman' && o.activePermitRounds > 0
    );
    if (harborPermit && (business.sector === 'shipping' || business.sector === 'storage')) {
      officialRelief += 35;
    }
    if (aldermanPermit && (business.sector === 'real_estate' || business.sector === 'construction')) {
      officialRelief += 35;
    }
  }
  opCost -= officialRelief;

  // Compliance surcharge if Police Attention >= 50 (unless Inspector permit active)
  let complianceSurcharge = 0;
  if (isPlayerControlled && state.politics?.complianceSurchargeActive) {
    const inspectorPermit = state.politics.officials.find(
      (o) => o.id === 'off_inspector' && o.activePermitRounds > 0
    );
    if (!inspectorPermit) {
      complianceSurcharge = 35;
      opCost += complianceSurcharge;
    }
  }

  opCost = Math.max(40, opCost);

  // Single unified disruption deduction (never double-charged in market appeal)
  const penalty = business.disruption ? business.disruption.incomePenalty : 0;
  const effectiveGross = Math.max(0, gross - penalty);

  let upgradeResale = 0;
  if (business.upgradeLevel >= 1) upgradeResale += business.upgrades[0].resaleValue;
  if (business.upgradeLevel >= 2) upgradeResale += business.upgrades[1].resaleValue;

  return {
    grossIncome: gross,
    disruptionPenalty: penalty,
    effectiveGross,
    operatingCost: opCost,
    netIncome: effectiveGross - opCost,
    resaleTotal: business.baseResaleValue + upgradeResale,
    upgradeResaleTotal: upgradeResale,
    effectiveCapacity: capacity,
    postureLabel: posture?.label ?? 'Standard Operations',
    recruitBonus,
    officialRelief,
    complianceSurcharge,
    marketDemand: market.marketDemand,
    ordersWon: participant?.ordersWon ?? 10,
    ordersFulfilled: participant?.ordersFulfilled ?? 10,
    unfulfilledOrders: participant?.unfulfilledOrders ?? 0,
    capacityOrders: participant?.capacityOrders ?? Math.max(2, capacity * 6 + business.upgradeLevel * 3),
    unitPrice: participant?.unitPrice ?? Number((business.baseGrossIncome / 10).toFixed(2)),
    priceMode: comm.priceMode,
    outreachActive: comm.outreachActive,
    serviceFocus: comm.serviceFocus,
    reliability: comm.reliability,
    fulfilledSalesRevenue: participant?.fulfilledSalesRevenue ?? business.baseGrossIncome,
    commercialOpsCost,
  };
}

export function getEffectivePurchasePrice(
  business: Business,
  state: GameState,
  forOwner: 'player' | 'rival'
): number {
  let price = business.purchasePrice;
  if (forOwner === 'player') {
    price -= business.playerPurchaseDiscount;
    price -= state.playerSilasPurchaseVoucher;
  }
  return Math.max(250, price);
}

export function getEffectiveRepairCost(business: Business, state: GameState): number {
  if (!business.disruption) return 0;
  const base = business.disruption.investigated
    ? business.disruption.investigatedRepairCost
    : business.disruption.repairCost;
  const district = state.districts[business.districtId];
  const opClan = getOperatorClan(business, state);
  const impClan =
    district?.improvementOwnerClan && district.improvementOwnerClan !== 'none'
      ? district.improvementOwnerClan
      : district?.improvementOwner === 'player'
        ? state.playerClan
        : district?.improvementOwner === 'rival'
          ? state.rivalClan
          : 'none';
  const districtCut = district && impClan !== 'none' && impClan === opClan ? district.repairDiscount : 0;
  return Math.max(50, base - districtCut);
}

export function getClanProjectedNetPerRound(state: GameState, clanId: ClanId): number {
  let net = 0;
  const ids = getBusinessIds(state);
  for (const id of ids) {
    const b = state.businesses[id];
    const share = getOwnershipShare(b, clanId, state);
    if (share > 0) {
      net += Math.round((getBusinessAccounting(b, state).netIncome * share) / 100);
    }
  }

  for (const ob of state.obligations) {
    const obClan = ob.ownerClan ?? (ob.owner === 'player' ? state.playerClan : state.rivalClan);
    if (obClan === clanId && ob.roundsRemaining > 0 && !ob.broken) {
      net -= ob.amountPerRound;
    }
  }

  for (const ag of state.agreements ?? []) {
    if (ag.status === 'active' && ag.roundsRemaining > 0 && ag.amountPerRound > 0) {
      if (ag.payerClan === clanId) net -= ag.amountPerRound;
      if (ag.receiverClan === clanId) net += ag.amountPerRound;
    }
  }

  if (clanId === state.playerClan) {
    for (const r of state.recruits ?? []) {
      if (r.status === 'active') {
        net -= r.wagePerRound;
      }
    }
  }

  return net;
}

export function getSideProjectedNetPerRound(state: GameState, side: 'player' | 'rival'): number {
  return getClanProjectedNetPerRound(state, side === 'player' ? state.playerClan : state.rivalClan);
}

export function getSectorCapacitySummary(
  state: GameState,
  clanId: ClanId,
  sector: BusinessSector
): { ownedUnits: number; leasedUnits: number; totalUnits: number; bestOwnedBusinessId: BusinessId | null } {
  let ownedUnits = 0;
  let leasedUnits = 0;
  let bestOwnedBusinessId: BusinessId | null = null;
  let bestUnits = -1;

  for (const id of getBusinessIds(state)) {
    const b = state.businesses[id];
    if (b.sector === sector && getOperatorClan(b, state) === clanId && !b.disruption) {
      const cap = getBusinessAccounting(b, state).effectiveCapacity;
      ownedUnits += cap;
      if (cap > bestUnits) {
        bestUnits = cap;
        bestOwnedBusinessId = b.id;
      }
    }
  }

  for (const ag of state.agreements ?? []) {
    if (
      ag.status === 'active' &&
      ag.roundsRemaining > 0 &&
      ag.providesCapacitySector === sector &&
      ag.payerClan === clanId
    ) {
      leasedUnits += ag.capacityUnits ?? 2;
    }
  }

  return {
    ownedUnits,
    leasedUnits,
    totalUnits: ownedUnits + leasedUnits,
    bestOwnedBusinessId,
  };
}

export function getProjectedNextUpgradeNetDelta(
  business: Business,
  state?: GameState
): {
  nextLevel: 1 | 2;
  name: string;
  cost: number;
  grossDelta: number;
  costDelta: number;
  netDelta: number;
  resaleDelta: number;
  extraCapacityOrders: number;
  recoveredOrders: number;
  marketNote: string;
} | null {
  if (business.upgradeLevel >= 2) return null;
  const spec = business.upgradeLevel === 0 ? business.upgrades[0] : business.upgrades[1];

  if (!state) {
    return {
      nextLevel: spec.level,
      name: spec.name,
      cost: spec.cost,
      grossDelta: spec.grossDelta,
      costDelta: spec.costDelta,
      netDelta: spec.grossDelta - spec.costDelta,
      resaleDelta: spec.resaleValue,
      extraCapacityOrders: 3,
      recoveredOrders: 0,
      marketNote: 'Adds +3 order capacity.',
    };
  }

  const before = getBusinessAccounting(business, state);
  const upgradedBiz: Business = {
    ...business,
    upgradeLevel: spec.level,
  };
  const simState: GameState = {
    ...state,
    businesses: {
      ...state.businesses,
      [business.id]: upgradedBiz,
    },
  };
  const after = getBusinessAccounting(upgradedBiz, simState);
  const grossDelta = after.grossIncome - before.grossIncome;
  const costDelta = after.operatingCost - before.operatingCost;
  const netDelta = after.netIncome - before.netIncome;
  const recoveredOrders = Math.max(0, after.ordersFulfilled - before.ordersFulfilled);

  const marketNote =
    recoveredOrders > 0
      ? `Fulfills +${recoveredOrders} currently unserved order(s) (+$${after.fulfilledSalesRevenue - before.fulfilledSalesRevenue}/rd sales) plus +$${spec.grossDelta}/rd base throughput.`
      : before.unfulfilledOrders === 0 && before.ordersWon < before.capacityOrders
        ? `Adds +3 order headroom (${after.capacityOrders} max), though current demand (${before.ordersWon}) is already covered—pair with Value pricing or Outreach to fill new capacity.`
        : `Expands capacity to ${after.capacityOrders} orders and adds +$${netDelta}/rd net margin.`;

  return {
    nextLevel: spec.level,
    name: spec.name,
    cost: spec.cost,
    grossDelta,
    costDelta,
    netDelta,
    resaleDelta: spec.resaleValue,
    extraCapacityOrders: 3,
    recoveredOrders,
    marketNote,
  };
}

export interface CommercialChangePreview {
  ordersWon: number;
  ordersFulfilled: number;
  unfulfilledOrders: number;
  capacityOrders: number;
  netIncome: number;
  netDelta: number;
  ordersDelta: number;
  sharePct: number;
  shareDelta: number;
  warning: string | null;
}

export function previewCommercialChange(
  state: GameState,
  businessId: BusinessId,
  patch: Partial<Pick<BusinessCommercialState, 'priceMode' | 'outreachActive' | 'serviceFocus'>>
): CommercialChangePreview {
  const b = state.businesses[businessId];
  const before = getBusinessAccounting(b, state);
  const beforeShare =
    getSectorMarketBreakdown(state, b.sector).participants.find((p) => p.businessId === businessId)?.sharePct ?? 0;
  const nextComm: BusinessCommercialState = {
    ...getDefaultCommercialState(b),
    ...patch,
  };
  const simBiz: Business = {
    ...b,
    commercial: nextComm,
  };
  const simState: GameState = {
    ...state,
    businesses: {
      ...state.businesses,
      [businessId]: simBiz,
    },
  };
  const after = getBusinessAccounting(simBiz, simState);
  const afterShare =
    getSectorMarketBreakdown(simState, b.sector).participants.find((p) => p.businessId === businessId)?.sharePct ?? 0;
  const netDelta = after.netIncome - before.netIncome;
  const ordersDelta = after.ordersFulfilled - before.ordersFulfilled;

  let warning: string | null = null;
  if (after.unfulfilledOrders > 0) {
    warning = `${after.unfulfilledOrders} won order(s) would exceed your ${after.capacityOrders}-order cap ($0 earned on excess & lowers reliability).`;
  } else if (patch.outreachActive === true && !before.outreachActive && netDelta <= 0) {
    warning = 'Outreach costs $35/rd and current capacity/pool yields little or negative extra profit.';
  } else if (patch.priceMode === 'value' && before.priceMode !== 'value' && before.ordersWon >= before.capacityOrders) {
    warning = 'Capacity is already full—cutting price 15% lowers profit without delivering extra orders.';
  }

  return {
    ordersWon: after.ordersWon,
    ordersFulfilled: after.ordersFulfilled,
    unfulfilledOrders: after.unfulfilledOrders,
    capacityOrders: after.capacityOrders,
    netIncome: after.netIncome,
    netDelta,
    ordersDelta,
    sharePct: afterShare,
    shareDelta: afterShare - beforeShare,
    warning,
  };
}

export function previewPostureChange(
  state: GameState,
  businessId: BusinessId,
  postureId: string
): CommercialChangePreview {
  const b = state.businesses[businessId];
  const before = getBusinessAccounting(b, state);
  const beforeShare =
    getSectorMarketBreakdown(state, b.sector).participants.find((p) => p.businessId === businessId)?.sharePct ?? 0;
  const simBiz: Business = {
    ...b,
    activePostureId: postureId,
  };
  const simState: GameState = {
    ...state,
    businesses: {
      ...state.businesses,
      [businessId]: simBiz,
    },
  };
  const after = getBusinessAccounting(simBiz, simState);
  const afterShare =
    getSectorMarketBreakdown(simState, b.sector).participants.find((p) => p.businessId === businessId)?.sharePct ?? 0;
  const posture = b.sectorPostures.find((p) => p.id === postureId);
  let warning: string | null = null;
  if (after.unfulfilledOrders > 0) {
    warning = `Leaves ${after.unfulfilledOrders} order(s) unfulfilled above ${after.capacityOrders} cap.`;
  } else if (posture?.policeAttentionDelta && posture.policeAttentionDelta > 0) {
    warning = `Adds +${posture.policeAttentionDelta} Police Attention/rd.`;
  }

  return {
    ordersWon: after.ordersWon,
    ordersFulfilled: after.ordersFulfilled,
    unfulfilledOrders: after.unfulfilledOrders,
    capacityOrders: after.capacityOrders,
    netIncome: after.netIncome,
    netDelta: after.netIncome - before.netIncome,
    ordersDelta: after.ordersFulfilled - before.ordersFulfilled,
    sharePct: afterShare,
    shareDelta: afterShare - beforeShare,
    warning,
  };
}

export function getDistrictBusinesses(state: GameState, districtId: DistrictId): Business[] {
  return getBusinessIds(state)
    .map((id) => state.businesses[id])
    .filter((b) => b.districtId === districtId);
}

export function getDistrictControlClan(state: GameState, districtId: DistrictId): ClanId | 'independent' | 'contested' {
  const list = getDistrictBusinesses(state, districtId);
  if (list.length === 0) return 'independent';
  const ops = list.map((b) => getOperatorClan(b, state));
  const first = ops[0];
  if (first !== 'independent' && ops.every((o) => o === first)) {
    return first;
  }
  if (ops.some((o) => o !== 'independent')) return 'contested';
  return 'independent';
}

export function getDistrictControl(state: GameState, districtId: DistrictId): Owner | 'contested' {
  const ctrl = getDistrictControlClan(state, districtId);
  if (ctrl === state.playerClan) return 'player';
  if (ctrl === 'independent') return 'independent';
  if (ctrl === 'contested') return 'contested';
  return 'rival';
}

export function getActionAvailability(
  state: GameState,
  businessId: BusinessId
): {
  canBuy: { allowed: boolean; reason: string; price: number };
  canProposeAcquisition: { allowed: boolean; reason: string; referenceValue: number };
  canBuyStake: { allowed: boolean; reason: string; price25: number; price50: number };
  canProposeJV: { allowed: boolean; reason: string; cost: number };
  canProposeAccessLease: { allowed: boolean; reason: string; cost: number };
  canSell: { allowed: boolean; reason: string; value: number };
  canContest: { allowed: boolean; reason: string; cost: number };
  canUpgrade: { allowed: boolean; reason: string; cost: number };
  canRepair: { allowed: boolean; reason: string; cost: number };
  canInvestigate: { allowed: boolean; reason: string; cost: number };
  canNegotiateDispute: { allowed: boolean; reason: string; cost: number };
  canDeployTeam: { allowed: boolean; reason: string; cost: number };
} {
  const b = state.businesses[businessId];
  const noActions = state.actionsRemaining <= 0;
  const notPlaying = state.phase !== 'PLAYING';
  const pendingFollowUp = state.pendingFollowUpId !== null;
  const pendingReport = state.returningReports.some((r) => !r.resolved);
  const playerName = state.playerFamilyName || 'Your Family';
  const opClan = getOperatorClan(b, state);
  const operatorName =
    opClan === 'independent' ? 'Independent' : CLAN_SPECS[opClan]?.familyName ?? state.rivalFamilyName;
  const playerShare = getOwnershipShare(b, state.playerClan, state);
  const opStanding = opClan !== 'independent' ? (state.diplomacy?.[opClan]?.standing ?? 0) : 0;
  const truceRounds = opClan !== 'independent' ? (state.diplomacy?.[opClan]?.truceRoundsRemaining ?? 0) : 0;

  const baseBlockedReason = notPlaying
    ? 'Complete the active screen before taking city actions.'
    : pendingReport
      ? 'Address Commander Marcus’s returning report at Headquarters first.'
      : pendingFollowUp
        ? 'Respond to your adviser’s pending follow-up first.'
        : noActions
          ? 'No actions remaining this round. End Round to settle.'
          : '';

  // 1. Buy Full Deed (Independent holdings)
  const buyPrice = getEffectivePurchasePrice(b, state, 'player');
  const minCounterPrice = Math.max(250, buyPrice - b.counterOfferDiscount);
  let canBuyAllowed = true;
  let canBuyReason = '';
  if (baseBlockedReason) {
    canBuyAllowed = false;
    canBuyReason = baseBlockedReason;
  } else if (opClan === state.playerClan) {
    canBuyAllowed = false;
    canBuyReason = `Already operated by ${playerName}.`;
  } else if (opClan !== 'independent') {
    canBuyAllowed = false;
    canBuyReason = `Operated by ${operatorName}; use Propose Acquisition, Equity Stake, or Joint Venture.`;
  } else if (state.playerCash < minCounterPrice) {
    canBuyAllowed = false;
    canBuyReason = `Need at least $${minCounterPrice.toLocaleString()} for counteroffer ($${buyPrice.toLocaleString()} asking).`;
  }

  // 1a. Propose Acquisition (Rival-operated holdings)
  const acc = getBusinessAccounting(b, state);
  const rivalRefValue = Math.max(600, Math.round((acc.resaleTotal + buyPrice) * 0.62));
  const minRivalAcqOffer = Math.round(rivalRefValue * 0.72);
  let canAcqAllowed = true;
  let canAcqReason = '';
  if (baseBlockedReason) {
    canAcqAllowed = false;
    canAcqReason = baseBlockedReason;
  } else if (opClan === 'independent' || opClan === state.playerClan) {
    canAcqAllowed = false;
    canAcqReason = 'Only applies to rival-operated holdings.';
  } else if (opStanding < -50) {
    canAcqAllowed = false;
    canAcqReason = `${operatorName} standing (${opStanding}) is too hostile for takeover talks; improve diplomacy first.`;
  } else if (state.playerCash < minRivalAcqOffer) {
    canAcqAllowed = false;
    canAcqReason = `Need ~$${minRivalAcqOffer.toLocaleString()} cash to open takeover bid (ref $${rivalRefValue.toLocaleString()}).`;
  }

  // 1b. Buy Partial Stake (25% / 50%)
  const stakeBasePrice = opClan === 'independent' ? buyPrice : Math.round(rivalRefValue * 1.05);
  const price25 = Math.round(stakeBasePrice * 0.25);
  const price50 = Math.round(stakeBasePrice * 0.5);
  let canStakeAllowed = true;
  let canStakeReason = '';
  if (baseBlockedReason) {
    canStakeAllowed = false;
    canStakeReason = baseBlockedReason;
  } else if (playerShare >= 75) {
    canStakeAllowed = false;
    canStakeReason = 'Already hold 75%+ equity stake here.';
  } else if (opClan !== 'independent' && opStanding < -25) {
    canStakeAllowed = false;
    canStakeReason = `${operatorName} standing (${opStanding}) blocks equity talks (need -25 or better).`;
  } else if (state.playerCash < price25) {
    canStakeAllowed = false;
    canStakeReason = `25% equity stake requires ~$${price25.toLocaleString()} cash.`;
  }

  // 1b2. Propose Joint Venture / Merger
  const jvCost = Math.max(280, Math.round(rivalRefValue * 0.36));
  const activeJVHere = (state.agreements ?? []).some(
    (ag) =>
      ag.status === 'active' &&
      (ag.kind === 'joint_venture' || ag.kind === 'merger') &&
      ag.businessId === b.id
  );
  let canJVAllowed = true;
  let canJVReason = '';
  if (baseBlockedReason) {
    canJVAllowed = false;
    canJVReason = baseBlockedReason;
  } else if (opClan === 'independent' || opClan === state.playerClan) {
    canJVAllowed = false;
    canJVReason = 'Joint Venture / Merger applies to rival-operated holdings.';
  } else if (activeJVHere) {
    canJVAllowed = false;
    canJVReason = 'An active Joint Venture or Merger already governs this holding.';
  } else if (opStanding < -25) {
    canJVAllowed = false;
    canJVReason = `${operatorName} standing (${opStanding}) blocks Joint Venture talks (need -25+).`;
  } else if (state.playerCash < Math.round(jvCost * 0.7)) {
    canJVAllowed = false;
    canJVReason = `Requires ~$${Math.round(jvCost * 0.7).toLocaleString()} opening cash (ref $${jvCost.toLocaleString()}).`;
  }

  // 1b3. Negotiate Access / Supply Lease
  const leaseCost = 140;
  const leaseSectorEligible = b.sector === 'shipping' || b.sector === 'storage';
  const activeLeaseSameSector =
    opClan !== 'independent' &&
    leaseSectorEligible &&
    (state.agreements ?? []).some(
      (ag) =>
        ag.status === 'active' &&
        ag.kind === 'service_lease' &&
        ag.payerClan === state.playerClan &&
        ag.receiverClan === opClan &&
        ag.providesCapacitySector === b.sector
    );
  let canLeaseAllowed = true;
  let canLeaseReason = '';
  if (baseBlockedReason) {
    canLeaseAllowed = false;
    canLeaseReason = baseBlockedReason;
  } else if (opClan === 'independent' || opClan === state.playerClan) {
    canLeaseAllowed = false;
    canLeaseReason = 'Capacity lease applies to rival shipping or cold-storage berths.';
  } else if (!leaseSectorEligible) {
    canLeaseAllowed = false;
    canLeaseReason = 'Direct berth/vault capacity leases apply to Shipping and Cold Storage holdings.';
  } else if (activeLeaseSameSector) {
    canLeaseAllowed = false;
    canLeaseReason = `Active ${b.sector} lease already in place with ${operatorName}.`;
  } else if (opStanding < -25) {
    canLeaseAllowed = false;
    canLeaseReason = `${operatorName} standing (${opStanding}) blocks access lease (need -25+).`;
  } else if (state.playerCash < 100) {
    canLeaseAllowed = false;
    canLeaseReason = 'Need at least $100/rd margin liquidity for a berth/vault lease.';
  }

  // 1c. Sell Business / Stake
  const saleValue = Math.round((acc.resaleTotal * Math.max(playerShare, opClan === state.playerClan ? 100 : 0)) / 100);
  const ownedHoldingsCount = getBusinessIds(state).filter(
    (id) => getOperatorClan(state.businesses[id], state) === state.playerClan
  ).length;
  let canSellAllowed = true;
  let canSellReason = '';
  if (baseBlockedReason) {
    canSellAllowed = false;
    canSellReason = baseBlockedReason;
  } else if (playerShare <= 0 && opClan !== state.playerClan) {
    canSellAllowed = false;
    canSellReason = 'You hold no ownership stake in this business.';
  } else if (opClan === state.playerClan && ownedHoldingsCount <= 1) {
    canSellAllowed = false;
    canSellReason = 'Cannot liquidate your final controlled family holding.';
  }

  // 1d. Player-Initiated Commercial Disruption against Rival Holding
  const contestCost = 210;
  let canContestAllowed = true;
  let canContestReason = '';
  const truceActive = truceRounds > 0;
  const cooldownActive = (b.contestCooldownUntilRound ?? 0) >= state.round;
  const activePlayerContestCount = getBusinessIds(state).filter((id) => {
    const item = state.businesses[id];
    return item.disruption?.fundedByClan === state.playerClan && item.disruption.category === 'commercial';
  }).length;
  if (baseBlockedReason) {
    canContestAllowed = false;
    canContestReason = baseBlockedReason;
  } else if (opClan === 'independent' || opClan === state.playerClan) {
    canContestAllowed = false;
    canContestReason = 'Can only contest holdings operated by a competing family.';
  } else if (b.disruption !== null) {
    canContestAllowed = false;
    canContestReason = 'This holding already has an active disruption or dispute.';
  } else if (truceActive) {
    canContestAllowed = false;
    canContestReason = `Active Truce with ${operatorName} (${truceRounds} rds left).`;
  } else if (cooldownActive) {
    canContestAllowed = false;
    canContestReason = `Disruption cooldown active until Round ${(b.contestCooldownUntilRound ?? 0) + 1}.`;
  } else if (activePlayerContestCount >= 1) {
    canContestAllowed = false;
    canContestReason = 'Limit 1 active player commercial disruption at a time until resolved or expired.';
  } else if ((state.politics?.policeAttention ?? 0) >= 85) {
    canContestAllowed = false;
    canContestReason = 'Police Attention is too high (>=85) for open commercial disruptions.';
  } else if (state.playerCash < contestCost) {
    canContestAllowed = false;
    canContestReason = `Costs $${contestCost} (short $${contestCost - state.playerCash}).`;
  }

  // 2. Upgrade
  const nextUpgrade = getProjectedNextUpgradeNetDelta(b, state);
  let canUpgradeAllowed = true;
  let canUpgradeReason = '';
  const upgradeCost = nextUpgrade ? nextUpgrade.cost : 0;
  if (baseBlockedReason) {
    canUpgradeAllowed = false;
    canUpgradeReason = baseBlockedReason;
  } else if (opClan !== state.playerClan) {
    canUpgradeAllowed = false;
    canUpgradeReason = 'Only businesses you operate can be upgraded.';
  } else if (!nextUpgrade) {
    canUpgradeAllowed = false;
    canUpgradeReason = 'Maximum upgrade level (2/2) reached.';
  } else if (state.playerCash < nextUpgrade.cost) {
    canUpgradeAllowed = false;
    canUpgradeReason = `Costs $${nextUpgrade.cost.toLocaleString()} (short $${(nextUpgrade.cost - state.playerCash).toLocaleString()}).`;
  }

  // 3. Repair
  const repairCost = getEffectiveRepairCost(b, state);
  let canRepairAllowed = true;
  let canRepairReason = '';
  if (baseBlockedReason) {
    canRepairAllowed = false;
    canRepairReason = baseBlockedReason;
  } else if (!b.disruption) {
    canRepairAllowed = false;
    canRepairReason = 'No active disruption to repair.';
  } else if (opClan !== state.playerClan && opClan !== 'independent') {
    canRepairAllowed = false;
    canRepairReason = `Operated by ${operatorName}.`;
  } else if (opClan === 'independent') {
    canRepairAllowed = false;
    canRepairReason = 'Acquire this business first, or negotiate its dispute directly.';
  } else if (state.playerCash < repairCost) {
    canRepairAllowed = false;
    canRepairReason = `Costs $${repairCost.toLocaleString()} (short $${(repairCost - state.playerCash).toLocaleString()}).`;
  }

  // 4. Investigate
  const investigateCost = state.playerInvestigateCost || 90;
  let canInvestigateAllowed = true;
  let canInvestigateReason = '';
  if (baseBlockedReason) {
    canInvestigateAllowed = false;
    canInvestigateReason = baseBlockedReason;
  } else if (!b.disruption) {
    canInvestigateAllowed = false;
    canInvestigateReason = 'No reported business problem here to investigate.';
  } else if (b.disruption.investigated) {
    canInvestigateAllowed = false;
    canInvestigateReason = 'Already investigated—findings are logged.';
  } else if (state.playerCash < investigateCost) {
    canInvestigateAllowed = false;
    canInvestigateReason = `Costs $${investigateCost} (short $${investigateCost - state.playerCash}).`;
  }

  // 5. Negotiate Dispute
  const disputeCost = b.disruption ? b.disruption.settleCost : 0;
  const counterDisputeCost = b.disruption ? b.disruption.counterSettleCost : 0;
  let canNegotiateAllowed = true;
  let canNegotiateReason = '';
  if (baseBlockedReason) {
    canNegotiateAllowed = false;
    canNegotiateReason = baseBlockedReason;
  } else if (!b.disruption) {
    canNegotiateAllowed = false;
    canNegotiateReason = 'No active dispute on this business.';
  } else if (opClan !== 'independent' && opClan !== state.playerClan) {
    canNegotiateAllowed = false;
    canNegotiateReason = `${operatorName} operates this holding.`;
  } else if (state.playerCash < counterDisputeCost) {
    canNegotiateAllowed = false;
    canNegotiateReason = `Need at least $${counterDisputeCost} for counteroffer ($${disputeCost} full settlement).`;
  }

  // 6. Deploy Team (Tactical Operation)
  const entryCost = b.disruption?.conflictEntryCost ?? 180;
  let canDeployAllowed = true;
  let canDeployReason = '';
  if (baseBlockedReason) {
    canDeployAllowed = false;
    canDeployReason = baseBlockedReason;
  } else if (!b.disruption || !b.disruption.supportsTeamDeployment) {
    canDeployAllowed = false;
    canDeployReason = 'No active physical blockade requiring squad deployment here.';
  } else if (state.playerTeamsAvailable <= 0) {
    canDeployAllowed = false;
    canDeployReason = 'No security team ready (currently recovering).';
  } else if (state.playerCash < entryCost) {
    canDeployAllowed = false;
    canDeployReason = `Deployment requires $${entryCost} upfront (short $${entryCost - state.playerCash}).`;
  }

  return {
    canBuy: { allowed: canBuyAllowed, reason: canBuyReason, price: buyPrice },
    canProposeAcquisition: { allowed: canAcqAllowed, reason: canAcqReason, referenceValue: rivalRefValue },
    canBuyStake: { allowed: canStakeAllowed, reason: canStakeReason, price25, price50 },
    canProposeJV: { allowed: canJVAllowed, reason: canJVReason, cost: jvCost },
    canProposeAccessLease: { allowed: canLeaseAllowed, reason: canLeaseReason, cost: leaseCost },
    canSell: { allowed: canSellAllowed, reason: canSellReason, value: saleValue },
    canContest: { allowed: canContestAllowed, reason: canContestReason, cost: contestCost },
    canUpgrade: { allowed: canUpgradeAllowed, reason: canUpgradeReason, cost: upgradeCost },
    canRepair: { allowed: canRepairAllowed, reason: canRepairReason, cost: repairCost },
    canInvestigate: { allowed: canInvestigateAllowed, reason: canInvestigateReason, cost: investigateCost },
    canNegotiateDispute: { allowed: canNegotiateAllowed, reason: canNegotiateReason, cost: disputeCost },
    canDeployTeam: { allowed: canDeployAllowed, reason: canDeployReason, cost: entryCost },
  };
}

export function getDistrictImprovementAvailability(
  state: GameState,
  district: District
): { allowed: boolean; reason: string } {
  if (state.phase !== 'PLAYING') {
    return { allowed: false, reason: 'Unavailable outside active round.' };
  }
  if (state.returningReports.some((r) => !r.resolved)) {
    return { allowed: false, reason: 'Address returning report at Headquarters first.' };
  }
  if (state.pendingFollowUpId !== null) {
    return { allowed: false, reason: 'Resolve adviser follow-up first.' };
  }
  if (state.actionsRemaining <= 0) {
    return { allowed: false, reason: 'No actions remaining this round.' };
  }
  if (district.improvementOwner !== 'none') {
    const ownerName =
      district.improvementOwnerClan && district.improvementOwnerClan !== 'none'
        ? CLAN_SPECS[district.improvementOwnerClan]?.familyName
        : district.improvementOwner === 'player'
          ? state.playerFamilyName
          : state.rivalFamilyName;
    return {
      allowed: false,
      reason: `Already built by ${ownerName}.`,
    };
  }
  const control = getDistrictControlClan(state, district.id);
  if (control !== state.playerClan) {
    return { allowed: false, reason: 'Operate both businesses in this district to unlock.' };
  }
  if (state.playerCash < district.sharedImprovementCost) {
    return {
      allowed: false,
      reason: `Costs $${district.sharedImprovementCost} (short $${district.sharedImprovementCost - state.playerCash}).`,
    };
  }
  return { allowed: true, reason: '' };
}

export function getActiveOpportunities(state: GameState): OpportunityItem[] {
  const items: OpportunityItem[] = [];
  const invCost = state.playerInvestigateCost || 90;

  for (const id of getBusinessIds(state)) {
    const b = state.businesses[id];
    const opClan = getOperatorClan(b, state);
    if (b.disruption && (opClan === state.playerClan || opClan === 'independent')) {
      items.push({
        id: `opp_${b.disruption.id}`,
        title: `${b.name}: ${b.disruption.title}`,
        detail: b.disruption.supportsTeamDeployment
          ? `Resolve via Peaceful Negotiation or Deploy Squads ($${b.disruption.conflictEntryCost ?? 180}).`
          : b.disruption.investigated
            ? `Investigated — resolve for $${b.disruption.investigatedRepairCost} (or negotiate).`
            : `Costing -$${b.disruption.incomePenalty}/rd. Investigate ($${invCost}) or negotiate/repair.`,
        businessId: b.id,
        deadlineRound: b.disruption.deadlineRound,
        urgency: b.disruption.supportsTeamDeployment || b.disruption.deadlineRound ? 'priority' : 'normal',
      });
    }
  }

  for (const dId of getDistrictIds(state)) {
    const d = state.districts[dId];
    if (d.improvementOwner === 'none' && getDistrictControlClan(state, dId) === state.playerClan) {
      items.push({
        id: `opp_dist_${dId}`,
        title: `${d.name}: ${d.sharedImprovementName} Unlocked`,
        detail: `Available for $${d.sharedImprovementCost} (+$${d.sharedImprovementGrossPerBusiness * 2}/rd gross).`,
        urgency: 'normal',
      });
    }
  }

  if (state.connectedContract && state.connectedContract.status === 'offered') {
    items.push({
      id: `opp_contract_${state.connectedContract.id}`,
      title: `Supply-Chain Tender: ${state.connectedContract.title}`,
      detail: `Needs 2 Shipping + 2 Cold Storage (+$${state.connectedContract.grossReward} gross). Due Rd ${state.connectedContract.deadlineRound}.`,
      urgency: 'priority',
    });
  }

  return items;
}

export interface EndgameSideSummary {
  side: 'player' | 'rival';
  clanId: ClanId;
  label: string;
  cash: number;
  businessBaseResale: number;
  upgradeResale: number;
  districtImprovementResale: number;
  obligationEndgamePenalty: number;
  totalNetWorth: number;
  ownedBusinesses: {
    id: BusinessId;
    name: string;
    upgradeLevel: 0 | 1 | 2;
    baseResale: number;
    upgradeResale: number;
    sharePercent: number;
    condition: string;
  }[];
  districtImprovements: { name: string; resale: number }[];
  obligationsSummary: { title: string; status: string; penalty: number }[];
}

export interface EndgameComparison {
  winner: 'player' | 'rival' | 'tie';
  winnerClan: ClanId | 'tie';
  player: EndgameSideSummary;
  rival: EndgameSideSummary;
  standings: EndgameSideSummary[];
  personnelConsequences: string[];
}

export function getFamilyValuation(state: GameState, clanId: ClanId): EndgameSideSummary {
  const isPlayer = clanId === state.playerClan;
  const spec = CLAN_SPECS[clanId];
  const actor = state.families?.[clanId];
  const cash = isPlayer
    ? state.playerCash
    : clanId === state.rivalClan
      ? state.rivalCash
      : actor?.cash ?? 0;

  const ownedBusinesses = getBusinessIds(state)
    .map((id) => state.businesses[id])
    .filter((b) => getOwnershipShare(b, clanId, state) > 0)
    .map((b) => {
      const acc = getBusinessAccounting(b, state);
      const share = getOwnershipShare(b, clanId, state);
      return {
        id: b.id,
        name: share < 100 ? `${b.name} (${share}% Stake)` : b.name,
        upgradeLevel: b.upgradeLevel,
        baseResale: Math.round((b.baseResaleValue * share) / 100),
        upgradeResale: Math.round((acc.upgradeResaleTotal * share) / 100),
        sharePercent: share,
        condition: b.disruption ? `${b.condition.toUpperCase()} (${b.disruption.title})` : 'INTACT',
      };
    });

  const businessBaseResale = ownedBusinesses.reduce((s, b) => s + b.baseResale, 0);
  const upgradeResale = ownedBusinesses.reduce((s, b) => s + b.upgradeResale, 0);

  const districtImprovements = getDistrictIds(state)
    .map((dId) => state.districts[dId])
    .filter((d) => {
      const impClan =
        d.improvementOwnerClan && d.improvementOwnerClan !== 'none'
          ? d.improvementOwnerClan
          : d.improvementOwner === 'player'
            ? state.playerClan
            : d.improvementOwner === 'rival'
              ? state.rivalClan
              : 'none';
      return impClan === clanId;
    })
    .map((d) => ({ name: d.sharedImprovementName, resale: d.sharedImprovementResale }));
  const districtImprovementResale = districtImprovements.reduce((s, d) => s + d.resale, 0);

  const sideObligations = state.obligations.filter((o) => {
    const oClan = o.ownerClan ?? (o.owner === 'player' ? state.playerClan : state.rivalClan);
    return oClan === clanId;
  });

  const auditShield = isPlayer ? state.playerAuditShield : actor?.auditShield ?? false;
  let obligationEndgamePenalty = 0;
  const obligationsSummary = sideObligations.map((o) => {
    let penalty = 0;
    if (o.endgamePenalty > 0 && !auditShield) {
      penalty += o.endgamePenalty;
    }
    if (o.roundsRemaining > 0 && !o.broken) {
      penalty += o.amountPerRound * o.roundsRemaining;
    }
    obligationEndgamePenalty += penalty;
    const status =
      o.broken
        ? 'Broken'
        : o.roundsRemaining === 0 && o.endgamePenalty === 0
          ? 'Fulfilled'
          : auditShield && o.endgamePenalty > 0
            ? 'Shielded by Silas Dossier'
            : `Remaining Settlement ($${penalty})`;
    return { title: o.title, status, penalty };
  });

  // Active commercial agreement exit settlement
  for (const ag of state.agreements ?? []) {
    if (ag.status === 'active' && ag.roundsRemaining > 0 && ag.payerClan === clanId && ag.amountPerRound > 0) {
      const rem = ag.amountPerRound * ag.roundsRemaining;
      obligationEndgamePenalty += rem;
      obligationsSummary.push({
        title: ag.title,
        status: `Remaining Lease (${ag.roundsRemaining} rds)`,
        penalty: rem,
      });
    }
  }

  const totalNetWorth =
    cash +
    businessBaseResale +
    upgradeResale +
    districtImprovementResale -
    obligationEndgamePenalty;

  return {
    side: isPlayer ? 'player' : 'rival',
    clanId,
    label: isPlayer ? `${spec.familyName} (You)` : spec.familyName,
    cash,
    businessBaseResale,
    upgradeResale,
    districtImprovementResale,
    obligationEndgamePenalty,
    totalNetWorth,
    ownedBusinesses,
    districtImprovements,
    obligationsSummary,
  };
}

export function computeEndgameComparison(state: GameState): EndgameComparison {
  const activeClans =
    Array.isArray(state.activeClanOrder) && state.activeClanOrder.length >= 2
      ? state.activeClanOrder
      : [state.playerClan, state.rivalClan];

  const standings = activeClans
    .map((clanId) => getFamilyValuation(state, clanId))
    .sort((a, b) => b.totalNetWorth - a.totalNetWorth);

  const player = standings.find((s) => s.clanId === state.playerClan) ?? getFamilyValuation(state, state.playerClan);
  const topAi = standings.find((s) => s.clanId !== state.playerClan) ?? getFamilyValuation(state, state.rivalClan);

  const winner: 'player' | 'rival' | 'tie' =
    player.totalNetWorth > topAi.totalNetWorth
      ? 'player'
      : topAi.totalNetWorth > player.totalNetWorth
        ? 'rival'
        : 'tie';

  const winnerClan: ClanId | 'tie' =
    standings.length >= 2 && standings[0].totalNetWorth === standings[1].totalNetWorth
      ? 'tie'
      : standings[0].clanId;

  const personnelConsequences: string[] = [];
  if (state.slipwayConflictStatus === 'resolved_force') {
    personnelConsequences.push(
      'Wharfage Crisis: Commander Marcus rescued the dock crew and cleared the blockade cleanly, earning harbor respect.'
    );
  } else if (state.slipwayConflictStatus === 'resolved_peace') {
    personnelConsequences.push(
      'Wharfage Crisis: Settled peacefully at Headquarters without risking squad bruises.'
    );
  } else if (state.slipwayConflictStatus === 'compromised') {
    personnelConsequences.push(
      'Wharfage Crisis: Closed under Dante Reyes’s ceasefire terms; squads avoided prolonged attrition.'
    );
  } else if (state.slipwayConflictStatus === 'withdrawn') {
    personnelConsequences.push(
      'Wharfage Crisis: Commander Marcus executed a controlled withdrawal to keep personnel intact.'
    );
  } else if (state.slipwayConflictStatus === 'expired') {
    personnelConsequences.push(
      'Wharfage Crisis: Missed deadline damaged waterfront standing and froze shipping berths.'
    );
  }

  if (state.playerTeamStrainCount > 0) {
    personnelConsequences.push(
      `Crew Strain: ${state.playerTeamStrainCount} bruised deployment(s) required recovery rotations.`
    );
  } else {
    personnelConsequences.push(`Crew Discipline: Zero bruised or lost squads recorded across the ${state.maxRounds}-round term.`);
  }

  const activeRecruits = (state.recruits ?? []).filter((r) => r.status === 'active');
  if (activeRecruits.length > 0) {
    personnelConsequences.push(
      `Appointed Specialists: ${activeRecruits.map((r) => `${r.name} (Loyalty ${r.loyalty}/100)`).join(' · ')}.`
    );
  }

  if (state.politics) {
    personnelConsequences.push(
      `Municipal Standing: Police Attention finished at ${state.politics.policeAttention}/100${state.politics.storyline.stage === 'delivered' ? ' · Cold-Chain Accord Delivered (+$420).' : '.'}`
    );
  }

  return {
    winner,
    winnerClan,
    player,
    rival: topAi,
    standings,
    personnelConsequences,
  };
}
