import {
  BusinessId,
  EncounterOrderId,
  EncounterOrderOption,
  EncounterState,
} from './types';

export function createEncounterState(
  businessId: BusinessId,
  businessName: string,
  title: string,
  commercialStake: string,
  entryCostPaid: number
): EncounterState {
  return {
    businessId,
    businessName,
    title,
    commercialStake,
    entryCostPaid,
    exchange: 1,
    maxExchanges: 3,
    intelVerified: false,
    playerLeverage: 1,
    opposingCohesion: 3,
    exposure: 'low',
    currentReport:
      'Exchange 1 of 3 — Commander Marcus reports that opposing pickets have chained the main timber gate and stationed men inside the winch house.',
    remainingUncertainty:
      'Fog along the north drydock hides whether a second reserve crew is waiting behind the salt sheds.',
    opposingRuleNotice:
      'Stated Rule: If Cohesion is 2+ and Exposure is High, pickets counter-push. If Intel is Verified, ambushes are neutralized. If Cohesion drops to 1 or below, the opposing steward offers Compromise.',
    outcome: 'ongoing',
    outcomeSummary: '',
    history: [],
  };
}

export function getEncounterOrderOptions(encounter: EncounterState): EncounterOrderOption[] {
  const isFinalExchange = encounter.exchange === 3;
  return [
    {
      id: 'verify',
      label: 'Cautious Verification',
      achieves: encounter.intelVerified
        ? 'Confirms exit routes (+1 Leverage) and keeps Exposure low.'
        : 'Clears the north drydock uncertainty (Intel Verified) and gains +1 Leverage.',
      risks: 'Uses 1 of 3 exchanges without directly reducing opposing Cohesion.',
      disabledReason: encounter.intelVerified
        ? 'Area already verified; choose Press, Hold, or Withdraw.'
        : undefined,
    },
    {
      id: 'press',
      label: 'Press the Objective',
      achieves: encounter.intelVerified
        ? 'Cleanly seizes the winch house (+1 Leverage, -2 opposing Cohesion).'
        : 'Forces the gate (+1 Leverage, -1 opposing Cohesion).',
      risks: encounter.intelVerified
        ? 'Raises Exposure by one step; safe against hidden flankers.'
        : 'Unverified drydock raises Exposure to High and risks crew strain ($80 medical stipend / 1 round recovery).',
    },
    {
      id: 'hold',
      label: 'Hold & Parley Under Arms',
      achieves: 'Lowers Exposure by one step, holds ground, and wears down picket morale (-1 opposing Cohesion).',
      risks: isFinalExchange
        ? 'Ends final exchange in Compromise unless opposing Cohesion hits 0.'
        : 'Gives pickets time to stay dug in if they still have high Cohesion.',
    },
    {
      id: 'withdraw',
      label: 'Controlled Withdrawal',
      achieves:
        encounter.exchange === 1
          ? 'Extracts crew intact, recovers $60 unused barge charter, and returns cleanly to the board.'
          : 'Extracts crew intact without further strain and returns cleanly to the board.',
      risks: 'Leaves the commercial blockade unresolved for now (can still be negotiated on the board).',
    },
  ];
}

export interface EncounterStepResult {
  nextEncounter: EncounterState;
  teamStrained: boolean;
  cashRefundOrPenalty: number; // positive = refund, negative = medical/extra cost
}

