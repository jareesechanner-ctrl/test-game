import {
  createInitialAdviserFollowUps,
  getBusinessIds,
  getDistrictIds,
} from './data';
import {
  getActionAvailability,
  getBusinessAccounting,
  getDefaultCommercialState,
  getDistrictControlClan,
  getDistrictImprovementAvailability,
  getEffectivePurchasePrice,
  getOperatorClan,
  getOwnershipShare,
  getProjectedNextUpgradeNetDelta,
  getSectorCapacitySummary,
  getSectorMarketBreakdown,
} from './economy';
import { createEncounterState, resolveEncounterOrder } from './encounter';
import { generateRoundEvents } from './events';
import { createInitialObjectives, evaluateObjectives } from './objectives';
import { runRivalTurn } from './rival';
import {
  buildInitialConnectedContract,
  buildInitialDiplomacy,
  buildInitialFamilies,
  buildInitialPolitics,
  buildInitialRecruits,
  buildOpeningObligations,
  buildRoundVisitors,
  buildScenarioBusinesses,
  buildScenarioDistricts,
  CLAN_SPECS,
  FAMILY_PROFILES,
  MAP_CONFIGS,
  pickRivalClan,
  rollRandomSetupConfig,
} from './scenarios';
import { SAVE_VERSION } from './storage';
import {
  buildResolutionDetails,
  createTacticalOperationState,
  resolveTacticalExchange,
  swapStagingAssignment,
} from './tactical';
import {
  AdviserId,
  BusinessCommercialState,
  BusinessId,
  CampaignDuration,
  ClanId,
  DecisionRecord,
  DistrictId,
  EncounterOrderId,
  FamilyActorState,
  FamilyProfileId,
  GameState,
  MandateDiscretion,
  MapId,
  MatchMode,
  NegotiationDraft,
  PendingDecisionModal,
  PlayScene,
  PreCommitmentNote,
  ProposalKind,
  ReturningReport,
  RoundSummary,
  SideLedgerBreakdown,
  TacticalQueuedOrder,
} from './types';

export { SAVE_VERSION };

function cleanNote(note?: PreCommitmentNote): PreCommitmentNote | undefined {
  if (!note) return undefined;
  const expected = note.expected.trim();
  const evidence = note.evidence.trim();
  const reconsiderIf = note.reconsiderIf.trim();
  if (!expected && !evidence && !reconsiderIf) return undefined;
  return { expected, evidence, reconsiderIf };
}

function pushDecision(next: GameState, record: DecisionRecord): void {
  next.lastReceipt = record;
  next.decisionHistory.unshift(record);
  next.objectives = evaluateObjectives(next, false);
}

function resolveMatchingVisitors(next: GameState, businessId: BusinessId, summary: string): void {
  for (const vis of next.hqVisitors) {
    if (vis.businessId === businessId && !vis.resolved) {
      vis.resolved = true;
      vis.resolvedSummary = summary;
    }
  }
}

export interface SetupOptions {
  seed?: number;
  mapId?: MapId;
  matchMode?: MatchMode;
  duration?: CampaignDuration;
  familyProfileId?: FamilyProfileId;
  rivalClan?: ClanId;
  startImmediately?: boolean;
}

export function createConfiguredGameState(options: SetupOptions = {}): GameState {
  const rolled = rollRandomSetupConfig(options.seed);
  const seed = options.seed ?? rolled.seed;
  const mapId = options.mapId ?? rolled.mapId;
  const matchMode: MatchMode = options.matchMode ?? 'four_family';
  const maxRounds: CampaignDuration = options.duration ?? 20;
  const familyProfileId = options.familyProfileId ?? rolled.familyProfileId;
  const profile = FAMILY_PROFILES[familyProfileId];
  const playerClan = profile.clanId;
  const rivalClan =
    options.rivalClan && options.rivalClan !== playerClan
      ? options.rivalClan
      : pickRivalClan(playerClan, seed);

  const playerSpec = CLAN_SPECS[playerClan];
  const rivalSpec = CLAN_SPECS[rivalClan];
  const districts = buildScenarioDistricts(mapId, matchMode);
  const businesses = buildScenarioBusinesses(mapId, familyProfileId, rivalClan, seed, matchMode);
  const obligations = buildOpeningObligations(familyProfileId);
  const { families, activeClanOrder } = buildInitialFamilies(
    playerClan,
    rivalClan,
    familyProfileId,
    matchMode
  );
  const diplomacy = buildInitialDiplomacy(playerClan);
  const recruits = buildInitialRecruits();
  const politics = buildInitialPolitics(matchMode, maxRounds);
  const connectedContract = buildInitialConnectedContract(maxRounds);

  const visitors = buildRoundVisitors({
    round: 1,
    mapId,
    rivalFamilyName: rivalSpec.familyName,
    businesses,
    investigateCost: profile.investigateCost,
    slipwayActive: false,
    slipwayResolved: false,
    connectedContract,
    politics,
  });

  const startImmediately = options.startImmediately ?? true;

  return {
    version: SAVE_VERSION,
    seed,
    matchMode,
    mapId,
    familyProfileId,
    playerClan,
    rivalClan,
    playerFamilyName: playerSpec.familyName,
    rivalFamilyName: rivalSpec.familyName,
    playerHeadName: playerSpec.headName,
    rivalHeadName: rivalSpec.headName,

    phase: startImmediately ? 'PLAYING' : 'TITLE_MENU',
    round: 1,
    maxRounds,
    actionsRemaining: 2,
    maxActionsPerRound: 2,

    playerCash: profile.startingCash,
    rivalCash: profile.rivalStartingCash,

    playerTeamsAvailable: profile.startingTeams,
    playerTeamsMax: profile.startingTeams,
    playerTeamsRecovering: 0,
    playerTeamStrainCount: 0,
    playerTeamDisruptedRounds: 0,

    playerOpCostReduction: 0,
    playerInvestigateCost: profile.investigateCost,
    playerCharterActive: false,
    playerWatchPatrolActive: profile.startingWatchShields > 0,
    playerWatchShieldCharges: profile.startingWatchShields,
    playerSilasLeverageReady: profile.startingVoucher > 0,
    playerSilasPurchaseVoucher: profile.startingVoucher,
    playerAuditShield: false,

    rivalDisputesFundedCount: 0,

    businesses,
    districts,
    obligations,

    families,
    activeClanOrder,
    diplomacy,
    agreements: [],
    connectedContract,
    recruits,
    activeEvents: [],
    politics,

    selectedBusinessId: 'harbor_coldhouse',
    activeAdviserId: 'elena',

    hqVisitors: visitors,
    returningReports: [],
    hqDraft: {
      activeScene: 'hq',
      selectedVisitorIndex: 0,
      negotiationDraft: null,
      expectationNote: { expected: '', evidence: '', reconsiderIf: '' },
    },

    adviserFollowUps: createInitialAdviserFollowUps(rivalSpec.familyName, maxRounds),
    pendingFollowUpId: null,
    pendingModal: null,
    encounter: null,
    tactical: null,

    rivalLastMoves: [],
    lastRoundSummary: null,
    recentLog: [
      `Round 1/${maxRounds} opened in ${MAP_CONFIGS[mapId].name} (${matchMode === 'four_family' ? '4-Family Metropolis' : '2-Family Classic'}). ${playerSpec.familyName} (${profile.title}, $${profile.startingCash.toLocaleString()}) enters play.`,
    ],

    decisionHistory: [],
    lastReceipt: null,
    objectives: createInitialObjectives(
      rivalSpec.familyName,
      districts.old_quay.name,
      businesses.saltwind_chandlery.shortName,
      maxRounds,
      matchMode
    ),

    slipwayConflictStatus: 'pending',
    slipwayDeadlineRound: 4,
  };
}

export function createInitialGameState(startImmediately = false): GameState {
  return createConfiguredGameState({
    matchMode: 'four_family',
    duration: 20,
    startImmediately,
  });
}

export function startMatch(state: GameState): GameState {
  if (state.phase !== 'TITLE_MENU') return state;
  return { ...state, phase: 'PLAYING' };
}

export function setActiveScene(state: GameState, scene: PlayScene): GameState {
  return {
    ...state,
    hqDraft: {
      ...state.hqDraft,
      activeScene: scene,
    },
  };
}

export function selectVisitorIndex(state: GameState, index: number): GameState {
  const bounded = Math.max(0, Math.min(Math.max(0, state.hqVisitors.length - 1), index));
  const vis = state.hqVisitors[bounded];
  return {
    ...state,
    selectedBusinessId: vis?.businessId ?? state.selectedBusinessId,
    hqDraft: {
      ...state.hqDraft,
      selectedVisitorIndex: bounded,
    },
  };
}

export function updateHqExpectationNote(state: GameState, note: PreCommitmentNote): GameState {
  return {
    ...state,
    hqDraft: {
      ...state.hqDraft,
      expectationNote: note,
    },
  };
}

export function updateNegotiationDraft(
  state: GameState,
  draft: NegotiationDraft | null
): GameState {
  return {
    ...state,
    hqDraft: {
      ...state.hqDraft,
      negotiationDraft: draft,
    },
  };
}

export function askVisitorQuestion(
  state: GameState,
  visitorId: string,
  questionId: string
): GameState {
  const next = structuredClone(state) as GameState;
  const visitor = next.hqVisitors.find((v) => v.id === visitorId);
  if (!visitor) return state;
  if (visitor.askedQuestionIds.includes(questionId)) return state;
  const q = visitor.questions.find((item) => item.id === questionId);
  if (!q) return state;

  visitor.askedQuestionIds.push(questionId);
  if (q.revealsFact && !visitor.confirmedFacts.includes(q.revealsFact)) {
    visitor.confirmedFacts.push(q.revealsFact);
    if (visitor.businessId && next.businesses[visitor.businessId]) {
      const b = next.businesses[visitor.businessId];
      if (!b.verifiedFacts.includes(q.revealsFact)) {
        b.verifiedFacts.push(q.revealsFact);
      }
    }
  }
  if (q.clearsUncertainty && visitor.businessId && next.businesses[visitor.businessId]) {
    const b = next.businesses[visitor.businessId];
    if (!b.verifiedFacts.includes(q.clearsUncertainty)) {
      b.verifiedFacts.push(q.clearsUncertainty);
    }
  }
  if (q.unlocksDiscount && visitor.businessId && next.businesses[visitor.businessId]) {
    next.businesses[visitor.businessId].playerPurchaseDiscount = Math.max(
      next.businesses[visitor.businessId].playerPurchaseDiscount,
      q.unlocksDiscount
    );
  }
  return next;
}

export function dismissVisitor(state: GameState, visitorId: string): GameState {
  const next = structuredClone(state) as GameState;
  const idx = next.hqVisitors.findIndex((v) => v.id === visitorId);
  if (idx === -1) return state;
  next.hqVisitors[idx].resolved = true;
  next.hqVisitors[idx].resolvedSummary = 'Kept under advisement (0 actions, $0).';
  const nextUnresolved = next.hqVisitors.findIndex((v, i) => i > idx && !v.resolved);
  if (nextUnresolved !== -1) {
    next.hqDraft.selectedVisitorIndex = nextUnresolved;
  }
  return next;
}

export function selectBusiness(state: GameState, businessId: BusinessId): GameState {
  if (!state.businesses[businessId]) return state;
  return { ...state, selectedBusinessId: businessId };
}

export function selectAdviser(state: GameState, adviserId: AdviserId): GameState {
  return { ...state, activeAdviserId: adviserId };
}

export function openPendingModal(
  state: GameState,
  kind: ProposalKind,
  businessId: BusinessId,
  options?: { targetClan?: ClanId; stakePercent?: 25 | 50; sector?: 'shipping' | 'storage' }
): GameState {
  if (state.phase !== 'PLAYING' || state.pendingFollowUpId !== null) return state;
  const b = state.businesses[businessId] ?? Object.values(state.businesses)[0];
  if (!b) return state;
  const opClan = getOperatorClan(b, state);
  const targetClan: ClanId | undefined =
    options?.targetClan ?? (opClan !== 'independent' && opClan !== state.playerClan ? opClan : state.rivalClan);
  const avail = getActionAvailability(state, b.id);
  const fullBuy = getEffectivePurchasePrice(b, state, 'player');
  const existing = state.hqDraft.negotiationDraft;
  const canReuseExisting =
    existing &&
    existing.businessId === b.id &&
    existing.kind === kind &&
    existing.targetClan === targetClan &&
    existing.stakePercent === options?.stakePercent;

  let draft: NegotiationDraft;
  if (canReuseExisting) {
    draft = existing;
  } else if (kind === 'buy') {
    draft = {
      businessId: b.id,
      kind,
      upfrontCash: Math.max(250, fullBuy - b.counterOfferDiscount),
      recurringPerRound: b.counterOfferStipendPerRound,
      rounds: b.counterOfferRounds,
    };
  } else if (kind === 'dispute') {
    draft = {
      businessId: b.id,
      kind,
      upfrontCash: b.disruption?.counterSettleCost ?? 120,
      recurringPerRound: b.disruption?.counterStipendPerRound ?? 35,
      rounds: b.disruption?.counterStipendRounds ?? 3,
    };
  } else if (kind === 'rival_acquire') {
    draft = {
      businessId: b.id,
      kind,
      targetClan,
      upfrontCash: avail.canProposeAcquisition.referenceValue,
      recurringPerRound: 40,
      rounds: 3,
    };
  } else if (kind === 'rival_stake') {
    const pct: 25 | 50 = options?.stakePercent ?? 25;
    draft = {
      businessId: b.id,
      kind,
      targetClan,
      stakePercent: pct,
      upfrontCash: pct === 50 ? avail.canBuyStake.price50 : avail.canBuyStake.price25,
      recurringPerRound: 0,
      rounds: 0,
    };
  } else if (kind === 'rival_jv') {
    draft = {
      businessId: b.id,
      kind,
      targetClan,
      upfrontCash: avail.canProposeJV.cost,
      recurringPerRound: 0,
      rounds: 0,
    };
  } else if (kind === 'rival_merger') {
    const acc = getBusinessAccounting(b, state);
    draft = {
      businessId: b.id,
      kind,
      targetClan,
      upfrontCash: Math.round(acc.resaleTotal * 0.9),
      recurringPerRound: 30,
      rounds: 3,
    };
  } else if (kind === 'rival_lease') {
    const sector = options?.sector ?? (b.sector === 'storage' ? 'storage' : 'shipping');
    draft = {
      businessId: b.id,
      kind,
      targetClan,
      sector,
      upfrontCash: 60,
      recurringPerRound: 65,
      rounds: 3,
    };
  } else {
    const rel = targetClan ? state.diplomacy?.[targetClan] : undefined;
    draft = {
      businessId: b.id,
      kind: 'rival_truce',
      targetClan,
      upfrontCash: (rel?.standing ?? 0) >= 20 ? 60 : 120,
      recurringPerRound: 0,
      rounds: 3,
    };
  }

  const pending: PendingDecisionModal = {
    kind,
    businessId: b.id,
    targetClan,
    stakePercent: options?.stakePercent,
    sector: draft.sector,
  };

  return {
    ...state,
    selectedBusinessId: b.id,
    pendingModal: pending,
    hqDraft: {
      ...state.hqDraft,
      negotiationDraft: draft,
    },
  };
}

export function closePendingModal(state: GameState): GameState {
  return { ...state, pendingModal: null };
}

export interface NegotiationContext {
  kind: ProposalKind;
  subjectLabel: string;
  counterpartName: string;
  counterpartRole: string;
  counterpartClan: ClanId | 'independent';
  ownershipControlTransfer: string;
  whatEachPartyReceives: string[];
  disclosedValuationReference: string;
  theirAskingTerms: {
    upfrontCash: number;
    recurringPerRound: number;
    rounds: number;
    summary: string;
  };
  actionCost: number;
  standing: number;
  canSubmitNow: boolean;
  blockedReason: string;
}

export interface NegotiationValuationBreakdown {
  yourWeightedOffer: number;
  counterpartAskValue: number;
  acceptanceFloor: number;
  counterFloor: number;
  likelihoodPct: number;
  strategyLabel: string;
  strategyFactors: string[];
  controlOutcome: string;
}

export interface NegotiationEvaluation {
  status: 'accepted' | 'rejected' | 'counteroffer';
  headline: string;
  summary: string;
  counterTerms?: {
    upfrontCash: number;
    recurringPerRound: number;
    rounds: number;
  };
  whatEachPartyReceives: string[];
  relationshipDelta: number;
  valuation: NegotiationValuationBreakdown;
}

function grantDiplomacyStanding(next: GameState, clanId: ClanId, delta: number): number {
  const rel = next.diplomacy?.[clanId];
  if (!rel || delta === 0) return 0;
  if (delta > 0) {
    const lastBonus = rel.lastAgreementStandingRound ?? -99;
    if (next.round - lastBonus < 2) {
      return 0; // Cooldown prevents infinite truce/lease relationship farming
    }
    rel.lastAgreementStandingRound = next.round;
  }
  const before = rel.standing;
  rel.standing = Math.max(-100, Math.min(100, rel.standing + delta));
  rel.lastContactRound = next.round;
  return rel.standing - before;
}

export function buildNegotiationContext(
  state: GameState,
  pending: PendingDecisionModal
): NegotiationContext {
  const b = state.businesses[pending.businessId] ?? Object.values(state.businesses)[0];
  const acc = getBusinessAccounting(b, state);
  const roundsLeft = Math.max(1, state.maxRounds - state.round + 1);
  const opClan = getOperatorClan(b, state);
  const targetClan =
    pending.targetClan ?? (opClan !== 'independent' && opClan !== state.playerClan ? opClan : state.rivalClan);
  const targetSpec = CLAN_SPECS[targetClan];
  const rel = state.diplomacy?.[targetClan];
  const standing = rel?.standing ?? 0;
  const fullBuy = getEffectivePurchasePrice(b, state, 'player');
  const avail = getActionAvailability(state, b.id);

  if (pending.kind === 'buy') {
    const counterUp = Math.max(250, fullBuy - b.counterOfferDiscount);
    return {
      kind: 'buy',
      subjectLabel: `Acquire ${b.name}`,
      counterpartName: b.proprietorName,
      counterpartRole: b.proprietorRole,
      counterpartClan: 'independent',
      ownershipControlTransfer: `100% Ownership & Operational Control transfers to ${state.playerFamilyName}.`,
      whatEachPartyReceives: [
        `${state.playerFamilyName}: Full deed, +$${acc.netIncome}/rd projected net, +$${acc.resaleTotal} resale value.`,
        `${b.proprietorName}: Agreed upfront payout plus any multi-round guarantee.`,
      ],
      disclosedValuationReference: `Asking $${fullBuy} · Resale $${acc.resaleTotal} · Est. ${Math.min(5, roundsLeft)}-rd net ~$${Math.max(0, acc.netIncome) * Math.min(5, roundsLeft)}`,
      theirAskingTerms: {
        upfrontCash: fullBuy,
        recurringPerRound: 0,
        rounds: 0,
        summary: `Asking $${fullBuy} upfront, or ${counterUp} + $${b.counterOfferStipendPerRound}/rd × ${b.counterOfferRounds} rds.`,
      },
      actionCost: 1,
      standing: 0,
      canSubmitNow: state.actionsRemaining > 0,
      blockedReason: state.actionsRemaining <= 0 ? 'No actions remaining this round.' : '',
    };
  }

  if (pending.kind === 'dispute') {
    const d = b.disruption;
    const settle = d?.settleCost ?? 190;
    return {
      kind: 'dispute',
      subjectLabel: `Settle Dispute: ${d?.title ?? b.shortName}`,
      counterpartName: b.proprietorName,
      counterpartRole: b.proprietorRole,
      counterpartClan: 'independent',
      ownershipControlTransfer: `Clears active disruption on ${b.shortName}; ownership unchanged.`,
      whatEachPartyReceives: [
        `${state.playerFamilyName}: Restores +$${d?.incomePenalty ?? 0}/rd lost revenue immediately.`,
        `Claimants / Brokers: Settlement cash plus any agreed escort stipend.`,
      ],
      disclosedValuationReference: `Penalty -$${d?.incomePenalty ?? 0}/rd · Direct repair $${avail.canRepair.cost}`,
      theirAskingTerms: {
        upfrontCash: settle,
        recurringPerRound: 0,
        rounds: 0,
        summary: `Full settlement $${settle}, or counter $${d?.counterSettleCost ?? 110} + $${d?.counterStipendPerRound ?? 35}/rd × ${d?.counterStipendRounds ?? 3} rds.`,
      },
      actionCost: 1,
      standing: 0,
      canSubmitNow: Boolean(d) && state.actionsRemaining > 0,
      blockedReason: !d ? 'No active dispute.' : state.actionsRemaining <= 0 ? 'No actions remaining.' : '',
    };
  }

  if (pending.kind === 'rival_acquire') {
    const dist = state.districts[b.districtId];
    const isCompletedJewel =
      dist &&
      dist.improvementOwnerClan === targetClan &&
      getDistrictControlClan(state, b.districtId) === targetClan;
    const baseAssetVal = acc.resaleTotal + Math.max(0, acc.netIncome) * Math.min(3, roundsLeft);
    const askMultiplier = isCompletedJewel ? 1.52 : 1.22;
    const refVal = Math.max(avail.canProposeAcquisition.referenceValue, Math.round(baseAssetVal * askMultiplier));
    const askUpfront = Math.round(refVal * 0.88);
    return {
      kind: 'rival_acquire',
      subjectLabel: `Full Takeover Proposal: ${b.name}`,
      counterpartName: targetSpec.headName,
      counterpartRole: `Head of ${targetSpec.familyName}`,
      counterpartClan: targetClan,
      ownershipControlTransfer: `100% Title & Operator control transfers from ${targetSpec.familyName} to ${state.playerFamilyName}.`,
      whatEachPartyReceives: [
        `${state.playerFamilyName}: Full control (+$${acc.netIncome}/rd net, $${acc.resaleTotal} resale).`,
        `${targetSpec.familyName}: Upfront treasury payout + recurring buyout installments.`,
      ],
      disclosedValuationReference: `Resale $${acc.resaleTotal} · Est. ${Math.min(3, roundsLeft)}-rd earnings $${Math.max(0, acc.netIncome) * Math.min(3, roundsLeft)} · Strategic Ask ~$${refVal}`,
      theirAskingTerms: {
        upfrontCash: askUpfront,
        recurringPerRound: 55,
        rounds: 3,
        summary: `${targetSpec.headName} demands $${askUpfront} upfront + $55/rd × 3 rds${isCompletedJewel ? ` (protects completed ${dist.name} anchor)` : ''}.`,
      },
      actionCost: 1,
      standing,
      canSubmitNow: state.actionsRemaining > 0,
      blockedReason: state.actionsRemaining <= 0 ? 'No actions remaining this round.' : '',
    };
  }

  if (pending.kind === 'rival_stake') {
    const pct = pending.stakePercent ?? 25;
    const price = pct === 50 ? avail.canBuyStake.price50 : avail.canBuyStake.price25;
    return {
      kind: 'rival_stake',
      subjectLabel: `${pct}% Equity Stake: ${b.name}`,
      counterpartName: targetSpec.headName,
      counterpartRole: `Head of ${targetSpec.familyName}`,
      counterpartClan: targetClan,
      ownershipControlTransfer:
        pct === 50 && getOwnershipShare(b, state.playerClan, state) + 50 >= 51
          ? `Adds ${pct}% equity (grants majority operator control to ${state.playerFamilyName}).`
          : `Adds ${pct}% minority equity share; ${targetSpec.familyName} retains operational command.`,
      whatEachPartyReceives: [
        `${state.playerFamilyName}: ${pct}% of net profits (~+$${Math.round((acc.netIncome * pct) / 100)}/rd) and ${pct}% resale asset.`,
        `${targetSpec.familyName}: Immediate liquid capital without full divestment.`,
      ],
      disclosedValuationReference: `Reference equity price $${price} (${pct}% of $${acc.resaleTotal} resale + operating stream)`,
      theirAskingTerms: {
        upfrontCash: price,
        recurringPerRound: 0,
        rounds: 0,
        summary: `${targetSpec.headName} considers ${pct}% equity placements around $${price} when standing >= -25.`,
      },
      actionCost: 1,
      standing,
      canSubmitNow: state.actionsRemaining > 0 && standing >= -25,
      blockedReason:
        standing < -25
          ? `${targetSpec.familyName} standing (${standing}) is below -25.`
          : state.actionsRemaining <= 0
            ? 'No actions remaining.'
            : '',
    };
  }

  if (pending.kind === 'rival_jv') {
    const isIndep = opClan === 'independent';
    return {
      kind: 'rival_jv',
      subjectLabel: `50/50 Joint Venture: ${b.name}`,
      counterpartName: targetSpec.headName,
      counterpartRole: `Head of ${targetSpec.familyName}`,
      counterpartClan: targetClan,
      ownershipControlTransfer: isIndep
        ? `Jointly acquires ${b.shortName} 50/50 (${state.playerFamilyName} operates; ${targetSpec.familyName} co-funds).`
        : `Converts ${b.shortName} into a 50/50 co-venture (${state.playerFamilyName} assumes joint operator desk).`,
      whatEachPartyReceives: [
        `${state.playerFamilyName}: 50% equity + operational seat (~+$${Math.round(acc.netIncome * 0.5)}/rd).`,
        `${targetSpec.familyName}: 50% equity share + capital inflow.`,
      ],
      disclosedValuationReference: `Joint Venture capital ref $${avail.canProposeJV.cost} · ${targetSpec.familyName} cash $${state.families[targetClan]?.cash ?? 0}`,
      theirAskingTerms: {
        upfrontCash: avail.canProposeJV.cost,
        recurringPerRound: 0,
        rounds: 0,
        summary: `Balanced 50/50 capital contribution around $${avail.canProposeJV.cost} upfront.`,
      },
      actionCost: 1,
      standing,
      canSubmitNow: state.actionsRemaining > 0 && standing >= -25,
      blockedReason:
        standing < -25
          ? `${targetSpec.familyName} standing (${standing}) must be -25 or better.`
          : state.actionsRemaining <= 0
            ? 'No actions remaining.'
            : '',
    };
  }

  if (pending.kind === 'rival_merger') {
    const mergeRef = Math.round(acc.resaleTotal * 0.9);
    return {
      kind: 'rival_merger',
      subjectLabel: `Consolidation Merger (75/25): ${b.name}`,
      counterpartName: targetSpec.headName,
      counterpartRole: `Head of ${targetSpec.familyName}`,
      counterpartClan: targetClan,
      ownershipControlTransfer: `Transfers 75% majority control to ${state.playerFamilyName}; ${targetSpec.familyName} retains 25% minority dividend.`,
      whatEachPartyReceives: [
        `${state.playerFamilyName}: 75% net income (~+$${Math.round(acc.netIncome * 0.75)}/rd) + 75% resale + operator authority.`,
        `${targetSpec.familyName}: Upfront merger buyout + 25% retained dividend + staff integration covenant.`,
      ],
      disclosedValuationReference: `75% asset base $${Math.round(acc.resaleTotal * 0.75)} · Merger ref $${mergeRef}`,
      theirAskingTerms: {
        upfrontCash: mergeRef,
        recurringPerRound: 30,
        rounds: 3,
        summary: `75% merger around $${mergeRef} cash + $30/rd × 3 rds staff covenant (requires warm standing).`,
      },
      actionCost: 1,
      standing,
      canSubmitNow: state.actionsRemaining > 0,
      blockedReason: state.actionsRemaining <= 0 ? 'No actions remaining.' : '',
    };
  }

  if (pending.kind === 'rival_lease') {
    const sector = pending.sector ?? (b.sector === 'storage' ? 'storage' : 'shipping');
    return {
      kind: 'rival_lease',
      subjectLabel: `Supply Access Lease (${sector === 'shipping' ? 'Shipping' : 'Cold Storage'})`,
      counterpartName: targetSpec.headName,
      counterpartRole: `Head of ${targetSpec.familyName}`,
      counterpartClan: targetClan,
      ownershipControlTransfer: `No title transfer — unlocks +2 ${sector} capacity units for export tenders.`,
      whatEachPartyReceives: [
        `${state.playerFamilyName}: +2 leased ${sector} capacity units for 3 rounds.`,
        `${targetSpec.familyName}: Filing fee + recurring per-round berth/vault rent.`,
      ],
      disclosedValuationReference: `Market berth rate: $60 filing + $65/rd × 3 rds ($255 total).`,
      theirAskingTerms: {
        upfrontCash: 60,
        recurringPerRound: 65,
        rounds: 3,
        summary: `$60 filing + $65/rd × 3 rds (0 city actions).`,
      },
      actionCost: 0,
      standing,
      canSubmitNow: standing >= -25,
      blockedReason: standing < -25 ? `Standing (${standing}) too hostile for access lease.` : '',
    };
  }

  const truceFee = standing >= 20 ? 60 : standing < -20 ? 150 : 120;
  return {
    kind: 'rival_truce',
    subjectLabel: `Non-Aggression Truce with ${targetSpec.familyName}`,
    counterpartName: targetSpec.headName,
    counterpartRole: `Head of ${targetSpec.familyName}`,
    counterpartClan: targetClan,
    ownershipControlTransfer: `No business transfer — freezes commercial disruptions between both houses.`,
    whatEachPartyReceives: [
      `${state.playerFamilyName}: Protection from ${targetSpec.familyName} commercial disruptions for 3 rounds.`,
      `${targetSpec.familyName}: Peace filing bond + bilateral non-aggression assurance.`,
    ],
    disclosedValuationReference: `Standard peace bond $${truceFee} (0 city actions).`,
    theirAskingTerms: {
      upfrontCash: truceFee,
      recurringPerRound: 0,
      rounds: 3,
      summary: `$${truceFee} upfront peace bond for 3 rounds (0 city actions).`,
    },
    actionCost: 0,
    standing,
    canSubmitNow: (rel?.truceRoundsRemaining ?? 0) === 0,
    blockedReason:
      (rel?.truceRoundsRemaining ?? 0) > 0
        ? `Truce already active (${rel?.truceRoundsRemaining} rds remaining).`
        : '',
  };
}

