export type Owner = 'player' | 'rival' | 'independent';

export type MatchMode = 'two_family' | 'four_family';
export type CampaignDuration = 12 | 20;

export type DistrictId = string;
export type BusinessId = string;

export type BusinessSector =
  | 'real_estate'
  | 'shipping'
  | 'farming'
  | 'storage'
  | 'construction'
  | 'retail';

export type ZoneKind =
  | 'waterfront'
  | 'commercial'
  | 'industrial'
  | 'residential'
  | 'rural';

export type BusinessCondition = 'intact' | 'strained' | 'disrupted';

export type GamePhase =
  | 'TITLE_MENU'
  | 'PLAYING'
  | 'ENCOUNTER'
  | 'ROUND_SUMMARY'
  | 'GAME_OVER';

export type PlayScene = 'hq' | 'map' | 'city3d';

export type AdviserId = 'elena' | 'marcus' | 'silas';

export type MapId =
  | 'harbour_city'
  | 'industrial_ward'
  | 'market_quarter'
  | 'divided_capital';

export type FamilyProfileId =
  | 'merchant'
  | 'established'
  | 'security'
  | 'connected';

export type ClanId = 'bellini' | 'valenti' | 'ferraro' | 'moretti';

export type PortraitKey =
  | 'head_bellini'
  | 'head_valenti'
  | 'head_ferraro'
  | 'head_moretti'
  | 'clara'
  | 'marcus'
  | 'silas'
  | 'hector'
  | 'nora'
  | 'dante'
  | 'gideon'
  | 'miriam'
  | 'clara_valen'
  | 'tomasz';

export type ProblemKind =
  | 'wharfage_blockade'
  | 'dues_arrears'
  | 'drainage_complaint'
  | 'missing_wagons'
  | 'rival_dispute'
  | 'compliance_hold';

export interface PreCommitmentNote {
  expected: string;
  evidence: string;
  reconsiderIf: string;
}

export interface DecisionRecord {
  id: string;
  round: number;
  category:
    | 'purchase'
    | 'sale'
    | 'stake'
    | 'upgrade'
    | 'district'
    | 'repair'
    | 'investigate'
    | 'dispute'
    | 'encounter'
    | 'adviser'
    | 'sector'
    | 'contract'
    | 'diplomacy'
    | 'personnel'
    | 'politics'
    | 'event'
    | 'hq';
  title: string;
  instruction: string;
  whatHappened: string;
  why: string;
  whatChanged: string;
  evidenceBasis: 'verified' | 'partial' | 'unverified';
  judgmentNote: string;
  recordedExpectation?: PreCommitmentNote;
  opponentResponse?: string;
  remainingUncertainty?: string;
}

export interface ActiveDisruption {
  id: string;
  kind: ProblemKind;
  title: string;
  summary: string;
  incomePenalty: number;
  repairCost: number;
  investigatedRepairCost: number;
  settleCost: number;
  counterSettleCost: number;
  counterTradeOffLabel: string;
  counterStipendPerRound: number;
  counterStipendRounds: number;
  investigated: boolean;
  investigationFinding: string;
  deadlineRound?: number;
  expiresAtRound?: number;
  category?: 'commercial' | 'tactical';
  defenderResponseLog?: string;
  fundedByRival: boolean;
  fundedByClan?: ClanId;
  supportsTeamDeployment: boolean;
  conflictEntryCost?: number;
}

export interface UpgradeSpec {
  level: 1 | 2;
  name: string;
  cost: number;
  grossDelta: number;
  costDelta: number;
  resaleValue: number;
}

export interface SectorPostureSpec {
  id: string;
  label: string;
  summary: string;
  grossDelta: number;
  opCostDelta: number;
  capacityDelta: number;
  deferredPayoutAmount?: number;
  deferredPayoutRounds?: number;
  policeAttentionDelta?: number;
}

export interface DeferredPayoutItem {
  id: string;
  label: string;
  amount: number;
  roundsRemaining: number;
  clanId: ClanId;
}

export type PriceMode = 'value' | 'standard' | 'premium';
export type ServiceFocus = 'standard' | 'quality_first';

