import { useEffect, useRef, useState } from 'react';
import { AdviserModal } from './components/AdviserModal';
import { ObjectivesModal, ReceiptOverlay } from './components/BoardOverlays';
import { DecisionLogModal } from './components/DecisionLogModal';
import { EncounterModal } from './components/EncounterModal';
import { EndgameModal } from './components/EndgameModal';
import { HeadquartersView } from './components/HeadquartersView';
import { MatchSetupView } from './components/MatchSetupView';
import { NegotiationModal } from './components/NegotiationModal';
import { RoundSummaryModal } from './components/RoundSummaryModal';
import { StrategicOpsModals, StrategicOpsTab } from './components/StrategicOpsModals';
import { TacticalBattlefieldView } from './components/TacticalBattlefieldView';
import { TacticalBriefingModal } from './components/TacticalBriefingModal';
import { TacticalParleyModal } from './components/TacticalParleyModal';
import { TacticalResolutionModal } from './components/TacticalResolutionModal';
import { TerritoryMapView } from './components/TerritoryMapView';
import { PortSceneView } from './components/three/PortSceneView';
import { TopHud } from './components/TopHud';
import {
  ConfirmNewMatchModal,
  RulesModal,
  SaveLoadModal,
} from './components/UtilityModals';
import { tabletopAudio } from './game/audio';
import {
  acceptConnectedContract,
  acceptTacticalParley,
  askVisitorQuestion,
  assignRecruit,
  beginNextRound,
  buildDistrictImprovement,
  buyBusinessCustom,
  buyOwnershipStake,
  challengePoliticalRestriction,
  clearTacticalUnitOrder,
  closePendingModal,
  closeTacticalParley,
  commitOfficialStoryline,
  completeEncounterReturnToBoard,
  completeTacticalReturnToHq,
  confirmTacticalDeployment,
  continueTacticalFromReport,
  createConfiguredGameState,
  createInitialGameState,
  dismissVisitor,
  endPlayerTurn,
  executeTacticalExchange,
  hireRecruit,
  initiatePlayerContest,
  investigateBusiness,
  manageRecruit,
  openPendingModal,
  openTacticalBriefing,
  openTacticalParley,
  promoteRecruit,
  proposeFamilyDiplomacy,
  queueTacticalUnitOrder,
  repairBusiness,
  requestOfficialPermit,
  resolveAdviserFollowUp,
  resolveDisputeCustom,
  resolveRandomEvent,
  resolveReturningReport,
  selectAdviser,
  selectBusiness,
  selectTacticalUnit,
  selectVisitorIndex,
  sellBusinessToMarket,
  setActiveScene,
  setBusinessCommercialControl,
  setBusinessSectorPosture,
  setTacticalParleyCounter,
  standDownTacticalBriefing,
  startMatch,
  submitEncounterOrder,
  submitNegotiationProposal,
  swapTacticalStaging,
  toggleTacticalGridOption,
  triggerTacticalWithdrawal,
  updateNegotiationDraft,
  updateRecruitMandate,
  upgradeBusiness,
} from './game/engine';
import { loadGameFromLocal, saveGameToLocal } from './game/storage';
import {
  AdviserId,
  BusinessCommercialState,
  BusinessId,
  CampaignDuration,
  ClanId,
  DistrictId,
  EncounterOrderId,
  FamilyProfileId,
  GameState,
  MandateDiscretion,
  MapId,
  MatchMode,
  NegotiationDraft,
  PlayScene,
  PreCommitmentNote,
  ProposalKind,
  ReturningReportChoice,
  TacticalQueuedOrder,
  VisitorActionSpec,
} from './game/types';