export function evaluateNegotiationProposal(
  state: GameState,
  draft: NegotiationDraft
): NegotiationEvaluation {
  const b = state.businesses[draft.businessId] ?? Object.values(state.businesses)[0];
  const acc = getBusinessAccounting(b, state);
  const roundsLeft = Math.max(1, state.maxRounds - state.round + 1);
  const opClan = getOperatorClan(b, state);
  const targetClan: ClanId =
    draft.targetClan ?? (opClan !== 'independent' && opClan !== state.playerClan ? opClan : state.rivalClan);
  const targetSpec = CLAN_SPECS[targetClan];
  const rel = state.diplomacy?.[targetClan];
  const standing = rel?.standing ?? 0;
  const targetActor = state.families?.[targetClan];
  const targetOwnedCount = getBusinessIds(state).filter(
    (id) => getOperatorClan(state.businesses[id], state) === targetClan
  ).length;
  const weightedOffer =
    draft.upfrontCash + Math.round(draft.recurringPerRound * draft.rounds * 0.78);
  const personality = targetActor?.personality ?? targetSpec.personality;
  const strategyLabelMap: Record<FamilyActorState['personality'], string> = {
    mercantile: 'Mercantile Liquidity & Margin Discipline',
    civic: 'Civic Prestige & District Anchor Protection',
    enforcer: 'Territory Honor & Leverage Hardball',
    broker: 'Broker Arbitrage & Structured Risk',
  };
  const strategyLabel = strategyLabelMap[personality];

  const computeLikelihood = (offer: number, counterFloor: number, acceptFloor: number, hardBlock = false): number => {
    if (hardBlock) return 5;
    if (offer >= acceptFloor) return 96;
    if (offer >= counterFloor) {
      const ratio = (offer - counterFloor) / Math.max(1, acceptFloor - counterFloor);
      return Math.round(45 + ratio * 38);
    }
    const ratio = offer / Math.max(1, counterFloor);
    return Math.max(6, Math.min(35, Math.round(ratio * 34)));
  };

  if (draft.kind === 'buy') {
    const fullPrice = getEffectivePurchasePrice(b, state, 'player');
    const minUpfront = Math.max(250, fullPrice - b.counterOfferDiscount - 40);
    const counterFloor = Math.round(fullPrice * 0.82);
    const valBase = (status: 'accepted' | 'rejected' | 'counteroffer'): NegotiationValuationBreakdown => ({
      yourWeightedOffer: weightedOffer,
      counterpartAskValue: fullPrice,
      acceptanceFloor: fullPrice,
      counterFloor,
      likelihoodPct: computeLikelihood(weightedOffer, counterFloor, fullPrice, status === 'rejected' && draft.upfrontCash < minUpfront),
      strategyLabel: 'Independent Proprietor Exit Math',
      strategyFactors: [
        `Deed Ask: $${fullPrice} (Vendor clearing floor $${minUpfront} upfront)`,
        `Weighted value counts recurring stipends at 78% present worth ($${weightedOffer})`,
        b.disruption ? `Active disruption reduces near-term cash flow (-$${b.disruption.incomePenalty}/rd)` : 'Intact title requires full asset backing',
      ],
      controlOutcome: `${state.playerFamilyName} receives 100% deed & operating control.`,
    });

    if (draft.upfrontCash >= fullPrice) {
      return {
        status: 'accepted',
        headline: `${b.proprietorName} Accepted Full Cash Deed`,
        summary: `Asking price ($${draft.upfrontCash}) met in full with zero recurring stipends.`,
        whatEachPartyReceives: [
          `${state.playerFamilyName}: 100% deed (+$${acc.netIncome}/rd net).`,
          `${b.proprietorName}: $${draft.upfrontCash} liquid settlement.`,
        ],
        relationshipDelta: 0,
        valuation: valBase('accepted'),
      };
    }
    if (draft.upfrontCash >= minUpfront && weightedOffer >= fullPrice) {
      return {
        status: 'accepted',
        headline: `${b.proprietorName} Accepted Structured Offer`,
        summary: `Earnest upfront ($${draft.upfrontCash}) plus $${draft.recurringPerRound}/rd × ${draft.rounds} rds covers supplier needs.`,
        whatEachPartyReceives: [
          `${state.playerFamilyName}: 100% deed while keeping $${Math.max(0, fullPrice - draft.upfrontCash)} liquid today.`,
          `${b.proprietorName}: $${draft.upfrontCash} now + $${draft.recurringPerRound}/rd × ${draft.rounds} rds.`,
        ],
        relationshipDelta: 0,
        valuation: valBase('accepted'),
      };
    }
    if (weightedOffer >= counterFloor) {
      const counterUp = Math.max(minUpfront, draft.upfrontCash + 60);
      const deficit = Math.max(0, fullPrice - counterUp);
      const counterRds = Math.max(3, draft.rounds || 4);
      const counterPerRd = Math.max(35, Math.ceil(deficit / (counterRds * 0.8) / 5) * 5);
      return {
        status: 'counteroffer',
        headline: `${b.proprietorName} Issued Counteroffer`,
        summary: `Your offer ($${draft.upfrontCash} + $${draft.recurringPerRound}/rd) leaves suppliers slightly short. ${b.proprietorName} counters at $${counterUp} upfront + $${counterPerRd}/rd × ${counterRds} rds.`,
        counterTerms: { upfrontCash: counterUp, recurringPerRound: counterPerRd, rounds: counterRds },
        whatEachPartyReceives: [
          `${state.playerFamilyName}: 100% deed under counter-terms.`,
          `${b.proprietorName}: Assured vendor clearing.`,
        ],
        relationshipDelta: 0,
        valuation: valBase('counteroffer'),
      };
    }
    return {
      status: 'rejected',
      headline: `${b.proprietorName} Declined Offer`,
      summary: `Offer ($${draft.upfrontCash} upfront, $${weightedOffer} weighted) falls far below $${fullPrice} threshold. $0 and 0 actions spent.`,
      whatEachPartyReceives: ['No deal signed; $0 and 0 actions consumed.'],
      relationshipDelta: 0,
      valuation: valBase('rejected'),
    };
  }

  if (draft.kind === 'dispute') {
    const d = b.disruption;
    if (!d) {
      return {
        status: 'rejected',
        headline: 'No Active Dispute',
        summary: `${b.shortName} is already clear of disputes.`,
        whatEachPartyReceives: ['No action needed.'],
        relationshipDelta: 0,
        valuation: {
          yourWeightedOffer: weightedOffer,
          counterpartAskValue: 0,
          acceptanceFloor: 0,
          counterFloor: 0,
          likelihoodPct: 0,
          strategyLabel: 'Claim Settled',
          strategyFactors: ['No active dispute remains on this holding.'],
          controlOutcome: 'Operations clear; ownership unchanged.',
        },
      };
    }
    const minUp = Math.max(60, d.counterSettleCost - 20);
    const acceptFloor = d.settleCost - 25;
    const disputeValuation: NegotiationValuationBreakdown = {
      yourWeightedOffer: weightedOffer,
      counterpartAskValue: d.settleCost,
      acceptanceFloor: acceptFloor,
      counterFloor: minUp,
      likelihoodPct: computeLikelihood(weightedOffer, minUp, acceptFloor),
      strategyLabel: 'Claimant Settlement Leverage',
      strategyFactors: [
        `Full cash buyout: $${d.settleCost} · Counter floor: $${d.counterSettleCost} + $${d.counterStipendPerRound}/rd`,
        d.investigated ? 'Silas audit proof already lowered claimant demands' : 'Unverified claim—investigating cuts settlement ask',
      ],
      controlOutcome: `Clears "${d.title}" (-$${d.incomePenalty}/rd bleed); ownership unchanged.`,
    };
    if (draft.upfrontCash >= d.settleCost) {
      return {
        status: 'accepted',
        headline: 'Dispute Settled in Full',
        summary: `Immediate $${draft.upfrontCash} payment clears "${d.title}".`,
        whatEachPartyReceives: [
          `${state.playerFamilyName}: Restores +$${d.incomePenalty}/rd output immediately.`,
          `Claimants: $${draft.upfrontCash} clean settlement.`,
        ],
        relationshipDelta: 0,
        valuation: disputeValuation,
      };
    }
    if (draft.upfrontCash >= minUp && weightedOffer >= acceptFloor) {
      return {
        status: 'accepted',
        headline: 'Structured Settlement Accepted',
        summary: `$${draft.upfrontCash} upfront + $${draft.recurringPerRound}/rd × ${draft.rounds} rds restores operations immediately.`,
        whatEachPartyReceives: [
          `${state.playerFamilyName}: Clears -$${d.incomePenalty}/rd disruption.`,
          `Claimants: Structured payout schedule.`,
        ],
        relationshipDelta: 0,
        valuation: disputeValuation,
      };
    }
    return {
      status: 'counteroffer',
      headline: 'Claimants Request Stronger Escort Terms',
      summary: `Counter-terms offered: $${d.counterSettleCost} upfront + $${d.counterStipendPerRound}/rd × ${d.counterStipendRounds} rds.`,
      counterTerms: {
        upfrontCash: d.counterSettleCost,
        recurringPerRound: d.counterStipendPerRound,
        rounds: d.counterStipendRounds,
      },
      whatEachPartyReceives: ['Clearance on acceptance; $0 spent until accepted.'],
      relationshipDelta: 0,
      valuation: disputeValuation,
    };
  }

  if (draft.kind === 'rival_acquire') {
    const dist = state.districts[b.districtId];
    const isCompletedJewel =
      dist &&
      dist.improvementOwnerClan === targetClan &&
      getDistrictControlClan(state, b.districtId) === targetClan;
    const personalityMult =
      personality === 'enforcer'
        ? 1.12
        : personality === 'civic'
          ? 1.08
          : personality === 'mercantile'
            ? 0.97
            : 1.0;
    const strategicMultiplier = isCompletedJewel ? 1.52 : 1.22;
    const relationshipAdj = standing >= 25 ? 0.94 : standing <= -10 ? 1.14 : 1.0;
    const cashHungerDiscount = (targetActor?.cash ?? 500) < 320 ? 0.9 : 1.0;
    const pressureDiscount = b.disruption ? 0.88 : 1.0;
    const baseAssetVal = acc.resaleTotal + Math.max(0, acc.netIncome) * Math.min(3, roundsLeft);
    const requiredWeighted = Math.round(
      baseAssetVal * strategicMultiplier * personalityMult * relationshipAdj * cashHungerDiscount * pressureDiscount
    );
    const minUpfront = Math.round(requiredWeighted * 0.7);
    const counterFloor = Math.round(requiredWeighted * (isCompletedJewel ? 0.88 : 0.8));

    const factors: string[] = [
      `${targetSpec.headName} (${strategyLabel}): ${personality === 'enforcer' ? '+12% pride premium' : personality === 'civic' ? '+8% prestige floor' : personality === 'mercantile' ? 'cash-rational (-3%)' : 'balanced arbitrage'}`,
      `Standing ${standing >= 0 ? '+' : ''}${standing} · Rival Treasury $${(targetActor?.cash ?? 0).toLocaleString()}`,
      isCompletedJewel
        ? `Completed ${dist.name} anchor (+52% strategic defense premium)`
        : b.disruption
          ? 'Active disruption weakens rival hold (-12% leverage discount)'
          : 'Intact asset priced on resale + 3-round operating stream',
    ];

    const hostileRefusal = standing < -15 && !b.disruption;
    const jewelHoldout = isCompletedJewel && (targetActor?.cash ?? 0) >= 450 && standing < 20 && !b.disruption;

    const acqValuation: NegotiationValuationBreakdown = {
      yourWeightedOffer: weightedOffer,
      counterpartAskValue: requiredWeighted,
      acceptanceFloor: jewelHoldout ? Math.round(requiredWeighted * 1.15) : requiredWeighted,
      counterFloor,
      likelihoodPct: computeLikelihood(
        weightedOffer,
        counterFloor,
        jewelHoldout ? Math.round(requiredWeighted * 1.15) : requiredWeighted,
        opClan !== targetClan || targetOwnedCount <= 1 || hostileRefusal
      ),
      strategyLabel,
      strategyFactors: factors,
      controlOutcome: `100% deed & operator seat transfers from ${targetSpec.familyName} to ${state.playerFamilyName}.`,
    };

    if (opClan !== targetClan) {
      return {
        status: 'rejected',
        headline: 'Not Operated by Target House',
        summary: `${b.shortName} is not operated by ${targetSpec.familyName}.`,
        whatEachPartyReceives: ['No changes ($0, 0 actions).'],
        relationshipDelta: 0,
        valuation: acqValuation,
      };
    }
    if (targetOwnedCount <= 1) {
      return {
        status: 'rejected',
        headline: `${targetSpec.headName} Refuses Final-Holding Buyout`,
        summary: `${targetSpec.familyName} will never sell their last operating holding in the city. Propose a 25% Equity Stake or Joint Venture instead ($0, 0 actions).`,
        whatEachPartyReceives: ['Try a 25% Equity Stake or 50/50 Joint Venture instead.'],
        relationshipDelta: 0,
        valuation: acqValuation,
      };
    }
    if (hostileRefusal) {
      return {
        status: 'rejected',
        headline: `${targetSpec.headName} Refuses Clean Sale Under Hostility`,
        summary: `With standing at ${standing} and no commercial disruption pressing ${b.shortName}, ${targetSpec.headName} refuses an outright takeover. Earn standing (>= -15), open with a 25% stake, or apply pressure first ($0, 0 actions).`,
        whatEachPartyReceives: ['No takeover while standing < -15 without leverage.'],
        relationshipDelta: 0,
        valuation: acqValuation,
      };
    }

    if (jewelHoldout && weightedOffer < Math.round(requiredWeighted * 1.15)) {
      const counterUp = Math.round(requiredWeighted * 0.9);
      return {
        status: 'counteroffer',
        headline: `${targetSpec.headName} Guards Completed District Anchor`,
        summary: `Because ${b.shortName} anchors their improved ${dist.name} district with healthy cash reserves, ${targetSpec.headName} demands $${counterUp} upfront + $55/rd × 3 rds.`,
        counterTerms: { upfrontCash: counterUp, recurringPerRound: 55, rounds: 3 },
        whatEachPartyReceives: ['Full takeover only at strategic premium; 0 cash spent now.'],
        relationshipDelta: 0,
        valuation: acqValuation,
      };
    }

    if (weightedOffer >= requiredWeighted && draft.upfrontCash >= minUpfront) {
      return {
        status: 'accepted',
        headline: `${targetSpec.headName} Accepted Acquisition Offer`,
        summary: `${targetSpec.familyName} agreed to divest ${b.shortName} for $${draft.upfrontCash}${draft.recurringPerRound > 0 ? ` + $${draft.recurringPerRound}/rd × ${draft.rounds} rds` : ''}.`,
        whatEachPartyReceives: [
          `${state.playerFamilyName}: Full 100% deed & operator seat (+$${acc.netIncome}/rd).`,
          `${targetSpec.familyName}: Immediate liquidity & installment payouts.`,
        ],
        relationshipDelta: 6,
        valuation: acqValuation,
      };
    }

    if (weightedOffer >= counterFloor) {
      const counterUp = Math.max(minUpfront, Math.round(requiredWeighted * 0.8));
      const rem = Math.max(0, requiredWeighted - counterUp);
      const counterPerRd = Math.max(30, Math.ceil(rem / (3 * 0.78) / 5) * 5);
      return {
        status: 'counteroffer',
        headline: `${targetSpec.headName} Countered Your Bid`,
        summary: `${targetSpec.headName} finds $${draft.upfrontCash} too light given ${Math.min(3, roundsLeft)} rounds of earnings left. They counter at $${counterUp} upfront + $${counterPerRd}/rd × 3 rds.`,
        counterTerms: { upfrontCash: counterUp, recurringPerRound: counterPerRd, rounds: 3 },
        whatEachPartyReceives: ['Accept counter-terms, revise your numbers, or walk away ($0).'],
        relationshipDelta: 0,
        valuation: acqValuation,
      };
    }

    return {
      status: 'rejected',
      headline: `${targetSpec.headName} Rejected Low Bid`,
      summary: `Offer ($${weightedOffer} weighted) is far below ${targetSpec.familyName}’s $${requiredWeighted} strategic valuation ($0, 0 actions spent).`,
      whatEachPartyReceives: ['Raise offer, apply pressure, or seek a 25% minority stake.'],
      relationshipDelta: 0,
      valuation: acqValuation,
    };
  }

  if (draft.kind === 'rival_stake') {
    const pct = draft.stakePercent ?? 25;
    const myShare = getOwnershipShare(b, state.playerClan, state);
    const avail = getActionAvailability(state, b.id);
    const refStakePrice = pct === 50 ? avail.canBuyStake.price50 : avail.canBuyStake.price25;
    const standingMod = standing >= 20 ? 0.94 : standing < 0 ? 1.12 : 1.0;
    const reqPrice = Math.round(refStakePrice * standingMod);
    const counterFloor = Math.round(reqPrice * 0.78);
    const controlBlock = myShare + pct > 75 && opClan === targetClan && targetOwnedCount <= 1;
    const stakeVal: NegotiationValuationBreakdown = {
      yourWeightedOffer: weightedOffer,
      counterpartAskValue: reqPrice,
      acceptanceFloor: reqPrice,
      counterFloor,
      likelihoodPct: computeLikelihood(weightedOffer, counterFloor, reqPrice, standing < -25 || controlBlock),
      strategyLabel,
      strategyFactors: [
        `${pct}% Equity Floor: $${reqPrice} (Standing ${standing >= 0 ? '+' : ''}${standing})`,
        pct === 50 && myShare + 50 >= 51
          ? `51%+ total transfers operator seat to ${state.playerFamilyName}`
          : `${targetSpec.familyName} keeps day-to-day operational control`,
      ],
      controlOutcome:
        pct === 50 && myShare + 50 >= 51
          ? `Transfers majority operator control to ${state.playerFamilyName}.`
          : `Minority ${pct}% dividend & resale share; ${targetSpec.familyName} stays operator.`,
    };

    if (controlBlock) {
      return {
        status: 'rejected',
        headline: `${targetSpec.headName} Refuses Losing Majority Control`,
        summary: `Selling ${pct}% would leave ${targetSpec.familyName} without majority control of their last operating business ($0, 0 actions).`,
        whatEachPartyReceives: ['Try a 25% minority stake instead.'],
        relationshipDelta: 0,
        valuation: stakeVal,
      };
    }
    if (standing < -25) {
      return {
        status: 'rejected',
        headline: `${targetSpec.headName} Refuses Hostile Equity Talks`,
        summary: `Standing (${standing}) must be -25 or warmer before equity shares can be negotiated.`,
        whatEachPartyReceives: ['Sign a truce or lease first to warm relations.'],
        relationshipDelta: 0,
        valuation: stakeVal,
      };
    }
    if (weightedOffer >= reqPrice && draft.upfrontCash >= Math.round(reqPrice * 0.85)) {
      return {
        status: 'accepted',
        headline: `${targetSpec.headName} Approved ${pct}% Equity Placement`,
        summary: `Agreed to transfer ${pct}% equity in ${b.shortName} for $${draft.upfrontCash}.`,
        whatEachPartyReceives: [
          `${state.playerFamilyName}: ${pct}% profit & resale stake (~+$${Math.round((acc.netIncome * pct) / 100)}/rd).`,
          `${targetSpec.familyName}: +$${draft.upfrontCash} capital injection.`,
        ],
        relationshipDelta: 6,
        valuation: stakeVal,
      };
    }
    if (weightedOffer >= counterFloor) {
      return {
        status: 'counteroffer',
        headline: `${targetSpec.headName} Countered Equity Price`,
        summary: `${targetSpec.headName} holds out for $${reqPrice} upfront for a ${pct}% equity share.`,
        counterTerms: { upfrontCash: reqPrice, recurringPerRound: 0, rounds: 0 },
        whatEachPartyReceives: [`${pct}% equity on acceptance; $0 if you decline.`],
        relationshipDelta: 0,
        valuation: stakeVal,
      };
    }
    return {
      status: 'rejected',
      headline: `${targetSpec.headName} Declined Equity Bid`,
      summary: `Offer ($${draft.upfrontCash}) falls well short of $${reqPrice} placement value ($0, 0 actions).`,
      whatEachPartyReceives: ['Treasury untouched.'],
      relationshipDelta: 0,
      valuation: stakeVal,
    };
  }

  if (draft.kind === 'rival_jv') {
    const isIndep = opClan === 'independent';
    const refHalf = isIndep
      ? Math.round(getEffectivePurchasePrice(b, state, 'player') * 0.52)
      : getActionAvailability(state, b.id).canProposeJV.cost;
    const partnerCost = isIndep
      ? getEffectivePurchasePrice(b, state, 'player') - refHalf
      : 0;
    const acceptFloor = Math.round(refHalf * 0.96);
    const jvVal: NegotiationValuationBreakdown = {
      yourWeightedOffer: weightedOffer,
      counterpartAskValue: refHalf,
      acceptanceFloor: acceptFloor,
      counterFloor: Math.round(refHalf * 0.72),
      likelihoodPct: computeLikelihood(
        weightedOffer,
        Math.round(refHalf * 0.72),
        acceptFloor,
        standing < -25 || (isIndep && (targetActor?.cash ?? 0) < partnerCost)
      ),
      strategyLabel,
      strategyFactors: [
        `50/50 Capital Benchmark: $${refHalf}`,
        isIndep ? `Co-funding share required from ${targetSpec.familyName}: $${partnerCost}` : `Converts ${b.shortName} into 50/50 joint operations`,
      ],
      controlOutcome: `50/50 Joint Venture (${state.playerFamilyName} operates; profits & resale split equally).`,
    };
    if (standing < -25) {
      return {
        status: 'rejected',
        headline: 'Diplomatic Trust Too Low for Joint Venture',
        summary: `Standing (${standing}) must be -25+ to enter a 50/50 co-venture.`,
        whatEachPartyReceives: ['Build trust via truce or lease first.'],
        relationshipDelta: 0,
        valuation: jvVal,
      };
    }
    if (isIndep && (targetActor?.cash ?? 0) < partnerCost) {
      return {
        status: 'rejected',
        headline: `${targetSpec.headName} Lacks Co-Investment Cash`,
        summary: `${targetSpec.familyName} currently lacks $${partnerCost} liquidity to co-fund this 50/50 acquisition ($0, 0 actions).`,
        whatEachPartyReceives: ['Wait for their treasury to recover or acquire solo.'],
        relationshipDelta: 0,
        valuation: jvVal,
      };
    }
    if (weightedOffer >= acceptFloor) {
      return {
        status: 'accepted',
        headline: `50/50 Joint Venture Agreed with ${targetSpec.headName}`,
        summary: `${targetSpec.familyName} agreed to co-operate ${b.shortName} on a 50/50 equity & profit split.`,
        whatEachPartyReceives: [
          `${state.playerFamilyName}: 50% equity + active operator seat.`,
          `${targetSpec.familyName}: 50% equity + $${draft.upfrontCash} capital commitment.`,
        ],
        relationshipDelta: 12,
        valuation: jvVal,
      };
    }
    return {
      status: 'counteroffer',
      headline: `${targetSpec.headName} Requests Equal Capital Split`,
      summary: `They counter at $${refHalf} upfront contribution for an equal 50/50 Joint Venture.`,
      counterTerms: { upfrontCash: refHalf, recurringPerRound: 0, rounds: 0 },
      whatEachPartyReceives: ['Equal 50/50 split on acceptance.'],
      relationshipDelta: 0,
      valuation: jvVal,
    };
  }

  if (draft.kind === 'rival_merger') {
    const minMergeCash = Math.round(acc.resaleTotal * (standing >= 20 ? 0.85 : 0.95));
    const minCovenant = 30;
    const acceptFloor = minMergeCash + Math.round(minCovenant * 3 * 0.78);
    const mergeVal: NegotiationValuationBreakdown = {
      yourWeightedOffer: weightedOffer,
      counterpartAskValue: acceptFloor,
      acceptanceFloor: acceptFloor,
      counterFloor: Math.round(acceptFloor * 0.78),
      likelihoodPct: computeLikelihood(
        weightedOffer,
        Math.round(acceptFloor * 0.78),
        acceptFloor,
        opClan !== targetClan || targetOwnedCount <= 1 || standing < 5
      ),
      strategyLabel,
      strategyFactors: [
        `Requires +5 diplomatic standing (currently ${standing}) and 2+ house holdings`,
        `Needs >= $${minMergeCash} cash + $30/rd × 3 rds staff covenant`,
      ],
      controlOutcome: `75% majority control to ${state.playerFamilyName}; ${targetSpec.familyName} retains 25% dividend.`,
    };
    if (opClan !== targetClan) {
      return {
        status: 'rejected',
        headline: 'Target Holding Not Owned by Partner',
        summary: `${b.shortName} is not operated by ${targetSpec.familyName}.`,
        whatEachPartyReceives: ['No action taken.'],
        relationshipDelta: 0,
        valuation: mergeVal,
      };
    }
    if (targetOwnedCount <= 1) {
      return {
        status: 'rejected',
        headline: `${targetSpec.headName} Will Not Merge Last Holding`,
        summary: `Surrendering 75% control of their last operating asset would end ${targetSpec.familyName}’s commercial presence ($0, 0 actions).`,
        whatEachPartyReceives: ['Consider a 25% minority equity stake instead.'],
        relationshipDelta: 0,
        valuation: mergeVal,
      };
    }
    if (standing < 5) {
      return {
        status: 'rejected',
        headline: 'Merger Requires +5 Diplomatic Standing',
        summary: `${targetSpec.familyName} standing is ${standing}; warm relations (+5+) are required before ceding 75% majority control.`,
        whatEachPartyReceives: ['Sign a truce or access lease first.'],
        relationshipDelta: 0,
        valuation: mergeVal,
      };
    }
    if (draft.upfrontCash >= minMergeCash && draft.recurringPerRound >= minCovenant && draft.rounds >= 3) {
      return {
        status: 'accepted',
        headline: `${targetSpec.headName} Signed Consolidation Merger`,
        summary: `75% control transfers to ${state.playerFamilyName}; ${targetSpec.familyName} keeps 25% dividend + $${draft.recurringPerRound}/rd × ${draft.rounds} rds staff covenant.`,
        whatEachPartyReceives: [
          `${state.playerFamilyName}: 75% profit & resale + full operational control.`,
          `${targetSpec.familyName}: $${draft.upfrontCash} + 25% minority share + staff covenant.`,
        ],
        relationshipDelta: 8,
        valuation: mergeVal,
      };
    }
    return {
      status: 'counteroffer',
      headline: `${targetSpec.headName} Requests Merger Protections`,
      summary: `Counter-terms: $${minMergeCash} upfront + $30/rd × 3 rds staff retention covenant (25% retained share).`,
      counterTerms: { upfrontCash: minMergeCash, recurringPerRound: 30, rounds: 3 },
      whatEachPartyReceives: ['75% majority control if accepted.'],
      relationshipDelta: 0,
      valuation: mergeVal,
    };
  }

  if (draft.kind === 'rival_lease') {
    const sector = draft.sector ?? 'shipping';
    const dup = (state.agreements ?? []).some(
      (ag) =>
        ag.status === 'active' &&
        ag.kind === 'service_lease' &&
        ag.payerClan === state.playerClan &&
        ag.receiverClan === targetClan &&
        ag.providesCapacitySector === sector
    );
    const totalValue = draft.upfrontCash + draft.recurringPerRound * Math.max(1, draft.rounds);
    const reqTotal = standing >= 15 ? 235 : 255;
    const leaseVal: NegotiationValuationBreakdown = {
      yourWeightedOffer: totalValue,
      counterpartAskValue: reqTotal,
      acceptanceFloor: reqTotal,
      counterFloor: Math.round(reqTotal * 0.72),
      likelihoodPct: computeLikelihood(totalValue, Math.round(reqTotal * 0.72), reqTotal, dup || standing < -25),
      strategyLabel,
      strategyFactors: [
        `Berth/Vault Rental Floor: $${reqTotal} total value (>= $55/rd × 3 rds)`,
        `Standing ${standing >= 0 ? '+' : ''}${standing} · Costs 0 city actions`,
      ],
      controlOutcome: `Unlocks +2 ${sector} capacity units for export contracts; no ownership change.`,
    };
    if (dup) {
      return {
        status: 'rejected',
        headline: 'Active Lease Already Signed',
        summary: `You already hold an active ${sector} lease with ${targetSpec.familyName}.`,
        whatEachPartyReceives: ['No duplicate agreement needed ($0).'],
        relationshipDelta: 0,
        valuation: leaseVal,
      };
    }
    if (standing < -25) {
      return {
        status: 'rejected',
        headline: `${targetSpec.headName} Declined Hostile Lease`,
        summary: `Standing (${standing}) is below -25.`,
        whatEachPartyReceives: ['Stabilize relations first.'],
        relationshipDelta: 0,
        valuation: leaseVal,
      };
    }
    if (totalValue >= reqTotal && draft.recurringPerRound >= 55 && draft.rounds >= 3) {
      return {
        status: 'accepted',
        headline: `${targetSpec.headName} Approved Capacity Lease`,
        summary: `Grants +2 ${sector} capacity units for ${draft.rounds} rounds at $${draft.recurringPerRound}/rd.`,
        whatEachPartyReceives: [
          `${state.playerFamilyName}: +2 ${sector} units for export tenders.`,
          `${targetSpec.familyName}: $${draft.upfrontCash} filing + $${draft.recurringPerRound}/rd rent.`,
        ],
        relationshipDelta: 8,
        valuation: leaseVal,
      };
    }
    return {
      status: 'counteroffer',
      headline: `${targetSpec.headName} Countered Berth Rental`,
      summary: `Counter-terms: $60 filing + $65/rd × 3 rounds for +2 ${sector} capacity units.`,
      counterTerms: { upfrontCash: 60, recurringPerRound: 65, rounds: 3 },
      whatEachPartyReceives: ['+2 capacity units on acceptance; $0 if walked away.'],
      relationshipDelta: 0,
      valuation: leaseVal,
    };
  }

  // rival_truce
  const reqBond = standing >= 20 ? 60 : standing < -20 ? 150 : 120;
  const truceActive = (rel?.truceRoundsRemaining ?? 0) > 0;
  const truceVal: NegotiationValuationBreakdown = {
    yourWeightedOffer: draft.upfrontCash,
    counterpartAskValue: reqBond,
    acceptanceFloor: reqBond,
    counterFloor: Math.round(reqBond * 0.7),
    likelihoodPct: computeLikelihood(draft.upfrontCash, Math.round(reqBond * 0.7), reqBond, truceActive),
    strategyLabel,
    strategyFactors: [
      `Peace Bond scaled by standing (${standing >= 0 ? '+' : ''}${standing}): $${reqBond}`,
      'Freezes commercial disruptions for 3 rounds · 0 city actions',
    ],
    controlOutcome: `Non-aggression truce with ${targetSpec.familyName}; no asset transfer.`,
  };
  if (truceActive) {
    return {
      status: 'rejected',
      headline: 'Truce Already Active',
      summary: `An active truce with ${targetSpec.familyName} already runs for ${rel?.truceRoundsRemaining} more round(s).`,
      whatEachPartyReceives: ['No duplicate truce needed ($0).'],
      relationshipDelta: 0,
      valuation: truceVal,
    };
  }
  if (draft.upfrontCash >= reqBond && draft.rounds <= 4) {
    return {
      status: 'accepted',
      headline: `${targetSpec.headName} Signed Non-Aggression Truce`,
      summary: `Both houses pause commercial disruptions for ${Math.max(2, draft.rounds)} rounds.`,
      whatEachPartyReceives: [
        `${state.playerFamilyName}: Safe operating flank from ${targetSpec.familyName}.`,
        `${targetSpec.familyName}: $${draft.upfrontCash} peace bond.`,
      ],
      relationshipDelta: 12,
      valuation: truceVal,
    };
  }
  return {
    status: 'counteroffer',
    headline: `${targetSpec.headName} Demands Stronger Peace Bond`,
    summary: `Because diplomatic standing is ${standing}, ${targetSpec.headName} requires a $${reqBond} bond for a 3-round truce.`,
    counterTerms: { upfrontCash: reqBond, recurringPerRound: 0, rounds: 3 },
    whatEachPartyReceives: ['3-round truce on acceptance; $0 if declined.'],
    relationshipDelta: 0,
    valuation: truceVal,
  };
}