export interface LastRoundCommercialSnapshot {
  round: number;
  priceMode: PriceMode;
  outreachActive: boolean;
  serviceFocus: ServiceFocus;
  reliabilityBefore: number;
  reliabilityAfter: number;
  ordersWon: number;
  ordersFulfilled: number;
  unfulfilledOrders: number;
  capacityOrders: number;
  marketDemand: number;
  sharePct: number;
  unitPrice: number;
  fulfilledSalesRevenue: number;
  netIncome: number;
  commercialOpsCost: number;
}

export interface BusinessCommercialState {
  priceMode: PriceMode;
  outreachActive: boolean;
  serviceFocus: ServiceFocus;
  reliability: number;
  lastOrdersWon?: number;
  lastOrdersFulfilled?: number;
  lastRoundSnapshot?: LastRoundCommercialSnapshot;
}

export interface Business {
  id: BusinessId;
  name: string;
  shortName: string;
  districtId: DistrictId;
  sector: BusinessSector;
  zoneKind: ZoneKind;
  owner: Owner;
  ownerClan: ClanId | 'independent';
  operatorClan: ClanId | 'independent';
  ownershipStakes: Partial<Record<ClanId, number>>;
  purchasePrice: number;
  baseResaleValue: number;
  baseGrossIncome: number;
  baseOperatingCost: number;
  upgradeLevel: 0 | 1 | 2;
  upgrades: [UpgradeSpec, UpgradeSpec];
  activePostureId: string;
  sectorPostures: SectorPostureSpec[];
  commercial?: BusinessCommercialState;
  capacityUnits: number;
  allocatedCapacity: number;
  deferredPayouts: DeferredPayoutItem[];
  condition: BusinessCondition;
  proprietorName: string;
  proprietorRole: string;
  proprietorPortrait: PortraitKey;
  proprietorConcern: string;
  proprietorReaction: string;
  counterOfferDiscount: number;
  counterOfferStipendPerRound: number;
  counterOfferRounds: number;
  counterOfferLabel: string;
  disruption: ActiveDisruption | null;
  playerPurchaseDiscount: number;
  playerLoyaltyBonus: number;
  verifiedFacts: string[];
  unknowns: string[];
  hexCoord: string;
  mapPos: { x: number; y: number };
  contestCooldownUntilRound?: number;
}

export interface District {
  id: DistrictId;
  name: string;
  subtitle: string;
  themeColor: 'tannery' | 'stoneworks' | 'waterfront';
  sharedImprovementName: string;
  sharedImprovementDescription: string;
  sharedImprovementCost: number;
  sharedImprovementResale: number;
  sharedImprovementGrossPerBusiness: number;
  sharedImprovementCostReductionPerBusiness: number;
  repairDiscount: number;
  disputeShield: number;
  improvementOwner: 'none' | 'player' | 'rival';
  improvementOwnerClan?: ClanId | 'none';
}

export interface Obligation {
  id: string;
  owner: 'player' | 'rival';
  ownerClan?: ClanId;
  title: string;
  description: string;
  amountPerRound: number;
  roundsRemaining: number;
  endgamePenalty: number;
  fulfilled: boolean;
  broken: boolean;
}

export interface VisitorQuestion {
  id: string;
  label: string;
  answer: string;
  revealsFact?: string;
  clearsUncertainty?: string;
  unlocksDiscount?: number;
}

export type VisitorActionKind =
  | 'open_buy'
  | 'open_dispute'
  | 'open_tactical_briefing'
  | 'investigate_business'
  | 'repair_business'
  | 'dismiss_visitor'
  | 'inspect_map'
  | 'open_contract'
  | 'open_politics'
  | 'open_personnel';

export interface VisitorActionSpec {
  id: string;
  kind: VisitorActionKind;
  label: string;
  detail: string;
  cashCost: number;
  actionCost: number;
  businessId?: BusinessId;
  variant: 'primary' | 'secondary' | 'outline';
}

