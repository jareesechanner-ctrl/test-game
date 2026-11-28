import { getBusinessIds } from './data';
import {
  getBusinessAccounting,
  getCompetitorComparison,
  getEffectivePurchasePrice,
  getEffectiveRepairCost,
  getOperatorClan,
  getProjectedNextUpgradeNetDelta,
  getSideProjectedNetPerRound,
  previewCommercialChange,
} from './economy';
import { SECTOR_META } from './data';
import { CLAN_SPECS } from './scenarios';
import {
  AdviserId,
  BusinessId,
  DecisionRecord,
  GameState,
  NegotiationDraft,
} from './types';

export interface ThinkThroughAnalysis {
  headline: string;
  principle: string;
  factsAndFigures: string[];
  alternatives: { label: string; tradeOff: string }[];
  watchOut: string;
}

export interface AdviserStance {
  adviserId: AdviserId;
  name: string;
  priority: string;
  stance: string;
  verifiedFact: string;
  interpretation: string;
  unknown: string;
}

export function getGuidancePrompt(state: GameState): {
  goalSummary: string;
  nextStep: string;
} {
  const roundsLeft = state.maxRounds - state.round + 1;
  const competitorLabel =
    state.matchMode === 'four_family'
      ? 'all three rival houses'
      : state.rivalFamilyName;
  const goalSummary = `Goal: Finish Round ${state.maxRounds} with higher Total Net Worth (Cash + Holdings & Upgrade Resale minus Obligations) than ${competitorLabel}.`;

  if (state.returningReports.some((r) => !r.resolved)) {
    return {
      goalSummary,
      nextStep: 'A returning field report waits at Headquarters. Review what happened and confirm follow-up instructions.',
    };
  }

  if (state.pendingFollowUpId) {
    return {
      goalSummary,
      nextStep: 'Your adviser has a pending policy decision in the Council modal. Review both options before spending city actions.',
    };
  }

  if (state.slipwayConflictStatus === 'active' && state.actionsRemaining > 0) {
    return {
      goalSummary,
      nextStep: `Urgent (Due Rd ${state.slipwayDeadlineRound}): Answer Nora Castell at Headquarters to either Negotiate Peace or Deploy Commander Marcus’s squads.`,
    };
  }

  if (state.actionsRemaining === 0) {
    return {
      goalSummary,
      nextStep: `Both actions used in Round ${state.round}. Click "End Round ${state.round}" to settle income and see competing families’ moves.`,
    };
  }

  const disruptedOwned = getBusinessIds(state)
    .map((id) => state.businesses[id])
    .find((b) => getOperatorClan(b, state) === state.playerClan && b.disruption);
  if (disruptedOwned) {
    return {
      goalSummary,
      nextStep: `${disruptedOwned.shortName} is losing -$${disruptedOwned.disruption!.incomePenalty}/rd. Open it from HQ, Territory Map, or 3D Port View to investigate ($${state.playerInvestigateCost}) or resolve.`,
    };
  }

  return {
    goalSummary,
    nextStep: `${state.actionsRemaining} action${state.actionsRemaining === 1 ? '' : 's'} left in Round ${state.round} (${roundsLeft} rounds remain). Answer visitors, inspect 2D/3D maps, manage contracts/diplomacy, or End Round anytime.`,
  };
}