export function submitNegotiationProposal(
  state: GameState,
  draft: NegotiationDraft,
  note?: PreCommitmentNote
): {
  nextState: GameState;
  status: 'accepted' | 'rejected' | 'counteroffer';
  summary: string;
  counterTerms?: { upfrontCash: number; recurringPerRound: number; rounds: number };
} {
  if (state.phase !== 'PLAYING') {
    return { nextState: state, status: 'rejected', summary: 'Unavailable outside active round.' };
  }

  const evalRes = evaluateNegotiationProposal(state, draft);

  // Rejection or Counteroffer charges $0 and 0 actions; keeps state safe!
  if (evalRes.status !== 'accepted') {
    const next = structuredClone(state) as GameState;
    next.hqDraft.negotiationDraft = {
      ...draft,
      lastStatus: evalRes.status,
      lastSummary: evalRes.summary,
      lastCounterTerms: evalRes.counterTerms,
    };
    return {
      nextState: next,
      status: evalRes.status,
      summary: evalRes.summary,
      counterTerms: evalRes.counterTerms,
    };
  }

  // Accepted path — verify action & cash budgets cleanly before applying once
  const needsAction = draft.kind !== 'rival_lease' && draft.kind !== 'rival_truce';
  if (needsAction && state.actionsRemaining <= 0) {
    return {
      nextState: state,
      status: 'rejected',
      summary: 'Your proposal terms are acceptable, but you have 0 actions remaining this round ($0 spent).',
    };
  }
  if (state.playerCash < draft.upfrontCash) {
    return {
      nextState: state,
      status: 'rejected',
      summary: `Insufficient treasury ($${state.playerCash}) for the $${draft.upfrontCash} upfront settlement ($0 spent).`,
    };
  }

  // Delegate 'buy' cleanly to buyBusinessCustom
  if (draft.kind === 'buy') {
    const fullBuy = getEffectivePurchasePrice(state.businesses[draft.businessId], state, 'player');
    const mode: 'asking' | 'counter' = draft.upfrontCash >= fullBuy && draft.recurringPerRound === 0 ? 'asking' : 'counter';
    const res = buyBusinessCustom(
      state,
      draft.businessId,
      mode,
      { upfrontCash: draft.upfrontCash, recurringPerRound: draft.recurringPerRound, rounds: draft.rounds },
      note
    );
    if (res.rejectedReason) {
      return { nextState: state, status: 'rejected', summary: res.rejectedReason };
    }
    return { nextState: res.nextState, status: 'accepted', summary: evalRes.summary };
  }

  // Delegate 'dispute' cleanly to resolveDisputeCustom
  if (draft.kind === 'dispute') {
    const d = state.businesses[draft.businessId]?.disruption;
    const mode: 'settle' | 'counter' =
      d && draft.upfrontCash >= d.settleCost && draft.recurringPerRound === 0 ? 'settle' : 'counter';
    const res = resolveDisputeCustom(
      state,
      draft.businessId,
      mode,
      { upfrontCash: draft.upfrontCash, recurringPerRound: draft.recurringPerRound, rounds: draft.rounds },
      note
    );
    if (res.rejectedReason) {
      return { nextState: state, status: 'rejected', summary: res.rejectedReason };
    }
    return { nextState: res.nextState, status: 'accepted', summary: evalRes.summary };
  }

  const next = structuredClone(state) as GameState;
  const target = next.businesses[draft.businessId];
  const opClan = getOperatorClan(target, next);
  const targetClan: ClanId =
    draft.targetClan ?? (opClan !== 'independent' && opClan !== next.playerClan ? opClan : next.rivalClan);
  const targetName = CLAN_SPECS[targetClan].familyName;

  next.playerCash -= draft.upfrontCash;
  if (next.families[next.playerClan]) next.families[next.playerClan].cash = next.playerCash;
  if (needsAction) next.actionsRemaining -= 1;

  if (draft.kind === 'rival_acquire') {
    if (next.families[targetClan]) {
      next.families[targetClan].cash += draft.upfrontCash;
      if (targetClan === next.rivalClan) next.rivalCash = next.families[targetClan].cash;
    }
    target.owner = 'player';
    target.ownerClan = next.playerClan;
    target.operatorClan = next.playerClan;
    target.ownershipStakes = { [next.playerClan]: 100 };
    target.proprietorReaction = `${target.proprietorName} finalized the negotiated transfer from ${targetName} to ${next.playerFamilyName}.`;
    if (draft.recurringPerRound > 0 && draft.rounds > 0) {
      next.agreements.push({
        id: `ag_acq_${target.id}_r${next.round}`,
        kind: 'access_pact',
        title: `Buyout Installment: ${target.shortName}`,
        description: `$${draft.recurringPerRound}/rd paid to ${targetName} for ${draft.rounds} rounds.`,
        clans: [next.playerClan, targetClan],
        businessId: target.id,
        payerClan: next.playerClan,
        receiverClan: targetClan,
        amountPerRound: draft.recurringPerRound,
        roundsRemaining: draft.rounds,
        exitPenalty: 140,
        breachPenalty: 180,
        status: 'active',
      });
    }
    const gainedStanding = grantDiplomacyStanding(next, targetClan, evalRes.relationshipDelta);
    pushDecision(next, {
      id: `dec_acq_${target.id}_r${next.round}`,
      round: next.round,
      category: 'purchase',
      title: `Acquired ${target.shortName} from ${targetName}`,
      instruction: `Negotiated takeover ($${draft.upfrontCash}${draft.recurringPerRound > 0 ? ` + $${draft.recurringPerRound}/rd × ${draft.rounds}` : ''})`,
      whatHappened: `${targetName} accepted your structured takeover proposal.`,
      why: 'Direct rival acquisitions capture established revenue and district control without coercive escalation.',
      whatChanged: `Cash -$${draft.upfrontCash} · 100% control transferred${gainedStanding > 0 ? ` · Standing +${gainedStanding}` : ''}.`,
      evidenceBasis: 'verified',
      judgmentNote: 'Evaluated against counterpart valuation and strategic district protection.',
      recordedExpectation: cleanNote(note),
      opponentResponse: `${targetName} accepted terms cleanly and shifted capital elsewhere.`,
      remainingUncertainty: 'Watch sector competitors reacting to your expanded market footprint.',
    });
  } else if (draft.kind === 'rival_stake') {
    const pct = draft.stakePercent ?? 25;
    const stakes = { ...(target.ownershipStakes ?? {}) };
    if (opClan !== 'independent' && opClan !== next.playerClan && Object.keys(stakes).length === 0) {
      stakes[opClan] = 100;
    }
    if (opClan !== 'independent' && opClan !== next.playerClan) {
      stakes[opClan] = Math.max(0, (stakes[opClan] ?? 0) - pct);
      if (next.families[opClan]) {
        next.families[opClan].cash += draft.upfrontCash;
        if (opClan === next.rivalClan) next.rivalCash = next.families[opClan].cash;
      }
    }
    stakes[next.playerClan] = Math.min(100, (stakes[next.playerClan] ?? 0) + pct);
    target.ownershipStakes = stakes;
    if ((stakes[next.playerClan] ?? 0) >= 51) {
      target.owner = 'player';
      target.ownerClan = next.playerClan;
      target.operatorClan = next.playerClan;
    }
    const gainedStanding = grantDiplomacyStanding(next, targetClan, evalRes.relationshipDelta);
    pushDecision(next, {
      id: `dec_stake_neg_${target.id}_r${next.round}`,
      round: next.round,
      category: 'stake',
      title: `${pct}% Negotiated Stake: ${target.shortName}`,
      instruction: `Agreed $${draft.upfrontCash} for ${pct}% equity with ${targetName}`,
      whatHappened: `Secured ${stakes[next.playerClan]}% total ownership share in ${target.name}.`,
      why: 'Negotiated equity participation captures profit & resale without triggering hostile disruption.',
      whatChanged: `Cash -$${draft.upfrontCash} · ${stakes[next.playerClan]}% equity held${gainedStanding > 0 ? ` · Standing +${gainedStanding}` : ''}.`,
      evidenceBasis: 'verified',
      judgmentNote: 'Partnered cleanly on terms both treasuries could sustain.',
      recordedExpectation: cleanNote(note),
      opponentResponse: `${targetName} retained operator desk and banked liquid proceeds.`,
    });
  } else if (draft.kind === 'rival_jv') {
    const isIndep = opClan === 'independent';
    const fullAsk = getEffectivePurchasePrice(target, next, 'player');
    const partnerCost = isIndep ? Math.max(0, fullAsk - draft.upfrontCash) : 0;
    if (isIndep && next.families[targetClan]) {
      next.families[targetClan].cash -= partnerCost;
      if (targetClan === next.rivalClan) next.rivalCash = next.families[targetClan].cash;
    } else if (!isIndep && next.families[targetClan]) {
      next.families[targetClan].cash += draft.upfrontCash;
      if (targetClan === next.rivalClan) next.rivalCash = next.families[targetClan].cash;
    }
    target.owner = 'player';
    target.ownerClan = next.playerClan;
    target.operatorClan = next.playerClan;
    target.ownershipStakes = { [next.playerClan]: 50, [targetClan]: 50 };
    target.proprietorReaction = `${target.proprietorName} logged a negotiated 50/50 Joint Venture with ${targetName}.`;
    next.agreements.push({
      id: `ag_jv_${targetClan}_${target.id}_r${next.round}`,
      kind: 'joint_venture',
      title: `50/50 Joint Venture: ${target.shortName}`,
      description: `50/50 split between ${next.playerFamilyName} (Operator) and ${targetName}.`,
      clans: [next.playerClan, targetClan],
      businessId: target.id,
      amountPerRound: 0,
      roundsRemaining: next.maxRounds - next.round + 1,
      exitPenalty: 140,
      breachPenalty: 180,
      status: 'active',
    });
    const gainedStanding = grantDiplomacyStanding(next, targetClan, evalRes.relationshipDelta);
    pushDecision(next, {
      id: `dec_jv_neg_${target.id}_r${next.round}`,
      round: next.round,
      category: 'diplomacy',
      title: `50/50 Joint Venture: ${target.shortName}`,
      instruction: `Negotiated co-venture with ${targetName} ($${draft.upfrontCash})`,
      whatHappened: `Established shared 50/50 ownership and player operational control at ${target.name}.`,
      why: 'Turns a direct competitor into a co-investor with half the upfront treasury load.',
      whatChanged: `Cash -$${draft.upfrontCash} · 50/50 equity${gainedStanding > 0 ? ` · Standing +${gainedStanding}` : ''}.`,
      evidenceBasis: 'verified',
      judgmentNote: 'Clear Joint Venture terms negotiated upfront.',
      recordedExpectation: cleanNote(note),
      opponentResponse: `${targetName} entered as 50% silent equity partner.`,
    });
  } else if (draft.kind === 'rival_merger') {
    if (next.families[targetClan]) {
      next.families[targetClan].cash += draft.upfrontCash;
      if (targetClan === next.rivalClan) next.rivalCash = next.families[targetClan].cash;
    }
    target.owner = 'player';
    target.ownerClan = next.playerClan;
    target.operatorClan = next.playerClan;
    target.ownershipStakes = { [next.playerClan]: 75, [targetClan]: 25 };
    target.proprietorReaction = `${target.proprietorName} merged ${target.shortName} under ${next.playerFamilyName} (75% / 25% equity).`;
    next.obligations.push({
      id: `merger_ob_${target.id}_r${next.round}`,
      owner: 'player',
      ownerClan: next.playerClan,
      title: `Merger Integration Charter (${target.shortName})`,
      description: `Inherited $${draft.recurringPerRound}/rd staff retention covenant from ${targetName} for ${draft.rounds} rounds.`,
      amountPerRound: draft.recurringPerRound,
      roundsRemaining: draft.rounds,
      endgamePenalty: 0,
      fulfilled: false,
      broken: false,
    });
    next.agreements.push({
      id: `ag_merger_${targetClan}_${target.id}_r${next.round}`,
      kind: 'merger',
      title: `Consolidated Merger: ${target.shortName}`,
      description: `75% Control to ${next.playerFamilyName} · 25% Retained by ${targetName}.`,
      clans: [next.playerClan, targetClan],
      businessId: target.id,
      amountPerRound: 0,
      roundsRemaining: next.maxRounds - next.round + 1,
      exitPenalty: 160,
      breachPenalty: 200,
      status: 'active',
    });
    const gainedStanding = grantDiplomacyStanding(next, targetClan, evalRes.relationshipDelta);
    pushDecision(next, {
      id: `dec_merger_neg_${target.id}_r${next.round}`,
      round: next.round,
      category: 'diplomacy',
      title: `Merged ${target.shortName} (${targetName})`,
      instruction: `75% Merger ($${draft.upfrontCash} + $${draft.recurringPerRound}/rd × ${draft.rounds} rds)`,
      whatHappened: `Transferred majority control (75%) to ${next.playerFamilyName}; ${targetName} kept 25%.`,
      why: 'Consolidates control amicably when standing and terms satisfy the counterparty.',
      whatChanged: `Cash -$${draft.upfrontCash} · 75% equity · -$${draft.recurringPerRound}/rd × ${draft.rounds} rds covenant${gainedStanding > 0 ? ` · Standing +${gainedStanding}` : ''}.`,
      evidenceBasis: 'verified',
      judgmentNote: 'All minority shares and integration covenants explicitly accepted.',
      recordedExpectation: cleanNote(note),
      opponentResponse: `${targetName} ratified the 75/25 merger terms.`,
    });
  } else if (draft.kind === 'rival_lease') {
    const sector = draft.sector ?? 'shipping';
    if (next.families[targetClan]) {
      next.families[targetClan].cash += draft.upfrontCash;
      if (targetClan === next.rivalClan) next.rivalCash = next.families[targetClan].cash;
    }
    const gainedStanding = grantDiplomacyStanding(next, targetClan, evalRes.relationshipDelta);
    next.agreements.push({
      id: `ag_lease_${targetClan}_${sector}_r${next.round}`,
      kind: 'service_lease',
      title: `${targetName} ${sector === 'shipping' ? 'Shipping' : 'Cold Storage'} Lease`,
      description: `Grants +2 ${sector} capacity units for ${draft.rounds} rounds ($${draft.recurringPerRound}/rd).`,
      clans: [next.playerClan, targetClan],
      payerClan: next.playerClan,
      receiverClan: targetClan,
      amountPerRound: draft.recurringPerRound,
      roundsRemaining: draft.rounds,
      exitPenalty: 120,
      breachPenalty: 150,
      status: 'active',
      providesCapacitySector: sector,
      capacityUnits: 2,
    });
    pushDecision(next, {
      id: `dec_lease_neg_${targetClan}_${sector}_r${next.round}`,
      round: next.round,
      category: 'diplomacy',
      title: `Leased ${sector === 'shipping' ? 'Shipping' : 'Cold Storage'} (${targetName})`,
      instruction: `Negotiated $${draft.upfrontCash} + $${draft.recurringPerRound}/rd × ${draft.rounds} rds`,
      whatHappened: `Secured +2 ${sector} units from ${targetName} without buying property.`,
      why: 'Commercial leases unlock contract fulfillment while conserving acquisition cash.',
      whatChanged: `Cash -$${draft.upfrontCash} · +2 ${sector} units · -$${draft.recurringPerRound}/rd × ${draft.rounds} rds${gainedStanding > 0 ? ` · Standing +${gainedStanding}` : ''}.`,
      evidenceBasis: 'verified',
      judgmentNote: 'Matched contract requirements cleanly.',
      recordedExpectation: cleanNote(note),
      opponentResponse: `${targetName} allocated berth/vault slots immediately.`,
    });
  } else {
    // rival_truce
    if (next.families[targetClan]) {
      next.families[targetClan].cash += draft.upfrontCash;
      if (targetClan === next.rivalClan) next.rivalCash = next.families[targetClan].cash;
    }
    next.diplomacy[targetClan].truceRoundsRemaining = Math.max(2, draft.rounds);
    const gainedStanding = grantDiplomacyStanding(next, targetClan, evalRes.relationshipDelta);
    next.agreements.push({
      id: `ag_truce_${targetClan}_r${next.round}`,
      kind: 'truce',
      title: `${Math.max(2, draft.rounds)}-Round Truce (${targetName})`,
      description: `Bilateral non-aggression truce for ${Math.max(2, draft.rounds)} rounds.`,
      clans: [next.playerClan, targetClan],
      amountPerRound: 0,
      roundsRemaining: Math.max(2, draft.rounds),
      exitPenalty: 150,
      breachPenalty: 200,
      status: 'active',
    });
    pushDecision(next, {
      id: `dec_truce_neg_${targetClan}_r${next.round}`,
      round: next.round,
      category: 'diplomacy',
      title: `Signed Truce with ${targetName}`,
      instruction: `Peace bond ($${draft.upfrontCash} for ${Math.max(2, draft.rounds)} rounds)`,
      whatHappened: `${targetName} paused commercial disruptions against your holdings.`,
      why: 'Stabilizes operating flanks while focusing capital elsewhere.',
      whatChanged: `Cash -$${draft.upfrontCash} · ${Math.max(2, draft.rounds)}-rd Truce active${gainedStanding > 0 ? ` · Standing +${gainedStanding}` : ''}.`,
      evidenceBasis: 'verified',
      judgmentNote: 'Free-action diplomatic settlement verified.',
      recordedExpectation: cleanNote(note),
      opponentResponse: `${targetName} envoy ratified non-aggression protocol.`,
    });
  }

  next.pendingModal = null;
  next.hqDraft.negotiationDraft = null;
  next.recentLog.unshift(`Round ${next.round}: ${evalRes.headline}.`);
  return { nextState: next, status: 'accepted', summary: evalRes.summary };
}