export interface VisitorAudience {
  id: string;
  round: number;
  kind:
    | 'opening_problem'
    | 'proprietor_plea'
    | 'broker_offer'
    | 'tactical_incident'
    | 'council_brief'
    | 'supply_chain_offer'
    | 'official_summons';
  visitorName: string;
  visitorRole: string;
  portraitKey: PortraitKey;
  businessId?: BusinessId;
  headline: string;
  plea: string;
  confirmedFacts: string[];
  uncertainties: string[];
  questions: VisitorQuestion[];
  askedQuestionIds: string[];
  actions: VisitorActionSpec[];
  resolved: boolean;
  resolvedSummary?: string;
}

export interface ReturningReportChoice {
  id: string;
  label: string;
  cost: number;
  cashGain: number;
  actionCost: number;
  effectSummary: string;
  tradeOff: string;
  followUpAction:
    | 'open_buy'
    | 'open_dispute'
    | 'acknowledge'
    | 'patrol_bonus'
    | 'charter_discount';
  businessId?: BusinessId;
}

export interface ReturningReport {
  id: string;
  round: number;
  senderName: string;
  senderRole: string;
  portraitKey: PortraitKey;
  title: string;
  outcomeTag: 'success' | 'compromise' | 'withdrawn' | 'briefing';
  originalInstruction: string;
  whatHappened: string;
  whatIsObserved: string;
  whatRemainsUncertain: string;
  commercialDeliveryNote?: string;
  choices: ReturningReportChoice[];
  resolved: boolean;
  chosenSummary?: string;
}

export type ProposalKind =
  | 'buy'
  | 'dispute'
  | 'rival_acquire'
  | 'rival_stake'
  | 'rival_jv'
  | 'rival_merger'
  | 'rival_lease'
  | 'rival_truce';

export interface NegotiationDraft {
  businessId: BusinessId;
  kind: ProposalKind;
  upfrontCash: number;
  recurringPerRound: number;
  rounds: number;
  targetClan?: ClanId;
  stakePercent?: 25 | 50;
  sector?: 'shipping' | 'storage';
  lastStatus?: 'accepted' | 'rejected' | 'counteroffer';
  lastSummary?: string;
  lastCounterTerms?: {
    upfrontCash: number;
    recurringPerRound: number;
    rounds: number;
  };
}

export interface HqDraftState {
  activeScene: PlayScene;
  selectedVisitorIndex: number;
  negotiationDraft: NegotiationDraft | null;
  expectationNote: PreCommitmentNote;
}

export type TacticalRole = 'scout' | 'guard' | 'enforcer' | 'specialist';

export type TacticalNodeId =
  | 'a1_alley_entry'
  | 'b1_front_approach'
  | 'c1_yard_approach'
  | 'alley_west'
  | 'alley_east'
  | 'north_office'
  | 'loading_bay'
  | 'crates_north'
  | 'storage_hall'
  | 'south_cargo'
  | 'crane_apron'
  | 'extraction_pier';

export type TacticalOrderKind =
  | 'move'
  | 'recon'
  | 'unchain_gate'
  | 'secure_workers'
  | 'escort_extract'
  | 'press_guard'
  | 'hold_cover';

export interface TacticalQueuedOrder {
  unitId: string;
  kind: TacticalOrderKind;
  targetNodeId: TacticalNodeId;
  label: string;
  cashCost: number;
}

export interface TacticalUnit {
  id: string;
  name: string;
  callsign: string;
  role: TacticalRole;
  clan: ClanId | 'civilian';
  side: 'player' | 'enemy' | 'civilian';
  nodeId: TacticalNodeId;
  personnel: number;
  maxPersonnel: number;
  cohesion: number;
  maxCohesion: number;
  fatigue: number;
  condition: 'ready' | 'acted' | 'bruised' | 'pinned' | 'extracted';
  observedByPlayer: boolean;
  observedByEnemy: boolean;
  carryingWorkers: number;
  note: string;
}

export interface TacticalExchangeReport {
  exchange: number;
  whatYouOrdered: string[];
  whatActuallyHappened: string[];
  whatWasObserved: string[];
  whatRemainsUncertain: string[];
  decisionNowAvailable: string;
  positionalMath: string;
}

export interface TacticalParleyState {
  counterpartName: string;
  counterpartRole: string;
  counterpartClan: ClanId;
  theirOfferCash: number;
  theirOfferMooringRounds: number;
  theirOfferSummary: string;
  counterCash: number;
  counterMooringRounds: number;
  commercialDeliveryNote: string;
}

