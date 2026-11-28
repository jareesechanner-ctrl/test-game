import {
  BusinessId,
  ClanId,
  TacticalExchangeReport,
  TacticalNodeId,
  TacticalOperationState,
  TacticalOrderKind,
  TacticalQueuedOrder,
  TacticalResolutionDetails,
  TacticalUnit,
} from './types';

export interface TacticalNodeMeta {
  id: TacticalNodeId;
  label: string;
  coordLabel: string;
  x: number;
  y: number;
  zoneType: 'street' | 'alley' | 'interior' | 'quay' | 'pier';
  narrowAlley?: boolean;
  coverLabel: string;
}

export const TACTICAL_NODES: Record<TacticalNodeId, TacticalNodeMeta> = {
  a1_alley_entry: {
    id: 'a1_alley_entry',
    label: 'North Alley Gate',
    coordLabel: 'A1',
    x: 112,
    y: 64,
    zoneType: 'street',
    coverLabel: 'Corner brickwork',
  },
  b1_front_approach: {
    id: 'b1_front_approach',
    label: 'Front Gate Cobbles',
    coordLabel: 'B1',
    x: 122,
    y: 240,
    zoneType: 'street',
    coverLabel: 'Bollards & cart',
  },
  c1_yard_approach: {
    id: 'c1_yard_approach',
    label: 'South Yard Entry',
    coordLabel: 'C1',
    x: 122,
    y: 485,
    zoneType: 'street',
    coverLabel: 'Timber stack',
  },
  alley_west: {
    id: 'alley_west',
    label: 'Service Alley West',
    coordLabel: 'A2',
    x: 295,
    y: 62,
    zoneType: 'alley',
    narrowAlley: true,
    coverLabel: 'Narrow stone corridor (Scouts & Specialists only)',
  },
  alley_east: {
    id: 'alley_east',
    label: 'North Office Door',
    coordLabel: 'A4',
    x: 525,
    y: 62,
    zoneType: 'alley',
    narrowAlley: true,
    coverLabel: 'Service steps outside North Office',
  },
  north_office: {
    id: 'north_office',
    label: 'North Office',
    coordLabel: 'B4',
    x: 565,
    y: 168,
    zoneType: 'interior',
    coverLabel: 'Desk partition & ledger room',
  },
  loading_bay: {
    id: 'loading_bay',
    label: 'Loading Bay',
    coordLabel: 'B2',
    x: 265,
    y: 240,
    zoneType: 'interior',
    coverLabel: 'Hoist stanchions behind Front Gate',
  },
  crates_north: {
    id: 'crates_north',
    label: 'Timber Crates',
    coordLabel: 'B3',
    x: 425,
    y: 225,
    zoneType: 'interior',
    coverLabel: 'Stacked cordage crates (Heavy Cover)',
  },
  storage_hall: {
    id: 'storage_hall',
    label: 'Storage Hall',
    coordLabel: 'C2',
    x: 275,
    y: 365,
    zoneType: 'interior',
    coverLabel: 'Hemp bales & pillars',
  },
  south_cargo: {
    id: 'south_cargo',
    label: 'South Cargo Apron',
    coordLabel: 'D3',
    x: 430,
    y: 492,
    zoneType: 'quay',
    coverLabel: 'Low cargo tarps & quay edge',
  },
  crane_apron: {
    id: 'crane_apron',
    label: 'East Quay Crane',
    coordLabel: 'D4',
    x: 608,
    y: 455,
    zoneType: 'quay',
    coverLabel: 'Iron crane plinth',
  },
  extraction_pier: {
    id: 'extraction_pier',
    label: 'Timber Extraction Pier',
    coordLabel: 'EX',
    x: 716,
    y: 322,
    zoneType: 'pier',
    coverLabel: 'Launch moorings & skiff',
  },
};

export interface TacticalEdge {
  from: TacticalNodeId;
  to: TacticalNodeId;
  requiresUnchainedGate?: boolean;
  narrow?: boolean;
}

const TACTICAL_EDGES: TacticalEdge[] = [
  { from: 'a1_alley_entry', to: 'alley_west', narrow: true },
  { from: 'alley_west', to: 'alley_east', narrow: true },
  { from: 'alley_east', to: 'north_office', narrow: true },
  { from: 'b1_front_approach', to: 'loading_bay', requiresUnchainedGate: true },
  { from: 'b1_front_approach', to: 'a1_alley_entry' },
  { from: 'b1_front_approach', to: 'c1_yard_approach' },
  { from: 'c1_yard_approach', to: 'south_cargo' },
  { from: 'loading_bay', to: 'crates_north' },
  { from: 'loading_bay', to: 'storage_hall' },
  { from: 'crates_north', to: 'north_office' },
  { from: 'crates_north', to: 'extraction_pier' },
  { from: 'storage_hall', to: 'south_cargo' },
  { from: 'south_cargo', to: 'crane_apron' },
  { from: 'crane_apron', to: 'extraction_pier' },
];