export function evaluateCustomBuyTerms(
  state: GameState,
  businessId: BusinessId,
  terms: { upfrontCash: number; recurringPerRound: number; rounds: number }
): { acceptable: boolean; reason: string } {
  const b = state.businesses[businessId];
  const fullPrice = getEffectivePurchasePrice(b, state, 'player');
  const minUpfront = Math.max(250, fullPrice - b.counterOfferDiscount - 40);
  const weightedTotal =
    terms.upfrontCash + Math.round(terms.recurringPerRound * terms.rounds * 0.8);

  if (terms.upfrontCash > state.playerCash) {
    return {
      acceptable: false,
      reason: `Upfront offer ($${terms.upfrontCash}) exceeds liquid treasury ($${state.playerCash}).`,
    };
  }
  if (terms.upfrontCash < minUpfront) {
    return {
      acceptable: false,
      reason: `${b.proprietorName} rejects upfront cash below $${minUpfront}—too little earnest capital to clear suppliers.`,
    };
  }
  if (terms.upfrontCash < fullPrice && weightedTotal < fullPrice) {
    return {
      acceptable: false,
      reason: `Combined cash + discounted stipend ($${weightedTotal}) falls short of ${b.proprietorName}’s $${fullPrice} threshold.`,
    };
  }
  return { acceptable: true, reason: '' };
}

export function buyBusinessCustom(
  state: GameState,
  businessId: BusinessId,
  mode: 'asking' | 'counter',
  customTerms?: { upfrontCash: number; recurringPerRound: number; rounds: number },
  note?: PreCommitmentNote
): { nextState: GameState; rejectedReason: string | null } {
  const avail = getActionAvailability(state, businessId);
  if (!avail.canBuy.allowed) return { nextState: state, rejectedReason: avail.canBuy.reason };

  const b = state.businesses[businessId];
  const fullPrice = getEffectivePurchasePrice(b, state, 'player');

  const terms =
    mode === 'asking'
      ? { upfrontCash: fullPrice, recurringPerRound: 0, rounds: 0 }
      : customTerms ?? {
          upfrontCash: Math.max(250, fullPrice - b.counterOfferDiscount),
          recurringPerRound: b.counterOfferStipendPerRound,
          rounds: b.counterOfferRounds,
        };

  if (mode === 'counter') {
    const check = evaluateCustomBuyTerms(state, businessId, terms);
    if (!check.acceptable) {
      return { nextState: state, rejectedReason: check.reason };
    }
  }

  if (state.playerCash < terms.upfrontCash) {
    return { nextState: state, rejectedReason: 'Insufficient liquid cash for upfront payment.' };
  }

  const next = structuredClone(state) as GameState;
  const target = next.businesses[businessId];
  const accBefore = getBusinessAccounting(b, state);

  next.playerCash -= terms.upfrontCash;
  if (next.families[next.playerClan]) {
    next.families[next.playerClan].cash = next.playerCash;
  }
  next.actionsRemaining -= 1;
  next.playerSilasPurchaseVoucher = 0;
  target.owner = 'player';
  target.ownerClan = next.playerClan;
  target.operatorClan = next.playerClan;
  target.ownershipStakes = { [next.playerClan]: 100 };
  target.playerPurchaseDiscount = 0;
  next.pendingModal = null;
  next.hqDraft.negotiationDraft = null;

  const recorded = cleanNote(note);
  const lowReserve = next.playerCash < 250;
  const uninvestigatedProblem = Boolean(target.disruption && !target.disruption.investigated);

  let whatHappened = '';
  let why = '';
  let whatChanged = '';

  if (mode === 'counter' && terms.recurringPerRound > 0 && terms.rounds > 0) {
    next.obligations.push({
      id: `buy_ob_${businessId}_r${next.round}`,
      owner: 'player',
      ownerClan: next.playerClan,
      title: `${target.proprietorName} Purchase Guarantee (${target.shortName})`,
      description: `$${terms.recurringPerRound}/rd guarantee for ${terms.rounds} rounds ($${terms.recurringPerRound * terms.rounds} total).`,
      amountPerRound: terms.recurringPerRound,
      roundsRemaining: terms.rounds,
      endgamePenalty: 0,
      fulfilled: false,
      broken: false,
    });
    target.proprietorReaction = `${target.proprietorName} accepted $${terms.upfrontCash} upfront with a $${terms.recurringPerRound}/rd stipend for ${terms.rounds} rounds.`;
    whatHappened = `Acquired ${target.name} via structured counterproposal.`;
    why = `Traded $${Math.max(0, fullPrice - terms.upfrontCash)} upfront cash for $${terms.recurringPerRound}/rd across ${terms.rounds} rounds to preserve liquidity.`;
    whatChanged = `Cash -$${terms.upfrontCash} ($${next.playerCash} left) · +$${accBefore.netIncome}/rd business net · -$${terms.recurringPerRound}/rd × ${terms.rounds} rds.`;
    next.recentLog.unshift(
      `Round ${next.round}: Acquired ${target.shortName} via counterproposal ($${terms.upfrontCash} + $${terms.recurringPerRound}/rd × ${terms.rounds} rds).`
    );
  } else {
    target.proprietorReaction = `${target.proprietorName} welcomed full upfront payment ($${terms.upfrontCash}) and signed the master deed.`;
    whatHappened = `Acquired ${target.name} cleanly at asking terms.`;
    why = `Paying $${terms.upfrontCash} upfront avoided recurring stipends and secured unencumbered cash flow.`;
    whatChanged = `Cash -$${terms.upfrontCash} ($${next.playerCash} left) · +$${accBefore.netIncome}/rd net income · +$${target.baseResaleValue} resale asset.`;
    next.recentLog.unshift(
      `Round ${next.round}: Acquired ${target.shortName} for $${terms.upfrontCash}.`
    );
  }

  let judgmentNote = '';
  if (uninvestigatedProblem && lowReserve) {
    judgmentNote = `Thin liquidity warning: buying with an uninvestigated disruption left only $${next.playerCash} cash for repairs or crises.`;
  } else if (lowReserve) {
    judgmentNote = `Aggressive cash commitment left $${next.playerCash} reserve—vulnerable if an unexpected dispute triggers next round.`;
  } else if (mode === 'counter' && state.playerCash >= fullPrice + 350 && terms.recurringPerRound * terms.rounds > fullPrice - terms.upfrontCash) {
    judgmentNote = `Accepted extra total obligation ($${terms.recurringPerRound * terms.rounds} vs $${fullPrice - terms.upfrontCash} saved) despite ample treasury liquidity.`;
  } else {
    judgmentNote = `Balanced acquisition: kept $${next.playerCash} liquidity while adding +$${accBefore.netIncome}/rd net capacity.`;
  }

  resolveMatchingVisitors(next, businessId, `Deed signed (${whatHappened}).`);

  pushDecision(next, {
    id: `dec_buy_${businessId}_r${next.round}`,
    round: next.round,
    category: 'purchase',
    title: `Acquired ${target.shortName}`,
    instruction:
      mode === 'counter'
        ? `Counterproposal ($${terms.upfrontCash} + $${terms.recurringPerRound}/rd × ${terms.rounds})`
        : `Accepted Asking ($${terms.upfrontCash})`,
    whatHappened,
    why,
    whatChanged,
    evidenceBasis: uninvestigatedProblem ? 'partial' : 'verified',
    judgmentNote,
    recordedExpectation: recorded,
  });

  return { nextState: next, rejectedReason: null };
}

export function buyBusiness(
  state: GameState,
  businessId: BusinessId,
  mode: 'asking' | 'counter',
  note?: PreCommitmentNote
): GameState {
  return buyBusinessCustom(state, businessId, mode, undefined, note).nextState;
}

// =========================================================================
// NEW STRATEGIC ACTIONS: EQUITY STAKES, SELLING, SECTOR POSTURES, CONTESTS
// =========================================================================

export function buyOwnershipStake(
  state: GameState,
  businessId: BusinessId,
  stakePercent: 25 | 50
): { nextState: GameState; rejectedReason: string | null } {
  const avail = getActionAvailability(state, businessId);
  if (!avail.canBuyStake.allowed) {
    return { nextState: state, rejectedReason: avail.canBuyStake.reason };
  }
  const cost = stakePercent === 25 ? avail.canBuyStake.price25 : avail.canBuyStake.price50;
  if (state.playerCash < cost) {
    return { nextState: state, rejectedReason: `Need $${cost.toLocaleString()} for a ${stakePercent}% equity stake.` };
  }

  const next = structuredClone(state) as GameState;
  const target = next.businesses[businessId];
  const currentShare = getOwnershipShare(target, next.playerClan, next);
  const addedShare = Math.min(100 - currentShare, stakePercent);
  if (addedShare <= 0) {
    return { nextState: state, rejectedReason: 'Already hold maximum equity stake.' };
  }

  next.playerCash -= cost;
  if (next.families[next.playerClan]) next.families[next.playerClan].cash = next.playerCash;
  next.actionsRemaining -= 1;

  const stakes = { ...(target.ownershipStakes ?? {}) };
  const prevOp = getOperatorClan(target, next);
  if (prevOp !== 'independent' && prevOp !== next.playerClan && Object.keys(stakes).length === 0) {
    stakes[prevOp] = 100;
  }
  if (prevOp !== 'independent' && prevOp !== next.playerClan) {
    const prevOpShare = stakes[prevOp] ?? 0;
    stakes[prevOp] = Math.max(0, prevOpShare - addedShare);
    if (next.families[prevOp]) {
      next.families[prevOp].cash += cost;
      if (prevOp === next.rivalClan) next.rivalCash = next.families[prevOp].cash;
    }
    if (next.diplomacy[prevOp]) {
      next.diplomacy[prevOp].standing = Math.min(100, next.diplomacy[prevOp].standing + 6);
    }
  }
  stakes[next.playerClan] = (stakes[next.playerClan] ?? 0) + addedShare;
  target.ownershipStakes = stakes;

  // Reaching majority (>50%) grants operational control cleanly
  if ((stakes[next.playerClan] ?? 0) >= 51) {
    target.operatorClan = next.playerClan;
    target.ownerClan = next.playerClan;
    target.owner = 'player';
  }

  const acc = getBusinessAccounting(target, next);
  const shareNet = Math.round((acc.netIncome * (stakes[next.playerClan] ?? 0)) / 100);
  target.proprietorReaction = `${target.proprietorName} logged your ${stakes[next.playerClan]}% equity stake (${target.operatorClan === next.playerClan ? 'with operational control' : 'passive dividend partner'}).`;

  pushDecision(next, {
    id: `dec_stake_${businessId}_r${next.round}`,
    round: next.round,
    category: 'stake',
    title: `${addedShare}% Stake in ${target.shortName}`,
    instruction: `Purchased ${addedShare}% equity stake ($${cost})`,
    whatHappened: `Hold ${stakes[next.playerClan]}% equity in ${target.name} (${target.operatorClan === next.playerClan ? 'Operator' : 'Minority Partner'}).`,
    why: 'Partial equity stakes capture proportional net profits and resale value while keeping treasury liquid.',
    whatChanged: `Cash -$${cost} · Stake dividend ~$${shareNet}/rd.`,
    evidenceBasis: 'verified',
    judgmentNote: 'Matched equity stake size to liquid reserve without over-committing.',
  });

  next.pendingModal = null;
  next.recentLog.unshift(
    `Round ${next.round}: Acquired ${addedShare}% equity stake in ${target.shortName} for $${cost} (Total ${stakes[next.playerClan]}%).`
  );
  return { nextState: next, rejectedReason: null };
}

export function sellBusinessToMarket(
  state: GameState,
  businessId: BusinessId
): { nextState: GameState; rejectedReason: string | null } {
  const avail = getActionAvailability(state, businessId);
  if (!avail.canSell.allowed) {
    return { nextState: state, rejectedReason: avail.canSell.reason };
  }

  const next = structuredClone(state) as GameState;
  const target = next.businesses[businessId];
  const proceeds = avail.canSell.value;
  const myShare = getOwnershipShare(target, next.playerClan, next);

  next.playerCash += proceeds;
  if (next.families[next.playerClan]) next.families[next.playerClan].cash = next.playerCash;
  next.actionsRemaining -= 1;

  const stakes = { ...(target.ownershipStakes ?? {}) };
  delete stakes[next.playerClan];
  target.ownershipStakes = stakes;

  // Transfer operator to largest remaining stakeholder or back to independent
  const remaining = Object.entries(stakes).filter(([, pct]) => (pct ?? 0) > 0) as [ClanId, number][];
  if (remaining.length > 0) {
    remaining.sort((a, b) => b[1] - a[1]);
    const nextOp = remaining[0][0];
    target.operatorClan = nextOp;
    target.ownerClan = nextOp;
    target.owner = nextOp === next.playerClan ? 'player' : 'rival';
  } else {
    target.operatorClan = 'independent';
    target.ownerClan = 'independent';
    target.owner = 'independent';
  }

  // Unassign any active recruit posted there
  for (const r of next.recruits) {
    if (r.assignedBusinessId === businessId) {
      r.assignedBusinessId = null;
    }
  }

  target.proprietorReaction = `${target.proprietorName} closed the divestment ledger and returned ${target.shortName} to ${target.operatorClan === 'independent' ? 'independent operators' : CLAN_SPECS[target.operatorClan].familyName}.`;

  pushDecision(next, {
    id: `dec_sell_${businessId}_r${next.round}`,
    round: next.round,
    category: 'sale',
    title: `Sold ${target.shortName} (${myShare}% Equity)`,
    instruction: `Divested holding for +$${proceeds}`,
    whatHappened: `Converted ${myShare}% ownership stake in ${target.name} into $${proceeds} liquid cash.`,
    why: 'Liquidating lower-priority or strained holdings unlocks capital for higher-return tenders or district pairs.',
    whatChanged: `Cash +$${proceeds} ($${next.playerCash} treasury).`,
    evidenceBasis: 'verified',
    judgmentNote: 'Traded recurring revenue for immediate liquid flexibility.',
  });

  next.recentLog.unshift(
    `Round ${next.round}: Divested ${target.shortName} (${myShare}% equity) for +$${proceeds} cash.`
  );
  return { nextState: next, rejectedReason: null };
}

export function setBusinessSectorPosture(
  state: GameState,
  businessId: BusinessId,
  postureId: string
): GameState {
  if (state.phase !== 'PLAYING') return state;
  const b = state.businesses[businessId];
  if (!b || getOperatorClan(b, state) !== state.playerClan) return state;
  const spec = b.sectorPostures?.find((p) => p.id === postureId);
  if (!spec || b.activePostureId === postureId) return state;

  const next = structuredClone(state) as GameState;
  const target = next.businesses[businessId];
  target.activePostureId = postureId;
  target.proprietorReaction = `${target.proprietorName} shifted ${target.shortName} operations to "${spec.label}".`;

  const accAfter = getBusinessAccounting(target, next);
  pushDecision(next, {
    id: `dec_posture_${businessId}_${postureId}_r${next.round}`,
    round: next.round,
    category: 'sector',
    title: `${target.shortName}: ${spec.label}`,
    instruction: `Switch ${target.sector.replace('_', ' ')} posture to ${spec.label}`,
    whatHappened: spec.summary,
    why: 'Tailored sector operating terms to match current cash flow, capacity, and compliance goals.',
    whatChanged: `Projected net ${accAfter.netIncome >= 0 ? '+' : '-'}$${Math.abs(accAfter.netIncome)}/rd · Capacity ${accAfter.effectiveCapacity} units.`,
    evidenceBasis: 'verified',
    judgmentNote: 'Operational posture adjusted cleanly with 0 actions spent.',
  });

  next.recentLog.unshift(
    `Round ${next.round}: Switched ${target.shortName} posture to "${spec.label}".`
  );
  return next;
}

export function setBusinessCommercialControl(
  state: GameState,
  businessId: BusinessId,
  patch: Partial<Pick<BusinessCommercialState, 'priceMode' | 'outreachActive' | 'serviceFocus'>>
): GameState {
  if (state.phase !== 'PLAYING') return state;
  const b = state.businesses[businessId];
  if (!b || getOperatorClan(b, state) !== state.playerClan) return state;

  const next = structuredClone(state) as GameState;
  const target = next.businesses[businessId];
  const current = getDefaultCommercialState(target);
  target.commercial = {
    ...current,
    ...patch,
  };

  const accAfter = getBusinessAccounting(target, next);
  const priceTag =
    target.commercial.priceMode === 'value'
      ? 'Value (-15% price)'
      : target.commercial.priceMode === 'premium'
        ? 'Premium (+15% price)'
        : 'Standard price';
  const outreachTag = target.commercial.outreachActive ? 'Outreach On ($35/rd)' : 'Outreach Off';
  const serviceTag = target.commercial.serviceFocus === 'quality_first' ? 'Quality-First ($20/rd)' : 'Standard Service';

  target.proprietorReaction = `${target.proprietorName} set commercial desk to ${priceTag} · ${outreachTag} · ${serviceTag}.`;

  pushDecision(next, {
    id: `dec_comm_${businessId}_r${next.round}_${Date.now()}`,
    round: next.round,
    category: 'sector',
    title: `${target.shortName}: Commercial Posture`,
    instruction: `${priceTag} · ${outreachTag} · ${serviceTag}`,
    whatHappened: `Adjusted ${target.shortName} market positioning inside the ${accAfter.marketDemand}-order ${target.sector.replace('_', ' ')} pool.`,
    why: 'Balances unit price margin against customer demand share and fulfillment capacity (0 actions spent).',
    whatChanged: `Orders Won ${accAfter.ordersWon} → Fulfilled ${accAfter.ordersFulfilled}/${accAfter.capacityOrders} cap · Projected Net ${accAfter.netIncome >= 0 ? '+' : '-'}$${Math.abs(accAfter.netIncome)}/rd.`,
    evidenceBasis: 'verified',
    judgmentNote:
      accAfter.unfulfilledOrders > 0
        ? `${accAfter.unfulfilledOrders} won order(s) exceed capacity (${accAfter.capacityOrders}) and earn $0 until capacity expands.`
        : 'All won orders fit within fulfillable operating capacity.',
  });

  next.recentLog.unshift(
    `Round ${next.round}: Set ${target.shortName} market desk (${priceTag}, ${outreachTag}) → ${accAfter.ordersFulfilled} fulfilled orders.`
  );
  return next;
}

export function initiatePlayerContest(
  state: GameState,
  businessId: BusinessId
): { nextState: GameState; rejectedReason: string | null } {
  const avail = getActionAvailability(state, businessId);
  if (!avail.canContest.allowed) {
    return { nextState: state, rejectedReason: avail.canContest.reason };
  }

  const next = structuredClone(state) as GameState;
  const target = next.businesses[businessId];
  const targetClan = getOperatorClan(target, next) as ClanId;
  const targetName = CLAN_SPECS[targetClan]?.familyName ?? 'Competitor';
  const cost = avail.canContest.cost;

  next.playerCash -= cost;
  if (next.families[next.playerClan]) next.families[next.playerClan].cash = next.playerCash;
  next.actionsRemaining -= 1;
  target.contestCooldownUntilRound = next.round + 3;
  target.condition = 'strained';
  target.proprietorReaction = `${target.proprietorName} reports freight delays following your commercial tariff challenge.`;
  target.disruption = {
    id: `player_contest_r${next.round}_${businessId}`,
    kind: 'rival_dispute',
    title: `${next.playerFamilyName} Freight Audit & Tariff Disruption`,
    summary: `Commercial disruption filed against ${targetName}’s loading permits at ${target.shortName} (-$85 gross/round; expires Rd ${next.round + 3}).`,
    incomePenalty: 85,
    repairCost: 200,
    investigatedRepairCost: 120,
    settleCost: 190,
    counterSettleCost: 105,
    counterTradeOffLabel: 'Pay $105 now and $35/rd escort fee for 3 rounds.',
    counterStipendPerRound: 35,
    counterStipendRounds: 3,
    investigated: false,
    investigationFinding: 'Filing origin documents cleanly restores freight permits.',
    expiresAtRound: next.round + 3,
    category: 'commercial',
    fundedByRival: false,
    fundedByClan: next.playerClan,
    supportsTeamDeployment: false,
  };

  next.politics.policeAttention = Math.min(100, next.politics.policeAttention + 12);
  next.politics.lastCauseNote = `Commercial disruption launched against ${targetName} at ${target.shortName} (+12 Police Attention).`;
  if (next.diplomacy[targetClan]) {
    next.diplomacy[targetClan].standing = Math.max(-100, next.diplomacy[targetClan].standing - 24);
    next.diplomacy[targetClan].lastContactRound = next.round;
  }

  pushDecision(next, {
    id: `dec_contest_${businessId}_r${next.round}`,
    round: next.round,
    category: 'dispute',
    title: `Commercial Disruption: ${target.shortName} (${targetName})`,
    instruction: `Fund Freight & Permit Challenge ($${cost}, expires Rd ${next.round + 3})`,
    whatHappened: `Launched -$85/rd commercial disruption against ${targetName}’s ${target.shortName} (does not deploy armed squads).`,
    why: 'Pressures a competitor’s margin temporarily (3-round expiry, 3-round cooldown), trading cash, standing, and Police Attention.',
    whatChanged: `Cash -$${cost} · ${targetName} Standing -24 · Police Attention +12 (${next.politics.policeAttention}/100).`,
    evidenceBasis: 'verified',
    judgmentNote: 'Intended pressure is -$85/rd unless defender repairs, audits, or settles before round settlement.',
    opponentResponse: 'Pending defender choice at Round End (Repair, Investigate, or Absorb).',
    remainingUncertainty: `${targetName} may pay $${200} + 1 action to clear the disruption immediately and preserve their sales.`,
  });

  next.recentLog.unshift(
    `Round ${next.round}: Commercial disruption launched at ${targetName}’s ${target.shortName} ($${cost}, +12 Police Attention).`
  );
  return { nextState: next, rejectedReason: null };
}