export interface TacticalResolutionDetails {
  outcome: 'success' | 'compromise' | 'withdrawn';
  headline: string;
  workersRescued: string;
  accessSecured: string;
  personnelStatus: string;
  businessDamage: string;
  treasuryAndRefund: string;
  commercialDeliveryNote: string;
  entryCostPaid: number;
  reserveRefunded: number;
  bountyEarned: number;
  reopenedDiscount: number;
}

export interface TacticalOperationState {
  businessId: BusinessId;
  businessName: string;
  title: string;
  commercialStake: string;
  noraPlea: string;
  confirmedFacts: string[];
  uncertainties: string[];
  step: 'briefing' | 'battlefield' | 'parley' | 'report' | 'resolution';
  exchange: number;
  maxExchanges: number;
  entryCostPaid: number;
  reserveBudgetMax: number;
  reserveCommitted: number;
  reserveSpent: number;
  stagingAssignments: Record<'a1_alley_entry' | 'b1_front_approach' | 'c1_yard_approach', string | null>;
  gateChained: boolean;
  intelVerifiedCount: number;
  workersTotal: number;
  workersInOffice: number;
  workersEscorted: number;
  parleyTaken: boolean;
  danteParley: TacticalParleyState;
  units: TacticalUnit[];
  selectedUnitId: string | null;
  queuedOrders: Record<string, TacticalQueuedOrder>;
  showFaintGrid: boolean;
  showCoords: boolean;
  lastReport: TacticalExchangeReport | null;
  history: TacticalExchangeReport[];
  resolution: TacticalResolutionDetails | null;
  recordedExpectation?: PreCommitmentNote;
}

export type EncounterOrderId = 'verify' | 'press' | 'hold' | 'withdraw';

export interface EncounterOrderOption {
  id: EncounterOrderId;
  label: string;
  achieves: string;
  risks: string;
  disabledReason?: string;
}

export type EncounterOutcome = 'ongoing' | 'success' | 'compromise' | 'withdrawn';

export interface EncounterLogEntry {
  exchange: number;
  orderLabel: string;
  commanderReport: string;
  opposingResponse: string;
  ruleApplied: string;
  why?: string;
  whatChanged?: string;
}

export interface EncounterState {
  businessId: BusinessId;
  businessName: string;
  title: string;
  commercialStake: string;
  entryCostPaid: number;
  exchange: 1 | 2 | 3;
  maxExchanges: 3;
  intelVerified: boolean;
  playerLeverage: number;
  opposingCohesion: number;
  exposure: 'low' | 'moderate' | 'high';
  currentReport: string;
  remainingUncertainty: string;
  opposingRuleNotice: string;
  outcome: EncounterOutcome;
  outcomeSummary: string;
  history: EncounterLogEntry[];
  recordedExpectation?: PreCommitmentNote;
}

export interface AdviserFollowUpChoice {
  id: string;
  label: string;
  cost: number;
  cashGain: number;
  effectSummary: string;
  tradeOffSummary: string;
}

export interface AdviserFollowUp {
  id: string;
  adviserId: AdviserId;
  title: string;
  prompt: string;
  triggeredRound: number;
  resolved: boolean;
  chosenOptionId: string | null;
  chosenSummary: string | null;
  choices: [AdviserFollowUpChoice, AdviserFollowUpChoice];
}

export interface RivalMoveRecord {
  round: number;
  clanId?: ClanId;
  familyName?: string;
  actionSummary: string;
  cost: number;
  boardEffect: string;
  targetBusinessId?: BusinessId;
  responseAvailable?: string;
}

export interface OpportunityItem {
  id: string;
  title: string;
  detail: string;
  businessId?: BusinessId;
  deadlineRound?: number;
  urgency: 'normal' | 'priority';
}

export interface SideLedgerBreakdown {
  clanId?: ClanId;
  familyName?: string;
  startingCash: number;
  grossIncome: number;
  disruptionPenalties: number;
  operatingCosts: number;
  obligationsPaid: number;
  netCashChange: number;
  endingCash: number;
}

