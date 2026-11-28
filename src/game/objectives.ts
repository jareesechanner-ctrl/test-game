import { getBusinessIds, getDistrictIds } from './data';
import {
  computeEndgameComparison,
  getDistrictControlClan,
  getOperatorClan,
  getSideProjectedNetPerRound,
} from './economy';
import { CampaignDuration, FamilyObjective, GameState, MatchMode } from './types';

export function createInitialObjectives(
  rivalFamilyName = 'House Valenti',
  anchorDistrictName = 'The Old Quay',
  chandleryName = 'Saltwind Quay',
  maxRounds: CampaignDuration = 12,
  matchMode: MatchMode = 'two_family'
): FamilyObjective[] {
  const earlyDeadline = maxRounds === 20 ? 4 : 3;
  const slipwayDeadline = 4;
  const synergyDeadline = maxRounds === 20 ? 10 : 7;
  const targetTitle =
    matchMode === 'four_family'
      ? `Lead All 4 Houses in Total Net Worth at Round ${maxRounds}`
      : `Lead ${rivalFamilyName} in Total Net Worth at Round ${maxRounds}`;

  return [
    {
      id: 'early_cash_flow',
      title: 'Reach +$450/rd Projected Net Income & Operate 2+ Holdings',
      description: 'Expand beyond your starting holding so recurring profits compound early.',
      guidanceHint: `Acquire an independent business (e.g., ${chandleryName}) or upgrade your anchor holding.`,
      deadlineRound: earlyDeadline,
      status: 'active',
      completedRound: null,
    },
    {
      id: 'resolve_slipway',
      title: `Settle the ${chandleryName} Blockade Before Deadline`,
      description: 'Clear the Round 2 wharfage crisis via Peaceful Settlement or Commander Marcus’s operation.',
      guidanceHint: `Answer Nora Castell’s Round 2 audience at Headquarters before Round 4 ends.`,
      deadlineRound: slipwayDeadline,
      status: 'pending',
      completedRound: null,
    },
    {
      id: 'district_synergy',
      title: 'Complete a District & Build Its Shared Improvement',
      description: 'Operate both businesses in any district and construct its shared improvement from the Territory Map.',
      guidanceHint: `Pair both deeds in ${anchorDistrictName}, then build the district improvement on the Map.`,
      deadlineRound: synergyDeadline,
      status: 'active',
      completedRound: null,
    },
    {
      id: 'final_net_worth',
      title: targetTitle,
      description: `Hold the highest Cash + Holdings & Upgrade Resale minus Obligations after Round ${maxRounds}.`,
      guidanceHint: 'Balance liquid cash reserves with profitable sector postures, contracts, upgrades, and clean ledgers.',
      deadlineRound: maxRounds,
      status: 'active',
      completedRound: null,
    },
  ];
}