// =========================================================================
// CONNECTED SUPPLY-CHAIN CONTRACT WORKFLOW
// =========================================================================

export function acceptConnectedContract(
  state: GameState,
  shippingSource: 'owned' | 'agreement' | 'spot_charter',
  storageSource: 'owned' | 'agreement' | 'spot_lease'
): { nextState: GameState; rejectedReason: string | null } {
  if (state.phase !== 'PLAYING' || !state.connectedContract) {
    return { nextState: state, rejectedReason: 'Contract desk unavailable right now.' };
  }
  const c = state.connectedContract;
  if (c.status !== 'offered') {
    return { nextState: state, rejectedReason: `Contract already ${c.status.replace('_', ' ')}.` };
  }
  if (state.actionsRemaining <= 0) {
    return { nextState: state, rejectedReason: 'No actions remaining this round.' };
  }

  const shipCap = getSectorCapacitySummary(state, state.playerClan, 'shipping');
  const storeCap = getSectorCapacitySummary(state, state.playerClan, 'storage');

  if (shippingSource === 'owned' && shipCap.ownedUnits < c.requiredShippingUnits) {
    return { nextState: state, rejectedReason: `Need ${c.requiredShippingUnits} intact owned Shipping units (currently ${shipCap.ownedUnits}). Choose Lease or Spot Charter.` };
  }
  if (shippingSource === 'agreement' && shipCap.leasedUnits < c.requiredShippingUnits) {
    return { nextState: state, rejectedReason: 'No active Shipping service lease signed yet. Sign one in Diplomacy or choose Spot Charter.' };
  }
  if (storageSource === 'owned' && storeCap.ownedUnits < c.requiredStorageUnits) {
    return { nextState: state, rejectedReason: `Need ${c.requiredStorageUnits} intact owned Cold Storage units (currently ${storeCap.ownedUnits}). Choose Lease or Spot Lease.` };
  }
  if (storageSource === 'agreement' && storeCap.leasedUnits < c.requiredStorageUnits) {
    return { nextState: state, rejectedReason: 'No active Cold Storage service lease signed yet. Sign one in Diplomacy or choose Spot Lease.' };
  }

  const upfrontCost =
    (shippingSource === 'spot_charter' ? c.spotShippingCost : 0) +
    (storageSource === 'spot_lease' ? c.spotStorageCost : 0);

  if (state.playerCash < upfrontCost) {
    return { nextState: state, rejectedReason: `Spot booking fees require $${upfrontCost} upfront cash.` };
  }

  const next = structuredClone(state) as GameState;
  const nextC = next.connectedContract!;
  next.playerCash -= upfrontCost;
  if (next.families[next.playerClan]) next.families[next.playerClan].cash = next.playerCash;
  next.actionsRemaining -= 1;

  nextC.status = 'active';
  nextC.awardedClan = next.playerClan;
  nextC.shippingSource = shippingSource;
  nextC.storageSource = storageSource;
  nextC.shippingBusinessId = shipCap.bestOwnedBusinessId;
  nextC.storageBusinessId = storeCap.bestOwnedBusinessId;
  nextC.roundsRemaining = nextC.deliveryRounds;

  const netGain = nextC.grossReward - upfrontCost;

  for (const vis of next.hqVisitors) {
    if (vis.kind === 'supply_chain_offer') {
      vis.resolved = true;
      vis.resolvedSummary = `Contract booked (${shippingSource.replace('_', ' ')} + ${storageSource.replace('_', ' ')}).`;
    }
  }

  pushDecision(next, {
    id: `dec_contract_${nextC.id}_r${next.round}`,
    round: next.round,
    category: 'contract',
    title: `Booked ${nextC.title}`,
    instruction: `Shipping: ${shippingSource.replace('_', ' ')} · Cold Storage: ${storageSource.replace('_', ' ')} ($${upfrontCost} spot fees)`,
    whatHappened: `Secured export charter across ${nextC.deliveryRounds} rounds (+$${nextC.grossReward} gross payout on delivery).`,
    why: 'Coordinated shipping and cold-storage links without needing full vertical ownership of every farm and pier.',
    whatChanged: `Cash -$${upfrontCost} upfront · Projected +$${netGain} net contract return over ${nextC.deliveryRounds} rounds.`,
    evidenceBasis: 'verified',
    judgmentNote:
      upfrontCost === 0
        ? 'Maximized net margin by routing freight through family-controlled capacity.'
        : 'Used commercial/spot capacity intelligently rather than passing up a profitable contract.',
  });

  next.recentLog.unshift(
    `Round ${next.round}: Accepted ${nextC.title} ($${upfrontCost} booking cost; +$${nextC.grossReward} payout in ${nextC.deliveryRounds} rds).`
  );
  return { nextState: next, rejectedReason: null };
}

// =========================================================================
// FAMILY DIPLOMACY, SERVICE LEASES, JOINT VENTURES & MERGERS
// =========================================================================

export function proposeFamilyDiplomacy(
  state: GameState,
  targetClan: ClanId,
  kind: 'truce' | 'service_lease' | 'joint_venture' | 'merger',
  options?: { businessId?: BusinessId; sector?: 'shipping' | 'storage' }
): { nextState: GameState; rejectedReason: string | null } {
  if (state.phase !== 'PLAYING') return { nextState: state, rejectedReason: 'Unavailable outside active round.' };
  if (targetClan === state.playerClan) return { nextState: state, rejectedReason: 'Cannot negotiate with your own house.' };

  const targetName = CLAN_SPECS[targetClan].familyName;
  const rel = state.diplomacy[targetClan];
  const next = structuredClone(state) as GameState;

  if (kind === 'truce') {
    const fee = (rel?.standing ?? 0) >= 20 ? 60 : (rel?.standing ?? 0) < -20 ? 150 : 120;
    if (rel && rel.truceRoundsRemaining > 0) {
      return { nextState: state, rejectedReason: `Truce with ${targetName} already active (${rel.truceRoundsRemaining} rds left).` };
    }
    if (state.playerCash < fee) {
      return { nextState: state, rejectedReason: `Truce filing costs $${fee}.` };
    }
    next.playerCash -= fee;
    if (next.families[next.playerClan]) next.families[next.playerClan].cash = next.playerCash;
    if (next.families[targetClan]) {
      next.families[targetClan].cash += fee;
      if (targetClan === next.rivalClan) next.rivalCash = next.families[targetClan].cash;
    }
    next.diplomacy[targetClan].truceRoundsRemaining = 3;
    const standingGain = grantDiplomacyStanding(next, targetClan, 12);
    next.agreements.push({
      id: `ag_truce_${targetClan}_r${next.round}`,
      kind: 'truce',
      title: `3-Round Non-Aggression Truce (${targetName})`,
      description: `Both houses pledge zero commercial contests against each other for 3 rounds.`,
      clans: [next.playerClan, targetClan],
      amountPerRound: 0,
      roundsRemaining: 3,
      exitPenalty: 150,
      breachPenalty: 200,
      status: 'active',
    });

    pushDecision(next, {
      id: `dec_truce_${targetClan}_r${next.round}`,
      round: next.round,
      category: 'diplomacy',
      title: `Signed Truce with ${targetName}`,
      instruction: `3-Round Non-Aggression Pact ($${fee})`,
      whatHappened: `${targetName} agreed to pause commercial contests for 3 rounds.`,
      why: 'Stabilizing one flank protects expansion income while you resolve disruptions or compete elsewhere.',
      whatChanged: `Cash -$${fee} · ${standingGain > 0 ? `${targetName} Standing +${standingGain} · ` : ''}3-Round Truce active.`,
      evidenceBasis: 'verified',
      judgmentNote: 'Used diplomacy to reduce contest exposure without spending city actions.',
    });

    next.recentLog.unshift(`Round ${next.round}: Signed 3-round Truce with ${targetName} ($${fee}).`);
    return { nextState: next, rejectedReason: null };
  }

  if (kind === 'service_lease') {
    const sector = options?.sector ?? 'shipping';
    const setupFee = 60;
    const perRound = 65;
    if ((rel?.standing ?? 0) < -25) {
      return { nextState: state, rejectedReason: `${targetName} refuses commercial leases while standing is below -25.` };
    }
    const duplicateLease = (state.agreements ?? []).some(
      (ag) =>
        ag.status === 'active' &&
        ag.kind === 'service_lease' &&
        ag.payerClan === state.playerClan &&
        ag.receiverClan === targetClan &&
        ag.providesCapacitySector === sector
    );
    if (duplicateLease) {
      return { nextState: state, rejectedReason: `Active ${sector === 'shipping' ? 'Shipping' : 'Cold Storage'} lease already in place with ${targetName}.` };
    }
    if (state.playerCash < setupFee) {
      return { nextState: state, rejectedReason: `Commercial service lease requires $${setupFee} filing fee.` };
    }

    next.playerCash -= setupFee;
    if (next.families[next.playerClan]) next.families[next.playerClan].cash = next.playerCash;
    if (next.families[targetClan]) {
      next.families[targetClan].cash += setupFee;
      if (targetClan === next.rivalClan) next.rivalCash = next.families[targetClan].cash;
    }
    const standingGain = grantDiplomacyStanding(next, targetClan, 8);
    next.agreements.push({
      id: `ag_lease_${targetClan}_${sector}_r${next.round}`,
      kind: 'service_lease',
      title: `${targetName} ${sector === 'shipping' ? 'Shipping' : 'Cold Storage'} Capacity Lease`,
      description: `Grants 2 ${sector === 'shipping' ? 'Shipping' : 'Cold Storage'} units for 3 rounds ($${perRound}/rd paid to ${targetName}).`,
      clans: [next.playerClan, targetClan],
      payerClan: next.playerClan,
      receiverClan: targetClan,
      amountPerRound: perRound,
      roundsRemaining: 3,
      exitPenalty: 120,
      breachPenalty: 150,
      status: 'active',
      providesCapacitySector: sector,
      capacityUnits: 2,
    });

    pushDecision(next, {
      id: `dec_lease_${targetClan}_${sector}_r${next.round}`,
      round: next.round,
      category: 'diplomacy',
      title: `Leased ${sector === 'shipping' ? 'Shipping' : 'Cold Storage'} (${targetName})`,
      instruction: `3-Round Commercial Service Agreement ($${setupFee} + $${perRound}/rd)`,
      whatHappened: `Unlocked +2 ${sector === 'shipping' ? 'Shipping' : 'Cold Storage'} capacity units from ${targetName}.`,
      why: 'Leasing sector capacity fulfills supply-chain contracts without needing to buy another whole property.',
      whatChanged: `Cash -$${setupFee} · -$${perRound}/rd lease × 3 rds · +2 ${sector} units ready${standingGain > 0 ? ` · Standing +${standingGain}` : ''}.`,
      evidenceBasis: 'verified',
      judgmentNote: 'Substituted an affordable commercial lease for a capital-heavy acquisition.',
    });

    next.recentLog.unshift(`Round ${next.round}: Signed ${sector} service lease with ${targetName} ($${setupFee} + $${perRound}/rd).`);
    return { nextState: next, rejectedReason: null };
  }

  if (kind === 'joint_venture') {
    const bizId = options?.businessId;
    const biz = bizId ? state.businesses[bizId] : null;
    if (!biz) {
      return { nextState: state, rejectedReason: 'Select a holding for a 50/50 Joint Venture.' };
    }
    const bizOp = getOperatorClan(biz, state);
    if (bizOp !== 'independent' && bizOp !== targetClan) {
      return { nextState: state, rejectedReason: `Select an independent or ${targetName} holding for a 50/50 Joint Venture.` };
    }
    if ((rel?.standing ?? 0) < -25) {
      return { nextState: state, rejectedReason: `${targetName} standing (${rel?.standing ?? 0}) must be -25 or better for a Joint Venture.` };
    }
    if (state.actionsRemaining <= 0) {
      return { nextState: state, rejectedReason: 'Joint Ventures require 1 city action.' };
    }
    const isIndep = bizOp === 'independent';
    const totalAsk = getEffectivePurchasePrice(biz, state, 'player');
    const halfCost = isIndep
      ? Math.round(totalAsk * 0.52)
      : getActionAvailability(state, biz.id).canProposeJV.cost;
    const partnerCost = isIndep ? totalAsk - halfCost : 0;
    const partnerActor = state.families[targetClan];
    if (state.playerCash < halfCost) {
      return { nextState: state, rejectedReason: `Your 50% Joint Venture contribution is $${halfCost}.` };
    }
    if (isIndep && (!partnerActor || partnerActor.cash < partnerCost)) {
      return { nextState: state, rejectedReason: `${targetName} lacks $${partnerCost} cash to co-fund this Joint Venture.` };
    }

    next.playerCash -= halfCost;
    next.families[next.playerClan].cash = next.playerCash;
    if (isIndep) {
      next.families[targetClan].cash -= partnerCost;
    } else if (next.families[targetClan]) {
      next.families[targetClan].cash += halfCost;
    }
    if (targetClan === next.rivalClan) next.rivalCash = next.families[targetClan].cash;
    next.actionsRemaining -= 1;

    const targetBiz = next.businesses[biz.id];
    targetBiz.owner = 'player';
    targetBiz.ownerClan = next.playerClan;
    targetBiz.operatorClan = next.playerClan;
    targetBiz.ownershipStakes = { [next.playerClan]: 50, [targetClan]: 50 };
    targetBiz.proprietorReaction = `${targetBiz.proprietorName} logged a 50/50 Joint Venture between ${next.playerFamilyName} (Operator) and ${targetName}.`;

    const standingGain = grantDiplomacyStanding(next, targetClan, 12);
    next.agreements.push({
      id: `ag_jv_${targetClan}_${biz.id}_r${next.round}`,
      kind: 'joint_venture',
      title: `50/50 Joint Venture: ${biz.shortName}`,
      description: `You operate ${biz.shortName} and split net profits & resale 50/50 with ${targetName} (0 recurring obligations inherited).`,
      clans: [next.playerClan, targetClan],
      businessId: biz.id,
      amountPerRound: 0,
      roundsRemaining: next.maxRounds - next.round + 1,
      exitPenalty: 140,
      breachPenalty: 180,
      status: 'active',
    });

    pushDecision(next, {
      id: `dec_jv_${biz.id}_r${next.round}`,
      round: next.round,
      category: 'diplomacy',
      title: `50/50 Joint Venture: ${biz.shortName}`,
      instruction: `Co-venture with ${targetName} ($${halfCost} your share)`,
      whatHappened: `Secured operational control and 50% equity in ${biz.name} without hostile disruption.`,
      why: 'Splitting acquisition capital preserves treasury liquidity and turns a competitor into a co-investor.',
      whatChanged: `Cash -$${halfCost} · Control gained (50% profit/resale split)${standingGain > 0 ? ` · ${targetName} Standing +${standingGain}` : ''}.`,
      evidenceBasis: 'verified',
      judgmentNote: 'Clear Joint Venture terms disclosed upfront with zero hidden obligations.',
    });

    next.recentLog.unshift(`Round ${next.round}: Formed 50/50 Joint Venture with ${targetName} on ${biz.shortName} ($${halfCost}).`);
    return { nextState: next, rejectedReason: null };
  }

  // Merger / Consolidation
  const bizId = options?.businessId;
  const biz = bizId ? state.businesses[bizId] : null;
  if (!biz || getOperatorClan(biz, state) !== targetClan) {
    return { nextState: state, rejectedReason: `Select a holding operated by ${targetName} for consolidation merger.` };
  }
  const targetOwnedCount = getBusinessIds(state).filter(
    (id) => getOperatorClan(state.businesses[id], state) === targetClan
  ).length;
  if (targetOwnedCount <= 1) {
    return { nextState: state, rejectedReason: `${targetName} refuses to merge their final remaining holding; propose a 25% Equity Stake instead.` };
  }
  if ((rel?.standing ?? 0) < 15) {
    return { nextState: state, rejectedReason: `Merger requires +15 diplomatic standing with ${targetName} (currently ${rel?.standing ?? 0}). Sign a truce or lease first.` };
  }
  if (state.actionsRemaining <= 0) {
    return { nextState: state, rejectedReason: 'Merger requires 1 city action.' };
  }
  const acc = getBusinessAccounting(biz, state);
  const mergerPrice = Math.round(acc.resaleTotal * 0.85);
  if (state.playerCash < mergerPrice) {
    return { nextState: state, rejectedReason: `Merger buyout (75% control + inherited charter) requires $${mergerPrice}.` };
  }

  next.playerCash -= mergerPrice;
  next.families[next.playerClan].cash = next.playerCash;
  next.families[targetClan].cash += mergerPrice;
  if (targetClan === next.rivalClan) next.rivalCash = next.families[targetClan].cash;
  next.actionsRemaining -= 1;

  const targetBiz = next.businesses[biz.id];
  targetBiz.owner = 'player';
  targetBiz.ownerClan = next.playerClan;
  targetBiz.operatorClan = next.playerClan;
  targetBiz.ownershipStakes = { [next.playerClan]: 75, [targetClan]: 25 };
  targetBiz.proprietorReaction = `${targetBiz.proprietorName} merged ${targetBiz.shortName} under ${next.playerFamilyName} control (75% / 25% equity).`;

  // Disclosed inherited transition obligation ($30/rd for 3 rds)
  next.obligations.push({
    id: `merger_ob_${biz.id}_r${next.round}`,
    owner: 'player',
    ownerClan: next.playerClan,
    title: `Merger Integration Charter (${targetBiz.shortName})`,
    description: `Inherited $30/rd staff retention covenant from ${targetName} for 3 rounds.`,
    amountPerRound: 30,
    roundsRemaining: 3,
    endgamePenalty: 0,
    fulfilled: false,
    broken: false,
  });

  next.agreements.push({
    id: `ag_merger_${targetClan}_${biz.id}_r${next.round}`,
    kind: 'merger',
    title: `Consolidated Merger: ${targetBiz.shortName}`,
    description: `75% Control to ${next.playerFamilyName} · 25% Retained by ${targetName} · Inherited $30/rd × 3 rds covenant.`,
    clans: [next.playerClan, targetClan],
    businessId: biz.id,
    amountPerRound: 0,
    roundsRemaining: next.maxRounds - next.round + 1,
    exitPenalty: 160,
    breachPenalty: 200,
    status: 'active',
  });

  pushDecision(next, {
    id: `dec_merger_${biz.id}_r${next.round}`,
    round: next.round,
    category: 'diplomacy',
    title: `Merged ${targetBiz.shortName} with ${targetName}`,
    instruction: `75% Acquisition Merger ($${mergerPrice} + inherited $30/rd × 3 rds)`,
    whatHappened: `Transferred operational control of ${targetBiz.name} to your family while leaving ${targetName} a 25% minority stake.`,
    why: 'Friendly consolidation flips contested districts cleanly when standing is warm and obligations are transparent.',
    whatChanged: `Cash -$${mergerPrice} · Control gained (75% share) · Inherited $30/rd × 3 rds covenant.`,
    evidenceBasis: 'verified',
    judgmentNote: 'All inherited covenants and minority stakes disclosed prior to signing.',
  });

  next.recentLog.unshift(`Round ${next.round}: Merged ${targetBiz.shortName} from ${targetName} ($${mergerPrice}, 75% control).`);
  return { nextState: next, rejectedReason: null };
}

// =========================================================================
// RECRUITMENT, ASSIGNMENT, PROMOTION, DISCIPLINE & WRITTEN MANDATES
// =========================================================================

export function hireRecruit(
  state: GameState,
  recruitId: string,
  assignBusinessId?: BusinessId | null
): { nextState: GameState; rejectedReason: string | null } {
  if (state.phase !== 'PLAYING') return { nextState: state, rejectedReason: 'Unavailable outside active round.' };
  const rec = state.recruits.find((r) => r.id === recruitId);
  if (!rec) return { nextState: state, rejectedReason: 'Candidate not found.' };
  if (rec.status !== 'candidate') return { nextState: state, rejectedReason: `${rec.name} is already ${rec.status}.` };
  if (state.playerCash < rec.hireCost) {
    return { nextState: state, rejectedReason: `Signing fee requires $${rec.hireCost} cash.` };
  }

  const next = structuredClone(state) as GameState;
  const targetRec = next.recruits.find((r) => r.id === recruitId)!;
  next.playerCash -= targetRec.hireCost;
  if (next.families[next.playerClan]) next.families[next.playerClan].cash = next.playerCash;
  targetRec.status = 'active';
  if (assignBusinessId && next.businesses[assignBusinessId] && getOperatorClan(next.businesses[assignBusinessId], next) === next.playerClan) {
    targetRec.assignedBusinessId = assignBusinessId;
  } else {
    const firstMatching = getBusinessIds(next).find(
      (id) =>
        getOperatorClan(next.businesses[id], next) === next.playerClan &&
        next.businesses[id].sector === targetRec.specialtySector
    );
    const firstOwned = getBusinessIds(next).find(
      (id) => getOperatorClan(next.businesses[id], next) === next.playerClan
    );
    targetRec.assignedBusinessId = firstMatching ?? firstOwned ?? null;
  }

  pushDecision(next, {
    id: `dec_hire_${recruitId}_r${next.round}`,
    round: next.round,
    category: 'personnel',
    title: `Hired ${targetRec.name}`,
    instruction: `Onboard ${targetRec.role} ($${targetRec.hireCost} fee · $${targetRec.wagePerRound}/rd wage)`,
    whatHappened: `${targetRec.name} joined active staff${targetRec.assignedBusinessId ? ` at ${next.businesses[targetRec.assignedBusinessId].shortName}` : ''}.`,
    why: `Adds +$${targetRec.netBonusPerRound}/rd gross throughput on ${targetRec.specialtySector.replace('_', ' ')} holdings (${targetRec.riskTrait.replace('_', ' ')} risk disclosed).`,
    whatChanged: `Cash -$${targetRec.hireCost} · Ongoing wage -$${targetRec.wagePerRound}/rd.`,
    evidenceBasis: 'verified',
    judgmentNote: 'Manage workload and written mandate carefully to keep loyalty high and incidents low.',
  });

  next.recentLog.unshift(`Round ${next.round}: Hired ${targetRec.name} ($${targetRec.hireCost}, $${targetRec.wagePerRound}/rd).`);
  return { nextState: next, rejectedReason: null };
}

export function assignRecruit(
  state: GameState,
  recruitId: string,
  businessId: BusinessId | null
): GameState {
  const next = structuredClone(state) as GameState;
  const rec = next.recruits.find((r) => r.id === recruitId);
  if (!rec || (rec.status !== 'active' && rec.status !== 'resting')) return state;
  if (businessId && (!next.businesses[businessId] || getOperatorClan(next.businesses[businessId], next) !== next.playerClan)) {
    return state;
  }
  rec.assignedBusinessId = businessId;
  if (businessId && rec.status === 'resting') {
    rec.status = 'active';
  }
  return next;
}

export function promoteRecruit(
  state: GameState,
  recruitId: string
): { nextState: GameState; rejectedReason: string | null } {
  const rec = state.recruits.find((r) => r.id === recruitId);
  if (!rec || rec.status !== 'active') return { nextState: state, rejectedReason: 'Recruit must be active.' };
  if (rec.level >= 2) return { nextState: state, rejectedReason: 'Already at Senior Level 2.' };
  const cost = 130;
  if (state.playerCash < cost) return { nextState: state, rejectedReason: `Promotion costs $${cost}.` };

  const next = structuredClone(state) as GameState;
  const target = next.recruits.find((r) => r.id === recruitId)!;
  next.playerCash -= cost;
  if (next.families[next.playerClan]) next.families[next.playerClan].cash = next.playerCash;
  target.level = 2;
  target.wagePerRound += 10;
  target.loyalty = Math.min(100, target.loyalty + 14);

  next.recentLog.unshift(`Round ${next.round}: Promoted ${target.name} to Senior Level 2 (+25% bonus, +$10/rd wage, +14 loyalty).`);
  return { nextState: next, rejectedReason: null };
}