export function getBusinessThinkThrough(
  state: GameState,
  businessId: BusinessId,
  customDraft?: NegotiationDraft | null
): ThinkThroughAnalysis {
  const b = state.businesses[businessId];
  const acc = getBusinessAccounting(b, state);
  const roundsLeft = state.maxRounds - state.round + 1;
  const asking = getEffectivePurchasePrice(b, state, 'player');
  const invCost = state.playerInvestigateCost || 90;
  const opClan = getOperatorClan(b, state);

  if (opClan === 'independent' && (!customDraft || customDraft.kind === 'buy')) {
    const counterPrice = customDraft?.upfrontCash ?? Math.max(250, asking - b.counterOfferDiscount);
    const stipendPerRd = customDraft?.recurringPerRound ?? b.counterOfferStipendPerRound;
    const stipendRds = customDraft?.rounds ?? b.counterOfferRounds;
    const totalCounterStipend = stipendPerRd * stipendRds;
    const paybackAsking = acc.netIncome > 0 ? Math.ceil(asking / acc.netIncome) : 99;
    const cashAfterAsk = state.playerCash - asking;
    const cashAfterCounter = state.playerCash - counterPrice;

    return {
      headline: `Evaluating ${b.name}: Cash vs. Profit & Credible Alternatives`,
      principle: 'Cash vs. Profit · Opportunity Cost · Partial Equity & JVs',
      factsAndFigures: [
        `Asking price is $${asking} (leaves $${cashAfterAsk} cash). Net output is ${acc.netIncome >= 0 ? '+' : '-'}$${Math.abs(acc.netIncome)}/rd across ${roundsLeft} remaining rounds.`,
        `Base resale is $${b.baseResaleValue}, meaning $${asking - b.baseResaleValue} of upfront cash converts into asset value earned back in ~${paybackAsking} rounds.`,
        b.disruption
          ? `Active bottleneck: "${b.disruption.title}" trims -$${b.disruption.incomePenalty}/rd until investigated or settled.`
          : `Condition is Intact (${b.sector.replace('_', ' ')} sector, ${acc.effectiveCapacity} capacity units).`,
      ],
      alternatives: [
        {
          label: `Accept Asking ($${asking})`,
          tradeOff: `Higher upfront cash outlay (leaves $${cashAfterAsk} reserve), zero multi-round obligations.`,
        },
        {
          label: `Counterproposal ($${counterPrice} + $${stipendPerRd}/rd × ${stipendRds} rds)`,
          tradeOff: `Saves $${Math.max(0, asking - counterPrice)} liquid cash today (leaves $${cashAfterCounter}), but commits $${totalCounterStipend} across future rounds.`,
        },
        {
          label: `Acquire 25%–50% Equity Stake or 50/50 Joint Venture`,
          tradeOff: `Captures proportional profits & resale for half the cash without straining reserves.`,
        },
      ],
      watchOut:
        cashAfterAsk < 250
          ? 'Paying full asking leaves under $250 cash—an unexpected dispute or event could leave you unable to pay repairs.'
          : 'Compare buying a new deed against upgrading an already-owned holding or adjusting its sector posture.',
    };
  }

  const comp = getCompetitorComparison(state, businessId);
  const directNames =
    comp.directCompetitors.length > 0
      ? comp.directCompetitors.map((c) => `${c.shortName} (${c.ordersWon} orders)`).join(', ')
      : 'regional baseline pool';
  const marketLine = `Sector pool (${comp.marketDemand} fixed orders): Won ${acc.ordersWon} → Fulfilled ${acc.ordersFulfilled}/${acc.capacityOrders} cap @ $${acc.unitPrice}/order ($${acc.fulfilledSalesRevenue} sales revenue · Reliability ${Math.round(acc.reliability * 100)}%).`;

  if (opClan !== 'independent' && opClan !== state.playerClan) {
    const rivalName = CLAN_SPECS[opClan]?.familyName ?? state.rivalFamilyName;
    const standing = state.diplomacy?.[opClan]?.standing ?? 0;
    const truce = state.diplomacy?.[opClan]?.truceRoundsRemaining ?? 0;
    return {
      headline: `Competing With ${rivalName} at ${b.shortName}`,
      principle: 'Market Share · Diplomatic Stakes · Risk Trade-offs',
      factsAndFigures: [
        marketLine,
        `Direct ${b.sector.replace('_', ' ')} rivals: ${directNames}. ${comp.unrelatedNote}`,
        `${rivalName} standing is ${standing}${truce > 0 ? ` · Truce active (${truce} rds left)` : ''}. Projected business net: +$${acc.netIncome}/rd (resale $${acc.resaleTotal}).`,
      ],
      alternatives: [
        {
          label: 'Acquire / 25%–50% Equity / Joint Venture (Negotiation Desk)',
          tradeOff: 'Converts competition into ownership or shared dividends; full buyouts of strategic pairs or final holdings may be countered or refused.',
        },
        {
          label: 'Commercial Disruption ($210 + 1 action)',
          tradeOff: `Targets -$85/rd through Rd ${state.round + 2}, but adds +12 Police Attention, -24 standing, and the defender can pay $200 to repair before income settles.`,
        },
        {
          label: 'Outcompete via Pricing, Outreach & Capacity in Your Same-Sector Holding',
          tradeOff: 'Zero Police Attention risk; shifting price/outreach reallocates the fixed sector pool without triggering retaliation.',
        },
      ],
      watchOut:
        b.disruption
          ? `This holding has an active disruption ("${b.disruption.title}"); watch whether ${rivalName} repairs before round settlement.`
          : 'Unrelated sector holdings do not steal orders from this market—focus commercial moves within the same sector.',
    };
  }

  if (b.disruption) {
    const repairCost = getEffectiveRepairCost(b, state);
    return {
      headline: `Resolving ${b.disruption.title}: Evidence vs. Speed`,
      principle: 'Capacity & Bottlenecks · Evidence vs. Interpretation',
      factsAndFigures: [
        `This disruption costs -$${b.disruption.incomePenalty}/rd ($${b.disruption.incomePenalty * Math.min(3, roundsLeft)} over the next 3 rounds).`,
        b.disruption.investigated
          ? `Silas verified the root cause: direct resolution dropped from $${b.disruption.repairCost} to $${repairCost}.`
          : `Root cause is unverified. Direct resolution costs $${repairCost}; investigating with Silas costs $${invCost} (1 action) and may uncover a cheaper remedy.`,
      ],
      alternatives: [
        {
          label: `Investigate First ($${invCost} + 1 action)`,
          tradeOff: 'Converts assumptions into verified evidence and cuts settlement/repair fees.',
        },
        {
          label: `Settle Directly ($${b.disruption.settleCost} or Counter $${b.disruption.counterSettleCost})`,
          tradeOff: 'Restores full revenue immediately without deploying squads.',
        },
        ...(b.disruption.supportsTeamDeployment
          ? [
              {
                label: `Deploy Squads ($${b.disruption.conflictEntryCost ?? 180} + 1 Team)`,
                tradeOff: 'Opens a tactical operation to rescue workers and clear the quay; risks squad bruises if rushed.',
              },
            ]
          : []),
      ],
      watchOut:
        'Actions are capped at 2 per round. Investigate when cash is tight; resolve directly when stopping a -$120/rd bleed matters most.',
    };
  }

  const nextUp = opClan === state.playerClan ? getProjectedNextUpgradeNetDelta(b, state) : null;
  if (nextUp) {
    const cashAfterUp = state.playerCash - nextUp.cost;
    const roundsToPayback = Math.ceil(nextUp.cost / Math.max(1, nextUp.netDelta));
    return {
      headline: `Upgrading ${b.shortName} (Lv ${nextUp.nextLevel}): Capital Efficiency`,
      principle: 'Cash vs. Profit · Opportunity Cost',
      factsAndFigures: [
        marketLine,
        `Upgrade costs $${nextUp.cost} now, adds +$${nextUp.netDelta}/rd net profit (pays back cash in ~${roundsToPayback} rounds), and adds +$${nextUp.resaleDelta} to Round ${state.maxRounds} resale value.`,
        `Non-recoverable gap after Round ${state.maxRounds} resale is $${nextUp.cost - nextUp.resaleDelta}; ${roundsLeft} remaining rounds project +$${nextUp.netDelta * roundsLeft} net income.`,
      ],
      alternatives: [
        {
          label: `Build ${nextUp.name} ($${nextUp.cost})`,
          tradeOff: `Compounds recurring margin cleanly (leaves $${cashAfterUp} cash).`,
        },
        {
          label: 'Adjust Pricing, Outreach, or Sector Posture (0 Actions)',
          tradeOff: 'Tune demand capture, deferred harvests, or capacity freely before spending capital.',
        },
      ],
      watchOut:
        roundsLeft <= 2
          ? `With ${roundsLeft} rounds left, check whether +$${nextUp.netDelta * roundsLeft + nextUp.resaleDelta} total return beats $${nextUp.cost} cash.`
          : 'Upgrades compound every round and expand fulfillable order capacity.',
    };
  }

  return {
    headline: `Inspecting ${b.name}`,
    principle: 'Finite Sector Demand · Opportunity Cost · Capacity',
    factsAndFigures: [
      marketLine,
      `Direct ${b.sector.replace('_', ' ')} rivals: ${directNames}. ${comp.unrelatedNote}`,
      `Produces ${acc.netIncome >= 0 ? '+' : '-'}$${Math.abs(acc.netIncome)}/rd net with $${acc.resaleTotal} total resale value.`,
    ],
    alternatives: [
      {
        label: 'Adjust Pricing & Outreach (0 Actions)',
        tradeOff: 'Value pricing (-15%) or Outreach ($35/rd) wins extra orders only up to your capacity cap; excess won orders yield $0.',
      },
      {
        label: 'Focus Actions Elsewhere',
        tradeOff: 'Inspection, map navigation, and sector posture switches cost 0 actions.',
      },
    ],
    watchOut:
      acc.unfulfilledOrders > 0
        ? `${acc.unfulfilledOrders} won order(s) currently go unfulfilled ($0 revenue, lowers reliability) until capacity expands.`
        : 'Never spend an action just because one remains—strong liquidity wins contested mid-game tenders.',
  };
}

