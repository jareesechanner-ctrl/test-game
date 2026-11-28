import { getBusinessIds, getDistrictIds } from './data';
import {
  getBusinessAccounting,
  getDefaultCommercialState,
  getDistrictControlClan,
  getEffectivePurchasePrice,
  getEffectiveRepairCost,
  getOperatorClan,
  getOwnershipShare,
  getProjectedNextUpgradeNetDelta,
  getSectorCapacitySummary,
  getSectorMarketBreakdown,
} from './economy';
import { CLAN_SPECS } from './scenarios';
import { ClanId, FamilyActorState, GameState, RivalMoveRecord } from './types';

export interface RivalTurnResult {
  nextState: GameState;
  moves: RivalMoveRecord[];
}

interface ScoredCandidate {
  id: string;
  utility: number;
  execute: () => RivalMoveRecord | null;
}

function getStandingBetween(state: GameState, clanA: ClanId, clanB: ClanId): number {
  if (clanB === state.playerClan) return state.diplomacy?.[clanA]?.standing ?? 0;
  if (clanA === state.playerClan) return state.diplomacy?.[clanB]?.standing ?? 0;
  return 0;
}

function evaluateAiCommercialResponses(next: GameState, clanId: ClanId): RivalMoveRecord[] {
  const actor = next.families[clanId];
  if (!actor) return [];
  const moves: RivalMoveRecord[] = [];
  const bizIds = getBusinessIds(next);

  for (const id of bizIds) {
    const b = next.businesses[id];
    if (getOperatorClan(b, next) !== clanId) continue;

    const comm = getDefaultCommercialState(b);
    b.commercial = { ...comm };

    const market = getSectorMarketBreakdown(next, b.sector);
    const selfPart = market.participants.find((p) => p.businessId === b.id);
    if (!selfPart) continue;

    const competitors = market.participants.filter((p) => p.businessId !== b.id);
    const aggressiveCompetitor = competitors.find(
      (c) => c.priceMode === 'value' || c.outreachActive
    );

    const acc = getBusinessAccounting(b, next);

    // 1. If disrupted & cash is too tight for immediate repair, adapt commercial posture to preserve cash
    if (b.disruption && actor.cash < getEffectiveRepairCost(b, next) + 120 && comm.priceMode === 'value') {
      b.commercial.priceMode = 'standard';
      b.commercial.outreachActive = false;
      moves.push({
        round: next.round,
        clanId,
        familyName: actor.familyName,
        actionSummary: `Adapted pricing at ${b.shortName} (Standard · Outreach off)`,
        cost: 0,
        boardEffect: `${actor.familyName} absorbed temporary disruption at ${b.shortName} and conserved cash instead of rushing repairs.`,
        targetBusinessId: b.id,
        responseAvailable: 'Their margin stayed defensive; competitive pricing or outreach can win extra share.',
      });
      break;
    }

    // 2. Competitive pressure response: rival cut price or advertised -> match with outreach or value pricing
    if (
      aggressiveCompetitor &&
      selfPart.ordersWon < 10 &&
      selfPart.capacityOrders >= selfPart.ordersWon + 2
    ) {
      if (!comm.outreachActive && actor.cash >= 220 && acc.netIncome >= 120) {
        b.commercial.outreachActive = true;
        moves.push({
          round: next.round,
          clanId,
          familyName: actor.familyName,
          actionSummary: `Activated outreach at ${b.shortName}`,
          cost: 35,
          boardEffect: `${actor.familyName} countered ${aggressiveCompetitor.shortName}'s push, defending ${b.sector.replace('_', ' ')} market share ($35/rd ops).`,
          targetBusinessId: b.id,
          responseAvailable: 'Shared sector demand splits across active campaigns—check your pricing vs. margin.',
        });
        break;
      }
      if (comm.priceMode === 'standard' && b.upgradeLevel >= 1 && acc.netIncome >= 180) {
        b.commercial.priceMode = 'value';
        moves.push({
          round: next.round,
          clanId,
          familyName: actor.familyName,
          actionSummary: `Matched Value pricing at ${b.shortName}`,
          cost: 0,
          boardEffect: `${actor.familyName} discounted unit rates (-15%) at ${b.shortName} to reclaim ${b.sector.replace('_', ' ')} orders.`,
          targetBusinessId: b.id,
          responseAvailable: 'Price cuts pressure both firms’ unit margins; differentiate via capacity or quality focus.',
        });
        break;
      }
    }

    // 3. De-escalate expensive outreach if already hitting capacity ceiling or low cash
    if (comm.outreachActive && (selfPart.unfulfilledOrders >= 2 || actor.cash < 140)) {
      b.commercial.outreachActive = false;
      moves.push({
        round: next.round,
        clanId,
        familyName: actor.familyName,
        actionSummary: `Paused outreach at ${b.shortName}`,
        cost: 0,
        boardEffect: `${actor.familyName} trimmed $35/rd outreach at ${b.shortName} where capacity was already saturated.`,
        targetBusinessId: b.id,
        responseAvailable: 'Open demand is uncontested on outreach this round.',
      });
      break;
    }

    // 4. Switch to quality_first if reliability slipped below 0.92 and treasury can afford +$20/rd
    if (comm.reliability < 0.92 && comm.serviceFocus === 'standard' && actor.cash >= 300) {
      b.commercial.serviceFocus = 'quality_first';
      moves.push({
        round: next.round,
        clanId,
        familyName: actor.familyName,
        actionSummary: `Raised service standards at ${b.shortName}`,
        cost: 20,
        boardEffect: `${actor.familyName} shifted ${b.shortName} to Quality-First service to rebuild customer reliability ($20/rd).`,
        targetBusinessId: b.id,
        responseAvailable: 'Their reliability will recover over upcoming rounds.',
      });
      break;
    }
  }

  return moves;
}