export const ROLE_RULES: Record<
  'scout' | 'guard' | 'enforcer' | 'specialist',
  {
    label: string;
    strengths: string;
    limitation: string;
    moveRange: number;
    canEnterNarrowAlley: boolean;
  }
> = {
  scout: {
    label: 'Scout',
    strengths: '2-zone reach, uses narrow Service Alley, reveals ? contacts cleanly without alerting defenders.',
    limitation: 'Light cohesion (2/2); takes heavy strain if forced into open melee.',
    moveRange: 2,
    canEnterNarrowAlley: true,
  },
  guard: {
    label: 'Guard',
    strengths: 'High cohesion (4/4), screens adjacent Specialists & workers, holds doors reliably.',
    limitation: 'Too bulky for the narrow North Service Alley; needs unchained gates or South Yard.',
    moveRange: 1,
    canEnterNarrowAlley: false,
  },
  enforcer: {
    label: 'Enforcer',
    strengths: 'Breaks fortified rooms (-2 enemy cohesion on Press), intimidates wavering pickets.',
    limitation: 'Cannot enter narrow Service Alley; always alerts nearby defenders when advancing.',
    moveRange: 1,
    canEnterNarrowAlley: false,
  },
  specialist: {
    label: 'Specialist',
    strengths: 'Only squad able to unchain Front Gate (B2) and escort up to 6 trapped workers to Pier EX.',
    limitation: 'Fragile (2/2 cohesion) if left isolated next to armed defenders.',
    moveRange: 1,
    canEnterNarrowAlley: true,
  },
};