export function evaluateObjectives(state: GameState, isEndOfRound = false): FamilyObjective[] {
  const bizIds = getBusinessIds(state);
  const distIds = getDistrictIds(state);
  const playerOwnedCount = bizIds.filter(
    (id) => getOperatorClan(state.businesses[id], state) === state.playerClan
  ).length;
  const projectedNet = getSideProjectedNetPerRound(state, 'player');
  const hasBuiltDistrictImprovement = distIds.some((dId) => {
    const d = state.districts[dId];
    return d.improvementOwnerClan === state.playerClan || d.improvementOwner === 'player';
  });
  const valuation = computeEndgameComparison(state);

  return state.objectives.map((obj) => {
    if (obj.status === 'completed' || obj.status === 'missed') {
      return obj;
    }

    if (obj.id === 'early_cash_flow') {
      if (playerOwnedCount >= 2 && projectedNet >= 450) {
        return { ...obj, status: 'completed', completedRound: state.round };
      }
      if (isEndOfRound && state.round >= obj.deadlineRound) {
        return { ...obj, status: 'missed' };
      }
      return { ...obj, status: 'active' };
    }

    if (obj.id === 'resolve_slipway') {
      if (
        state.slipwayConflictStatus === 'resolved_peace' ||
        state.slipwayConflictStatus === 'resolved_force' ||
        state.slipwayConflictStatus === 'compromised'
      ) {
        return { ...obj, status: 'completed', completedRound: state.round };
      }
      if (state.slipwayConflictStatus === 'expired' || (isEndOfRound && state.round >= obj.deadlineRound)) {
        return { ...obj, status: 'missed' };
      }
      if (state.round >= 2 || state.slipwayConflictStatus === 'active' || state.slipwayConflictStatus === 'withdrawn') {
        return { ...obj, status: 'active' };
      }
      return { ...obj, status: 'pending' };
    }

    if (obj.id === 'district_synergy') {
      if (hasBuiltDistrictImprovement) {
        return { ...obj, status: 'completed', completedRound: state.round };
      }
      if (isEndOfRound && state.round >= obj.deadlineRound) {
        return { ...obj, status: 'missed' };
      }
      return { ...obj, status: 'active' };
    }

    if (obj.id === 'final_net_worth') {
      if (state.phase === 'GAME_OVER') {
        return valuation.winner === 'player'
          ? { ...obj, status: 'completed', completedRound: state.round }
          : { ...obj, status: 'missed' };
      }
      return { ...obj, status: 'active' };
    }

    return obj;
  });
}

export function getObjectiveProgressText(
  state: GameState,
  objective: FamilyObjective
): string {
  if (objective.status === 'completed') {
    return `Completed in Round ${objective.completedRound ?? state.round}`;
  }
  if (objective.status === 'missed') {
    return `Missed (Deadline Round ${objective.deadlineRound})`;
  }

  const bizIds = getBusinessIds(state);
  const distIds = getDistrictIds(state);

  if (objective.id === 'early_cash_flow') {
    const owned = bizIds.filter(
      (id) => getOperatorClan(state.businesses[id], state) === state.playerClan
    ).length;
    const net = getSideProjectedNetPerRound(state, 'player');
    return `Net: ${net >= 0 ? '+' : '-'}$${Math.abs(net)} / +$450 · Holdings: ${owned} / 2 · Due Rd ${objective.deadlineRound}`;
  }

  if (objective.id === 'resolve_slipway') {
    const chandleryName = state.businesses.saltwind_chandlery?.shortName ?? 'Saltwind Quay';
    if (objective.status === 'pending') {
      return `Opens in Round 2 (Due Round ${objective.deadlineRound})`;
    }
    return `Blockade active on ${chandleryName} · Due Rd ${objective.deadlineRound}`;
  }

  if (objective.id === 'district_synergy') {
    const controlledDistrict = distIds.find(
      (dId) => getDistrictControlClan(state, dId) === state.playerClan
    );
    if (controlledDistrict) {
      const d = state.districts[controlledDistrict];
      return `${d.name} controlled (2/2) — build ${d.sharedImprovementName} ($${d.sharedImprovementCost}) by Rd ${objective.deadlineRound}`;
    }
    let bestCount = 0;
    let bestName = state.districts.old_quay?.name ?? 'The Old Quay';
    for (const dId of distIds) {
      const c = bizIds.filter(
        (bId) =>
          state.businesses[bId].districtId === dId &&
          getOperatorClan(state.businesses[bId], state) === state.playerClan
      ).length;
      if (c > bestCount) {
        bestCount = c;
        bestName = state.districts[dId].name;
      }
    }
    return `Best progress: ${bestName} (${bestCount}/2 deeds) · Due Rd ${objective.deadlineRound}`;
  }

  const valuation = computeEndgameComparison(state);
  const diff = valuation.player.totalNetWorth - valuation.rival.totalNetWorth;
  return `You $${valuation.player.totalNetWorth.toLocaleString()} vs. ${valuation.rival.label} $${valuation.rival.totalNetWorth.toLocaleString()} (${diff >= 0 ? `+$${diff} ahead` : `-$${Math.abs(diff)} behind`})`;
}