function buildScoredCandidates(
  next: GameState,
  clanId: ClanId,
  actionSlot: number
): ScoredCandidate[] {
  const actor = next.families[clanId];
  const familyName = actor.familyName;
  const bizIds = getBusinessIds(next);
  const distIds = getDistrictIds(next);
  const roundsLeft = Math.max(1, next.maxRounds - next.round + 1);
  const candidates: ScoredCandidate[] = [];

  const myOwned = bizIds
    .map((id) => next.businesses[id])
    .filter((b) => getOperatorClan(b, next) === clanId);

  // 1. Emergency liquidity sale if insolvent or strapped
  if ((actor.cash < 0 || (actionSlot === 0 && actor.cash < 75)) && myOwned.length >= 2) {
    const weakest = [...myOwned].sort(
      (a, b) => getBusinessAccounting(a, next).netIncome - getBusinessAccounting(b, next).netIncome
    )[0];
    if (weakest) {
      const resale = getBusinessAccounting(weakest, next).resaleTotal;
      candidates.push({
        id: `sell_${weakest.id}`,
        utility: actor.cash < 0 ? 1200 : 820,
        execute: () => {
          actor.cash += resale;
          weakest.owner = 'independent';
          weakest.ownerClan = 'independent';
          weakest.operatorClan = 'independent';
          weakest.ownershipStakes = {};
          weakest.proprietorReaction = `${weakest.proprietorName} bought back independent title after ${familyName} raised liquidity.`;
          return {
            round: next.round,
            clanId,
            familyName,
            actionSummary: `Divested ${weakest.shortName} (+$${resale})`,
            cost: 0,
            boardEffect: `${familyName} sold ${weakest.name} to independent control for $${resale} to restore reserves.`,
            targetBusinessId: weakest.id,
            responseAvailable: `${weakest.shortName} is now open on the independent market.`,
          };
        },
      });
    }
  }

  // 2. Defender choices on disrupted owned businesses (Repair vs. Investigate vs. Adapt)
  for (const b of myOwned) {
    if (!b.disruption) continue;
    const repairCost = getEffectiveRepairCost(b, next);
    const invCost = 95;
    const penalty = b.disruption.incomePenalty;
    const remDuration = b.disruption.expiresAtRound
      ? Math.max(1, b.disruption.expiresAtRound - next.round + 1)
      : Math.min(4, roundsLeft);
    const expectedSavedIncome = penalty * remDuration;
    const liquidityAfterRepair = actor.cash - repairCost;

    // Repair option: only high priority if cash remains healthy or penalty is severe
    if (actor.cash >= repairCost) {
      const cashPenalty = liquidityAfterRepair < 120 ? 180 : 0;
      const personalityBias = actor.personality === 'mercantile' || actor.personality === 'civic' ? 35 : 0;
      const utility = Math.round(expectedSavedIncome * 1.15 - repairCost * 0.55 - cashPenalty + personalityBias);
      candidates.push({
        id: `repair_${b.id}`,
        utility,
        execute: () => {
          actor.cash -= repairCost;
          const title = b.disruption!.title;
          const wasPlayerFunded = b.disruption!.fundedByClan === next.playerClan;
          b.disruption = null;
          b.condition = 'intact';
          b.proprietorReaction = `${b.proprietorName} resumed full operations after ${familyName} repaired "${title}".`;
          return {
            round: next.round,
            clanId,
            familyName,
            actionSummary: `Repaired ${b.shortName} (-$${repairCost})`,
            cost: repairCost,
            boardEffect: wasPlayerFunded
              ? `${familyName} spent $${repairCost} and 1 action to clear your disruption immediately; sales at ${b.shortName} were preserved (+$${penalty}/rd).`
              : `${familyName} cleared "${title}" and restored ${b.name} to Intact condition.`,
            targetBusinessId: b.id,
            responseAvailable: wasPlayerFunded
              ? `${b.shortName} holds a cooldown until Round ${(b.contestCooldownUntilRound ?? next.round) + 1}; compete via pricing or capacity.`
              : 'Competitor holding returned to full output.',
          };
        },
      });
    }

    // Investigate & reduce settlement cost option if not yet investigated and cash tight
    if (!b.disruption.investigated && actor.cash >= invCost) {
      const savings = Math.max(0, repairCost - b.disruption.investigatedRepairCost);
      const utility =
        savings >= 65 && (actor.cash < repairCost + 140 || actor.personality === 'broker')
          ? Math.round(savings * 1.9 + 70)
          : 40;
      candidates.push({
        id: `investigate_${b.id}`,
        utility,
        execute: () => {
          actor.cash -= invCost;
          b.disruption!.investigated = true;
          b.disruption!.defenderResponseLog = `${familyName} audited permits ($${invCost}), cutting future repair cost to $${b.disruption!.investigatedRepairCost}.`;
          return {
            round: next.round,
            clanId,
            familyName,
            actionSummary: `Audited dispute at ${b.shortName}`,
            cost: invCost,
            boardEffect: `${familyName} documented permit records at ${b.shortName}, slashing remaining repair cost to $${b.disruption!.investigatedRepairCost} (disruption still active this round).`,
            targetBusinessId: b.id,
            responseAvailable: 'Disruption impact still applies this round before they finish repairs.',
          };
        },
      });
    }
  }

  // 3. Shared District Improvement
  for (const dId of distIds) {
    const d = next.districts[dId];
    if (
      d.improvementOwner === 'none' &&
      getDistrictControlClan(next, dId) === clanId &&
      actor.cash >= d.sharedImprovementCost
    ) {
      const annualGain = (d.sharedImprovementGrossPerBusiness + d.sharedImprovementCostReductionPerBusiness) * 2;
      const totalEv = annualGain * Math.min(6, roundsLeft) + d.sharedImprovementResale - d.sharedImprovementCost;
      const utility = Math.round(totalEv * 0.45 + 160);
      candidates.push({
        id: `district_${dId}`,
        utility,
        execute: () => {
          actor.cash -= d.sharedImprovementCost;
          d.improvementOwner = clanId === next.playerClan ? 'player' : 'rival';
          d.improvementOwnerClan = clanId;
          return {
            round: next.round,
            clanId,
            familyName,
            actionSummary: `Built ${d.sharedImprovementName}`,
            cost: d.sharedImprovementCost,
            boardEffect: `${familyName} completed ${d.name} infrastructure (+$${annualGain}/rd paired margin).`,
            responseAvailable: 'Rival now enjoys stronger margins across both district businesses.',
          };
        },
      });
    }
  }

  // 4. Connected Perishable Export Contract (Rd 4+)
  if (
    next.connectedContract &&
    next.connectedContract.status === 'offered' &&
    next.round >= 4 &&
    next.round <= next.connectedContract.deadlineRound
  ) {
    const shipCap = getSectorCapacitySummary(next, clanId, 'shipping');
    const storeCap = getSectorCapacitySummary(next, clanId, 'storage');
    const shipNeed = shipCap.totalUnits >= next.connectedContract.requiredShippingUnits ? 0 : next.connectedContract.spotShippingCost;
    const storeNeed = storeCap.totalUnits >= next.connectedContract.requiredStorageUnits ? 0 : next.connectedContract.spotStorageCost;
    const totalBookCost = shipNeed + storeNeed;
    if (actor.cash >= totalBookCost + 320) {
      const netEv = next.connectedContract.grossReward - totalBookCost;
      const personalityBonus = actor.personality === 'mercantile' || actor.personality === 'broker' ? 110 : 40;
      candidates.push({
        id: 'connected_contract',
        utility: Math.round(netEv * 0.48 + personalityBonus),
        execute: () => {
          actor.cash -= totalBookCost;
          const cc = next.connectedContract!;
          cc.status = 'taken_by_rival';
          cc.awardedClan = clanId;
          cc.shippingSource = shipNeed === 0 ? 'owned' : 'spot_charter';
          cc.storageSource = storeNeed === 0 ? 'owned' : 'spot_lease';
          cc.shippingBusinessId = shipCap.bestOwnedBusinessId;
          cc.storageBusinessId = storeCap.bestOwnedBusinessId;
          return {
            round: next.round,
            clanId,
            familyName,
            actionSummary: `Won ${cc.title}`,
            cost: totalBookCost,
            boardEffect: `${familyName} locked shipping & cold-storage capacity to claim the $${cc.grossReward} export charter.`,
            responseAvailable: 'Focus on sector orders, municipal accords, or district expansions.',
          };
        },
      });
    }
  }

  // 5. Official Storyline Accord (Rd 4+)
  if (
    next.politics?.storyline.stage === 'offered' &&
    next.round >= 4 &&
    actor.policeAttention <= 45 &&
    myOwned.length >= 2 &&
    actor.cash >= 500
  ) {
    const utility = Math.round(next.politics.storyline.rewardCash * 0.52 + (actor.personality === 'civic' ? 120 : 50));
    candidates.push({
      id: 'official_accord',
      utility,
      execute: () => {
        next.politics.storyline.stage = 'rival_awarded';
        next.politics.storyline.committedClan = clanId;
        return {
          round: next.round,
          clanId,
          familyName,
          actionSummary: `Signed ${next.politics.storyline.title}`,
          cost: 0,
          boardEffect: `${familyName} committed to the municipal Cold-Chain Accord (due Rd ${next.politics.storyline.deadlineRound}).`,
          responseAvailable: 'Pressure their holdings or police standing if trying to contest their civic fulfillment.',
        };
      },
    });
  }

  // 6. Acquire Independent Holding
  for (const id of bizIds) {
    const b = next.businesses[id];
    if (getOperatorClan(b, next) !== 'independent') continue;
    if (b.id === 'saltwind_chandlery' && next.round <= 3 && next.slipwayConflictStatus === 'pending') {
      continue;
    }
    const price = getEffectivePurchasePrice(b, next, 'rival');
    if (actor.cash < price + 70) continue;

    const acc = getBusinessAccounting(b, next);
    const completesPair = bizIds.some(
      (otherId) =>
        otherId !== b.id &&
        next.businesses[otherId].districtId === b.districtId &&
        getOperatorClan(next.businesses[otherId], next) === clanId
    );
    const personalityBonus =
      actor.personality === 'mercantile' && (b.sector === 'shipping' || b.sector === 'storage')
        ? 75
        : actor.personality === 'civic' && (b.sector === 'retail' || b.sector === 'real_estate')
          ? 75
          : actor.personality === 'enforcer' && (b.sector === 'construction' || b.sector === 'shipping')
            ? 75
            : 30;
    const expectedIncome = acc.netIncome * Math.min(6, roundsLeft);
    const netEv = expectedIncome + b.baseResaleValue - price;
    const utility = Math.round(netEv * 0.32 + (completesPair ? 260 : 0) + personalityBonus);

    candidates.push({
      id: `buy_${b.id}`,
      utility,
      execute: () => {
        actor.cash -= price;
        b.owner = 'rival';
        b.ownerClan = clanId;
        b.operatorClan = clanId;
        b.ownershipStakes = { [clanId]: 100 };
        b.proprietorReaction = `${b.proprietorName} closed an acquisition deed with ${familyName}’s brokers.`;
        return {
          round: next.round,
          clanId,
          familyName,
          actionSummary: `Acquired ${b.shortName} (-$${price})`,
          cost: price,
          boardEffect: `${b.name} is now operated by ${familyName} (+$${acc.netIncome}/rd).`,
          targetBusinessId: b.id,
          responseAvailable: 'You can propose a buyout, 25% equity stake, or Joint Venture from its map inspector.',
        };
      },
    });
  }

  // 7. Upgrade Owned Holding
  for (const b of myOwned) {
    if (b.upgradeLevel >= 2) continue;
    const nextUp = getProjectedNextUpgradeNetDelta(b, next);
    if (!nextUp || actor.cash < nextUp.cost + 80) continue;
    const netEv = nextUp.netDelta * Math.min(7, roundsLeft) + nextUp.resaleDelta - nextUp.cost;
    const utility = Math.round(netEv * 0.36 + (actor.personality === 'civic' ? 40 : 15));
    candidates.push({
      id: `upgrade_${b.id}`,
      utility,
      execute: () => {
        actor.cash -= nextUp.cost;
        b.upgradeLevel = nextUp.nextLevel;
        return {
          round: next.round,
          clanId,
          familyName,
          actionSummary: `Upgraded ${b.shortName} to Lv ${nextUp.nextLevel}`,
          cost: nextUp.cost,
          boardEffect: `Expanded ${b.shortName} capacity & net margin (+$${nextUp.netDelta}/rd).`,
          targetBusinessId: b.id,
          responseAvailable: 'Increased capacity helps them fulfill more orders in shared sector demand.',
        };
      },
    });
  }

  // 8. Minority 25% Equity Stake in a Competing Clan's Intact Holding (when cash reserves strong)
  if (next.round >= 3 && actor.cash >= 620) {
    for (const id of bizIds) {
      const b = next.businesses[id];
      const opClan = getOperatorClan(b, next);
      if (opClan === 'independent' || opClan === clanId) continue;
      if (getOwnershipShare(b, clanId, next) >= 25) continue;
      if (getStandingBetween(next, clanId, opClan) < -15) continue;

      const acc = getBusinessAccounting(b, next);
      const stakePrice = Math.round(Math.max(600, (acc.resaleTotal + b.purchasePrice) * 0.62) * 0.27);
      if (actor.cash < stakePrice + 260) continue;
      const dividendEv = Math.round(acc.netIncome * 0.25) * Math.min(6, roundsLeft) + Math.round(acc.resaleTotal * 0.25) - stakePrice;
      const personalityBonus = actor.personality === 'broker' || actor.personality === 'mercantile' ? 70 : 15;
      candidates.push({
        id: `stake_${b.id}`,
        utility: Math.round(dividendEv * 0.28 + personalityBonus),
        execute: () => {
          actor.cash -= stakePrice;
          const stakes = { ...(b.ownershipStakes ?? {}) };
          if (Object.keys(stakes).length === 0) stakes[opClan] = 100;
          stakes[opClan] = Math.max(0, (stakes[opClan] ?? 100) - 25);
          stakes[clanId] = (stakes[clanId] ?? 0) + 25;
          b.ownershipStakes = stakes;
          if (opClan === next.playerClan) {
            next.playerCash += stakePrice;
            if (next.families[next.playerClan]) next.families[next.playerClan].cash = next.playerCash;
          } else if (next.families[opClan]) {
            next.families[opClan].cash += stakePrice;
            if (opClan === next.rivalClan) next.rivalCash = next.families[opClan].cash;
          }
          return {
            round: next.round,
            clanId,
            familyName,
            actionSummary: `Bought 25% stake in ${b.shortName}`,
            cost: stakePrice,
            boardEffect: `${familyName} acquired a 25% minority stake in ${b.shortName} from ${CLAN_SPECS[opClan].familyName} ($${stakePrice}).`,
            targetBusinessId: b.id,
            responseAvailable: opClan === next.playerClan ? 'You received cash and still operate the holding.' : 'Rivals are pooling minority equity.',
          };
        },
      });
    }
  }

  // 9. Bounded Commercial Disruption (Rival vs. Player AND Rival vs. Rival)
  const activeByThisClan = bizIds.filter(
    (id) => next.businesses[id].disruption?.fundedByClan === clanId
  ).length;
  const disputeFundCost = 220;
  const maxDisputesForClan = next.matchMode === 'four_family' ? 3 : 2;
  if (
    next.round >= 3 &&
    activeByThisClan === 0 &&
    actor.disputesFundedCount < maxDisputesForClan &&
    actor.policeAttention < 72 &&
    actor.cash >= disputeFundCost + 180
  ) {
    for (const id of bizIds) {
      const target = next.businesses[id];
      const targetClan = getOperatorClan(target, next);
      if (targetClan === 'independent' || targetClan === clanId) continue;
      if (target.disruption !== null) continue;
      if ((target.contestCooldownUntilRound ?? 0) >= next.round) continue;
      if (targetClan === next.playerClan && (next.diplomacy?.[clanId]?.truceRoundsRemaining ?? 0) > 0) {
        continue;
      }

      const acc = getBusinessAccounting(target, next);
      const personalityBonus =
        actor.personality === 'enforcer'
          ? 125
          : actor.personality === 'broker'
            ? 65
            : actor.personality === 'civic'
              ? -30
              : 35;
      const attentionPenalty = actor.policeAttention >= 50 ? 90 : 0;
      const utility = Math.round(acc.netIncome * 0.45 + personalityBonus - attentionPenalty - 60);

      candidates.push({
        id: `contest_${target.id}`,
        utility,
        execute: () => {
          const targetName = CLAN_SPECS[targetClan]?.familyName ?? 'Competitor';
          actor.cash -= disputeFundCost;
          actor.disputesFundedCount += 1;
          actor.policeAttention = Math.min(100, actor.policeAttention + 10);
          target.contestCooldownUntilRound = next.round + 3;
          if (clanId === next.rivalClan) {
            next.rivalDisputesFundedCount += 1;
          }

          if (targetClan === next.playerClan && next.playerWatchShieldCharges > 0) {
            next.playerWatchShieldCharges -= 1;
            return {
              round: next.round,
              clanId,
              familyName,
              actionSummary: `Attempted tariff disruption at ${target.shortName}`,
              cost: disputeFundCost,
              boardEffect: `Deflected by Watch Patrol Shield! ${familyName} spent $${disputeFundCost}; zero lost sales at ${target.shortName}.`,
              targetBusinessId: target.id,
              responseAvailable: `You have ${next.playerWatchShieldCharges} patrol shield charge(s) left; consider reinforcing watch or diplomacy.`,
            };
          }

          target.condition = 'strained';
          target.proprietorReaction = `${target.proprietorName} warns ${familyName}’s brokers filed tariff delays against dispatch carriers.`;
          target.disruption = {
            id: `rival_dispute_r${next.round}_${clanId}_${target.id}`,
            kind: 'rival_dispute',
            title: `${familyName} Tariff & Freight Challenge`,
            summary: `${familyName} challenged freight permits outside ${target.name} (-$95 gross/round; expires Rd ${next.round + 3}).`,
            incomePenalty: 95,
            repairCost: 210,
            investigatedRepairCost: 115,
            settleCost: 195,
            counterSettleCost: 105,
            counterTradeOffLabel:
              'Pay $105 now and carry a $35/rd escort stipend for 3 rounds ($105 obligation).',
            counterStipendPerRound: 35,
            counterStipendRounds: 3,
            investigated: false,
            investigationFinding:
              'Silas traced the agitators’ surety bond—presenting the registry cuts settlement to $115.',
            expiresAtRound: next.round + 3,
            category: 'commercial',
            fundedByRival: true,
            fundedByClan: clanId,
            supportsTeamDeployment: false,
          };

          return {
            round: next.round,
            clanId,
            familyName,
            actionSummary: `Disrupted ${target.shortName} (${targetName})`,
            cost: disputeFundCost,
            boardEffect: `${target.shortName} takes -$95/rd tariff pressure through Rd ${next.round + 2} unless resolved.`,
            targetBusinessId: target.id,
            responseAvailable:
              targetClan === next.playerClan
                ? 'Inspect holding to Investigate ($90), Repair ($210), Negotiate settlement, or sign a Truce.'
                : `Competing house (${targetName}) must respond or absorb losses.`,
          };
        },
      });
    }
  }

  return candidates.filter((c) => c.utility > 25).sort((a, b) => b.utility - a.utility);
}