export function getTacticalThinkThrough(state: GameState): ThinkThroughAnalysis | null {
  const op = state.tactical;
  if (!op) return null;
  const unusedReserve = Math.max(0, op.reserveCommitted - op.reserveSpent);
  const unknownCount = op.units.filter((u) => u.side === 'enemy' && !u.observedByPlayer && u.cohesion > 0).length;

  return {
    headline: `${op.businessName} (Exchange ${op.exchange}/${op.maxExchanges}): Sunk Costs & Delegation`,
    principle: 'Sunk Costs · Verified Intelligence · Role Fit',
    factsAndFigures: [
      `Entry charter ($${op.entryCostPaid}) is a sunk cost; unused tactical reserve ($${unusedReserve}) refunds automatically on resolution.`,
      `Workers rescued: ${op.workersEscorted}/${op.workersTotal} · Front Gate (B2): ${op.gateChained ? 'Chained' : 'Open'} · Unverified contacts (?): ${unknownCount}.`,
      'Scouts slip the North Service Alley unseen and unmask ? contacts; only Specialists unchain B2 and escort staff.',
    ],
    alternatives: [
      {
        label: 'Scout Alley & Recon First',
        tradeOff: 'Slips Scouts/Specialists toward North Office without triggering main-gate ambushes; avoids bruising fragile units.',
      },
      {
        label: 'Guard Screen + Specialist Unchain (B2)',
        tradeOff: 'Unlocks the main Loading Bay door for heavy Guards while keeping Specialists shielded.',
      },
      {
        label: 'Open Parley with Dante Reyes (0 Exchanges)',
        tradeOff: `Weigh his $${op.danteParley.theirOfferCash} ask against a lower counteroffer or withdraw cleanly.`,
      },
    ],
    watchOut:
      'Resolving the wharfage blockade frees workers and lifts the -$120/rd terminal penalty, while separate export contracts still require dedicated capacity.',
  };
}