export function createTacticalOperationState(params: {
  businessId: BusinessId;
  businessName: string;
  title: string;
  playerClan: ClanId;
  rivalClan: ClanId;
  entryCost: number;
  availableCashAfterEntry: number;
  investigated: boolean;
}): TacticalOperationState {
  const {
    businessId,
    businessName,
    title,
    playerClan,
    rivalClan,
    entryCost,
    investigated,
  } = params;

  const units: TacticalUnit[] = [
    {
      id: 'sq_scout',
      name: "Lia's Outriders",
      callsign: 'Outriders',
      role: 'scout',
      clan: playerClan,
      side: 'player',
      nodeId: 'a1_alley_entry',
      personnel: 3,
      maxPersonnel: 3,
      cohesion: 2,
      maxCohesion: 2,
      fatigue: 0,
      condition: 'ready',
      observedByPlayer: true,
      observedByEnemy: false,
      carryingWorkers: 0,
      note: 'Positioned at North Alley Entry (A1) with sightlines down the flagstones.',
    },
    {
      id: 'sq_guard',
      name: "Marcus's Wardens",
      callsign: 'Wardens',
      role: 'guard',
      clan: playerClan,
      side: 'player',
      nodeId: 'b1_front_approach',
      personnel: 4,
      maxPersonnel: 4,
      cohesion: 4,
      maxCohesion: 4,
      fatigue: 0,
      condition: 'ready',
      observedByPlayer: true,
      observedByEnemy: true,
      carryingWorkers: 0,
      note: 'Holding bollards opposite the chained Front Gate (B2).',
    },
    {
      id: 'sq_specialist',
      name: "Tomás's Dockwrights",
      callsign: 'Dockwrights',
      role: 'specialist',
      clan: playerClan,
      side: 'player',
      nodeId: 'c1_yard_approach',
      personnel: 3,
      maxPersonnel: 3,
      cohesion: 2,
      maxCohesion: 2,
      fatigue: 0,
      condition: 'ready',
      observedByPlayer: true,
      observedByEnemy: false,
      carryingWorkers: 0,
      note: 'Equipped with bolt-cutters & rescue slings for chained gates and civilians.',
    },
    // Opposing pickets
    {
      id: 'en_gate_pickets',
      name: 'Bay Pickets',
      callsign: 'Pickets',
      role: 'guard',
      clan: rivalClan,
      side: 'enemy',
      nodeId: 'loading_bay',
      personnel: 4,
      maxPersonnel: 4,
      cohesion: 3,
      maxCohesion: 3,
      fatigue: 0,
      condition: 'ready',
      observedByPlayer: true,
      observedByEnemy: true,
      carryingWorkers: 0,
      note: 'Guarding behind the chained timber Front Gate.',
    },
    {
      id: 'en_crates_watch',
      name: 'Crate Flankers',
      callsign: 'Flankers',
      role: 'enforcer',
      clan: rivalClan,
      side: 'enemy',
      nodeId: 'crates_north',
      personnel: 3,
      maxPersonnel: 3,
      cohesion: 2,
      maxCohesion: 2,
      fatigue: 0,
      condition: 'ready',
      observedByPlayer: investigated,
      observedByEnemy: true,
      carryingWorkers: 0,
      note: investigated
        ? 'Verified by Silas’s pre-operation survey behind the central cordage crates.'
        : 'Unconfirmed movement behind the central cordage crates.',
    },
    {
      id: 'en_south_cargo',
      name: 'Quay Lookouts',
      callsign: 'Lookouts',
      role: 'scout',
      clan: rivalClan,
      side: 'enemy',
      nodeId: 'south_cargo',
      personnel: 3,
      maxPersonnel: 3,
      cohesion: 2,
      maxCohesion: 2,
      fatigue: 0,
      condition: 'ready',
      observedByPlayer: false,
      observedByEnemy: true,
      carryingWorkers: 0,
      note: 'Hiding behind southern cargo tarps—unknown until reconnoitred.',
    },
    {
      id: 'civ_workers',
      name: 'Trapped Riggers',
      callsign: 'Riggers ×6',
      role: 'specialist',
      clan: 'civilian',
      side: 'civilian',
      nodeId: 'north_office',
      personnel: 6,
      maxPersonnel: 6,
      cohesion: 2,
      maxCohesion: 2,
      fatigue: 0,
      condition: 'ready',
      observedByPlayer: true,
      observedByEnemy: false,
      carryingWorkers: 6,
      note: 'Six warehouse workers sheltered inside the North Office.',
    },
  ];

  return {
    businessId,
    businessName,
    title,
    commercialStake: `Open access to the North Office, escort 6 trapped workers to Extraction Pier (EX), and clear ${businessName}.`,
    noraPlea:
      'Dante Reyes’s pickets bolted the main timber gate before dawn. Six of my riggers barricaded themselves in the North Office—they have no water if this drags past evening.',
    confirmedFacts: [
      'Front Gate (B2) is chained shut from the Loading Bay side; Guard pickets hold behind it.',
      'Six workers remain sheltered inside North Office (B4).',
      'Narrow North Service Alley (A1 → A4) enters the back steps of North Office.',
      ...(investigated
        ? ['Silas verified an enforcer team stationed behind the Timber Crates (B3).']
        : []),
    ],
    uncertainties: [
      ...(investigated ? [] : ['Strength and role of defenders stacked behind central Timber Crates (B3).']),
      'Unidentified movement along the South Cargo Apron (D3) near the crane.',
      'Whether Dante Reyes will take a reduced daylight mooring fee if pressured.',
    ],
    step: 'briefing',
    exchange: 1,
    maxExchanges: 8,
    entryCostPaid: entryCost,
    reserveBudgetMax: 350,
    reserveCommitted: entryCost,
    reserveSpent: entryCost,
    stagingAssignments: {
      a1_alley_entry: 'sq_scout',
      b1_front_approach: 'sq_guard',
      c1_yard_approach: 'sq_specialist',
    },
    gateChained: true,
    intelVerifiedCount: investigated ? 1 : 0,
    workersTotal: 6,
    workersInOffice: 6,
    workersEscorted: 0,
    parleyTaken: false,
    danteParley: {
      counterpartName: 'Dante Reyes',
      counterpartRole: 'Stevedore Ring Foreman',
      counterpartClan: rivalClan,
      theirOfferCash: 220,
      theirOfferMooringRounds: 3,
      theirOfferSummary:
        '$220 quay clearance payment plus 3 rounds of exclusive night-mooring berth rights.',
      counterCash: 140,
      counterMooringRounds: 2,
      commercialDeliveryNote:
        'Resolving this wharfage dispute or extracting workers does NOT automatically fulfill separate Grain Exchange or district delivery contracts.',
    },
    units,
    selectedUnitId: 'sq_scout',
    queuedOrders: {},
    showFaintGrid: true,
    showCoords: true,
    lastReport: null,
    history: [],
    resolution: null,
  };
}

export function getNeighbors(
  nodeId: TacticalNodeId,
  gateChained: boolean,
  canEnterNarrowAlley: boolean
): TacticalNodeId[] {
  const out: TacticalNodeId[] = [];
  for (const edge of TACTICAL_EDGES) {
    if (edge.requiresUnchainedGate && gateChained) continue;
    if (edge.narrow && !canEnterNarrowAlley) continue;
    if (edge.from === nodeId) out.push(edge.to);
    else if (edge.to === nodeId) out.push(edge.from);
  }
  return out;
}