export function manageRecruit(
  state: GameState,
  recruitId: string,
  action: 'rest' | 'bonus' | 'dismiss'
): { nextState: GameState; rejectedReason: string | null } {
  const rec = state.recruits.find((r) => r.id === recruitId);
  if (!rec || rec.status === 'candidate' || rec.status === 'dismissed') {
    return { nextState: state, rejectedReason: 'Recruit is not on active payroll.' };
  }
  const next = structuredClone(state) as GameState;
  const target = next.recruits.find((r) => r.id === recruitId)!;

  if (action === 'rest') {
    target.status = 'resting';
    target.assignedBusinessId = null;
    target.fatigue = Math.max(0, target.fatigue - 35);
    target.loyalty = Math.min(100, target.loyalty + 6);
    next.recentLog.unshift(`Round ${next.round}: Rotated ${target.name} to rest (-35% fatigue, +6 loyalty).`);
    return { nextState: next, rejectedReason: null };
  }
  if (action === 'bonus') {
    const cost = 70;
    if (next.playerCash < cost) return { nextState: state, rejectedReason: `Retention bonus costs $${cost}.` };
    next.playerCash -= cost;
    if (next.families[next.playerClan]) next.families[next.playerClan].cash = next.playerCash;
    target.loyalty = Math.min(100, target.loyalty + 16);
    target.fatigue = Math.max(0, target.fatigue - 10);
    next.recentLog.unshift(`Round ${next.round}: Issued $${cost} retention bonus to ${target.name} (+16 loyalty).`);
    return { nextState: next, rejectedReason: null };
  }

  target.status = 'dismissed';
  target.assignedBusinessId = null;
  next.recentLog.unshift(`Round ${next.round}: Released ${target.name} from family payroll.`);
  return { nextState: next, rejectedReason: null };
}

export function updateRecruitMandate(
  state: GameState,
  recruitId: string,
  mandate: {
    discretion: MandateDiscretion;
    prohibitUnlicensedForce: boolean;
    reportingCadence: 'every_round' | 'exceptions_only';
  }
): GameState {
  const next = structuredClone(state) as GameState;
  const target = next.recruits.find((r) => r.id === recruitId);
  if (!target) return state;
  target.mandate = mandate;
  next.recentLog.unshift(
    `Round ${next.round}: Updated ${target.name}’s written mandate (${mandate.discretion.replace('_', ' ')}).`
  );
  return next;
}

// =========================================================================
// POLITICS, POLICE ATTENTION, OFFICIAL PERMITS & STORYLINE
// =========================================================================

export function requestOfficialPermit(
  state: GameState,
  officialId: string
): { nextState: GameState; rejectedReason: string | null } {
  if (state.phase !== 'PLAYING') return { nextState: state, rejectedReason: 'Unavailable outside active round.' };
  const official = state.politics.officials.find((o) => o.id === officialId);
  if (!official) return { nextState: state, rejectedReason: 'Official not found.' };
  if (official.activePermitRounds > 0) {
    return { nextState: state, rejectedReason: `${official.name} permit already active (${official.activePermitRounds} rds remaining).` };
  }
  if (state.playerCash < official.permitFee) {
    return { nextState: state, rejectedReason: `Municipal permit fee requires $${official.permitFee}.` };
  }

  const next = structuredClone(state) as GameState;
  const targetOff = next.politics.officials.find((o) => o.id === officialId)!;
  next.playerCash -= targetOff.permitFee;
  if (next.families[next.playerClan]) next.families[next.playerClan].cash = next.playerCash;
  targetOff.activePermitRounds = 4;
  targetOff.standing = Math.min(100, targetOff.standing + 15);
  next.politics.policeAttention = Math.max(0, next.politics.policeAttention - 6);
  next.politics.lastCauseNote = `Licensed ${targetOff.name} permit (-6 Police Attention).`;

  pushDecision(next, {
    id: `dec_permit_${officialId}_r${next.round}`,
    round: next.round,
    category: 'politics',
    title: `Secured ${targetOff.name} Permit`,
    instruction: `Pay municipal permit fee ($${targetOff.permitFee} for 4 rounds)`,
    whatHappened: `${targetOff.stanceNote}`,
    why: 'Proactive municipal licensing lowers operating overhead and builds standing with port regulators.',
    whatChanged: `Cash -$${targetOff.permitFee} · Permit active 4 rounds · Police Attention -6 (${next.politics.policeAttention}/100).`,
    evidenceBasis: 'verified',
    judgmentNote: 'Real sector cost reductions & compliance shields active immediately.',
  });

  next.recentLog.unshift(`Round ${next.round}: Licensed permit from ${targetOff.name} ($${targetOff.permitFee}).`);
  return { nextState: next, rejectedReason: null };
}

export function commitOfficialStoryline(
  state: GameState
): { nextState: GameState; rejectedReason: string | null } {
  if (state.phase !== 'PLAYING') return { nextState: state, rejectedReason: 'Unavailable outside active round.' };
  const s = state.politics.storyline;
  if (s.stage !== 'offered') {
    return { nextState: state, rejectedReason: `Accord is already ${s.stage.replace('_', ' ')}.` };
  }

  const next = structuredClone(state) as GameState;
  next.politics.storyline.stage = 'committed';
  next.politics.storyline.committedClan = next.playerClan;
  for (const vis of next.hqVisitors) {
    if (vis.kind === 'official_summons') {
      vis.resolved = true;
      vis.resolvedSummary = `Committed to ${next.politics.storyline.title}.`;
    }
  }

  pushDecision(next, {
    id: `dec_story_commit_r${next.round}`,
    round: next.round,
    category: 'politics',
    title: `Committed to ${s.title}`,
    instruction: `Pledge compliance & ${s.targetOwnedHoldings}+ holdings by Round ${s.deadlineRound}`,
    whatHappened: `Your house formally entered the Port Authority Cold-Chain Modernization Accord.`,
    why: `Delivers +$${s.rewardCash} grant and -${s.policeRelief} Police Attention if target holdings and Attention <= 45 hold at Round ${s.deadlineRound}.`,
    whatChanged: `Accord active until Round ${s.deadlineRound} (0 upfront cash, 0 actions).`,
    evidenceBasis: 'verified',
    judgmentNote: 'Keep Police Attention <= 45 and expand holdings cleanly before deadline.',
  });

  next.recentLog.unshift(`Round ${next.round}: Committed to ${s.title} (Due Rd ${s.deadlineRound}).`);
  return { nextState: next, rejectedReason: null };
}

export function challengePoliticalRestriction(
  state: GameState
): { nextState: GameState; rejectedReason: string | null } {
  if (state.phase !== 'PLAYING') return { nextState: state, rejectedReason: 'Unavailable outside active round.' };
  if (state.politics.restrictionCooldownRounds > 0) {
    return { nextState: state, rejectedReason: `Legal challenge desk cooling down (${state.politics.restrictionCooldownRounds} rds).` };
  }
  const cost = 125;
  if (state.playerCash < cost) {
    return { nextState: state, rejectedReason: `Filing a municipal compliance petition costs $${cost}.` };
  }

  const next = structuredClone(state) as GameState;
  next.playerCash -= cost;
  if (next.families[next.playerClan]) next.families[next.playerClan].cash = next.playerCash;
  next.politics.policeAttention = Math.max(0, next.politics.policeAttention - 18);
  next.politics.hearingActive = false;
  next.politics.complianceSurchargeActive = next.politics.policeAttention >= 50;
  next.politics.restrictionCooldownRounds = 2;
  next.politics.lastCauseNote = 'Filed formal compliance petition (-18 Police Attention, cleared hearing).';

  pushDecision(next, {
    id: `dec_challenge_pol_r${next.round}`,
    round: next.round,
    category: 'politics',
    title: 'Filed Compliance Petition',
    instruction: `Challenge municipal scrutiny & submit audit records ($${cost})`,
    whatHappened: 'Cleared active compliance hearing and dropped Police Attention by -18.',
    why: 'Proactive legal filings neutralize compliance surcharges before they compound across multiple properties.',
    whatChanged: `Cash -$${cost} · Police Attention ${next.politics.policeAttention}/100.`,
    evidenceBasis: 'verified',
    judgmentNote: 'Used legal challenge to restore normal operating overhead.',
  });

  next.recentLog.unshift(`Round ${next.round}: Challenged compliance notice ($${cost}, Attention now ${next.politics.policeAttention}/100).`);
  return { nextState: next, rejectedReason: null };
}

// =========================================================================
// RANDOM EVENT RESOLUTION
// =========================================================================

export function resolveRandomEvent(
  state: GameState,
  eventId: string,
  choiceId: string
): { nextState: GameState; rejectedReason: string | null } {
  const evt = state.activeEvents.find((e) => e.id === eventId);
  if (!evt || evt.resolved) return { nextState: state, rejectedReason: 'Event already resolved.' };
  const choice = evt.choices.find((c) => c.id === choiceId);
  if (!choice) return { nextState: state, rejectedReason: 'Invalid choice.' };
  if (choice.cost > 0 && state.playerCash < choice.cost) {
    return { nextState: state, rejectedReason: `Requires $${choice.cost} cash.` };
  }

  const next = structuredClone(state) as GameState;
  const targetEvt = next.activeEvents.find((e) => e.id === eventId)!;
  next.playerCash = next.playerCash - choice.cost + choice.cashGain;
  if (next.families[next.playerClan]) next.families[next.playerClan].cash = next.playerCash;

  next.politics.policeAttention = Math.max(0, Math.min(100, next.politics.policeAttention + choice.policeDelta));
  next.politics.complianceSurchargeActive = next.politics.policeAttention >= 50;
  if (choice.policeDelta !== 0) {
    next.politics.lastCauseNote = `${targetEvt.title}: ${choice.policeDelta > 0 ? `+${choice.policeDelta}` : choice.policeDelta} Police Attention.`;
  }

  if (targetEvt.recruitId) {
    const rec = next.recruits.find((r) => r.id === targetEvt.recruitId);
    if (rec) {
      rec.loyalty = Math.max(0, Math.min(100, rec.loyalty + choice.loyaltyDelta));
    }
  } else if (choice.loyaltyDelta !== 0) {
    for (const r of next.recruits) {
      if (r.status === 'active') {
        r.loyalty = Math.max(0, Math.min(100, r.loyalty + choice.loyaltyDelta));
      }
    }
  }

  targetEvt.resolved = true;
  targetEvt.chosenChoiceId = choice.id;
  targetEvt.chosenSummary = choice.label;

  pushDecision(next, {
    id: `dec_evt_${targetEvt.id}`,
    round: next.round,
    category: 'event',
    title: targetEvt.title,
    instruction: choice.label,
    whatHappened: choice.effectSummary,
    why: targetEvt.triggerContext,
    whatChanged: `${choice.cashGain > 0 ? `+$${choice.cashGain}` : choice.cost > 0 ? `-$${choice.cost}` : '$0'} cash · Attention ${choice.policeDelta >= 0 ? `+${choice.policeDelta}` : choice.policeDelta}`,
    evidenceBasis: 'verified',
    judgmentNote: choice.tradeOff,
  });

  next.recentLog.unshift(`Round ${next.round}: ${targetEvt.title} — ${choice.label}.`);
  return { nextState: next, rejectedReason: null };
}

// =========================================================================
// EXISTING CORE BOARD, TACTICAL & FOLLOW-UP FUNCTIONS
// =========================================================================

export function upgradeBusiness(state: GameState, businessId: BusinessId): GameState {
  const avail = getActionAvailability(state, businessId);
  if (!avail.canUpgrade.allowed) return state;

  const b = state.businesses[businessId];
  const nextUp = getProjectedNextUpgradeNetDelta(b, state);
  if (!nextUp || state.playerCash < nextUp.cost) return state;

  const next = structuredClone(state) as GameState;
  const target = next.businesses[businessId];
  next.playerCash -= nextUp.cost;
  if (next.families[next.playerClan]) next.families[next.playerClan].cash = next.playerCash;
  next.actionsRemaining -= 1;
  target.upgradeLevel = nextUp.nextLevel;
  target.proprietorReaction = `${target.proprietorName} installed ${nextUp.name} (Level ${nextUp.nextLevel}/2), adding +$${nextUp.netDelta}/rd net profit.`;

  const roundsLeft = next.maxRounds - next.round + 1;
  const totalReturn = nextUp.netDelta * roundsLeft + nextUp.resaleDelta;

  pushDecision(next, {
    id: `dec_upg_${businessId}_lv${nextUp.nextLevel}_r${next.round}`,
    round: next.round,
    category: 'upgrade',
    title: `Upgraded ${target.shortName} (Lv ${nextUp.nextLevel})`,
    instruction: `Build ${nextUp.name} ($${nextUp.cost})`,
    whatHappened: `${target.name} reached Upgrade Level ${nextUp.nextLevel}/2.`,
    why: `Adding +$${nextUp.netDelta}/rd across ${roundsLeft} remaining rounds plus +$${nextUp.resaleDelta} resale yields $${totalReturn} projected value against $${nextUp.cost} outlay.`,
    whatChanged: `Cash -$${nextUp.cost} · Net +$${nextUp.netDelta}/rd · Resale +$${nextUp.resaleDelta}.`,
    evidenceBasis: 'verified',
    judgmentNote:
      totalReturn > nextUp.cost
        ? `Sound capital allocation: projected income + resale ($${totalReturn}) exceeds outlay ($${nextUp.cost}).`
        : `Late-round upgrade: remaining rounds + resale ($${totalReturn}) may trail the $${nextUp.cost} outlay.`,
  });

  next.recentLog.unshift(
    `Round ${next.round}: Upgraded ${target.shortName} to Level ${nextUp.nextLevel} (${nextUp.name}) for $${nextUp.cost}.`
  );
  return next;
}

export function buildDistrictImprovement(
  state: GameState,
  districtId: DistrictId
): GameState {
  const district = state.districts[districtId];
  const avail = getDistrictImprovementAvailability(state, district);
  if (!avail.allowed) return state;

  const next = structuredClone(state) as GameState;
  const nextDistrict = next.districts[districtId];
  next.playerCash -= nextDistrict.sharedImprovementCost;
  if (next.families[next.playerClan]) next.families[next.playerClan].cash = next.playerCash;
  next.actionsRemaining -= 1;
  nextDistrict.improvementOwner = 'player';
  nextDistrict.improvementOwnerClan = next.playerClan;

  const netPerRoundGain =
    (nextDistrict.sharedImprovementGrossPerBusiness +
      nextDistrict.sharedImprovementCostReductionPerBusiness) *
    2;

  pushDecision(next, {
    id: `dec_dist_${districtId}_r${next.round}`,
    round: next.round,
    category: 'district',
    title: `Built ${nextDistrict.sharedImprovementName}`,
    instruction: `Construct ${nextDistrict.sharedImprovementName} in ${nextDistrict.name} ($${nextDistrict.sharedImprovementCost})`,
    whatHappened: `Shared infrastructure now boosts both holdings in ${nextDistrict.name}.`,
    why: `Full district control unlocked +$${netPerRoundGain}/rd compound synergy plus $${nextDistrict.sharedImprovementResale} Round ${next.maxRounds} resale value.`,
    whatChanged: `Cash -$${nextDistrict.sharedImprovementCost} · District Net +$${netPerRoundGain}/rd · Resale +$${nextDistrict.sharedImprovementResale}.`,
    evidenceBasis: 'verified',
    judgmentNote: `Leveraged district control into recurring margin while keeping $${next.playerCash} cash.`,
  });

  next.recentLog.unshift(
    `Round ${next.round}: Built ${nextDistrict.sharedImprovementName} in ${nextDistrict.name} for $${nextDistrict.sharedImprovementCost}.`
  );
  return next;
}

export function repairBusiness(state: GameState, businessId: BusinessId): GameState {
  const avail = getActionAvailability(state, businessId);
  if (!avail.canRepair.allowed) return state;

  const cost = avail.canRepair.cost;
  if (state.playerCash < cost) return state;

  const next = structuredClone(state) as GameState;
  const target = next.businesses[businessId];
  if (!target.disruption) return state;

  const title = target.disruption.title;
  const restored = target.disruption.incomePenalty;
  const wasInvestigated = target.disruption.investigated;

  if (target.disruption.kind === 'wharfage_blockade') {
    next.slipwayConflictStatus = 'resolved_peace';
  }

  next.playerCash -= cost;
  if (next.families[next.playerClan]) next.families[next.playerClan].cash = next.playerCash;
  next.actionsRemaining -= 1;
  target.disruption = null;
  target.condition = 'intact';
  target.proprietorReaction = `${target.proprietorName} confirmed ${title} is cleared and normal shifts resumed.`;
  resolveMatchingVisitors(next, businessId, `Cleared ${title} ($${cost}).`);

  pushDecision(next, {
    id: `dec_rep_${businessId}_r${next.round}`,
    round: next.round,
    category: 'repair',
    title: `Repaired ${target.shortName}`,
    instruction: `Clear ${title} ($${cost})`,
    whatHappened: `${target.name} returned to Intact condition.`,
    why: wasInvestigated
      ? `Silas’s prior investigation lowered the repair bill before clearing the -$${restored}/rd bottleneck.`
      : `Direct repair cleared the -$${restored}/rd bottleneck immediately without spending an extra investigation action.`,
    whatChanged: `Cash -$${cost} · Restored +$${restored}/rd net income.`,
    evidenceBasis: wasInvestigated ? 'verified' : 'partial',
    judgmentNote: wasInvestigated
      ? 'Used verified evidence first to lower resolution outlay.'
      : 'Prioritized immediate bottleneck removal over investigating first.',
  });

  next.recentLog.unshift(
    `Round ${next.round}: Repaired ${target.shortName} (${title}) for $${cost}.`
  );
  return next;
}

export function investigateBusiness(state: GameState, businessId: BusinessId): GameState {
  const avail = getActionAvailability(state, businessId);
  if (!avail.canInvestigate.allowed) return state;

  const cost = avail.canInvestigate.cost;
  if (state.playerCash < cost) return state;

  const next = structuredClone(state) as GameState;
  const target = next.businesses[businessId];
  if (!target.disruption) return state;

  const oldRepair = target.disruption.repairCost;
  target.disruption.investigated = true;
  target.disruption.settleCost = Math.max(
    80,
    Math.min(target.disruption.settleCost, target.disruption.investigatedRepairCost + 20)
  );
  if (!target.verifiedFacts.includes(target.disruption.investigationFinding)) {
    target.verifiedFacts.push(target.disruption.investigationFinding);
  }
  for (const vis of next.hqVisitors) {
    if (vis.businessId === businessId && !vis.confirmedFacts.includes(target.disruption.investigationFinding)) {
      vis.confirmedFacts.push(target.disruption.investigationFinding);
    }
  }

  next.playerCash -= cost;
  if (next.families[next.playerClan]) next.families[next.playerClan].cash = next.playerCash;
  next.actionsRemaining -= 1;
  target.proprietorReaction = `${target.proprietorName} reviewed Silas’s proof: "${target.disruption.investigationFinding}"`;

  pushDecision(next, {
    id: `dec_inv_${businessId}_r${next.round}`,
    round: next.round,
    category: 'investigate',
    title: `Investigated ${target.shortName}`,
    instruction: `Send Silas Thorne to verify ${target.disruption.title} ($${cost})`,
    whatHappened: target.disruption.investigationFinding,
    why: `Separating verified facts from surface blame lowered direct resolution cost from $${oldRepair} to $${target.disruption.investigatedRepairCost}.`,
    whatChanged: `Cash -$${cost} · 1 Action used · Cheaper resolution terms unlocked.`,
    evidenceBasis: 'verified',
    judgmentNote: 'Tested assumptions with verified evidence before committing major cash or crews.',
  });

  next.recentLog.unshift(
    `Round ${next.round}: Silas investigated ${target.shortName} for $${cost}, uncovering lower-cost remedies.`
  );
  return next;
}

export function evaluateCustomDisputeTerms(
  state: GameState,
  businessId: BusinessId,
  terms: { upfrontCash: number; recurringPerRound: number; rounds: number }
): { acceptable: boolean; reason: string } {
  const b = state.businesses[businessId];
  if (!b.disruption) return { acceptable: false, reason: 'No active dispute to settle.' };
  const minUpfront = Math.max(70, b.disruption.counterSettleCost - 20);
  const weighted = terms.upfrontCash + Math.round(terms.recurringPerRound * terms.rounds * 0.85);
  if (terms.upfrontCash > state.playerCash) {
    return {
      acceptable: false,
      reason: `Upfront offer ($${terms.upfrontCash}) exceeds liquid treasury ($${state.playerCash}).`,
    };
  }
  if (terms.upfrontCash < minUpfront) {
    return {
      acceptable: false,
      reason: `Counterpart refuses upfront clearance below $${minUpfront}.`,
    };
  }
  if (terms.upfrontCash < b.disruption.settleCost && weighted < b.disruption.settleCost) {
    return {
      acceptable: false,
      reason: `Total settlement package ($${weighted}) falls short of the $${b.disruption.settleCost} threshold.`,
    };
  }
  return { acceptable: true, reason: '' };
}

export function resolveDisputeCustom(
  state: GameState,
  businessId: BusinessId,
  mode: 'settle' | 'counter',
  customTerms?: { upfrontCash: number; recurringPerRound: number; rounds: number },
  note?: PreCommitmentNote
): { nextState: GameState; rejectedReason: string | null } {
  const avail = getActionAvailability(state, businessId);
  if (!avail.canNegotiateDispute.allowed) {
    return { nextState: state, rejectedReason: avail.canNegotiateDispute.reason };
  }

  const b = state.businesses[businessId];
  if (!b.disruption) return { nextState: state, rejectedReason: 'No active dispute.' };

  const terms =
    mode === 'settle'
      ? { upfrontCash: b.disruption.settleCost, recurringPerRound: 0, rounds: 0 }
      : customTerms ?? {
          upfrontCash: b.disruption.counterSettleCost,
          recurringPerRound: b.disruption.counterStipendPerRound,
          rounds: b.disruption.counterStipendRounds,
        };

  if (mode === 'counter') {
    const check = evaluateCustomDisputeTerms(state, businessId, terms);
    if (!check.acceptable) {
      return { nextState: state, rejectedReason: check.reason };
    }
  }

  if (state.playerCash < terms.upfrontCash) {
    return { nextState: state, rejectedReason: 'Insufficient cash for settlement upfront payment.' };
  }

  const next = structuredClone(state) as GameState;
  const target = next.businesses[businessId];
  if (!target.disruption) return { nextState: state, rejectedReason: 'No active dispute.' };

  const dispute = target.disruption;
  const wasInvestigated = dispute.investigated;
  next.playerCash -= terms.upfrontCash;
  if (next.families[next.playerClan]) next.families[next.playerClan].cash = next.playerCash;
  next.actionsRemaining -= 1;
  next.pendingModal = null;
  next.hqDraft.negotiationDraft = null;

  if (mode === 'counter' && terms.recurringPerRound > 0 && terms.rounds > 0) {
    next.obligations.push({
      id: `dispute_ob_${businessId}_r${next.round}`,
      owner: 'player',
      ownerClan: next.playerClan,
      title: `Dispute Settlement Stipend (${target.shortName})`,
      description: `$${terms.recurringPerRound}/rd stipend for ${terms.rounds} rounds ($${terms.recurringPerRound * terms.rounds} total).`,
      amountPerRound: terms.recurringPerRound,
      roundsRemaining: terms.rounds,
      endgamePenalty: 0,
      fulfilled: false,
      broken: false,
    });
  }

  let extra = '';
  if (dispute.kind === 'wharfage_blockade') {
    next.slipwayConflictStatus = 'resolved_peace';
    if (getOperatorClan(target, next) === 'independent') {
      target.playerPurchaseDiscount = Math.max(target.playerPurchaseDiscount, 120);
      target.proprietorReaction =
        'Nora Castell thanked you for securing peace without bloodshed and knocked $120 off her asking price.';
      extra = ' · Unlocked $120 deed discount.';
    } else {
      target.playerLoyaltyBonus += 60;
      target.proprietorReaction =
        'Nora Castell praised the peaceful settlement, adding +$60/rd steady shipping traffic.';
      extra = ' · Added +$60/rd loyalty bonus.';
    }
  } else {
    target.proprietorReaction = `${target.proprietorName} welcomed the negotiated settlement on ${dispute.title}.`;
  }

  target.disruption = null;
  target.condition = 'intact';
  resolveMatchingVisitors(next, businessId, `Settled ${dispute.title} ($${terms.upfrontCash}).`);

  pushDecision(next, {
    id: `dec_disp_${businessId}_r${next.round}`,
    round: next.round,
    category: 'dispute',
    title: `Negotiated ${dispute.title}`,
    instruction: `${mode === 'settle' ? 'Full Settlement' : 'Structured Counterproposal'} ($${terms.upfrontCash})`,
    whatHappened: `${dispute.title} cleared peacefully at ${target.shortName} with zero team strain.`,
    why: 'Choosing a credible negotiated settlement cleared the commercial bottleneck while keeping squads rested.',
    whatChanged: `Cash -$${terms.upfrontCash} · Restored +$${dispute.incomePenalty}/rd${mode === 'counter' && terms.rounds > 0 ? ` · Obligation -$${terms.recurringPerRound}/rd × ${terms.rounds}` : ''}${extra}`,
    evidenceBasis: wasInvestigated ? 'verified' : 'partial',
    judgmentNote: 'Preserved squad readiness by resolving a commercial dispute through negotiated terms.',
    recordedExpectation: cleanNote(note),
  });

  next.recentLog.unshift(
    `Round ${next.round}: Negotiated ${dispute.title} at ${target.shortName} for $${terms.upfrontCash}.`
  );

  return { nextState: next, rejectedReason: null };
}