export interface RoundSummary {
  round: number;
  playerLedger: SideLedgerBreakdown;
  rivalLedger: SideLedgerBreakdown;
  familyLedgers?: SideLedgerBreakdown[];
  rivalMoves: RivalMoveRecord[];
  deadlineEvents: string[];
}

export interface PendingDecisionModal {
  kind: ProposalKind;
  businessId: BusinessId;
  targetClan?: ClanId;
  stakePercent?: 25 | 50;
  sector?: 'shipping' | 'storage';
}

export type FamilyObjectiveId =
  | 'early_cash_flow'
  | 'resolve_slipway'
  | 'district_synergy'
  | 'final_net_worth';

export type ObjectiveStatus = 'pending' | 'active' | 'completed' | 'missed';

export interface FamilyObjective {
  id: FamilyObjectiveId;
  title: string;
  description: string;
  guidanceHint: string;
  deadlineRound: number;
  status: ObjectiveStatus;
  completedRound: number | null;
}

// =========================================================================
// NEW EXPANSION TYPES: CONNECTED CONTRACTS, AGREEMENTS, DIPLOMACY,
// RECRUITMENT, SEEDED EVENTS, POLITICS & 4-FAMILY ACTORS
// =========================================================================

export interface ConnectedContractState {
  id: string;
  title: string;
  clientName: string;
  farmBusinessId: BusinessId;
  status: 'offered' | 'active' | 'completed' | 'missed' | 'taken_by_rival';
  requiredShippingUnits: number;
  requiredStorageUnits: number;
  grossReward: number;
  deliveryRounds: number;
  roundsRemaining: number;
  deadlineRound: number;
  spotShippingCost: number;
  spotStorageCost: number;
  shippingSource: 'none' | 'owned' | 'agreement' | 'spot_charter';
  storageSource: 'none' | 'owned' | 'agreement' | 'spot_lease';
  shippingBusinessId: BusinessId | null;
  storageBusinessId: BusinessId | null;
  awardedClan: ClanId | null;
  askedQuestionIds: string[];
  spoilageRiskNote: string;
}

export type AgreementKind =
  | 'service_lease'
  | 'truce'
  | 'access_pact'
  | 'joint_venture'
  | 'merger';

export interface CommercialAgreement {
  id: string;
  kind: AgreementKind;
  title: string;
  description: string;
  clans: ClanId[];
  businessId?: BusinessId;
  payerClan?: ClanId;
  receiverClan?: ClanId;
  amountPerRound: number;
  roundsRemaining: number;
  exitPenalty: number;
  breachPenalty: number;
  status: 'active' | 'fulfilled' | 'broken';
  providesCapacitySector?: 'shipping' | 'storage';
  capacityUnits?: number;
}

export interface FamilyDiplomacyRelation {
  clanId: ClanId;
  standing: number; // -100 to +100
  truceRoundsRemaining: number;
  lastContactRound: number;
  lastAgreementStandingRound?: number;
  envoyName: string;
  envoyNote: string;
}

export type RecruitRiskTrait =
  | 'overzealous'
  | 'underpaid'
  | 'union_sympathetic'
  | 'political_leak'
  | 'cautious_slow';

export type MandateDiscretion = 'strict_charter' | 'balanced' | 'aggressive_margin';

export interface RecruitProfile {
  id: string;
  name: string;
  role: string;
  portraitKey: PortraitKey;
  specialtySector: BusinessSector;
  hireCost: number;
  wagePerRound: number;
  strengthSummary: string;
  netBonusPerRound: number;
  riskTrait: RecruitRiskTrait;
  riskDescription: string;
  status: 'candidate' | 'active' | 'resting' | 'dismissed';
  assignedBusinessId: BusinessId | null;
  loyalty: number; // 0-100
  fatigue: number; // 0-100
  level: 1 | 2;
  mandate: {
    discretion: MandateDiscretion;
    prohibitUnlicensedForce: boolean;
    reportingCadence: 'every_round' | 'exceptions_only';
  };
}

export interface RandomEventChoice {
  id: string;
  label: string;
  cost: number;
  cashGain: number;
  policeDelta: number;
  loyaltyDelta: number;
  clearsDisruption?: boolean;
  effectSummary: string;
  tradeOff: string;
}