export function getReachableNodesForUnit(
  op: TacticalOperationState,
  unit: TacticalUnit
): TacticalNodeId[] {
  const rule = ROLE_RULES[unit.role];
  const maxSteps = unit.carryingWorkers > 0 ? 1 : rule.moveRange;
  const visited = new Set<TacticalNodeId>([unit.nodeId]);
  let frontier: TacticalNodeId[] = [unit.nodeId];

  for (let step = 0; step < maxSteps; step++) {
    const nextFrontier: TacticalNodeId[] = [];
    for (const current of frontier) {
      const neighbors = getNeighbors(current, op.gateChained, rule.canEnterNarrowAlley);
      for (const n of neighbors) {
        if (!visited.has(n)) {
          visited.add(n);
          nextFrontier.push(n);
        }
      }
    }
    frontier = nextFrontier;
  }

  visited.delete(unit.nodeId);
  return Array.from(visited);
}

export interface AvailableUnitOrder {
  id: string;
  kind: TacticalOrderKind;
  targetNodeId: TacticalNodeId;
  label: string;
  achieves: string;
  risks: string;
  cashCost: number;
  disabledReason?: string;
}

export function getAvailableOrdersForUnit(
  op: TacticalOperationState,
  unit: TacticalUnit,
  liquidCashAvailable: number
): AvailableUnitOrder[] {
  if (unit.side !== 'player' || unit.condition === 'extracted' || unit.condition === 'pinned') {
    return [];
  }

  const orders: AvailableUnitOrder[] = [];
  const reachable = getReachableNodesForUnit(op, unit);
  const directNeighbors = getNeighbors(unit.nodeId, op.gateChained, true);

  // Special Role: Specialist unchaining Front Gate B2
  if (
    unit.role === 'specialist' &&
    op.gateChained &&
    (unit.nodeId === 'b1_front_approach' || unit.nodeId === 'loading_bay')
  ) {
    orders.push({
      id: `ord_${unit.id}_unchain`,
      kind: 'unchain_gate',
      targetNodeId: 'loading_bay',
      label: 'Cut Chains at Front Gate (B2)',
      achieves: 'Opens Front Gate (B2) permanently so Guards & Escorts can enter Loading Bay.',
      risks: 'Alerts Loading Bay pickets immediately; exposed without Guard cover.',
      cashCost: 0,
    });
  }

  // Specialist securing trapped workers in North Office
  if (
    unit.role === 'specialist' &&
    unit.nodeId === 'north_office' &&
    op.workersInOffice > 0 &&
    unit.carryingWorkers === 0
  ) {
    orders.push({
      id: `ord_${unit.id}_secure`,
      kind: 'secure_workers',
      targetNodeId: 'north_office',
      label: `Gather & Shield ${op.workersInOffice} Riggers`,
      achieves: `Forms escorted column of ${op.workersInOffice} workers ready to move toward Extraction Pier (EX).`,
      risks: 'Escorting slows squad reach to 1 zone per exchange.',
      cashCost: 0,
    });
  }

  // Scout reconnoitring adjacent ? contacts
  if (unit.role === 'scout') {
    const unknownEnemies = op.units.filter((u) => u.side === 'enemy' && !u.observedByPlayer && u.cohesion > 0);
    if (unknownEnemies.length > 0) {
      orders.push({
        id: `ord_${unit.id}_recon`,
        kind: 'recon',
        targetNodeId: unit.nodeId,
        label: 'Reconnoitre Blind Spots',
        achieves: 'Reveals hidden (?) enemy squads cleanly without triggering ambush alerts.',
        risks: 'Squad holds current ground instead of advancing.',
        cashCost: 0,
      });
    }
  }

  // Escort / Extract if at Extraction Pier carrying workers
  if (unit.carryingWorkers > 0 && unit.nodeId === 'extraction_pier') {
    orders.push({
      id: `ord_${unit.id}_extract`,
      kind: 'escort_extract',
      targetNodeId: 'extraction_pier',
      label: `Board Launch & Extract ${unit.carryingWorkers} Workers`,
      achieves: 'Delivers all escorted workers safely onto the launch skiff.',
      risks: 'Completes extraction for this squad.',
      cashCost: 0,
    });
  }

  // Press adjacent occupied enemy node
  for (const enemy of op.units.filter((u) => u.side === 'enemy' && u.cohesion > 0)) {
    const isAdjacent =
      enemy.nodeId === unit.nodeId ||
      directNeighbors.includes(enemy.nodeId) ||
      (unit.nodeId === 'b1_front_approach' && enemy.nodeId === 'loading_bay' && !op.gateChained);
    if (isAdjacent) {
      orders.push({
        id: `ord_${unit.id}_press_${enemy.nodeId}`,
        kind: 'press_guard',
        targetNodeId: enemy.nodeId,
        label: `Press ${enemy.observedByPlayer ? enemy.callsign : '? Contact'} at ${TACTICAL_NODES[enemy.nodeId].coordLabel}`,
        achieves:
          unit.role === 'guard' || unit.role === 'enforcer'
            ? 'Reduces enemy cohesion (-1 to -2) and contests the room.'
            : 'Harasses defenders (-1 cohesion) while probing their guard.',
        risks:
          unit.role === 'scout' || unit.role === 'specialist'
            ? 'Fragile squad role risks bruised personnel in direct confrontation.'
            : 'Raises squad fatigue (+1) during close quarters.',
        cashCost: 0,
      });
    }
  }

  // Movement orders across legal open doors/alleys
  for (const dest of reachable) {
    const meta = TACTICAL_NODES[dest];
    const hasEnemy = op.units.some((u) => u.side === 'enemy' && u.cohesion > 0 && u.nodeId === dest);
    if (hasEnemy && (unit.role === 'scout' || unit.role === 'specialist')) {
      // Allow Specialist to still move to North Office if enemy isn't inside North Office, otherwise mark risk
    }
    const isExtraction = dest === 'extraction_pier' && unit.carryingWorkers > 0;
    orders.push({
      id: `ord_${unit.id}_move_${dest}`,
      kind: isExtraction ? 'escort_extract' : 'move',
      targetNodeId: dest,
      label: isExtraction
        ? `Escort ${unit.carryingWorkers} Workers → ${meta.label} (${meta.coordLabel})`
        : `Move → ${meta.label} (${meta.coordLabel})`,
      achieves: isExtraction
        ? 'Brings escorted riggers out onto the Timber Extraction Pier!'
        : `Advances into ${meta.label} along open corridor/doorway.`,
      risks: hasEnemy
        ? 'Enters an occupied enemy zone—expect immediate resistance.'
        : meta.narrowAlley
          ? 'Narrow stone alley restricts support from heavy Guards.'
          : 'Shifts squad position cleanly.',
      cashCost: 0,
    });
  }

  // Hold & Screen option
  orders.push({
    id: `ord_${unit.id}_hold`,
    kind: 'hold_cover',
    targetNodeId: unit.nodeId,
    label: `Hold Cover (${TACTICAL_NODES[unit.nodeId].coordLabel})`,
    achieves: 'Recovers +1 cohesion (up to max) and screens adjacent teammates.',
    risks: 'Yields initiative in uncontested lanes.',
    cashCost: 0,
  });

  // Emergency Reserve Flare / Bribe Decoy option (uses reserve budget if cash available)
  const reserveRemaining = Math.max(0, op.reserveBudgetMax - op.reserveSpent);
  if (reserveRemaining >= 60 && liquidCashAvailable >= 60) {
    // Kept concise; reserve use is strictly optional
  }

  return orders;
}