export function resolveDispute(
  state: GameState,
  businessId: BusinessId,
  mode: 'settle' | 'counter',
  note?: PreCommitmentNote
): GameState {
  return resolveDisputeCustom(state, businessId, mode, undefined, note).nextState;
}

// =========================================================================
// TACTICAL BRIEFING, BATTLEFIELD, PARLEY & RETURNING REPORT FLOW
// =========================================================================

export function openTacticalBriefing(
  state: GameState,
  businessId: BusinessId
): GameState {
  const avail = getActionAvailability(state, businessId);
  if (!avail.canDeployTeam.allowed) return state;

  const b = state.businesses[businessId];
  if (!b.disruption || !b.disruption.supportsTeamDeployment) return state;

  const entryCost = avail.canDeployTeam.cost;
  const next = structuredClone(state) as GameState;
  next.pendingModal = null;
  next.phase = 'ENCOUNTER';
  next.tactical = createTacticalOperationState({
    businessId,
    businessName: b.name,
    title: b.disruption.title,
    playerClan: next.playerClan,
    rivalClan: next.rivalClan,
    entryCost,
    availableCashAfterEntry: next.playerCash - entryCost,
    investigated: b.disruption.investigated,
  });

  return next;
}

export function standDownTacticalBriefing(state: GameState): GameState {
  if (state.phase !== 'ENCOUNTER' || !state.tactical || state.tactical.step !== 'briefing') {
    return state;
  }
  return {
    ...state,
    phase: 'PLAYING',
    tactical: null,
  };
}

export function swapTacticalStaging(
  state: GameState,
  slot: 'a1_alley_entry' | 'b1_front_approach' | 'c1_yard_approach',
  unitId: string
): GameState {
  if (!state.tactical || state.tactical.step !== 'briefing') return state;
  return {
    ...state,
    tactical: swapStagingAssignment(state.tactical, slot, unitId),
  };
}

export function confirmTacticalDeployment(
  state: GameState,
  reserveBudgetTotal: number,
  note?: PreCommitmentNote
): GameState {
  if (state.phase !== 'ENCOUNTER' || !state.tactical || state.tactical.step !== 'briefing') {
    return state;
  }
  const op = state.tactical;
  const clampedReserve = Math.min(
    op.reserveBudgetMax,
    Math.max(op.entryCostPaid, reserveBudgetTotal)
  );
  if (state.playerCash < clampedReserve || state.actionsRemaining <= 0 || state.playerTeamsAvailable <= 0) {
    return state;
  }

  const next = structuredClone(state) as GameState;
  next.playerCash -= clampedReserve;
  if (next.families[next.playerClan]) next.families[next.playerClan].cash = next.playerCash;
  next.actionsRemaining -= 1;
  next.playerTeamsAvailable -= 1;

  if (next.tactical) {
    next.tactical.reserveCommitted = clampedReserve;
    next.tactical.reserveSpent = op.entryCostPaid;
    next.tactical.step = 'battlefield';
    next.tactical.recordedExpectation = cleanNote(note);
  }

  next.recentLog.unshift(
    `Round ${next.round}: Deployed Commander Marcus’s squads to ${op.businessName} ($${op.entryCostPaid} entry + $${clampedReserve - op.entryCostPaid} refundable reserve).`
  );

  return next;
}

export function selectTacticalUnit(state: GameState, unitId: string | null): GameState {
  if (!state.tactical) return state;
  return {
    ...state,
    tactical: {
      ...state.tactical,
      selectedUnitId: unitId,
    },
  };
}

export function toggleTacticalGridOption(
  state: GameState,
  key: 'showFaintGrid' | 'showCoords'
): GameState {
  if (!state.tactical) return state;
  return {
    ...state,
    tactical: {
      ...state.tactical,
      [key]: !state.tactical[key],
    },
  };
}

export function queueTacticalUnitOrder(
  state: GameState,
  order: TacticalQueuedOrder
): GameState {
  if (!state.tactical || state.tactical.step !== 'battlefield') return state;
  const next = structuredClone(state) as GameState;
  if (!next.tactical) return state;
  next.tactical.queuedOrders[order.unitId] = order;
  return next;
}

export function clearTacticalUnitOrder(state: GameState, unitId: string): GameState {
  if (!state.tactical || state.tactical.step !== 'battlefield') return state;
  const next = structuredClone(state) as GameState;
  if (!next.tactical) return state;
  delete next.tactical.queuedOrders[unitId];
  return next;
}

export function executeTacticalExchange(state: GameState): GameState {
  if (state.phase !== 'ENCOUNTER' || !state.tactical || state.tactical.step !== 'battlefield') {
    return state;
  }
  const next = structuredClone(state) as GameState;
  if (!next.tactical) return state;

  const { nextOp, extraCashDelta } = resolveTacticalExchange(next.tactical);
  next.tactical = nextOp;
  if (extraCashDelta !== 0) {
    next.playerCash = Math.max(0, next.playerCash + extraCashDelta);
    if (next.families[next.playerClan]) next.families[next.playerClan].cash = next.playerCash;
  }
  return next;
}

export function continueTacticalFromReport(state: GameState): GameState {
  if (!state.tactical || state.tactical.step !== 'report') return state;
  return {
    ...state,
    tactical: {
      ...state.tactical,
      step: 'battlefield',
    },
  };
}

export function openTacticalParley(state: GameState): GameState {
  if (!state.tactical) return state;
  return {
    ...state,
    tactical: {
      ...state.tactical,
      step: 'parley',
    },
  };
}

export function closeTacticalParley(state: GameState): GameState {
  if (!state.tactical || state.tactical.step !== 'parley') return state;
  const deployedYet = state.tactical.history.length > 0 || (state.tactical.reserveSpent > 0 && state.playerTeamsAvailable < state.playerTeamsMax);
  return {
    ...state,
    tactical: {
      ...state.tactical,
      step: deployedYet || state.tactical.lastReport ? 'battlefield' : 'briefing',
    },
  };
}

export function setTacticalParleyCounter(
  state: GameState,
  counterCash: number,
  counterMooringRounds: number
): GameState {
  if (!state.tactical) return state;
  return {
    ...state,
    tactical: {
      ...state.tactical,
      danteParley: {
        ...state.tactical.danteParley,
        counterCash: Math.max(60, Math.min(400, counterCash)),
        counterMooringRounds: Math.max(1, Math.min(4, counterMooringRounds)),
      },
    },
  };
}

export function acceptTacticalParley(
  state: GameState,
  mode: 'their_offer' | 'counter'
): { nextState: GameState; rejectedReason: string | null } {
  if (!state.tactical) return { nextState: state, rejectedReason: 'No active operation.' };
  const op = state.tactical;
  const parley = op.danteParley;
  const payCash = mode === 'their_offer' ? parley.theirOfferCash : parley.counterCash;
  const mooringRounds =
    mode === 'their_offer' ? parley.theirOfferMooringRounds : parley.counterMooringRounds;

  const hasLeverage =
    !op.gateChained || op.workersEscorted > 0 || op.intelVerifiedCount >= 2;
  const minAccepted = hasLeverage ? 120 : 165;

  if (mode === 'counter' && payCash < minAccepted) {
    return {
      nextState: state,
      rejectedReason: hasLeverage
        ? `Dante Reyes won’t settle below $${minAccepted} upfront.`
        : `Without pier leverage or recon, Dante insists on at least $${minAccepted} cash (open the gate or scout first to drop his floor to $120).`,
    };
  }

  const unusedReserve = Math.max(0, op.reserveCommitted - op.reserveSpent);
  const netCashAfterRefund = state.playerCash + unusedReserve;
  if (netCashAfterRefund < payCash) {
    return {
      nextState: state,
      rejectedReason: `Need $${payCash} cash to settle (you have $${netCashAfterRefund} including unused reserve refund).`,
    };
  }

  const next = structuredClone(state) as GameState;
  const nextOp = next.tactical!;
  nextOp.parleyTaken = true;
  nextOp.gateChained = false;
  nextOp.workersEscorted = nextOp.workersTotal;
  nextOp.workersInOffice = 0;

  next.playerCash = next.playerCash + unusedReserve - payCash;
  if (next.families[next.playerClan]) next.families[next.playerClan].cash = next.playerCash;
  if (mooringRounds > 0) {
    next.obligations.push({
      id: `parley_mooring_r${next.round}`,
      owner: 'player',
      ownerClan: next.playerClan,
      title: 'Dante Reyes Daylight Mooring Charter',
      description: `${mooringRounds}-round shared harbor berth access agreed at parley ($25/rd).`,
      amountPerRound: 25,
      roundsRemaining: mooringRounds,
      endgamePenalty: 0,
      fulfilled: false,
      broken: false,
    });
  }

  const details = buildResolutionDetails(nextOp, 'compromise');
  details.treasuryAndRefund = `Parley payment: -$${payCash} · Unused tactical reserve refunded: +$${unusedReserve} · ${mooringRounds}-rd daylight mooring charter ($25/rd).`;
  details.accessSecured = `Dante Reyes unchained Front Gate (B2) under truce; ${nextOp.businessName} quay reopened.`;
  nextOp.resolution = details;
  nextOp.step = 'resolution';

  return { nextState: next, rejectedReason: null };
}

export function triggerTacticalWithdrawal(state: GameState): GameState {
  if (!state.tactical) return state;
  const next = structuredClone(state) as GameState;
  const op = next.tactical!;
  const details = buildResolutionDetails(op, 'withdrawn');
  next.playerCash += details.reserveRefunded;
  if (next.families[next.playerClan]) next.families[next.playerClan].cash = next.playerCash;
  op.resolution = details;
  op.step = 'resolution';
  return next;
}

export function completeTacticalReturnToHq(state: GameState): GameState {
  if (state.phase !== 'ENCOUNTER' || !state.tactical || !state.tactical.resolution) {
    return state;
  }
  const next = structuredClone(state) as GameState;
  const op = next.tactical!;
  const res = op.resolution!;
  const target = next.businesses[op.businessId];
  const bruisedCount = op.units.filter((u) => u.side === 'player' && u.condition === 'bruised').length;

  if (bruisedCount > 0) {
    next.playerTeamStrainCount += bruisedCount;
    next.playerTeamsRecovering = Math.min(1, bruisedCount);
  }
  if (next.playerTeamsRecovering === 0) {
    next.playerTeamsAvailable = Math.min(next.playerTeamsMax, next.playerTeamsAvailable + 1);
  }

  let instruction = op.history
    .flatMap((h) => h.whatYouOrdered)
    .slice(0, 3)
    .join(' → ');
  if (!instruction) {
    instruction = op.parleyTaken ? 'Parley Ceasefire with Dante Reyes' : 'Tactical Operation';
  }

  if (res.outcome === 'success') {
    target.disruption = null;
    target.condition = 'intact';
    next.slipwayConflictStatus = 'resolved_force';
    next.politics.policeAttention = Math.min(100, next.politics.policeAttention + 5);
    if (getOperatorClan(target, next) === 'independent') {
      target.playerPurchaseDiscount = Math.max(target.playerPurchaseDiscount, res.reopenedDiscount);
      target.proprietorReaction = `Nora Castell praised the rescue of all 6 riggers and reduced ${target.shortName}’s asking price by $${res.reopenedDiscount}.`;
    } else {
      target.playerLoyaltyBonus += 75;
      target.proprietorReaction = `Nora Castell added +$75/rd steady shipping traffic after all 6 workers returned safely.`;
    }
    resolveMatchingVisitors(next, op.businessId, `Workers rescued & quay secured.`);
  } else if (res.outcome === 'compromise') {
    target.disruption = null;
    target.condition = 'intact';
    next.slipwayConflictStatus = 'compromised';
    if (getOperatorClan(target, next) === 'independent') {
      target.playerPurchaseDiscount = Math.max(target.playerPurchaseDiscount, res.reopenedDiscount);
    }
    target.proprietorReaction = `Nora Castell welcomed her staff home under Dante Reyes’s parley ceasefire.`;
    resolveMatchingVisitors(next, op.businessId, `Quay reopened via Parley Compromise.`);
  } else {
    next.slipwayConflictStatus = 'withdrawn';
    target.proprietorReaction = `Nora Castell waits behind chained gates—settlement remains open at Headquarters.`;
  }

  const lastHist = op.history[op.history.length - 1];
  const returningReport: ReturningReport = {
    id: `rep_tactical_${op.businessId}_r${next.round}_${Date.now()}`,
    round: next.round,
    senderName: 'Commander Marcus',
    senderRole: 'Security Director · Returning Field Report',
    portraitKey: 'marcus',
    title: `${op.businessName}: ${res.headline}`,
    outcomeTag: res.outcome,
    originalInstruction: instruction,
    whatHappened: `${res.workersRescued} ${res.accessSecured}`,
    whatIsObserved: lastHist?.whatWasObserved.join(' ') || res.treasuryAndRefund,
    whatRemainsUncertain:
      res.outcome === 'withdrawn'
        ? `${next.rivalFamilyName} pickets remain behind the Loading Bay gate; peaceful settlement or another bid remains open.`
        : 'Separate supply-chain contracts (such as the Perishable Export Charter) must still be booked independently.',
    commercialDeliveryNote: res.commercialDeliveryNote,
    choices:
      res.outcome === 'withdrawn'
        ? [
            ...(target.disruption
              ? [
                  {
                    id: 'rep_open_dispute',
                    label: `Open Peaceful Settlement (${target.shortName})`,
                    cost: 0,
                    cashGain: 0,
                    actionCost: 1,
                    effectSummary: 'Switch directly to diplomatic terms with Dante Reyes.',
                    tradeOff: 'Uses 1 city action to negotiate.',
                    followUpAction: 'open_dispute' as const,
                    businessId: target.id,
                  },
                ]
              : []),
            {
              id: 'rep_ack_withdraw',
              label: 'Log Report & Keep Squads Rested',
              cost: 0,
              cashGain: 0,
              actionCost: 0,
              effectSummary: 'Close report cleanly and continue Headquarters round.',
              tradeOff: 'Commercial blockade remains active until settled.',
              followUpAction: 'acknowledge',
            },
          ]
        : [
            ...(getOperatorClan(target, next) === 'independent'
              ? [
                  {
                    id: 'rep_buy_discounted',
                    label: `Negotiate ${target.shortName} Deed (-$${res.reopenedDiscount} Rebate)`,
                    cost: 0,
                    cashGain: 0,
                    actionCost: 1,
                    effectSummary: `Take advantage of Nora Castell’s $${res.reopenedDiscount} gratitude rebate while terms are warm.`,
                    tradeOff: 'Opens the acquisition table (requires 1 action if you confirm).',
                    followUpAction: 'open_buy' as const,
                    businessId: target.id,
                  },
                ]
              : []),
            {
              id: 'rep_ack_success',
              label: 'File Field Report & Stand Down Extra Boats ($0)',
              cost: 0,
              cashGain: 0,
              actionCost: 0,
              effectSummary: 'Confirm report and return to Headquarters audience.',
              tradeOff: 'Leaves further expansion for your discretion.',
              followUpAction: 'acknowledge',
            },
          ],
    resolved: false,
  };

  next.returningReports.unshift(returningReport);

  pushDecision(next, {
    id: `dec_enc_${op.businessId}_r${next.round}`,
    round: next.round,
    category: 'encounter',
    title: `${op.title} (${res.outcome.toUpperCase()})`,
    instruction,
    whatHappened: `${res.workersRescued} ${res.accessSecured}`,
    why:
      res.outcome === 'success'
        ? 'Coordinated roles along alleys and doors rescued the workers and cleared the quay cleanly.'
        : res.outcome === 'compromise'
          ? 'Leveraged field positioning into an acceptable parley ceasefire without bruising crews.'
          : 'Treated entry charter as a sunk cost and preserved squad capacity.',
    whatChanged: res.treasuryAndRefund,
    evidenceBasis: op.intelVerifiedCount > 0 ? 'verified' : 'partial',
    judgmentNote:
      bruisedCount === 0
        ? 'Matched squad roles to terrain geometry with zero bruised personnel.'
        : `Achieved objective while ${bruisedCount} squad(s) took minor bruises requiring recovery.`,
    recordedExpectation: op.recordedExpectation,
  });

  next.tactical = null;
  next.phase = 'PLAYING';
  next.hqDraft.activeScene = 'hq';
  return next;
}

export function resolveReturningReport(
  state: GameState,
  reportId: string,
  choiceId: string
): GameState {
  const next = structuredClone(state) as GameState;
  const rep = next.returningReports.find((r) => r.id === reportId);
  if (!rep || rep.resolved) return state;
  const choice = rep.choices.find((c) => c.id === choiceId);
  if (!choice) return state;
  if (choice.cost > 0 && next.playerCash < choice.cost) return state;

  next.playerCash -= choice.cost;
  next.playerCash += choice.cashGain;
  if (next.families[next.playerClan]) next.families[next.playerClan].cash = next.playerCash;
  rep.resolved = true;
  rep.chosenSummary = choice.label;

  if (choice.followUpAction === 'open_buy' && choice.businessId) {
    return openPendingModal(next, 'buy', choice.businessId);
  }
  if (choice.followUpAction === 'open_dispute' && choice.businessId) {
    return openPendingModal(next, 'dispute', choice.businessId);
  }
  return next;
}

export function deployTeamToConflict(
  state: GameState,
  businessId: BusinessId,
  note?: PreCommitmentNote
): GameState {
  const avail = getActionAvailability(state, businessId);
  if (!avail.canDeployTeam.allowed) return state;

  const b = state.businesses[businessId];
  if (!b.disruption || !b.disruption.supportsTeamDeployment) return state;

  const entryCost = avail.canDeployTeam.cost;
  if (state.playerCash < entryCost || state.playerTeamsAvailable <= 0) return state;

  const next = structuredClone(state) as GameState;
  const target = next.businesses[businessId];
  if (!target.disruption) return state;

  next.playerCash -= entryCost;
  if (next.families[next.playerClan]) next.families[next.playerClan].cash = next.playerCash;
  next.actionsRemaining -= 1;
  next.playerTeamsAvailable -= 1;
  next.pendingModal = null;
  next.phase = 'ENCOUNTER';
  next.encounter = createEncounterState(
    businessId,
    target.name,
    target.disruption.title,
    `Liberate two feeder berths and restore normal schedules at ${target.name} before Round ${target.disruption.deadlineRound ?? next.slipwayDeadlineRound}.`,
    entryCost
  );
  next.encounter.recordedExpectation = cleanNote(note);

  next.recentLog.unshift(
    `Round ${next.round}: Deployed Commander Marcus’s team to ${target.shortName} ($${entryCost} charter paid).`
  );

  return next;
}

export function submitEncounterOrder(
  state: GameState,
  order: EncounterOrderId
): GameState {
  if (state.phase !== 'ENCOUNTER' || !state.encounter) return state;

  const next = structuredClone(state) as GameState;
  if (!next.encounter) return state;

  const step = resolveEncounterOrder(next.encounter, order);
  next.encounter = step.nextEncounter;

  if (step.cashRefundOrPenalty >= 0) {
    next.playerCash += step.cashRefundOrPenalty;
  } else {
    next.playerCash = Math.max(0, next.playerCash + step.cashRefundOrPenalty);
  }
  if (next.families[next.playerClan]) next.families[next.playerClan].cash = next.playerCash;

  if (step.teamStrained) {
    next.playerTeamStrainCount += 1;
    next.playerTeamsRecovering += 1;
  }

  return next;
}

export function completeEncounterReturnToBoard(state: GameState): GameState {
  if (state.phase !== 'ENCOUNTER' || !state.encounter) return state;

  const next = structuredClone(state) as GameState;
  const enc = next.encounter!;
  const target = next.businesses[enc.businessId];
  const hadBlindPress = enc.history.some((h) => h.ruleApplied.includes('Unverified Press'));

  const instruction = enc.history.map((h) => h.orderLabel).join(' → ');
  const whatHappened = enc.outcomeSummary;
  let why = '';
  let whatChanged = '';
  let judgmentNote = '';

  if (enc.outcome === 'success') {
    target.disruption = null;
    target.condition = 'intact';
    next.slipwayConflictStatus = 'resolved_force';
    if (getOperatorClan(target, next) === 'independent') {
      target.playerPurchaseDiscount = Math.max(target.playerPurchaseDiscount, 150);
    } else {
      target.playerLoyaltyBonus += 75;
    }
    next.playerCash += 120;
    if (next.families[next.playerClan]) next.families[next.playerClan].cash = next.playerCash;
    next.playerTeamsAvailable = Math.min(next.playerTeamsMax, next.playerTeamsAvailable + 1);
    why = hadBlindPress
      ? 'Broke the picket line despite an avoidable blind-press ambush.'
      : 'Verified drydock uncertainty before outflanking pickets cleanly.';
    whatChanged = '+$120 bounty · Blockade cleared.';
    judgmentNote = hadBlindPress
      ? 'Succeeded despite unsupported blind assault.'
      : 'Sound delegation matched verified intel.';
  } else if (enc.outcome === 'compromise') {
    target.disruption = null;
    target.condition = 'intact';
    next.slipwayConflictStatus = 'compromised';
    next.playerTeamsAvailable = Math.min(next.playerTeamsMax, next.playerTeamsAvailable + 1);
    why = 'Held leverage into an armed compromise.';
    whatChanged = 'Paid $90 clearance · Blockade cleared.';
    judgmentNote = 'Resolved bottleneck without excessive attrition.';
  } else {
    next.slipwayConflictStatus = 'withdrawn';
    if (next.playerTeamsRecovering === 0) {
      next.playerTeamsAvailable = Math.min(next.playerTeamsMax, next.playerTeamsAvailable + 1);
    }
    why = 'Treated entry charter as a sunk cost and preserved squad capacity.';
    whatChanged = 'Squad returned intact · Dispute open.';
    judgmentNote = 'Sound sunk-cost withdrawal.';
  }

  pushDecision(next, {
    id: `dec_enc_${enc.businessId}_r${next.round}`,
    round: next.round,
    category: 'encounter',
    title: `${enc.title} (${enc.outcome.toUpperCase()})`,
    instruction: instruction || 'Deployed Team',
    whatHappened,
    why,
    whatChanged,
    evidenceBasis: enc.intelVerified ? 'verified' : 'unverified',
    judgmentNote,
    recordedExpectation: enc.recordedExpectation,
  });

  next.encounter = null;
  next.phase = 'PLAYING';
  return next;
}