export function getFollowUpThinkThrough(
  state: GameState,
  followUpId: string
): ThinkThroughAnalysis | null {
  const fu = state.adviserFollowUps.find((f) => f.id === followUpId);
  if (!fu) return null;

  const ownedCount = getBusinessIds(state).filter(
    (id) => getOperatorClan(state.businesses[id], state) === state.playerClan
  ).length;
  const roundsLeft = state.maxRounds - state.round + 1;

  if (fu.id === 'elena_charter_audit') {
    const charterTotalSavings = ownedCount * 35 * roundsLeft;
    return {
      headline: 'Charter vs. Credit Advance: Long-Term Margin vs. Short-Term Cash',
      principle: 'Cash vs. Profit · Opportunity Cost',
      factsAndFigures: [
        `You currently operate ${ownedCount} business(es) with ${roundsLeft} rounds remaining.`,
        `Fixed Guild Charter ($180 now) saves $${ownedCount * 35}/rd (~$${charterTotalSavings} across remaining rounds, plus future buys).`,
        `Municipal Credit Advance gives +$220 cash now, creating a -$280 settlement deduction at Round ${state.maxRounds} ($60 financing cost).`,
      ],
      alternatives: [
        {
          label: 'Lock Fixed Charter ($180)',
          tradeOff: 'Lowers liquid cash now for steady compounding savings across every controlled holding.',
        },
        {
          label: 'Draw Credit Advance (+$220)',
          tradeOff: 'Worthwhile only when $220 extra liquidity unlocks an immediate high-return acquisition.',
        },
      ],
      watchOut: `Taking credit without an immediate high-return target lowers Round ${state.maxRounds} net worth by $60.`,
    };
  }

  if (fu.id === 'marcus_patrol_retainer') {
    return {
      headline: 'Watch Structure: Capacity Buffer vs. Lean Overhead',
      principle: 'Capacity & Bottlenecks · Risk Trade-offs',
      factsAndFigures: [
        `Armed Watch ($200) adds +1 Reserve Team (to ${state.playerTeamsMax + 1}) and 1 Dispute Shield.`,
        `Trimming Watch adds +$100 cash now and cuts -$20/rd overhead per controlled business (+$${ownedCount * 20 * roundsLeft + 100} total over ${roundsLeft} rds).`,
      ],
      alternatives: [
        {
          label: 'Fund Armed Watch ($200)',
          tradeOff: 'Protects against rival-funded street disputes and keeps extra squads on hand.',
        },
        {
          label: 'Trim Surplus Watch (+$100)',
          tradeOff: 'Maximizes lean cash flow if your liquid reserve or diplomatic truces keep disputes away.',
        },
      ],
      watchOut: `Check diplomatic truces and Police Attention before spending on reactive defense.`,
    };
  }

  return {
    headline: 'Customs Dossier: Offensive Leverage vs. Audit Protection',
    principle: 'Credible Alternatives · Evidence & Leverage',
    factsAndFigures: [
      `Serving the Customs Writ grants a $220 acquisition voucher and fines ${state.rivalFamilyName} $150 immediately.`,
      `Holding Audit Immunity clears active disruptions for $0 and shields Round ${state.maxRounds} obligation penalties.`,
    ],
    alternatives: [
      {
        label: 'Serve Customs Writ',
        tradeOff: 'Best when an independent deed remains affordable and your own portfolio is clean.',
      },
      {
        label: 'Hold for Audit Immunity',
        tradeOff: `Best if you carry an active disruption or Round ${state.maxRounds} credit advance penalty.`,
      },
    ],
    watchOut: 'A $220 purchase voucher yields $0 value if no independent properties remain to buy.',
  };
}