export default function App() {
  const [savedOnBoot, setSavedOnBoot] = useState<GameState | null>(() => loadGameFromLocal());
  const [gameState, setGameState] = useState<GameState>(() => {
    const existing = loadGameFromLocal();
    if (existing && existing.phase !== 'TITLE_MENU') {
      return existing;
    }
    return createInitialGameState(false);
  });

  const [muted, setMuted] = useState<boolean>(() => tabletopAudio.isMuted());
  const [objectivesOpen, setObjectivesOpen] = useState(false);
  const [adviserModalOpen, setAdviserModalOpen] = useState(false);
  const [decisionLogOpen, setDecisionLogOpen] = useState(false);
  const [saveModalOpen, setSaveModalOpen] = useState(false);
  const [rulesModalOpen, setRulesModalOpen] = useState(false);
  const [confirmNewOpen, setConfirmNewOpen] = useState(false);
  const [opsModal, setOpsModal] = useState<{
    open: boolean;
    tab: StrategicOpsTab;
    targetClan?: ClanId;
    targetBusinessId?: BusinessId;
  }>({
    open: false,
    tab: 'contract',
  });
  const [dismissedReceiptId, setDismissedReceiptId] = useState<string | null>(null);
  const [tacticalShake, setTacticalShake] = useState(false);
  const shakeTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (shakeTimerRef.current !== null) {
        window.clearTimeout(shakeTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (gameState.phase !== 'TITLE_MENU') {
      saveGameToLocal(gameState);
      setSavedOnBoot(gameState);
    }
  }, [gameState]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (saveModalOpen) setSaveModalOpen(false);
      else if (rulesModalOpen) setRulesModalOpen(false);
      else if (confirmNewOpen) setConfirmNewOpen(false);
      else if (opsModal.open) setOpsModal((p) => ({ ...p, open: false }));
      else if (adviserModalOpen) setAdviserModalOpen(false);
      else if (decisionLogOpen) setDecisionLogOpen(false);
      else if (objectivesOpen) setObjectivesOpen(false);
      else if (gameState.pendingModal) {
        setGameState((prev) => closePendingModal(prev));
      } else if (gameState.tactical?.step === 'parley') {
        setGameState((prev) => closeTacticalParley(prev));
      } else if (gameState.tactical?.step === 'briefing') {
        setGameState((prev) => standDownTacticalBriefing(prev));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    gameState.pendingModal,
    gameState.tactical?.step,
    saveModalOpen,
    rulesModalOpen,
    confirmNewOpen,
    opsModal.open,
    adviserModalOpen,
    decisionLogOpen,
    objectivesOpen,
  ]);

  const handleToggleMute = () => {
    setMuted(tabletopAudio.toggleMute());
  };

  const handleStartConfiguredMatch = (options: {
    seed: number;
    mapId: MapId;
    matchMode: MatchMode;
    duration: CampaignDuration;
    familyProfileId: FamilyProfileId;
    rivalClan: ClanId;
  }) => {
    tabletopAudio.playTurnBell();
    const fresh = createConfiguredGameState({
      ...options,
      startImmediately: true,
    });
    saveGameToLocal(fresh);
    setSavedOnBoot(fresh);
    setGameState(fresh);
    setDismissedReceiptId(null);
    setConfirmNewOpen(false);
  };

  const handleContinueMatch = () => {
    tabletopAudio.playTurnBell();
    if (savedOnBoot) {
      setGameState(savedOnBoot.phase === 'TITLE_MENU' ? startMatch(savedOnBoot) : savedOnBoot);
    }
  };

  const handleReturnToMatchSetup = () => {
    setConfirmNewOpen(false);
    setObjectivesOpen(false);
    setAdviserModalOpen(false);
    setDecisionLogOpen(false);
    setGameState((prev) => ({
      ...prev,
      pendingModal: null,
      phase: 'TITLE_MENU',
    }));
  };

  const handleSwitchScene = (scene: PlayScene) => {
    tabletopAudio.playWoodTap();
    setGameState((prev) => setActiveScene(prev, scene));
  };

  const handleSelectBusiness = (id: BusinessId) => {
    tabletopAudio.playWoodTap();
    setGameState((prev) => selectBusiness(prev, id));
  };

  const handleSelectVisitorIndex = (index: number) => {
    tabletopAudio.playWoodTap();
    setGameState((prev) => selectVisitorIndex(prev, index));
  };

  const handleAskVisitorQuestion = (visitorId: string, questionId: string) => {
    tabletopAudio.playWoodTap();
    setGameState((prev) => askVisitorQuestion(prev, visitorId, questionId));
  };

  const handleDismissVisitor = (visitorId: string) => {
    tabletopAudio.playWoodTap();
    setGameState((prev) => dismissVisitor(prev, visitorId));
  };

  const handleExecuteVisitorAction = (action: VisitorActionSpec) => {
    const bId = action.businessId;
    if (action.kind === 'dismiss_visitor') return;

    if (action.kind === 'open_contract') {
      tabletopAudio.playWoodTap();
      setOpsModal({ open: true, tab: 'contract' });
      return;
    }
    if (action.kind === 'open_politics') {
      tabletopAudio.playWoodTap();
      setOpsModal({ open: true, tab: 'politics' });
      return;
    }
    if (action.kind === 'open_personnel') {
      tabletopAudio.playWoodTap();
      setOpsModal({ open: true, tab: 'personnel' });
      return;
    }

    if (action.kind === 'inspect_map') {
      tabletopAudio.playWoodTap();
      setGameState((prev) => {
        const withBiz = bId ? selectBusiness(prev, bId) : prev;
        return setActiveScene(withBiz, 'map');
      });
      return;
    }

    if (!bId) return;

    if (action.kind === 'open_buy') {
      tabletopAudio.playWoodTap();
      setGameState((prev) => openPendingModal(prev, 'buy', bId));
    } else if (action.kind === 'open_dispute') {
      tabletopAudio.playWoodTap();
      setGameState((prev) => openPendingModal(prev, 'dispute', bId));
    } else if (action.kind === 'open_tactical_briefing') {
      tabletopAudio.playAlertTone();
      setGameState((prev) => openTacticalBriefing(prev, bId));
    } else if (action.kind === 'investigate_business') {
      tabletopAudio.playWoodTap();
      setGameState((prev) => investigateBusiness(prev, bId));
    } else if (action.kind === 'repair_business') {
      tabletopAudio.playCoinSeal();
      setGameState((prev) => repairBusiness(prev, bId));
    }
  };

  const handleResolveReturningReport = (reportId: string, choice: ReturningReportChoice) => {
    tabletopAudio.playWoodTap();
    setGameState((prev) => resolveReturningReport(prev, reportId, choice.id));
  };

  const handleSelectAdviser = (id: AdviserId) => {
    tabletopAudio.playWoodTap();
    setGameState((prev) => selectAdviser(prev, id));
  };

  const handleBuildDistrictImprovement = (districtId: DistrictId) => {
    tabletopAudio.playCoinSeal();
    setGameState((prev) => buildDistrictImprovement(prev, districtId));
  };

  const handleUpgrade = (id: BusinessId) => {
    tabletopAudio.playCoinSeal();
    setGameState((prev) => upgradeBusiness(prev, id));
  };

  const handleRepair = (id: BusinessId) => {
    tabletopAudio.playCoinSeal();
    setGameState((prev) => repairBusiness(prev, id));
  };

  const handleInvestigate = (id: BusinessId) => {
    tabletopAudio.playWoodTap();
    setGameState((prev) => investigateBusiness(prev, id));
  };

  const handleOpenBuyModal = (id: BusinessId) => {
    tabletopAudio.playWoodTap();
    setGameState((prev) => openPendingModal(prev, 'buy', id));
  };

  const handleOpenDisputeModal = (id: BusinessId) => {
    tabletopAudio.playWoodTap();
    setGameState((prev) => openPendingModal(prev, 'dispute', id));
  };

  const handleOpenProposalModal = (
    kind: ProposalKind,
    businessId: BusinessId,
    options?: { targetClan?: ClanId; stakePercent?: 25 | 50; sector?: 'shipping' | 'storage' }
  ) => {
    tabletopAudio.playWoodTap();
    setGameState((prev) => openPendingModal(prev, kind, businessId, options));
  };

  const handleSubmitProposal = (
    draft: NegotiationDraft,
    note?: PreCommitmentNote
  ): {
    status: 'accepted' | 'rejected' | 'counteroffer';
    summary: string;
    counterTerms?: { upfrontCash: number; recurringPerRound: number; rounds: number };
  } => {
    const res = submitNegotiationProposal(gameState, draft, note);
    if (res.status === 'accepted') {
      tabletopAudio.playCoinSeal();
    } else if (res.status === 'counteroffer') {
      tabletopAudio.playWoodTap();
    } else {
      tabletopAudio.playAlertTone();
    }
    setGameState(res.nextState);
    return {
      status: res.status,
      summary: res.summary,
      counterTerms: res.counterTerms,
    };
  };

  const handleOpenTacticalBriefing = (id: BusinessId) => {
    tabletopAudio.playAlertTone();
    setGameState((prev) => openTacticalBriefing(prev, id));
  };

  const handleUpdateNegotiationDraft = (draft: NegotiationDraft | null) => {
    setGameState((prev) => updateNegotiationDraft(prev, draft));
  };

  const handleConfirmBuy = (
    mode: 'asking' | 'counter',
    customTerms?: { upfrontCash: number; recurringPerRound: number; rounds: number },
    note?: PreCommitmentNote
  ): string | null => {
    if (!gameState.pendingModal) return 'No active negotiation.';
    const res = buyBusinessCustom(
      gameState,
      gameState.pendingModal.businessId,
      mode,
      customTerms,
      note
    );
    if (res.rejectedReason) {
      tabletopAudio.playAlertTone();
      return res.rejectedReason;
    }
    tabletopAudio.playCoinSeal();
    setGameState(res.nextState);
    return null;
  };

  const handleConfirmDispute = (
    mode: 'settle' | 'counter',
    customTerms?: { upfrontCash: number; recurringPerRound: number; rounds: number },
    note?: PreCommitmentNote
  ): string | null => {
    if (!gameState.pendingModal) return 'No active dispute.';
    const res = resolveDisputeCustom(
      gameState,
      gameState.pendingModal.businessId,
      mode,
      customTerms,
      note
    );
    if (res.rejectedReason) {
      tabletopAudio.playAlertTone();
      return res.rejectedReason;
    }
    tabletopAudio.playCoinSeal();
    setGameState(res.nextState);
    return null;
  };

  // Expansion handlers: Equity stakes, Sell, Sector Posture, Commercial Controls, Contest, Contract, Diplomacy, Personnel, Politics, Events
  const handleBuyStake = (id: BusinessId, percent: 25 | 50): string | null => {
    const res = buyOwnershipStake(gameState, id, percent);
    if (res.rejectedReason) {
      tabletopAudio.playAlertTone();
      return res.rejectedReason;
    }
    tabletopAudio.playCoinSeal();
    setGameState(res.nextState);
    return null;
  };

  const handleSellBusiness = (id: BusinessId): string | null => {
    const res = sellBusinessToMarket(gameState, id);
    if (res.rejectedReason) {
      tabletopAudio.playAlertTone();
      return res.rejectedReason;
    }
    tabletopAudio.playCoinSeal();
    setGameState(res.nextState);
    return null;
  };

  const handleSetSectorPosture = (id: BusinessId, postureId: string) => {
    tabletopAudio.playWoodTap();
    setGameState((prev) => setBusinessSectorPosture(prev, id, postureId));
  };

  const handleUpdateCommercialControl = (
    id: BusinessId,
    patch: Partial<Pick<BusinessCommercialState, 'priceMode' | 'outreachActive' | 'serviceFocus'>>
  ) => {
    tabletopAudio.playWoodTap();
    setGameState((prev) => setBusinessCommercialControl(prev, id, patch));
  };

  const handleOpenDiplomacyTarget = (clanId: ClanId, businessId?: BusinessId) => {
    tabletopAudio.playWoodTap();
    setOpsModal({
      open: true,
      tab: 'diplomacy',
      targetClan: clanId,
      targetBusinessId: businessId,
    });
  };

  const handleContestBusiness = (id: BusinessId): string | null => {
    const res = initiatePlayerContest(gameState, id);
    if (res.rejectedReason) {
      tabletopAudio.playAlertTone();
      return res.rejectedReason;
    }
    tabletopAudio.playAlertTone();
    setGameState(res.nextState);
    return null;
  };

  const handleAcceptContract = (
    shippingSource: 'owned' | 'agreement' | 'spot_charter',
    storageSource: 'owned' | 'agreement' | 'spot_lease'
  ): string | null => {
    const res = acceptConnectedContract(gameState, shippingSource, storageSource);
    if (res.rejectedReason) {
      tabletopAudio.playAlertTone();
      return res.rejectedReason;
    }
    tabletopAudio.playCoinSeal();
    setGameState(res.nextState);
    return null;
  };

  const handleProposeDiplomacy = (
    targetClan: ClanId,
    kind: 'truce' | 'service_lease' | 'joint_venture' | 'merger',
    options?: { businessId?: BusinessId; sector?: 'shipping' | 'storage' }
  ): string | null => {
    const res = proposeFamilyDiplomacy(gameState, targetClan, kind, options);
    if (res.rejectedReason) {
      tabletopAudio.playAlertTone();
      return res.rejectedReason;
    }
    tabletopAudio.playCoinSeal();
    setGameState(res.nextState);
    return null;
  };

  const handleHireRecruit = (
    recruitId: string,
    assignBusinessId?: BusinessId | null
  ): string | null => {
    const res = hireRecruit(gameState, recruitId, assignBusinessId);
    if (res.rejectedReason) {
      tabletopAudio.playAlertTone();
      return res.rejectedReason;
    }
    tabletopAudio.playCoinSeal();
    setGameState(res.nextState);
    return null;
  };

  const handleAssignRecruit = (recruitId: string, businessId: BusinessId | null) => {
    tabletopAudio.playWoodTap();
    setGameState((prev) => assignRecruit(prev, recruitId, businessId));
  };

  const handlePromoteRecruit = (recruitId: string): string | null => {
    const res = promoteRecruit(gameState, recruitId);
    if (res.rejectedReason) {
      tabletopAudio.playAlertTone();
      return res.rejectedReason;
    }
    tabletopAudio.playCoinSeal();
    setGameState(res.nextState);
    return null;
  };

  const handleManageRecruit = (
    recruitId: string,
    action: 'rest' | 'bonus' | 'dismiss'
  ): string | null => {
    const res = manageRecruit(gameState, recruitId, action);
    if (res.rejectedReason) {
      tabletopAudio.playAlertTone();
      return res.rejectedReason;
    }
    tabletopAudio.playWoodTap();
    setGameState(res.nextState);
    return null;
  };

  const handleUpdateRecruitMandate = (
    recruitId: string,
    mandate: {
      discretion: MandateDiscretion;
      prohibitUnlicensedForce: boolean;
      reportingCadence: 'every_round' | 'exceptions_only';
    }
  ) => {
    tabletopAudio.playWoodTap();
    setGameState((prev) => updateRecruitMandate(prev, recruitId, mandate));
  };

  const handleRequestPermit = (officialId: string): string | null => {
    const res = requestOfficialPermit(gameState, officialId);
    if (res.rejectedReason) {
      tabletopAudio.playAlertTone();
      return res.rejectedReason;
    }
    tabletopAudio.playCoinSeal();
    setGameState(res.nextState);
    return null;
  };

  const handleCommitStoryline = (): string | null => {
    const res = commitOfficialStoryline(gameState);
    if (res.rejectedReason) {
      tabletopAudio.playAlertTone();
      return res.rejectedReason;
    }
    tabletopAudio.playCoinSeal();
    setGameState(res.nextState);
    return null;
  };

  const handleChallengePolitics = (): string | null => {
    const res = challengePoliticalRestriction(gameState);
    if (res.rejectedReason) {
      tabletopAudio.playAlertTone();
      return res.rejectedReason;
    }
    tabletopAudio.playCoinSeal();
    setGameState(res.nextState);
    return null;
  };

  const handleResolveEvent = (eventId: string, choiceId: string) => {
    const res = resolveRandomEvent(gameState, eventId, choiceId);
    if (!res.rejectedReason) {
      tabletopAudio.playCoinSeal();
      setGameState(res.nextState);
    } else {
      tabletopAudio.playAlertTone();
    }
  };

  // Tactical Operations handlers
  const handleSwapTacticalStaging = (
    slot: 'a1_alley_entry' | 'b1_front_approach' | 'c1_yard_approach',
    unitId: string
  ) => {
    tabletopAudio.playWoodTap();
    setGameState((prev) => swapTacticalStaging(prev, slot, unitId));
  };

  const handleConfirmTacticalDeployment = (
    reserveBudget: number,
    note?: PreCommitmentNote
  ) => {
    tabletopAudio.playAlertTone();
    setGameState((prev) => confirmTacticalDeployment(prev, reserveBudget, note));
  };

  const handleStandDownTactical = () => {
    tabletopAudio.playWoodTap();
    setGameState((prev) => standDownTacticalBriefing(prev));
  };

  const handleSelectTacticalUnit = (unitId: string | null) => {
    setGameState((prev) => selectTacticalUnit(prev, unitId));
  };

  const handleToggleTacticalGrid = (key: 'showFaintGrid' | 'showCoords') => {
    setGameState((prev) => toggleTacticalGridOption(prev, key));
  };

  const handleQueueTacticalOrder = (order: TacticalQueuedOrder) => {
    tabletopAudio.playWoodTap();
    setGameState((prev) => queueTacticalUnitOrder(prev, order));
  };

  const handleClearTacticalOrder = (unitId: string) => {
    setGameState((prev) => clearTacticalUnitOrder(prev, unitId));
  };

  const handleCommitTacticalExchange = () => {
    tabletopAudio.playTurnBell();
    setGameState((prev) => {
      const next = executeTacticalExchange(prev);
      const reportLines = next.tactical?.lastReport?.whatActuallyHappened?.join(' ') ?? '';
      const hasHighImpact =
        /bruised|pinned|unchained|rescued|stalled|retreat|lost|shaken|broken/i.test(reportLines) ||
        next.tactical?.step === 'resolution';
      if (hasHighImpact) {
        setTacticalShake(false);
        window.requestAnimationFrame(() => {
          setTacticalShake(true);
          if (shakeTimerRef.current !== null) window.clearTimeout(shakeTimerRef.current);
          shakeTimerRef.current = window.setTimeout(() => setTacticalShake(false), 360);
        });
      }
      return next;
    });
  };

  const handleContinueTacticalReport = () => {
    tabletopAudio.playWoodTap();
    setGameState((prev) => continueTacticalFromReport(prev));
  };

  const handleOpenTacticalParley = () => {
    tabletopAudio.playWoodTap();
    setGameState((prev) => openTacticalParley(prev));
  };

  const handleCloseTacticalParley = () => {
    tabletopAudio.playWoodTap();
    setGameState((prev) => closeTacticalParley(prev));
  };

  const handleUpdateParleyCounter = (cash: number, mooringRounds: number) => {
    setGameState((prev) => setTacticalParleyCounter(prev, cash, mooringRounds));
  };

  const handleAcceptTacticalParley = (mode: 'their_offer' | 'counter'): string | null => {
    const res = acceptTacticalParley(gameState, mode);
    if (res.rejectedReason) {
      tabletopAudio.playAlertTone();
      return res.rejectedReason;
    }
    tabletopAudio.playCoinSeal();
    setGameState(res.nextState);
    return null;
  };

  const handleWithdrawTactical = () => {
    tabletopAudio.playWoodTap();
    setGameState((prev) => triggerTacticalWithdrawal(prev));
  };

  const handleCompleteTacticalReturnToHq = () => {
    tabletopAudio.playTurnBell();
    setGameState((prev) => completeTacticalReturnToHq(prev));
  };

  // Legacy v1 encounter fallback handlers
  const handleEncounterOrder = (order: EncounterOrderId) => {
    tabletopAudio.playWoodTap();
    setGameState((prev) => submitEncounterOrder(prev, order));
  };

  const handleCompleteEncounter = () => {
    tabletopAudio.playTurnBell();
    setGameState((prev) => completeEncounterReturnToBoard(prev));
  };

  const handleResolveFollowUp = (
    followUpId: string,
    choiceId: string,
    note?: PreCommitmentNote
  ) => {
    tabletopAudio.playCoinSeal();
    setGameState((prev) => resolveAdviserFollowUp(prev, followUpId, choiceId, note));
  };

  const handleEndTurn = () => {
    tabletopAudio.playTurnBell();
    setGameState((prev) => endPlayerTurn(prev));
  };

  const handleBeginNextRound = () => {
    tabletopAudio.playWoodTap();
    setGameState((prev) => beginNextRound(prev));
  };

  const handleImportState = (imported: GameState) => {
    tabletopAudio.playTurnBell();
    const playable = imported.phase === 'TITLE_MENU' ? startMatch(imported) : imported;
    saveGameToLocal(playable);
    setSavedOnBoot(playable);
    setGameState(playable);
    setDismissedReceiptId(null);
  };

  if (gameState.phase === 'TITLE_MENU') {
    return (
      <>
        <MatchSetupView
          hasSavedMatch={Boolean(savedOnBoot && savedOnBoot.phase !== 'TITLE_MENU')}
          savedStatePreview={savedOnBoot && savedOnBoot.phase !== 'TITLE_MENU' ? savedOnBoot : null}
          onContinueMatch={handleContinueMatch}
          onStartConfiguredMatch={handleStartConfiguredMatch}
          onOpenImport={() => setSaveModalOpen(true)}
        />
        <SaveLoadModal
          open={saveModalOpen}
          state={gameState}
          onClose={() => setSaveModalOpen(false)}
          onImportState={handleImportState}
        />
      </>
    );
  }

  const visibleReceipt =
    gameState.lastReceipt &&
    gameState.lastReceipt.id !== dismissedReceiptId &&
    gameState.phase === 'PLAYING'
      ? gameState.lastReceipt
      : null;

  const tacticalStep = gameState.phase === 'ENCOUNTER' ? gameState.tactical?.step : undefined;

  return (
    <div className="min-h-dvh flex flex-col bg-[#F5EDE0] text-[#261914]">
      <TopHud
        state={gameState}
        muted={muted}
        onSwitchScene={handleSwitchScene}
        onOpenOps={(tab = 'contract') => setOpsModal({ open: true, tab })}
        onOpenObjectives={() => setObjectivesOpen(true)}
        onOpenDecisionLog={() => setDecisionLogOpen(true)}
        onOpenAdvisers={() => setAdviserModalOpen(true)}
        onToggleMute={handleToggleMute}
        onOpenSaveLoad={() => setSaveModalOpen(true)}
        onOpenRules={() => setRulesModalOpen(true)}
        onRequestNewMatch={() => setConfirmNewOpen(true)}
      />

      <main className="flex-1 min-h-0 w-full">
        {gameState.phase === 'ENCOUNTER' && tacticalStep ? (
          <>
            {(tacticalStep === 'battlefield' || tacticalStep === 'report') && (
              <div className={tacticalShake ? 'animate-tactical-shake' : ''}>
                <TacticalBattlefieldView
                  state={gameState}
                  onSelectUnit={handleSelectTacticalUnit}
                  onToggleGrid={handleToggleTacticalGrid}
                  onQueueOrder={handleQueueTacticalOrder}
                  onClearOrder={handleClearTacticalOrder}
                  onCommitExchange={handleCommitTacticalExchange}
                  onContinueFromReport={handleContinueTacticalReport}
                  onOpenParley={handleOpenTacticalParley}
                  onWithdraw={handleWithdrawTactical}
                />
              </div>
            )}

            {tacticalStep === 'resolution' && (
              <TacticalResolutionModal
                state={gameState}
                onReturnToHq={handleCompleteTacticalReturnToHq}
              />
            )}

            {/* Briefing and Parley render as focused overlays over the active scene backdrop */}
            {tacticalStep === 'briefing' && (
              <HeadquartersView
                state={gameState}
                onSelectBusiness={handleSelectBusiness}
                onUpdateCommercialControl={handleUpdateCommercialControl}
                onSetSectorPosture={handleSetSectorPosture}
                onUpgrade={handleUpgrade}
                onSelectVisitorIndex={handleSelectVisitorIndex}
                onAskVisitorQuestion={handleAskVisitorQuestion}
                onDismissVisitor={handleDismissVisitor}
                onExecuteVisitorAction={handleExecuteVisitorAction}
                onResolveReturningReport={handleResolveReturningReport}
                onResolveEvent={handleResolveEvent}
                onOpenOps={(tab) => setOpsModal({ open: true, tab })}
                onSwitchToMap={(bId) => {
                  if (bId) handleSelectBusiness(bId);
                  handleSwitchScene('map');
                }}
                onSwitchTo3D={(bId) => {
                  if (bId) handleSelectBusiness(bId);
                  handleSwitchScene('city3d');
                }}
                onOpenAdvisers={() => setAdviserModalOpen(true)}
                onEndRound={handleEndTurn}
              />
            )}

            {tacticalStep === 'parley' && (
              <TacticalBattlefieldView
                state={{
                  ...gameState,
                  tactical: gameState.tactical
                    ? { ...gameState.tactical, step: 'battlefield' }
                    : null,
                }}
                onSelectUnit={handleSelectTacticalUnit}
                onToggleGrid={handleToggleTacticalGrid}
                onQueueOrder={handleQueueTacticalOrder}
                onClearOrder={handleClearTacticalOrder}
                onCommitExchange={handleCommitTacticalExchange}
                onContinueFromReport={handleContinueTacticalReport}
                onOpenParley={handleOpenTacticalParley}
                onWithdraw={handleWithdrawTactical}
              />
            )}
          </>
        ) : gameState.hqDraft.activeScene === 'city3d' ? (
          <PortSceneView
            state={gameState}
            onSelectBusiness={handleSelectBusiness}
            onBackToHq={() => handleSwitchScene('hq')}
            onSwitchTo2DMap={() => handleSwitchScene('map')}
            onOpenBuyModal={handleOpenBuyModal}
            onOpenProposalModal={handleOpenProposalModal}
            onOpenDiplomacyTarget={handleOpenDiplomacyTarget}
            onBuyStake={handleBuyStake}
            onSellBusiness={handleSellBusiness}
            onSetSectorPosture={handleSetSectorPosture}
            onUpdateCommercialControl={handleUpdateCommercialControl}
            onContestBusiness={handleContestBusiness}
            onOpenDisputeModal={handleOpenDisputeModal}
            onOpenTacticalBriefing={handleOpenTacticalBriefing}
            onUpgrade={handleUpgrade}
            onRepair={handleRepair}
            onInvestigate={handleInvestigate}
            onBuildDistrictImprovement={handleBuildDistrictImprovement}
          />
        ) : gameState.hqDraft.activeScene === 'map' ? (
          <TerritoryMapView
            state={gameState}
            onSelectBusiness={handleSelectBusiness}
            onBackToHq={() => handleSwitchScene('hq')}
            onSwitchTo3D={() => handleSwitchScene('city3d')}
            onOpenBuyModal={handleOpenBuyModal}
            onOpenProposalModal={handleOpenProposalModal}
            onOpenDiplomacyTarget={handleOpenDiplomacyTarget}
            onBuyStake={handleBuyStake}
            onSellBusiness={handleSellBusiness}
            onSetSectorPosture={handleSetSectorPosture}
            onUpdateCommercialControl={handleUpdateCommercialControl}
            onContestBusiness={handleContestBusiness}
            onOpenDisputeModal={handleOpenDisputeModal}
            onOpenTacticalBriefing={handleOpenTacticalBriefing}
            onUpgrade={handleUpgrade}
            onRepair={handleRepair}
            onInvestigate={handleInvestigate}
            onBuildDistrictImprovement={handleBuildDistrictImprovement}
          />
        ) : (
          <HeadquartersView
            state={gameState}
            onSelectBusiness={handleSelectBusiness}
            onUpdateCommercialControl={handleUpdateCommercialControl}
            onSetSectorPosture={handleSetSectorPosture}
            onUpgrade={handleUpgrade}
            onSelectVisitorIndex={handleSelectVisitorIndex}
            onAskVisitorQuestion={handleAskVisitorQuestion}
            onDismissVisitor={handleDismissVisitor}
            onExecuteVisitorAction={handleExecuteVisitorAction}
            onResolveReturningReport={handleResolveReturningReport}
            onResolveEvent={handleResolveEvent}
            onOpenOps={(tab) => setOpsModal({ open: true, tab })}
            onSwitchToMap={(bId) => {
              if (bId) handleSelectBusiness(bId);
              handleSwitchScene('map');
            }}
            onSwitchTo3D={(bId) => {
              if (bId) handleSelectBusiness(bId);
              handleSwitchScene('city3d');
            }}
            onOpenAdvisers={() => setAdviserModalOpen(true)}
            onEndRound={handleEndTurn}
          />
        )}
      </main>

      {/* Dismissible Outcome Receipt */}
      <ReceiptOverlay
        receipt={visibleReceipt}
        onDismiss={() => visibleReceipt && setDismissedReceiptId(visibleReceipt.id)}
        onOpenDecisionLog={() => setDecisionLogOpen(true)}
      />

      {/* Tactical Overlays */}
      <TacticalBriefingModal
        state={gameState}
        onSwapStaging={handleSwapTacticalStaging}
        onConfirmDeployment={handleConfirmTacticalDeployment}
        onOpenParleyFromBriefing={handleOpenTacticalParley}
        onStandDown={handleStandDownTactical}
      />

      <TacticalParleyModal
        state={gameState}
        onUpdateCounter={handleUpdateParleyCounter}
        onAcceptParley={handleAcceptTacticalParley}
        onCloseParley={handleCloseTacticalParley}
      />

      {/* Two-Sided Editable Negotiation Modal */}
      <NegotiationModal
        state={gameState}
        onUpdateDraft={handleUpdateNegotiationDraft}
        onConfirmBuy={handleConfirmBuy}
        onConfirmDispute={handleConfirmDispute}
        onSubmitProposal={handleSubmitProposal}
        onBuyStake={handleBuyStake}
        onWalkAway={() => setGameState((prev) => closePendingModal(prev))}
      />

      {/* Operations Desk (Supply Chain Tender, Diplomacy, Staff, Municipal Politics) */}
      <StrategicOpsModals
        open={opsModal.open}
        initialTab={opsModal.tab}
        initialTargetClan={opsModal.targetClan}
        initialTargetBusinessId={opsModal.targetBusinessId}
        state={gameState}
        onClose={() => setOpsModal((p) => ({ ...p, open: false }))}
        onAcceptContract={handleAcceptContract}
        onProposeDiplomacy={handleProposeDiplomacy}
        onOpenProposal={handleOpenProposalModal}
        onHireRecruit={handleHireRecruit}
        onAssignRecruit={handleAssignRecruit}
        onPromoteRecruit={handlePromoteRecruit}
        onManageRecruit={handleManageRecruit}
        onUpdateRecruitMandate={handleUpdateRecruitMandate}
        onRequestPermit={handleRequestPermit}
        onCommitStoryline={handleCommitStoryline}
        onChallengePolitics={handleChallengePolitics}
      />

      {/* Legacy v1 quick encounter fallback (if loading a v1 save mid-encounter) */}
      <EncounterModal
        state={gameState}
        onSelectOrder={handleEncounterOrder}
        onCompleteReturn={handleCompleteEncounter}
      />

      {/* Round Settlement, Endgame & Council Modals */}
      <RoundSummaryModal state={gameState} onBeginNextRound={handleBeginNextRound} />

      <EndgameModal state={gameState} onPlayAgain={handleReturnToMatchSetup} />

      <AdviserModal
        open={adviserModalOpen}
        state={gameState}
        onClose={() => setAdviserModalOpen(false)}
        onSelectAdviser={handleSelectAdviser}
        onResolveFollowUp={handleResolveFollowUp}
      />

      <ObjectivesModal
        open={objectivesOpen}
        state={gameState}
        onClose={() => setObjectivesOpen(false)}
      />

      <DecisionLogModal
        open={decisionLogOpen}
        state={gameState}
        onClose={() => setDecisionLogOpen(false)}
      />

      <SaveLoadModal
        open={saveModalOpen}
        state={gameState}
        onClose={() => setSaveModalOpen(false)}
        onImportState={handleImportState}
      />

      <RulesModal open={rulesModalOpen} onClose={() => setRulesModalOpen(false)} />

      <ConfirmNewMatchModal
        open={confirmNewOpen}
        onCancel={() => setConfirmNewOpen(false)}
        onConfirm={handleReturnToMatchSetup}
      />
    </div>
  );
}