export function swapStagingAssignment(
  op: TacticalOperationState,
  slot: 'a1_alley_entry' | 'b1_front_approach' | 'c1_yard_approach',
  unitId: string
): TacticalOperationState {
  const next = structuredClone(op) as TacticalOperationState;
  const previousSlot = (Object.keys(next.stagingAssignments) as Array<
    'a1_alley_entry' | 'b1_front_approach' | 'c1_yard_approach'
  >).find((k) => next.stagingAssignments[k] === unitId);

  const displacedUnitId = next.stagingAssignments[slot];
  next.stagingAssignments[slot] = unitId;
  if (previousSlot && displacedUnitId) {
    next.stagingAssignments[previousSlot] = displacedUnitId;
  }

  for (const s of ['a1_alley_entry', 'b1_front_approach', 'c1_yard_approach'] as const) {
    const uid = next.stagingAssignments[s];
    if (uid) {
      const unit = next.units.find((u) => u.id === uid);
      if (unit) {
        unit.nodeId = s;
        unit.observedByEnemy = s === 'b1_front_approach';
      }
    }
  }
  return next;
}

export function resolveTacticalExchange(op: TacticalOperationState): {
  nextOp: TacticalOperationState;
  extraCashDelta: number;
} {
  const next = structuredClone(op) as TacticalOperationState;
  const orderedLines: string[] = [];
  const happenedLines: string[] = [];
  const observedLines: string[] = [];
  const uncertainLines: string[] = [];

  const orders = Object.values(next.queuedOrders);
  if (orders.length === 0) {
    // Default hold for ready squads if player confirms without individual orders
    for (const u of next.units) {
      if (u.side === 'player' && u.condition !== 'extracted' && u.condition !== 'pinned') {
        orderedLines.push(`${u.callsign}: Hold position at ${TACTICAL_NODES[u.nodeId].coordLabel}`);
      }
    }
  }

  // 1. Resolve player squad orders
  for (const order of orders) {
    const unit = next.units.find((u) => u.id === order.unitId);
    if (!unit || unit.condition === 'extracted') continue;
    orderedLines.push(`${unit.callsign}: ${order.label}`);

    if (order.kind === 'recon') {
      const unknown = next.units.filter((u) => u.side === 'enemy' && !u.observedByPlayer && u.cohesion > 0);
      for (const e of unknown) {
        e.observedByPlayer = true;
        observedLines.push(
          `Confirmed ${e.callsign} (${ROLE_RULES[e.role].label}, ${e.personnel} personnel) positioned at ${TACTICAL_NODES[e.nodeId].label} (${TACTICAL_NODES[e.nodeId].coordLabel}).`
        );
      }
      next.intelVerifiedCount += unknown.length;
      happenedLines.push(`${unit.callsign} peered past sightline corners without drawing fire.`);
      unit.condition = 'acted';
    } else if (order.kind === 'unchain_gate') {
      next.gateChained = false;
      unit.observedByEnemy = true;
      unit.condition = 'acted';
      happenedLines.push(
        `${unit.callsign} sheared the heavy chain lock on Front Gate (B2), swinging open the Loading Bay approach.`
      );
      observedLines.push('Front Gate (B2) is now open to Guards and rescue columns.');
    } else if (order.kind === 'secure_workers') {
      const count = next.workersInOffice;
      if (count > 0) {
        unit.carryingWorkers = count;
        next.workersInOffice = 0;
        const civ = next.units.find((u) => u.id === 'civ_workers');
        if (civ) civ.nodeId = unit.nodeId;
        happenedLines.push(
          `${unit.callsign} rallied all ${count} warehouse riggers inside North Office for extraction.`
        );
      }
      unit.condition = 'acted';
    } else if (order.kind === 'escort_extract') {
      unit.nodeId = 'extraction_pier';
      if (unit.carryingWorkers > 0) {
        next.workersEscorted += unit.carryingWorkers;
        happenedLines.push(
          `${unit.callsign} escorted ${unit.carryingWorkers} riggers onto the Timber Extraction Pier (EX).`
        );
        unit.carryingWorkers = 0;
        const civ = next.units.find((u) => u.id === 'civ_workers');
        if (civ) {
          civ.nodeId = 'extraction_pier';
          civ.condition = 'extracted';
        }
      }
      unit.condition = 'acted';
    } else if (order.kind === 'press_guard') {
      const enemy = next.units.find(
        (u) => u.side === 'enemy' && u.nodeId === order.targetNodeId && u.cohesion > 0
      );
      unit.observedByEnemy = true;
      unit.fatigue += 1;
      if (enemy) {
        enemy.observedByPlayer = true;
        const dmg = unit.role === 'enforcer' ? 2 : unit.role === 'guard' ? 1 : 1;
        enemy.cohesion = Math.max(0, enemy.cohesion - dmg);
        happenedLines.push(
          `${unit.callsign} pressed ${enemy.callsign} at ${TACTICAL_NODES[enemy.nodeId].coordLabel}, dropping their cohesion to ${enemy.cohesion}/${enemy.maxCohesion}.`
        );
        if (enemy.cohesion === 0) {
          enemy.condition = 'pinned';
          happenedLines.push(`${enemy.callsign} pulled back out of the warehouse lane.`);
        } else if (unit.role === 'scout' || unit.role === 'specialist') {
          const guarded = next.units.some(
            (g) =>
              g.side === 'player' &&
              g.id !== unit.id &&
              g.role === 'guard' &&
              (g.nodeId === unit.nodeId || getNeighbors(unit.nodeId, next.gateChained, true).includes(g.nodeId))
          );
          if (!guarded) {
            unit.cohesion = Math.max(1, unit.cohesion - 1);
            unit.condition = 'bruised';
            happenedLines.push(
              `Unescorted close contact bruised ${unit.callsign} (-1 cohesion).`
            );
          }
        }
      }
      if (unit.condition !== 'bruised') unit.condition = 'acted';
    } else if (order.kind === 'move') {
      unit.nodeId = order.targetNodeId;
      unit.condition = 'acted';
      // Moving adjacent to or into an enemy node reveals both sides honestly
      const adj = getNeighbors(unit.nodeId, next.gateChained, true);
      for (const e of next.units.filter((u) => u.side === 'enemy' && u.cohesion > 0)) {
        if (e.nodeId === unit.nodeId || adj.includes(e.nodeId)) {
          e.observedByPlayer = true;
          // Scout in alley doesn't trigger enemy awareness unless stepping right onto enemy node
          if (unit.role !== 'scout' || e.nodeId === unit.nodeId) {
            unit.observedByEnemy = true;
          }
          observedLines.push(
            `Sighted ${e.callsign} (${e.cohesion}/${e.maxCohesion} cohesion) at ${TACTICAL_NODES[e.nodeId].label}.`
          );
        }
      }
      if (unit.carryingWorkers > 0) {
        const civ = next.units.find((u) => u.id === 'civ_workers');
        if (civ) civ.nodeId = unit.nodeId;
      }
      happenedLines.push(
        `${unit.callsign} moved cleanly to ${TACTICAL_NODES[unit.nodeId].label} (${TACTICAL_NODES[unit.nodeId].coordLabel}).`
      );
    } else {
      unit.cohesion = Math.min(unit.maxCohesion, unit.cohesion + 1);
      unit.condition = 'ready';
      happenedLines.push(`${unit.callsign} held steady cover at ${TACTICAL_NODES[unit.nodeId].coordLabel}.`);
    }
  }

  // 2. Honest Enemy AI Response — ONLY reacts to observed player squads!
  const observedPlayers = next.units.filter(
    (u) => u.side === 'player' && u.observedByEnemy && u.condition !== 'extracted'
  );
  const activeEnemies = next.units.filter((u) => u.side === 'enemy' && u.cohesion > 0);
  if (observedPlayers.length === 0) {
    happenedLines.push(
      'Opposing pickets held their interior posts—unobserved flank squads remained undetected.'
    );
  } else {
    for (const enemy of activeEnemies) {
      const adj = getNeighbors(enemy.nodeId, next.gateChained, false);
      const engagedTarget = observedPlayers.find(
        (p) => p.nodeId === enemy.nodeId || adj.includes(p.nodeId)
      );
      if (engagedTarget) {
        // Check if player Guard screens the target
        const screened = next.units.some(
          (g) =>
            g.side === 'player' &&
            g.role === 'guard' &&
            (g.nodeId === engagedTarget.nodeId || adj.includes(g.nodeId))
        );
        if (engagedTarget.role === 'specialist' && !screened) {
          engagedTarget.cohesion = Math.max(1, engagedTarget.cohesion - 1);
          engagedTarget.condition = 'bruised';
          happenedLines.push(
            `${enemy.callsign} harassed unguarded ${engagedTarget.callsign} at ${TACTICAL_NODES[engagedTarget.nodeId].coordLabel}.`
          );
        } else {
          happenedLines.push(
            `${enemy.callsign} exchanged warnings with ${engagedTarget.callsign} across the cargo cover without breaking through.`
          );
        }
      }
    }
  }

  // Remaining unverified enemies note
  const remainingUnknown = next.units.filter((u) => u.side === 'enemy' && !u.observedByPlayer && u.cohesion > 0);
  if (remainingUnknown.length === 0) {
    uncertainLines.push('All warehouse & quay enemy positions are now verified.');
  } else {
    for (const unk of remainingUnknown) {
      uncertainLines.push(
        `Unidentified movement remains near ${TACTICAL_NODES[unk.nodeId].label} (${TACTICAL_NODES[unk.nodeId].coordLabel}).`
      );
    }
  }
  if (next.gateChained) {
    uncertainLines.push('Front Gate (B2) remains chained until a Specialist cuts it or parley opens it.');
  }

  next.queuedOrders = {};

  const activeEnemyCount = next.units.filter((u) => u.side === 'enemy' && u.cohesion > 0).length;
  const allWorkersSafe = next.workersEscorted >= next.workersTotal;
  const allEnemiesCleared = activeEnemyCount === 0;

  let decisionNowAvailable =
    'Issue next exchange orders, open Conflict Parley with Dante Reyes, or order a Controlled Withdrawal.';
  if (allWorkersSafe || allEnemiesCleared) {
    decisionNowAvailable =
      'Primary rescue & access objectives achieved—confirm Resolution to return to Headquarters with Commander Marcus.';
  } else if (next.exchange >= next.maxExchanges) {
    decisionNowAvailable =
      'Final exchange limit reached—choose Parley compromise or Controlled Withdrawal to preserve squads.';
  }

  const report: TacticalExchangeReport = {
    exchange: next.exchange,
    whatYouOrdered: orderedLines.length > 0 ? orderedLines : ['Held approach lanes.'],
    whatActuallyHappened: happenedLines,
    whatWasObserved:
      observedLines.length > 0
        ? observedLines
        : [`Workers in North Office: ${next.workersInOffice} · Workers at Pier EX: ${next.workersEscorted}/${next.workersTotal}`],
    whatRemainsUncertain: uncertainLines,
    decisionNowAvailable,
    positionalMath: `Exchange ${next.exchange}/${next.maxExchanges} · Workers Rescued ${next.workersEscorted}/${next.workersTotal} · Front Gate ${next.gateChained ? 'Chained' : 'Open'} · Active Enemy Squads ${activeEnemyCount}`,
  };

  next.lastReport = report;
  next.history.push(report);

  // Check auto-resolution condition (all 6 workers escorted OR all enemies cleared)
  if (allWorkersSafe || allEnemiesCleared) {
    next.resolution = buildResolutionDetails(next, 'success');
    next.step = 'resolution';
    return { nextOp: next, extraCashDelta: next.resolution.reserveRefunded + next.resolution.bountyEarned };
  }

  if (next.exchange >= next.maxExchanges) {
    // Cleanly offer resolution as compromise if >=1 worker rescued or gate opened, else withdrawn
    const outcome = next.workersEscorted > 0 || !next.gateChained ? 'compromise' : 'withdrawn';
    next.resolution = buildResolutionDetails(next, outcome);
    next.step = 'resolution';
    return { nextOp: next, extraCashDelta: next.resolution.reserveRefunded };
  }

  next.exchange += 1;
  next.step = 'report';
  return { nextOp: next, extraCashDelta: 0 };
}