export function getAdviserDisagreements(state: GameState): AdviserStance[] {
  const b = state.businesses[state.selectedBusinessId] ?? Object.values(state.businesses)[0];
  const asking = getEffectivePurchasePrice(b, state, 'player');
  const slipwayActive = state.slipwayConflictStatus === 'active';
  const invCost = state.playerInvestigateCost || 90;
  const opClan = getOperatorClan(b, state);

  if (slipwayActive) {
    return [
      {
        adviserId: 'elena',
        name: 'Clara Ashford',
        priority: 'Obligations & Cash Preservation',
        stance: 'Settle the wharfage blockade peacefully at Headquarters before committing armed squads.',
        verifiedFact: 'Peaceful settlement costs $250 full (or $140 + $45/rd × 4) and unlocks a $120 purchase discount.',
        interpretation: 'Avoiding tactical contact keeps every squad rested and eliminates injury risk.',
        unknown: `Whether ${state.rivalFamilyName} will bid on inland holdings while your actions go to the pier.`,
      },
      {
        adviserId: 'marcus',
        name: 'Commander Marcus',
        priority: 'Personnel Rescue & Quay Deterrence',
        stance: 'Authorize squad deployment ($180) to rescue the 6 trapped crew and clear the terminal.',
        verifiedFact: `We have ${state.playerTeamsAvailable} operational team(s) ready. Full rescue yields +$120 cargo bounty and $150 rebate.`,
        interpretation: 'Paying stevedore extortion invites future blockades; disciplined flankers can slip the north alley safely.',
        unknown: 'Number of opposing lookouts waiting near the South Cargo apron until reconnoitred.',
      },
      {
        adviserId: 'silas',
        name: 'Silas Thorne',
        priority: 'Verified Evidence Before Commitment',
        stance: `Audit the port toll permit ($${invCost}) before either paying full toll or storming the gate.`,
        verifiedFact: `Investigating costs $${invCost} and 1 action, and surfaces crates/permit proof upfront.`,
        interpretation: 'Expired port permits cut settlement costs and reveal interior flankers before squads step off.',
        unknown: 'Whether Dante Reyes’s toll bond carries any municipal signature at all.',
      },
    ];
  }

  return [
    {
      adviserId: 'elena',
      name: 'Clara Ashford',
      priority: 'Liquidity & Compounding Margins',
      stance:
        opClan === 'independent'
          ? `Keep at least $300 cash reserve after any bid on ${b.shortName} ($${asking} ask), or take a 25%–50% equity stake.`
          : 'Prioritize high-margin upgrades, supply-chain contracts, and district completions over thin reserves.',
      verifiedFact: `Treasury: $${state.playerCash.toLocaleString()} · Projected Net: ${getSideProjectedNetPerRound(state, 'player') >= 0 ? '+' : '-'}$${Math.abs(getSideProjectedNetPerRound(state, 'player'))}/rd.`,
      interpretation: 'Counterproposals and Joint Ventures preserve liquid cash early while keeping multi-round flexibility.',
      unknown: 'Which independent titles rival families will bid for at round settlement.',
    },
    {
      adviserId: 'marcus',
      name: 'Commander Marcus',
      priority: 'Squad Readiness & Police Attention',
      stance: `Keep Police Attention (${state.politics?.policeAttention ?? 12}/100) below 50 and monitor staff fatigue/loyalty.`,
      verifiedFact: `Teams ready: ${state.playerTeamsAvailable}/${state.playerTeamsMax} · Watch Shield charges: ${state.playerWatchShieldCharges}.`,
      interpretation: 'Every round an owned business sits under a disruption or compliance surcharge bleeds pure net margin.',
      unknown: 'When competing houses will contest unshielded districts without a truce.',
    },
    {
      adviserId: 'silas',
      name: 'Silas Thorne',
      priority: 'Distinguishing Facts From Assumptions',
      stance:
        b.disruption && !b.disruption.investigated
          ? `Verify ${b.shortName}’s "${b.disruption.title}" ($${invCost}) before paying uninvestigated fees.`
          : 'Judge holdings by net income after operating costs and compliance exposure rather than gross headlines.',
      verifiedFact: `${getBusinessIds(state).filter((id) => state.businesses[id].disruption && !state.businesses[id].disruption!.investigated && getOperatorClan(state.businesses[id], state) !== state.playerClan).length} uninvestigated disruption(s) on open/other sites.`,
      interpretation: 'Uninvestigated claims carry inflated repair costs and blind political risk.',
      unknown: 'Private municipal arrears not yet disclosed in public ledgers.',
    },
  ];
}