function runSingleFamilyTurn(next: GameState, clanId: ClanId): RivalMoveRecord[] {
  const actor: FamilyActorState = next.families[clanId] ?? {
    clanId,
    familyName: CLAN_SPECS[clanId].familyName,
    headName: CLAN_SPECS[clanId].headName,
    personality: CLAN_SPECS[clanId].personality,
    cash: clanId === next.rivalClan ? next.rivalCash : 1950,
    opCostReduction: 0,
    disputesFundedCount: clanId === next.rivalClan ? next.rivalDisputesFundedCount : 0,
    policeAttention: 12,
    auditShield: false,
    lastMoves: [],
  };
  next.families[clanId] = actor;

  if (clanId === next.rivalClan) {
    actor.cash = next.rivalCash;
  }

  const moves: RivalMoveRecord[] = [];
  const actionAllowance = next.round === 1 ? 1 : 2;

  for (let act = 0; act < actionAllowance; act++) {
    const candidates = buildScoredCandidates(next, clanId, act);
    if (candidates.length === 0) {
      moves.push({
        round: next.round,
        clanId,
        familyName: actor.familyName,
        actionSummary: 'Held treasury reserves',
        cost: 0,
        boardEffect: `${actor.familyName} passed on low-return actions to preserve liquidity.`,
        responseAvailable: 'Liquid competitor may bid aggressively next round.',
      });
      break;
    }

    const best = candidates[0];
    const move = best.execute();
    if (move) moves.push(move);
  }

  // 0-action commercial posture & pricing competition check
  const commMoves = evaluateAiCommercialResponses(next, clanId);
  moves.push(...commMoves);

  actor.lastMoves = moves;
  if (clanId === next.rivalClan) {
    next.rivalCash = actor.cash;
  }
  return moves;
}

export function runRivalTurn(state: GameState): RivalTurnResult {
  const next = structuredClone(state) as GameState;
  const aiClans = (next.activeClanOrder?.length ? next.activeClanOrder : [next.playerClan, next.rivalClan]).filter(
    (c) => c !== next.playerClan
  );

  const allMoves: RivalMoveRecord[] = [];
  for (const clanId of aiClans) {
    const clanMoves = runSingleFamilyTurn(next, clanId);
    allMoves.push(...clanMoves);
  }

  next.rivalLastMoves = allMoves;
  return { nextState: next, moves: allMoves };
}