export function resolveEncounterOrder(
  encounter: EncounterState,
  order: EncounterOrderId
): EncounterStepResult {
  if (encounter.outcome !== 'ongoing') {
    return { nextEncounter: encounter, teamStrained: false, cashRefundOrPenalty: 0 };
  }

  if (order === 'withdraw') {
    const refund = encounter.exchange === 1 ? 60 : 0;
    const summary =
      refund > 0
        ? `Commander Marcus withdrew cleanly before contact, recovering $${refund} of unused barge charter. Your crew remains intact; the dispute remains open on the board.`
        : 'Commander Marcus executed an orderly withdrawal from the pier. Your crew returns safely, though the commercial blockade remains active until settled.';
    const next: EncounterState = {
      ...encounter,
      outcome: 'withdrawn',
      outcomeSummary: summary,
      history: [
        ...encounter.history,
        {
          exchange: encounter.exchange,
          orderLabel: 'Controlled Withdrawal',
          commanderReport: 'Marcus signaled a disciplined pull-back along the quay wall.',
          opposingResponse: 'Opposing pickets held the gate and did not pursue past the customs line.',
          ruleApplied: 'Withdrawal Rule: Clean extraction preserves crew readiness and ends the encounter.',
        },
      ],
    };
    return { nextEncounter: next, teamStrained: false, cashRefundOrPenalty: refund };
  }

  let intelVerified = encounter.intelVerified;
  let leverage = encounter.playerLeverage;
  let cohesion = encounter.opposingCohesion;
  let exposure = encounter.exposure;
  let teamStrained = false;
  let cashDelta = 0;

  let orderLabel = '';
  let commanderReport = '';
  let opposingResponse = '';
  let ruleApplied = '';

  const raiseExposure = (exp: 'low' | 'moderate' | 'high'): 'low' | 'moderate' | 'high' =>
    exp === 'low' ? 'moderate' : 'high';
  const lowerExposure = (exp: 'low' | 'moderate' | 'high'): 'low' | 'moderate' | 'high' =>
    exp === 'high' ? 'moderate' : 'low';

  if (order === 'verify') {
    orderLabel = 'Cautious Verification';
    intelVerified = true;
    leverage = Math.min(4, leverage + 1);
    commanderReport =
      'Two scouts flanked the drydock catwalk and confirmed a 3-man reserve crew behind the salt sheds, exposing their blind spot.';
    opposingResponse =
      'Seeing lanterns on the catwalk, the pickets pulled back from the outer wall rather than risk being cut off.';
    ruleApplied = 'Verification Rule: Drydock uncertainty cleared; ambush risk neutralized.';
  } else if (order === 'press') {
    orderLabel = 'Press the Objective';
    if (intelVerified) {
      leverage = Math.min(4, leverage + 1);
      cohesion = Math.max(0, cohesion - 2);
      exposure = raiseExposure(exposure);
      commanderReport =
        'Using the catwalk blind spot, Marcus’s team bypassed the timber barricade and seized the winch house.';
      opposingResponse =
        'With their reserve crew cut off, opposing pickets dropped chains and fell back (-2 Cohesion).';
      ruleApplied = 'Verified Press Rule: Clean breach achieved without flanker ambush.';
    } else {
      leverage = Math.min(4, leverage + 1);
      cohesion = Math.max(0, cohesion - 1);
      exposure = 'high';
      teamStrained = true;
      cashDelta = -80;
      commanderReport =
        'Marcus pushed directly through the chained gate without scouting the drydock sheds.';
      opposingResponse =
        'Hidden reserve pickets fired warning shots from the catwalk, bruising two crewmen ($80 medical stipend) before retreating (-1 Cohesion).';
      ruleApplied = 'Unverified Press Rule: Blind assault triggered drydock ambush (+High Exposure, crew strain).';
    }
  } else if (order === 'hold') {
    orderLabel = 'Hold & Parley Under Arms';
    exposure = lowerExposure(exposure);
    cohesion = Math.max(0, cohesion - 1);
    commanderReport =
      'Marcus anchored the quay corners with steady lanterns and called out the harbor steward’s legal charter.';
    opposingResponse =
      'Denied a panic brawl, two paid stevedores drifted off the line (-1 Cohesion).';
    ruleApplied = 'Hold Rule: Steady posture lowered exposure and eroded picket morale (-1 Cohesion).';
  }

  // Evaluate outcome after this exchange
  const historyEntry = {
    exchange: encounter.exchange,
    orderLabel,
    commanderReport,
    opposingResponse,
    ruleApplied,
    why:
      order === 'verify'
        ? 'Turning unknown drydock conditions into verified facts prevents ambush penalties.'
        : order === 'press' && !encounter.intelVerified
          ? 'Pushing an unverified chokepoint triggered the drydock ambush rule (+High Exposure, crew strain).'
          : order === 'press'
            ? 'Verified drydock intel allowed Marcus to outflank pickets cleanly.'
            : 'Holding lowered exposure and let wage-pickets drift off the line.',
    whatChanged: `Leverage ${leverage}/4 · Opposing Cohesion ${cohesion}/3 · Exposure ${exposure.toUpperCase()}${cashDelta < 0 ? ` · Medical Stipend -$${Math.abs(cashDelta)}` : ''}`,
  };
  const updatedHistory = [...encounter.history, historyEntry];

  if (cohesion <= 0 || (leverage >= 3 && cohesion <= 1)) {
    return {
      nextEncounter: {
        ...encounter,
        intelVerified,
        playerLeverage: leverage,
        opposingCohesion: cohesion,
        exposure,
        outcome: 'success',
        outcomeSummary:
          'Decisive Success: Commander Marcus cleared the slipway without losing control of the quay. Cargo barges are freed and the blockade is broken.',
        history: updatedHistory,
      },
      teamStrained,
      cashRefundOrPenalty: cashDelta,
    };
  }

  if (encounter.exchange >= 3) {
    // End of Exchange 3 resolution by rule
    if (leverage >= 2 && cohesion <= 2) {
      return {
        nextEncounter: {
          ...encounter,
          intelVerified,
          playerLeverage: leverage,
          opposingCohesion: cohesion,
          exposure,
          outcome: 'compromise',
          outcomeSummary:
            'Negotiated Compromise Under Arms: Neither side holds the winch house alone. Pickets disperse in exchange for a modest $90 dock-clearance fee, lifting the blockade.',
          history: updatedHistory,
        },
        teamStrained,
        cashRefundOrPenalty: cashDelta - 90,
      };
    }
    return {
      nextEncounter: {
        ...encounter,
        intelVerified,
        playerLeverage: leverage,
        opposingCohesion: cohesion,
        exposure,
        outcome: 'withdrawn',
        outcomeSummary:
          'Stalemate Withdrawal: Three exchanges ended without breaking the gate. Marcus pulled the crew back safely; the dispute remains open to negotiate.',
        history: updatedHistory,
      },
      teamStrained,
      cashRefundOrPenalty: cashDelta,
    };
  }

  // Advance to next exchange
  const nextExchange = (encounter.exchange + 1) as 2 | 3;
  const nextReport =
    nextExchange === 2
      ? `Exchange 2 of 3 — Marcus holds ${leverage >= 2 ? 'firm ground inside the outer yard' : 'the approach lane'}. Opposing picket cohesion stands at ${cohesion}/3.`
      : `Exchange 3 of 3 (Final Exchange) — Marcus reports picket cohesion at ${cohesion}/3 and crew exposure at ${exposure.toUpperCase()}. One decisive order remains.`;
  const nextUncertainty = intelVerified
    ? 'Drydock layout is verified—all opposing positions are accounted for.'
    : 'North drydock reserve strength remains unconfirmed; pressing blindly risks an ambush.';

  return {
    nextEncounter: {
      ...encounter,
      exchange: nextExchange,
      intelVerified,
      playerLeverage: leverage,
      opposingCohesion: cohesion,
      exposure,
      currentReport: nextReport,
      remainingUncertainty: nextUncertainty,
      history: updatedHistory,
    },
    teamStrained,
    cashRefundOrPenalty: cashDelta,
  };
}