export function buildResolutionDetails(
  op: TacticalOperationState,
  outcome: 'success' | 'compromise' | 'withdrawn'
): TacticalResolutionDetails {
  const unusedReserve = Math.max(0, op.reserveCommitted - op.reserveSpent);
  const bruisedSquads = op.units.filter((u) => u.side === 'player' && u.condition === 'bruised').length;
  const bountyEarned = outcome === 'success' ? 120 : 0;
  const reopenedDiscount = outcome === 'success' ? 150 : outcome === 'compromise' ? 100 : 0;

  const workersSafeText =
    outcome === 'success'
      ? `All ${op.workersTotal} trapped riggers escorted safely out of North Office to Extraction Pier (EX).`
      : op.workersEscorted > 0
        ? `${op.workersEscorted} of ${op.workersTotal} riggers escorted safely; remaining staff departed under parley truce.`
        : outcome === 'compromise'
          ? `All ${op.workersTotal} riggers released safely under Dante Reyes’s parley ceasefire.`
          : `${op.workersInOffice} riggers remain sheltered inside North Office; no casualties sustained during pull-back.`;

  const accessText =
    outcome === 'success'
      ? `${op.gateChained ? 'Back alley & East Quay secured' : 'Front Gate (B2) unchained'} and opposing pickets cleared from ${op.businessName}.`
      : outcome === 'compromise'
        ? 'Wharfage gates reopened under shared daytime mooring terms.'
        : 'Pickets still hold the Loading Bay; commercial settlement remains available at Headquarters.';

  const personnelText =
    bruisedSquads > 0
      ? `${bruisedSquads} squad(s) sustained minor bruises and will rest next round; zero permanent casualties.`
      : 'All deployed squads extracted intact with full readiness.';

  const damageText =
    outcome === 'withdrawn'
      ? `No structural damage to ${op.businessName}, though the -$120/rd stoppage stays active until settled.`
      : `${op.businessName} rigging loft & cranes intact; normal winter mooring shifts resume immediately.`;

  const treasuryText = `Entry charter: $${op.entryCostPaid} spent · Unused reserve refunded: +$${unusedReserve}${
    bountyEarned > 0 ? ` · Recovered cargo bounty: +$${bountyEarned}` : ''
  }.`;

  return {
    outcome,
    headline:
      outcome === 'success'
        ? 'Operation Resolved — Workers Extracted & Quay Secured'
        : outcome === 'compromise'
          ? 'Compromise Reached — Quay Reopened Under Truce'
          : 'Controlled Withdrawal — Squads Extracted Intact',
    workersRescued: workersSafeText,
    accessSecured: accessText,
    personnelStatus: personnelText,
    businessDamage: damageText,
    treasuryAndRefund: treasuryText,
    commercialDeliveryNote:
      'Separate Ledger Note: Clearing Saltwind Warehouse & Quay does NOT auto-fulfill unrelated Grain Exchange or district delivery obligations.',
    entryCostPaid: op.entryCostPaid,
    reserveRefunded: unusedReserve,
    bountyEarned,
    reopenedDiscount,
  };
}