export function resolveAdviserFollowUp(
  state: GameState,
  followUpId: string,
  choiceId: string,
  note?: PreCommitmentNote
): GameState {
  const next = structuredClone(state) as GameState;
  const fu = next.adviserFollowUps.find((f) => f.id === followUpId);
  if (!fu || fu.resolved) return state;

  const choice = fu.choices.find((c) => c.id === choiceId);
  if (!choice) return state;
  if (choice.cost > 0 && next.playerCash < choice.cost) return state;

  next.playerCash -= choice.cost;
  next.playerCash += choice.cashGain;
  if (next.families[next.playerClan]) next.families[next.playerClan].cash = next.playerCash;
  fu.resolved = true;
  fu.chosenOptionId = choice.id;
  fu.chosenSummary = choice.label;
  next.pendingFollowUpId = null;

  let why = '';
  let whatChanged = '';
  let judgmentNote = '';

  if (fu.id === 'elena_charter_audit') {
    if (choice.id === 'lock_charter') {
      next.playerCharterActive = true;
      next.playerOpCostReduction += 35;
      why = 'Paid upfront cash to lock permanently lower per-business operating overhead.';
      whatChanged = 'Cash -$180 · Operating costs -$35/rd per controlled business.';
      judgmentNote = 'Traded short-term cash for compounding profit across remaining rounds.';
      next.recentLog.unshift(
        `Round ${next.round}: Locked Fixed Guild Charter (-$35/rd operating costs per owned business).`
      );
    } else {
      next.obligations.push({
        id: 'elena_credit_advance',
        owner: 'player',
        ownerClan: next.playerClan,
        title: 'Municipal Credit Advance',
        description: `Credit advance drawn via Clara; $280 due at Round ${next.maxRounds} settlement.`,
        amountPerRound: 0,
        roundsRemaining: 0,
        endgamePenalty: 280,
        fulfilled: false,
        broken: false,
      });
      why = `Drew $220 immediate liquidity against a $280 Round ${next.maxRounds} deduction ($60 net cost).`;
      whatChanged = `Cash +$220 now · Round ${next.maxRounds} obligation +$280.`;
      judgmentNote = 'Useful only if the $220 cash unlocks an asset returning more than $60 net value.';
      next.recentLog.unshift(
        `Round ${next.round}: Drew $220 Municipal Credit Advance ($280 settlement obligation at match end).`
      );
    }
  } else if (fu.id === 'marcus_patrol_retainer') {
    if (choice.id === 'authorize_patrols') {
      next.playerWatchPatrolActive = true;
      next.playerWatchShieldCharges += 1;
      next.playerTeamsMax += 1;
      next.playerTeamsAvailable += 1;
      why = 'Expanded team capacity and installed a preventative shield against rival disruptions.';
      whatChanged = 'Cash -$200 · Max Teams +1 · 1 Dispute Shield Charge.';
      judgmentNote = 'Invested in capacity and protection against mid-game bottlenecks.';
      next.recentLog.unshift(
        `Round ${next.round}: Authorized Armed Watch Patrols (+1 Reserve Team & 1 Dispute Shield).`
      );
    } else {
      next.playerOpCostReduction += 20;
      why = 'Released surplus guard contracts to boost immediate cash and lower recurring overhead.';
      whatChanged = 'Cash +$100 · Operating costs -$20/rd per controlled business.';
      judgmentNote = 'Prioritized lean margins over passive dispute shielding.';
      next.recentLog.unshift(
        `Round ${next.round}: Trimmed Surplus Watch (+$100 reclaimed, -$20/rd ops per controlled business).`
      );
    }
  } else if (fu.id === 'silas_customs_dossier') {
    if (choice.id === 'press_dossier') {
      next.playerSilasPurchaseVoucher = 220;
      next.rivalCash = Math.max(0, next.rivalCash - 150);
      if (next.families[next.rivalClan]) next.families[next.rivalClan].cash = next.rivalCash;
      why = 'Converted Silas’s evidence into an immediate purchase discount and rival penalty.';
      whatChanged = `+220 next acquisition voucher · ${next.rivalFamilyName} cash -$150.`;
      judgmentNote = 'Effective leverage if an independent business remains to buy.';
      next.recentLog.unshift(
        `Round ${next.round}: Served Silas’s Customs Writ (+$220 next purchase discount; ${next.rivalFamilyName} fined $150).`
      );
    } else {
      next.playerAuditShield = true;
      for (const id of getBusinessIds(next)) {
        const b = next.businesses[id];
        if (getOperatorClan(b, next) === next.playerClan && b.disruption) {
          b.disruption = null;
          b.condition = 'intact';
          b.proprietorReaction = `${b.proprietorName} saw customs auditors back off after Silas produced his dossier.`;
        }
      }
      why = `Used Silas’s evidence defensively to clear active disruptions and protect Round ${next.maxRounds} settlement.`;
      whatChanged = `Cleared player disruptions · Shielded Round ${next.maxRounds} audit obligations.`;
      judgmentNote = 'Preserved existing portfolio cash flow and shielded endgame liabilities.';
      next.recentLog.unshift(
        `Round ${next.round}: Held Silas’s Dossier for Audit Immunity.`
      );
    }
  }

  pushDecision(next, {
    id: `dec_fu_${fu.id}`,
    round: next.round,
    category: 'adviser',
    title: fu.title,
    instruction: choice.label,
    whatHappened: choice.effectSummary,
    why,
    whatChanged,
    evidenceBasis: 'verified',
    judgmentNote,
    recordedExpectation: cleanNote(note),
  });

  return next;
}

// =========================================================================
// END ROUND SETTLEMENT (Player -> All AI Families -> Multi-Stake Settlement)
// =========================================================================

export function endPlayerTurn(state: GameState): GameState {
  if (state.phase !== 'PLAYING') return state;

  // Keep playerCash synced with family ledger prior to rival turn
  const syncedState = structuredClone(state) as GameState;
  if (syncedState.families[syncedState.playerClan]) {
    syncedState.families[syncedState.playerClan].cash = syncedState.playerCash;
  }
  if (syncedState.families[syncedState.rivalClan]) {
    syncedState.families[syncedState.rivalClan].cash = syncedState.rivalCash;
  }

  const rivalResult = runRivalTurn(syncedState);
  const next = rivalResult.nextState;
  const bizIds = getBusinessIds(next);
  const deadlineEvents: string[] = [];

  // Process deferred payouts from sector postures (farming harvests, civil milestone draws)
  for (const id of bizIds) {
    const b = next.businesses[id];
    const opClan = getOperatorClan(b, next);
    if (opClan !== 'independent') {
      // Tick existing deferred payouts
      const nextDeferred = [];
      for (const dp of b.deferredPayouts ?? []) {
        const rem = dp.roundsRemaining - 1;
        if (rem <= 0) {
          if (dp.clanId === next.playerClan) {
            next.playerCash += dp.amount;
          } else if (next.families[dp.clanId]) {
            next.families[dp.clanId].cash += dp.amount;
            if (dp.clanId === next.rivalClan) next.rivalCash = next.families[dp.clanId].cash;
          }
          deadlineEvents.push(`${b.shortName}: Settled deferred payout "${dp.label}" (+$${dp.amount} to ${CLAN_SPECS[dp.clanId].familyName}).`);
        } else {
          nextDeferred.push({ ...dp, roundsRemaining: rem });
        }
      }
      b.deferredPayouts = nextDeferred;

      // Queue new deferred payout if current posture generates one & none already pending from this posture
      const posture = b.sectorPostures?.find((p) => p.id === b.activePostureId);
      if (posture?.deferredPayoutAmount && posture.deferredPayoutRounds) {
        const alreadyQueued = b.deferredPayouts.some((d) => d.label === posture.label);
        if (!alreadyQueued) {
          b.deferredPayouts.push({
            id: `dp_${id}_r${next.round}`,
            label: posture.label,
            amount: posture.deferredPayoutAmount,
            roundsRemaining: posture.deferredPayoutRounds,
            clanId: opClan,
          });
        }
      }
    }
  }

  // Resolve ledger for every active clan
  const activeClans =
    Array.isArray(next.activeClanOrder) && next.activeClanOrder.length >= 2
      ? next.activeClanOrder
      : [next.playerClan, next.rivalClan];

  const resolveClanLedger = (clanId: ClanId): SideLedgerBreakdown => {
    const isPlayer = clanId === next.playerClan;
    const startingCash = isPlayer
      ? next.playerCash
      : clanId === next.rivalClan
        ? next.rivalCash
        : next.families[clanId]?.cash ?? 0;

    let grossIncome = 0;
    let disruptionPenalties = 0;
    let operatingCosts = 0;
    let obligationsPaid = 0;

    for (const id of bizIds) {
      const b = next.businesses[id];
      const share = getOwnershipShare(b, clanId, next);
      if (share > 0) {
        const acc = getBusinessAccounting(b, next);
        grossIncome += Math.round((acc.grossIncome * share) / 100);
        disruptionPenalties += Math.round((acc.disruptionPenalty * share) / 100);
        operatingCosts += Math.round((acc.operatingCost * share) / 100);
      }
    }

    for (const ob of next.obligations) {
      const obClan = ob.ownerClan ?? (ob.owner === 'player' ? next.playerClan : next.rivalClan);
      if (obClan === clanId && ob.roundsRemaining > 0 && !ob.broken) {
        obligationsPaid += ob.amountPerRound;
        ob.roundsRemaining -= 1;
        if (ob.roundsRemaining === 0 && ob.endgamePenalty === 0) {
          ob.fulfilled = true;
        }
      }
    }

    for (const ag of next.agreements ?? []) {
      if (ag.status === 'active' && ag.roundsRemaining > 0 && ag.amountPerRound > 0) {
        if (ag.payerClan === clanId) {
          obligationsPaid += ag.amountPerRound;
        }
        if (ag.receiverClan === clanId) {
          grossIncome += ag.amountPerRound;
        }
      }
    }

    // Player recruit wages & fatigue/loyalty maintenance
    if (isPlayer) {
      for (const r of next.recruits ?? []) {
        if (r.status === 'active') {
          operatingCosts += r.wagePerRound;
          r.fatigue = Math.min(100, r.fatigue + 12);
          if (r.mandate.discretion === 'aggressive_margin') {
            next.politics.policeAttention = Math.min(100, next.politics.policeAttention + 3);
          }
          if (r.fatigue >= 80) {
            r.loyalty = Math.max(0, r.loyalty - 5);
          }
        } else if (r.status === 'resting') {
          r.fatigue = Math.max(0, r.fatigue - 30);
          r.status = 'active';
        }
      }
    }

    const netCashChange = grossIncome - disruptionPenalties - operatingCosts - obligationsPaid;
    const endingCash = startingCash + netCashChange;

    if (isPlayer) {
      next.playerCash = endingCash;
      if (next.families[clanId]) next.families[clanId].cash = endingCash;
    } else {
      if (next.families[clanId]) next.families[clanId].cash = endingCash;
      if (clanId === next.rivalClan) next.rivalCash = endingCash;
    }

    return {
      clanId,
      familyName: CLAN_SPECS[clanId].familyName,
      startingCash,
      grossIncome,
      disruptionPenalties,
      operatingCosts,
      obligationsPaid,
      netCashChange,
      endingCash,
    };
  };

  const familyLedgers = activeClans.map((c) => resolveClanLedger(c));
  const playerLedger = familyLedgers.find((l) => l.clanId === next.playerClan) ?? familyLedgers[0];
  const rivalLedger = familyLedgers.find((l) => l.clanId === next.rivalClan) ?? familyLedgers[1];

  // Update per-business service reliability & expire timed commercial disruptions cleanly
  for (const id of bizIds) {
    const b = next.businesses[id];
    const comm = getDefaultCommercialState(b);
    const acc = getBusinessAccounting(b, next);
    const marketPart = getSectorMarketBreakdown(next, b.sector).participants.find(
      (p) => p.businessId === b.id
    );
    let nextRel = comm.reliability;
    if (b.disruption) {
      nextRel = Math.max(0.6, Number((nextRel - 0.05).toFixed(2)));
    } else if (acc.unfulfilledOrders > 0) {
      nextRel = Math.max(0.65, Number((nextRel - 0.04).toFixed(2)));
      if (getOperatorClan(b, next) === next.playerClan) {
        deadlineEvents.push(
          `${b.shortName}: ${acc.unfulfilledOrders} won order(s) went unfulfilled due to capacity limits ($0 earned on overflow; customer reliability dipped to ${Math.round(nextRel * 100)}%).`
        );
      }
    } else if (comm.serviceFocus === 'quality_first') {
      nextRel = Math.min(1.12, Number((nextRel + 0.04).toFixed(2)));
    } else if (nextRel < 1.0) {
      nextRel = Math.min(1.0, Number((nextRel + 0.02).toFixed(2)));
    }

    b.commercial = {
      ...comm,
      reliability: nextRel,
      lastOrdersWon: acc.ordersWon,
      lastOrdersFulfilled: acc.ordersFulfilled,
      lastRoundSnapshot: {
        round: next.round,
        priceMode: acc.priceMode,
        outreachActive: acc.outreachActive,
        serviceFocus: acc.serviceFocus,
        reliabilityBefore: comm.reliability,
        reliabilityAfter: nextRel,
        ordersWon: acc.ordersWon,
        ordersFulfilled: acc.ordersFulfilled,
        unfulfilledOrders: acc.unfulfilledOrders,
        capacityOrders: acc.capacityOrders,
        marketDemand: acc.marketDemand,
        sharePct: marketPart?.sharePct ?? 0,
        unitPrice: acc.unitPrice,
        fulfilledSalesRevenue: acc.fulfilledSalesRevenue,
        netIncome: acc.netIncome,
        commercialOpsCost: acc.commercialOpsCost,
      },
    };

    if (
      b.disruption?.category === 'commercial' &&
      b.disruption.expiresAtRound &&
      next.round + 1 >= b.disruption.expiresAtRound
    ) {
      const oldTitle = b.disruption.title;
      b.disruption = null;
      b.condition = 'intact';
      b.proprietorReaction = `${b.proprietorName} confirms "${oldTitle}" expired cleanly at round close.`;
      deadlineEvents.push(`Commercial Disruption Expired: "${oldTitle}" at ${b.shortName} ended after its 3-round term.`);
    }
  }

  // Decrement active agreements & truces
  for (const ag of next.agreements ?? []) {
    if (ag.status === 'active' && ag.roundsRemaining > 0) {
      ag.roundsRemaining -= 1;
      if (ag.roundsRemaining === 0) {
        ag.status = 'fulfilled';
        deadlineEvents.push(`Agreement Fulfilled: ${ag.title}.`);
      }
    }
  }
  for (const rel of Object.values(next.diplomacy ?? {})) {
    if (rel.truceRoundsRemaining > 0) rel.truceRoundsRemaining -= 1;
  }

  // Connected Supply-Chain Contract settlement
  if (next.connectedContract) {
    const cc = next.connectedContract;
    if (cc.status === 'active' && cc.awardedClan === next.playerClan) {
      cc.roundsRemaining -= 1;
      if (cc.roundsRemaining <= 0) {
        cc.status = 'completed';
        next.playerCash += cc.grossReward;
        if (next.families[next.playerClan]) next.families[next.playerClan].cash = next.playerCash;
        playerLedger.grossIncome += cc.grossReward;
        playerLedger.netCashChange += cc.grossReward;
        playerLedger.endingCash += cc.grossReward;
        deadlineEvents.push(`Supply-Chain Contract Completed: ${cc.title} paid +$${cc.grossReward} gross!`);
      }
    } else if (cc.status === 'offered' && next.round >= cc.deadlineRound) {
      cc.status = 'missed';
      deadlineEvents.push(`Export Tender Closed: ${cc.title} expired after Round ${cc.deadlineRound}.`);
    }
  }

  // Official Storyline Accord verification
  const story = next.politics?.storyline;
  if (story && (story.stage === 'committed' || story.stage === 'rival_awarded') && next.round >= story.deadlineRound) {
    const clan = story.committedClan;
    if (clan) {
      const heldCount = bizIds.filter((id) => getOperatorClan(next.businesses[id], next) === clan).length;
      const attn = clan === next.playerClan ? next.politics.policeAttention : next.families[clan]?.policeAttention ?? 20;
      if (heldCount >= story.targetOwnedHoldings && attn <= 45) {
        story.stage = 'delivered';
        if (clan === next.playerClan) {
          next.playerCash += story.rewardCash;
          playerLedger.endingCash += story.rewardCash;
          next.politics.policeAttention = Math.max(0, next.politics.policeAttention - story.policeRelief);
          deadlineEvents.push(`Civic Accord Delivered: ${story.title} awarded +$${story.rewardCash} & -${story.policeRelief} Police Attention.`);
        } else if (next.families[clan]) {
          next.families[clan].cash += story.rewardCash;
          if (clan === next.rivalClan) next.rivalCash = next.families[clan].cash;
          deadlineEvents.push(`${CLAN_SPECS[clan].familyName} fulfilled ${story.title} (+$${story.rewardCash}).`);
        }
      } else {
        story.stage = 'failed';
        if (clan === next.playerClan) {
          next.politics.policeAttention = Math.min(100, next.politics.policeAttention + 12);
          deadlineEvents.push(`Civic Accord Missed: Failed ${story.targetOwnedHoldings}+ holdings or <=45 Police Attention at Round ${story.deadlineRound} (+12 Attention).`);
        }
      }
    }
  } else if (story && story.stage === 'offered' && next.round >= story.deadlineRound) {
    story.stage = 'failed';
  }

  // Police Attention passive drift, official permits & compliance triggers
  if (next.politics) {
    let postureAttnDelta = 0;
    for (const id of bizIds) {
      const b = next.businesses[id];
      if (getOperatorClan(b, next) === next.playerClan) {
        const p = b.sectorPostures?.find((x) => x.id === b.activePostureId);
        if (p?.policeAttentionDelta) postureAttnDelta += p.policeAttentionDelta;
      }
    }
    const aldermanPermit = next.politics.officials.find((o) => o.id === 'off_alderman' && o.activePermitRounds > 0);
    const quietDrift = aldermanPermit ? -5 : -2;
    next.politics.policeAttention = Math.max(0, Math.min(100, next.politics.policeAttention + postureAttnDelta + quietDrift));
    next.politics.complianceSurchargeActive = next.politics.policeAttention >= 50;

    const inspectorPermit = next.politics.officials.find((o) => o.id === 'off_inspector' && o.activePermitRounds > 0);
    if (next.politics.policeAttention >= 75 && !inspectorPermit) {
      const fine = 150;
      next.playerCash = Math.max(0, next.playerCash - fine);
      playerLedger.operatingCosts += fine;
      playerLedger.netCashChange -= fine;
      playerLedger.endingCash = next.playerCash;
      if (next.families[next.playerClan]) next.families[next.playerClan].cash = next.playerCash;
      next.politics.hearingActive = true;
      deadlineEvents.push(`Municipal Hearing Triggered (Police Attention ${next.politics.policeAttention}/100): -$${fine} compliance fine levied.`);
    }

    for (const off of next.politics.officials) {
      if (off.activePermitRounds > 0) off.activePermitRounds -= 1;
    }
    if (next.politics.restrictionCooldownRounds > 0) {
      next.politics.restrictionCooldownRounds -= 1;
    }
  }

  // Slipway deadline check
  if (
    next.round >= next.slipwayDeadlineRound &&
    (next.slipwayConflictStatus === 'active' || next.slipwayConflictStatus === 'withdrawn')
  ) {
    next.slipwayConflictStatus = 'expired';
    const chandlery = next.businesses.saltwind_chandlery;
    if (chandlery?.disruption && chandlery.disruption.kind === 'wharfage_blockade') {
      chandlery.disruption.supportsTeamDeployment = false;
      chandlery.disruption.deadlineRound = undefined;
      chandlery.disruption.incomePenalty = 140;
      chandlery.condition = 'disrupted';
      chandlery.proprietorReaction = `Nora Castell lost export berths after the ${chandlery.shortName} deadline passed (-$140/rd).`;
      deadlineEvents.push(
        `Deadline Passed: Wharfage blockade hardened into a terminal shutdown at ${chandlery.name} (-$140/rd).`
      );
    }
  }

  const summary: RoundSummary = {
    round: next.round,
    playerLedger,
    rivalLedger,
    familyLedgers,
    rivalMoves: rivalResult.moves,
    deadlineEvents,
  };

  next.lastRoundSummary = summary;
  next.pendingModal = null;
  next.hqDraft.negotiationDraft = null;

  if (next.round >= next.maxRounds) {
    next.phase = 'GAME_OVER';
  } else {
    next.phase = 'ROUND_SUMMARY';
  }

  const prevStatuses = new Map(next.objectives.map((o) => [o.id, o.status]));
  next.objectives = evaluateObjectives(next, true);
  for (const obj of next.objectives) {
    const prev = prevStatuses.get(obj.id);
    if (prev !== obj.status) {
      if (obj.status === 'completed') {
        deadlineEvents.push(`Family Objective Completed: ${obj.title}`);
      } else if (obj.status === 'missed') {
        deadlineEvents.push(`Family Objective Missed: ${obj.title} (Due Rd ${obj.deadlineRound})`);
      }
    }
  }

  return next;
}

export function beginNextRound(state: GameState): GameState {
  if (state.phase !== 'ROUND_SUMMARY') return state;

  const next = structuredClone(state) as GameState;
  next.round += 1;
  next.actionsRemaining = next.maxActionsPerRound;
  next.phase = 'PLAYING';
  next.hqDraft.activeScene = 'hq';
  next.hqDraft.selectedVisitorIndex = 0;

  if (next.playerTeamsRecovering > 0) {
    next.playerTeamsAvailable = Math.min(
      next.playerTeamsMax,
      next.playerTeamsAvailable + next.playerTeamsRecovering
    );
    next.playerTeamsRecovering = 0;
  }

  if (next.round === 2 && next.slipwayConflictStatus === 'pending') {
    next.slipwayConflictStatus = 'active';
    const saltwind = next.businesses.saltwind_chandlery;
    saltwind.condition = 'disrupted';
    saltwind.proprietorReaction = `Nora Castell urgently reports Dante Reyes’s pickets chained ${saltwind.shortName}’s main gate with 6 crew inside!`;
    saltwind.disruption = {
      id: 'slipway_4_blockade',
      kind: 'wharfage_blockade',
      title: `${saltwind.shortName} Wharfage Blockade`,
      summary: `Dante Reyes’s stevedores chained the front gate, trapping 6 crew inside North Office (-$120 gross/round). Negotiate peace or deploy Commander Marcus before Round 4 ends.`,
      incomePenalty: 120,
      repairCost: 280,
      investigatedRepairCost: 190,
      settleCost: 250,
      counterSettleCost: 140,
      counterTradeOffLabel:
        'Pay $140 now and grant a $45/rd wharfage escort fee for 4 rounds ($180 obligation).',
      counterStipendPerRound: 45,
      counterStipendRounds: 4,
      investigated: false,
      investigationFinding:
        'Silas proved Dante Reyes’s toll permit expired last Tuesday—exposing it lowers direct settlement to $190 and maps interior crates.',
      deadlineRound: 4,
      fundedByRival: false,
      supportsTeamDeployment: true,
      conflictEntryCost: 180,
    };
    next.selectedBusinessId = 'saltwind_chandlery';
    next.activeAdviserId = 'marcus';
    next.recentLog.unshift(
      `Round 2 Crisis: Wharfage Blockade erupted at ${saltwind.name} (Deadline: end of Round 4).`
    );
  }

  // Generate seeded circumstance-driven events
  next.activeEvents = generateRoundEvents(next);

  const slipwayResolved =
    next.slipwayConflictStatus === 'resolved_peace' ||
    next.slipwayConflictStatus === 'resolved_force' ||
    next.slipwayConflictStatus === 'compromised';

  next.hqVisitors = buildRoundVisitors({
    round: next.round,
    mapId: next.mapId,
    rivalFamilyName: next.rivalFamilyName,
    businesses: next.businesses,
    investigateCost: next.playerInvestigateCost,
    slipwayActive: next.slipwayConflictStatus === 'active',
    slipwayResolved,
    connectedContract: next.connectedContract,
    politics: next.politics,
  });

  const scheduledFollowUp = next.adviserFollowUps.find(
    (f) => !f.resolved && f.triggeredRound === next.round
  );
  if (scheduledFollowUp) {
    next.pendingFollowUpId = scheduledFollowUp.id;
    next.activeAdviserId = scheduledFollowUp.adviserId;
  }

  next.objectives = evaluateObjectives(next, false);

  return next;
}

export function getAdviserBriefing(state: GameState, adviserId: AdviserId): string {
  const b = state.businesses[state.selectedBusinessId] ?? Object.values(state.businesses)[0];
  const invCost = state.playerInvestigateCost || 90;

  if (adviserId === 'elena') {
    if (state.round === 1) {
      return `We open with $${state.playerCash.toLocaleString()} and two actions across a ${state.maxRounds}-round term. Answer visitors, check sector postures, or pair ${state.districts.old_quay.name} early.`;
    }
    if (state.connectedContract && state.connectedContract.status === 'offered') {
      return `Vanguard’s Perishable Export Charter (+$${state.connectedContract.grossReward}) is open until Round ${state.connectedContract.deadlineRound}. You can mix owned capacity, commercial leases, or spot charters.`;
    }
    if (state.slipwayConflictStatus === 'active') {
      return `Nora Castell’s ${state.businesses.saltwind_chandlery.shortName} faces an armed gate blockade. Settle peacefully at Headquarters or brief Commander Marcus’s squads.`;
    }
    if (b && getOperatorClan(b, state) === 'independent') {
      return `${b.shortName} asks $${getEffectivePurchasePrice(b, state, 'player')}. You can also purchase a 25% or 50% equity stake or propose a Joint Venture.`;
    }
    return `Keep cash fluid across ${state.maxRounds} rounds, review sector operating postures, and compound shared district improvements.`;
  }

  if (adviserId === 'marcus') {
    if (state.slipwayConflictStatus === 'active') {
      return `Dante Reyes chained the front gate with 6 crew trapped inside North Office. Brief my squads ($180 entry) — Scouts slip the north alley while Specialists cut the chains.`;
    }
    if (state.politics?.policeAttention >= 50) {
      return `Police Attention hit ${state.politics.policeAttention}/100—compliance surcharges are active. Cool disputes or petition Inspector Ortiz before a hearing triggers at 75.`;
    }
    return `${state.playerTeamsAvailable} of ${state.playerTeamsMax} security squads are ready. Keep watch over active recruits’ loyalty and written mandates.`;
  }

  const uninvestigated = getBusinessIds(state)
    .map((id) => state.businesses[id])
    .filter((item) => item.disruption && !item.disruption.investigated && getOperatorClan(item, state) === 'independent');
  if (uninvestigated.length > 0) {
    const first = uninvestigated[0];
    return `${first.shortName} reports "${first.disruption!.title}". Give me $${invCost} and one action—I can trace the paper trail and cut settlement costs.`;
  }
  if (state.rivalLastMoves.length > 0) {
    const last = state.rivalLastMoves[0];
    return `Last competitor move (${last.familyName ?? state.rivalFamilyName}): ${last.actionSummary}. Watch contested districts and supply-chain bids.`;
  }
  return 'Separating verified records from unverified assumptions protects both our treasury and our municipal standing.';
}