export function selectEndgameReviewDecisions(state: GameState): DecisionRecord[] {
  if (state.decisionHistory.length > 0) {
    const prioritized = [...state.decisionHistory].sort((a, b) => {
      const score = (d: DecisionRecord) =>
        (d.recordedExpectation ? 10 : 0) +
        (d.category === 'encounter' || d.category === 'adviser' || d.category === 'contract' ? 5 : 0) +
        (d.category === 'purchase' || d.category === 'dispute' || d.category === 'diplomacy' ? 3 : 0);
      return score(b) - score(a);
    });
    return prioritized.slice(0, 3);
  }

  return [
    {
      id: 'fallback_inaction',
      round: 1,
      category: 'purchase',
      title: 'Conservative Cash Holding',
      instruction: 'Held starting treasury without acquiring new holdings.',
      whatHappened: `${state.rivalFamilyName} acquired uncontested properties and compounded district income.`,
      why: 'Holding idle cash avoids upfront risk but surrenders compounding net income and resale appreciation.',
      whatChanged: 'Lower net-worth growth compared to expanding houses.',
      evidenceBasis: 'partial',
      judgmentNote:
        `Preserving liquidity is prudent under acute uncertainty, but across ${state.maxRounds} rounds idle cash trails productive assets.`,
    },
  ];
}

export interface TransferCaseAlternative {
  id: string;
  label: string;
  analysis: string;
  principlesApplied: string;
}

export interface TransferCaseScenario {
  title: string;
  context: string;
  disclosedFacts: string[];
  question: string;
  alternatives: TransferCaseAlternative[];
}

export const ENDGAME_TRANSFER_CASE: TransferCaseScenario = {
  title: 'Optional Case: Coastal Cold-Chain Export Tender',
  context:
    'A regional port logistics firm is offered a rushed 6-week refrigerated export contract worth $48,000 gross. Taking it requires committing $18,000 upfront for an extra reefer barge slot (non-refundable) and dedicating its only senior customs dispatcher.',
  disclosedFacts: [
    'Cash on hand is $22,000; regular payroll and berth leases are $14,000/month.',
    'Hydroponic harvest readiness from supplier farms is unverified after heavy coastal rain.',
    'Steady domestic wholesale clients yield $16,000/month net and depend on the senior dispatcher next week.',
  ],
  question: 'How would you apply the match’s principles before committing?',
  alternatives: [
    {
      id: 'rush_full',
      label: 'Sign immediately and pay the $18,000 non-refundable barge charter upfront',
      analysis:
        'Leaves only $4,000 cash buffer against $14,000 fixed leases while harvest readiness is unverified. If rain delays loading, the $18,000 becomes a sunk cost and regular clients suffer a bottleneck.',
      principlesApplied: 'Cash vs. Profit · Unverified Assumptions · Bottlenecks',
    },
    {
      id: 'verify_counter',
      label: 'Verify farm harvest readiness first and counter with a 50% milestone deposit or flexible service lease',
      analysis:
        'Separates verified supply facts from revenue optimism before locking non-refundable cash. Flexible leases limit sunk downside while keeping margins viable.',
      principlesApplied: 'Evidence vs. Interpretation · Negotiation & Commercial Leases',
    },
    {
      id: 'decline_protect',
      label: 'Decline the rush order unless backup dispatcher capacity is secured',
      analysis:
        'Recognizes opportunity cost: overloading your single bottleneck (senior dispatcher) jeopardizes reliable $16,000/month recurring business. Walking away preserves capacity.',
      principlesApplied: 'Opportunity Cost · Delegation & Capacity · Credible Walk-Away',
    },
  ],
};

export interface ManagerQuestion {
  id: string;
  question: string;
  answer: string;
  actionableTip: string;
}