export interface RandomEventInstance {
  id: string;
  round: number;
  title: string;
  summary: string;
  kind: 'positive' | 'negative' | 'mixed';
  triggerContext: string;
  businessId?: BusinessId;
  recruitId?: string;
  resolved: boolean;
  chosenChoiceId?: string;
  chosenSummary?: string;
  choices: RandomEventChoice[];
}

export interface OfficialProfile {
  id: string;
  name: string;
  role: string;
  department: string;
  standing: number; // -50 to +100
  permitFee: number;
  activePermitRounds: number;
  stanceNote: string;
}

export interface OfficialStorylineState {
  id: string;
  title: string;
  officialId: string;
  officialName: string;
  stage: 'offered' | 'committed' | 'rival_awarded' | 'delivered' | 'failed';
  committedClan: ClanId | null;
  deadlineRound: number;
  targetOwnedHoldings: number;
  rewardCash: number;
  policeRelief: number;
  summary: string;
}

export interface PoliticsState {
  policeAttention: number; // 0 to 100
  lastCauseNote: string;
  complianceSurchargeActive: boolean;
  hearingActive: boolean;
  restrictionCooldownRounds: number;
  officials: OfficialProfile[];
  storyline: OfficialStorylineState;
}

export interface FamilyActorState {
  clanId: ClanId;
  familyName: string;
  headName: string;
  personality: 'mercantile' | 'civic' | 'enforcer' | 'broker';
  cash: number;
  opCostReduction: number;
  disputesFundedCount: number;
  policeAttention: number;
  auditShield: boolean;
  lastMoves: RivalMoveRecord[];
}

export interface GameState {
  version: number;
  seed: number;
  matchMode: MatchMode;
  mapId: MapId;
  familyProfileId: FamilyProfileId;
  playerClan: ClanId;
  rivalClan: ClanId;
  playerFamilyName: string;
  rivalFamilyName: string;
  playerHeadName: string;
  rivalHeadName: string;

  phase: GamePhase;
  round: number;
  maxRounds: number;
  actionsRemaining: number;
  maxActionsPerRound: number;

  playerCash: number;
  rivalCash: number;

  playerTeamsAvailable: number;
  playerTeamsMax: number;
  playerTeamsRecovering: number;
  playerTeamStrainCount: number;
  playerTeamDisruptedRounds: number;

  playerOpCostReduction: number;
  playerInvestigateCost: number;
  playerCharterActive: boolean;
  playerWatchPatrolActive: boolean;
  playerWatchShieldCharges: number;
  playerSilasLeverageReady: boolean;
  playerSilasPurchaseVoucher: number;
  playerAuditShield: boolean;

  rivalDisputesFundedCount: number;

  businesses: Record<BusinessId, Business>;
  districts: Record<DistrictId, District>;
  obligations: Obligation[];

  // Multi-family & expansion state
  families: Record<ClanId, FamilyActorState>;
  activeClanOrder: ClanId[];
  diplomacy: Record<ClanId, FamilyDiplomacyRelation>;
  agreements: CommercialAgreement[];
  connectedContract: ConnectedContractState | null;
  recruits: RecruitProfile[];
  activeEvents: RandomEventInstance[];
  politics: PoliticsState;

  selectedBusinessId: BusinessId;
  activeAdviserId: AdviserId;

  hqVisitors: VisitorAudience[];
  returningReports: ReturningReport[];
  hqDraft: HqDraftState;

  adviserFollowUps: AdviserFollowUp[];
  pendingFollowUpId: string | null;
  pendingModal: PendingDecisionModal | null;
  encounter: EncounterState | null;
  tactical: TacticalOperationState | null;

  rivalLastMoves: RivalMoveRecord[];
  lastRoundSummary: RoundSummary | null;
  recentLog: string[];

  decisionHistory: DecisionRecord[];
  lastReceipt: DecisionRecord | null;
  objectives: FamilyObjective[];
  rulesNotice?: string;

  slipwayConflictStatus:
    | 'pending'
    | 'active'
    | 'resolved_peace'
    | 'resolved_force'
    | 'compromised'
    | 'withdrawn'
    | 'expired';
  slipwayDeadlineRound: number;
}