export interface ManagerBriefing {
  businessId: BusinessId;
  businessName: string;
  managerName: string;
  managerRole: string;
  portraitKey: GameState['businesses'][string]['proprietorPortrait'];
  sectorLabel: string;
  mood: 'confident' | 'pressured' | 'bottlenecked' | 'warning';
  moodLabel: string;
  openingDiagnosis: string;
  whyThisMatters: string;
  questions: ManagerQuestion[];
}

export function getManagerBriefing(state: GameState, businessId: BusinessId): ManagerBriefing {
  const b = state.businesses[businessId] ?? Object.values(state.businesses)[0];
  const acc = getBusinessAccounting(b, state);
  const comp = getCompetitorComparison(state, b.id);
  const nextUp = getProjectedNextUpgradeNetDelta(b, state);
  const sectorLabel = SECTOR_META[b.sector].label;
  const relPct = Math.round(acc.reliability * 100);

  const mood: ManagerBriefing['mood'] = b.disruption
    ? 'warning'
    : acc.unfulfilledOrders > 0
      ? 'bottlenecked'
      : acc.netIncome < 110 || comp.directCompetitors.some((c) => c.ordersWon > acc.ordersWon)
        ? 'pressured'
        : 'confident';

  const moodLabel =
    mood === 'warning'
      ? 'Disrupted Operations'
      : mood === 'bottlenecked'
        ? 'Capacity Bottleneck'
        : mood === 'pressured'
          ? 'Tight Competition'
          : 'Healthy Margin';

  const openingDiagnosis = b.disruption
    ? `“Boss, ${b.disruption.title} is cutting -$${b.disruption.incomePenalty}/rd from our receipts. We still delivered ${acc.ordersFulfilled} of ${acc.ordersWon} orders, netting ${acc.netIncome >= 0 ? '+' : '-'}$${Math.abs(acc.netIncome)}/rd.”`
    : acc.unfulfilledOrders > 0
      ? `“Good news and bad news: customers want ${acc.ordersWon} orders out of the ${comp.marketDemand}-order ${sectorLabel} pool, but we only have capacity for ${acc.capacityOrders}. We are turning away ${acc.unfulfilledOrders} order(s) every round, which earns $0 and hurts reliability (${relPct}%).”`
      : `“We captured ${acc.ordersWon} of ${comp.marketDemand} orders in ${sectorLabel} at $${acc.unitPrice}/order ($${acc.fulfilledSalesRevenue} sales), leaving ${acc.capacityOrders - acc.ordersFulfilled} order headroom and +$${acc.netIncome}/rd net.”`;

  const whyThisMatters =
    acc.unfulfilledOrders > 0
      ? 'Unfulfilled orders erode future customer trust (reliability) without bringing in revenue. Raising prices to Premium (+15%), switching to a +1 Cap posture, or upgrading adds real profit immediately.'
      : acc.ordersWon < acc.capacityOrders - 1
        ? `You have ${acc.capacityOrders - acc.ordersWon} unused capacity slot(s). Lowering price to Value (-15%) or running Outreach ($35/rd) steals orders from sector rivals if the extra volume beats the cost.`
        : 'Demand and capacity are tightly balanced. Watch competitor price cuts and preserve reliability above 95% before committing new capital.';

  const compList =
    comp.directCompetitors.length > 0
      ? comp.directCompetitors
          .map(
            (c) =>
              `${c.shortName} (${c.familyName}): ${c.ordersWon} orders at $${c.unitPrice}/ord (${c.priceMode}${c.outreachActive ? ', Outreach ON' : ''}, ${Math.round(c.reliability * 100)}% rel.)`
          )
          .join('; ')
      : 'Only regional independent carriers share this pool right now.';

  const valPreview = previewCommercialChange(state, b.id, { priceMode: 'value' });
  const premPreview = previewCommercialChange(state, b.id, { priceMode: 'premium' });
  const outPreview = previewCommercialChange(state, b.id, { outreachActive: !acc.outreachActive });

  const candidates: { label: string; delta: number; note: string }[] = [
    {
      label: 'Value Pricing (-15% price)',
      delta: acc.priceMode === 'value' ? 0 : valPreview.netDelta,
      note: valPreview.warning ?? `Captures ${valPreview.ordersFulfilled}/${valPreview.capacityOrders} orders.`,
    },
    {
      label: 'Premium Pricing (+15% price)',
      delta: acc.priceMode === 'premium' ? 0 : premPreview.netDelta,
      note: premPreview.warning ?? `Lifts unit rate while fulfilling ${premPreview.ordersFulfilled} orders.`,
    },
    {
      label: acc.outreachActive ? 'Pause Outreach (+$35/rd saved)' : 'Activate Outreach (-$35/rd)',
      delta: outPreview.netDelta,
      note: outPreview.warning ?? `Adjusts won orders to ${outPreview.ordersWon}.`,
    },
  ];
  const bestCommercial = [...candidates].sort((a, b2) => b2.delta - a.delta)[0];

  let nextMoveAnswer = '';
  let nextMoveTip = '';
  if (b.disruption) {
    const repCost = getEffectiveRepairCost(b, state);
    nextMoveAnswer = `Clearing "${b.disruption.title}" saves +$${b.disruption.incomePenalty}/rd immediately. Direct repair costs $${repCost}${!b.disruption.investigated ? `, or Silas can investigate first ($${state.playerInvestigateCost}) to cut fees to $${b.disruption.investigatedRepairCost}` : ''}.`;
    nextMoveTip = 'Stop recurring disruption bleed before buying new expansions.';
  } else if (bestCommercial && bestCommercial.delta > 8) {
    nextMoveAnswer = `For $0 and 0 actions right now, switching to ${bestCommercial.label} is projected to shift net income by +$${bestCommercial.delta}/rd. ${bestCommercial.note}`;
    nextMoveTip = nextUp
      ? `If you want to invest 1 action and $${nextUp.cost}, ${nextUp.name} adds +$${nextUp.netDelta}/rd (${nextUp.marketNote})`
      : 'Test commercial sliders in real time—changes cost 0 actions.';
  } else if (nextUp) {
    nextMoveAnswer = `Commercial tweaks yield modest shifts right now, whereas building ${nextUp.name} ($${nextUp.cost}, 1 action) projects +$${nextUp.netDelta}/rd net and +$${nextUp.resaleDelta} Round ${state.maxRounds} resale. ${nextUp.marketNote}`;
    nextMoveTip = `Payback takes ~${Math.ceil(nextUp.cost / Math.max(1, nextUp.netDelta))} rounds before counting final resale value.`;
  } else {
    nextMoveAnswer = `This holding is already at Upgrade Lv 2/2 and well-tuned at +$${acc.netIncome}/rd. Focus capital on acquiring another ${sectorLabel} rival or defending reliability above 95%.`;
    nextMoveTip = 'Keep Quality-First service handy if reliability ever dips below 95%.';
  }

  return {
    businessId: b.id,
    businessName: b.name,
    managerName: b.proprietorName,
    managerRole: b.proprietorRole,
    portraitKey: b.proprietorPortrait,
    sectorLabel,
    mood,
    moodLabel,
    openingDiagnosis,
    whyThisMatters,
    questions: [
      {
        id: 'q_pnl',
        question: 'Why are our sales and profit at this level right now?',
        answer: `Our ${sectorLabel} sector has ${comp.marketDemand} total customer orders this round. We won ${acc.ordersWon} and fulfilled ${acc.ordersFulfilled} (capacity limit: ${acc.capacityOrders}) at $${acc.unitPrice}/order = $${acc.fulfilledSalesRevenue} sales${acc.recruitBonus > 0 ? ` + $${acc.recruitBonus} specialist bonus` : ''}. After $${acc.operatingCost} operating costs${acc.disruptionPenalty > 0 ? ` and -$${acc.disruptionPenalty} disruption loss` : ''}, net profit is ${acc.netIncome >= 0 ? '+' : '-'}$${Math.abs(acc.netIncome)}/rd.`,
        actionableTip:
          acc.unfulfilledOrders > 0
            ? `Warning: ${acc.unfulfilledOrders} excess order(s) are going unfulfilled—raise capacity or switch to Premium pricing so you don't turn customers away.`
            : `Reliability stands at ${relPct}%; keeping unfulfilled orders at 0 protects customer loyalty.`,
      },
      {
        id: 'q_rivals',
        question: 'How do our competitors compare in this market?',
        answer: `${compList} Remember: businesses in other sectors (like ${comp.complementaryPartners.map((p) => p.shortName).slice(0, 2).join(' or ') || 'adjacent trades'}) do not steal customers from our ${comp.marketDemand}-order ${sectorLabel} pool.`,
        actionableTip:
          comp.directCompetitors.some((c) => c.priceMode === 'value' || c.outreachActive)
            ? 'Rivals are discounting or running outreach. Match only if you have spare capacity to fulfill the extra orders.'
            : 'Rivals are pricing normally—Premium (+15%) or Quality-First can build margin without starting a price war.',
      },
      {
        id: 'q_next',
        question: 'What is our smartest next move here?',
        answer: nextMoveAnswer,
        actionableTip: nextMoveTip,
      },
    ],
  };
}
