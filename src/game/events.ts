import { getBusinessIds } from './data';
import { mulberry32 } from './scenarios';
import { GameState, RandomEventInstance } from './types';

export function generateRoundEvents(state: GameState): RandomEventInstance[] {
  // Keep Round 1 calm so player learns core loop cleanly; trigger circumstance-driven events from Round 2+
  if (state.round < 2) return [];

  const rng = mulberry32((state.seed ^ (state.round * 0x9e3779b1)) >>> 0);
  const ownedIds = getBusinessIds(state).filter(
    (id) => state.businesses[id].operatorClan === state.playerClan || state.businesses[id].owner === 'player'
  );
  const activeRecruits = state.recruits.filter((r) => r.status === 'active');
  const attention = state.politics.policeAttention;
  const brokenObs = state.obligations.filter((o) => o.owner === 'player' && o.broken).length;

  interface CandidateTemplate {
    weight: number;
    build: () => RandomEventInstance;
  }

  const candidates: CandidateTemplate[] = [];

  // 1. High Police Attention -> Customs / Port Compliance Inspection (Negative / Mixed)
  if (attention >= 40) {
    const targetId = ownedIds[Math.floor(rng() * Math.max(1, ownedIds.length))];
    const biz = targetId ? state.businesses[targetId] : undefined;
    candidates.push({
      weight: attention >= 60 ? 3.2 : 1.9,
      build: () => ({
        id: `evt_r${state.round}_customs_spot`,
        round: state.round,
        title: 'Port Authority Unannounced Spot Inspection',
        summary: `Elevated Police Attention (${attention}/100) drew municipal inspectors to ${biz ? biz.name : 'your waterfront manifests'}.`,
        kind: 'negative',
        triggerContext: `Police Attention ${attention}/100 triggered heightened compliance scrutiny.`,
        businessId: biz?.id,
        resolved: false,
        choices: [
          {
            id: 'cooperate_audit',
            label: 'Produce Full Manifests & Pay Expedite Fee ($95)',
            cost: 95,
            cashGain: 0,
            policeDelta: -8,
            loyaltyDelta: 2,
            effectSummary: 'Cools Police Attention by -8 and clears inspectors without stoppage.',
            tradeOff: 'Costs $95 cash immediately.',
          },
          {
            id: 'stonewall_inspectors',
            label: 'Stall Inspection Through Counsel ($0)',
            cost: 0,
            cashGain: 0,
            policeDelta: 9,
            loyaltyDelta: -3,
            effectSummary: 'Preserves $95 cash now.',
            tradeOff: 'Raises Police Attention by +9 toward compliance surcharges.',
          },
        ],
      }),
    });
  }

  // 2. Overzealous / Aggressive Mandate Recruit -> Friction Event
  const aggressiveRecruit = activeRecruits.find(
    (r) =>
      r.riskTrait === 'overzealous' ||
      r.mandate.discretion === 'aggressive_margin' ||
      !r.mandate.prohibitUnlicensedForce
  );
  if (aggressiveRecruit) {
    const biz = aggressiveRecruit.assignedBusinessId
      ? state.businesses[aggressiveRecruit.assignedBusinessId]
      : undefined;
    candidates.push({
      weight: aggressiveRecruit.mandate.discretion === 'aggressive_margin' ? 2.6 : 1.7,
      build: () => ({
        id: `evt_r${state.round}_mandate_friction`,
        round: state.round,
        title: `${aggressiveRecruit.name}: Aggressive Quota Friction`,
        summary: `Acting under ${aggressiveRecruit.mandate.discretion === 'aggressive_margin' ? 'an Aggressive Margin mandate' : 'overzealous initiative'}, ${aggressiveRecruit.name} pushed dock contractors past overtime rules${biz ? ` at ${biz.shortName}` : ''}.`,
        kind: 'mixed',
        triggerContext: `${aggressiveRecruit.name} (${aggressiveRecruit.riskTrait.replace('_', ' ')}) · Mandate: ${aggressiveRecruit.mandate.discretion.replace('_', ' ')}.`,
        recruitId: aggressiveRecruit.id,
        businessId: biz?.id,
        resolved: false,
        choices: [
          {
            id: 'pay_overtime_settle',
            label: 'Pay Contractor Overtime & Tighten Mandate ($75)',
            cost: 75,
            cashGain: 0,
            policeDelta: -4,
            loyaltyDelta: 6,
            effectSummary: '+6 Loyalty, -4 Police Attention, and avoids stoppage.',
            tradeOff: 'Costs $75 cash.',
          },
          {
            id: 'pocket_push',
            label: 'Enforce Delivery Quota (+$110 Short-Term Gain)',
            cost: 0,
            cashGain: 110,
            policeDelta: 8,
            loyaltyDelta: -10,
            effectSummary: 'Captures +$110 rush margin right now.',
            tradeOff: 'Drops recruit loyalty by -10 and adds +8 Police Attention.',
          },
        ],
      }),
    });
  }

  // 3. Underpaid / Low-Loyalty Recruit -> Grievance
  const strainedRecruit = activeRecruits.find(
    (r) => r.loyalty < 65 || r.fatigue >= 55 || r.riskTrait === 'underpaid' || r.riskTrait === 'union_sympathetic'
  );
  if (strainedRecruit) {
    candidates.push({
      weight: strainedRecruit.loyalty < 55 ? 2.8 : 1.6,
      build: () => ({
        id: `evt_r${state.round}_wage_grievance`,
        round: state.round,
        title: `${strainedRecruit.name}: Retention & Crew Grievance`,
        summary: `${strainedRecruit.name} warns shift supervisors are fielding competing offers while loyalty sits at ${strainedRecruit.loyalty}/100 (Fatigue ${strainedRecruit.fatigue}%).`,
        kind: 'negative',
        triggerContext: `Triggered by ${strainedRecruit.riskTrait.replace('_', ' ')} risk trait and crew fatigue/loyalty balance.`,
        recruitId: strainedRecruit.id,
        resolved: false,
        choices: [
          {
            id: 'grant_retention_bonus',
            label: 'Issue Retention Stipend ($85)',
            cost: 85,
            cashGain: 0,
            policeDelta: 0,
            loyaltyDelta: 14,
            effectSummary: 'Restores +14 Loyalty and steadies shift output.',
            tradeOff: 'Costs $85 cash.',
          },
          {
            id: 'hold_wage_line',
            label: 'Hold Existing Wage Terms ($0)',
            cost: 0,
            cashGain: 0,
            policeDelta: 2,
            loyaltyDelta: -12,
            effectSummary: 'Saves $85 treasury cash.',
            tradeOff: '-12 Loyalty (below 25 loyalty risks resignation).',
          },
        ],
      }),
    });
  }

  // 4. Positive Event: High-Loyalty / Clean Operations Dividend
  const loyalRecruit = activeRecruits.find((r) => r.loyalty >= 70 && r.fatigue < 65);
  if (loyalRecruit || attention <= 30) {
    const targetId =
      loyalRecruit?.assignedBusinessId || ownedIds[Math.floor(rng() * Math.max(1, ownedIds.length))];
    const biz = targetId ? state.businesses[targetId] : undefined;
    candidates.push({
      weight: 2.2,
      build: () => ({
        id: `evt_r${state.round}_clean_rebate`,
        round: state.round,
        title: loyalRecruit
          ? `${loyalRecruit.name} Secures Priority Client Rebate`
          : 'Clean Compliance Port Tariff Rebate',
        summary: loyalRecruit
          ? `${loyalRecruit.name}’s disciplined charter compliance at ${biz ? biz.shortName : 'your yard'} qualified for a municipal freight turnaround bonus.`
          : `Low Police Attention (${attention}/100) and uninterrupted port schedules unlocked an insurance and berth rebate.`,
        kind: 'positive',
        triggerContext: loyalRecruit
          ? `Loyal staff (${loyalRecruit.loyalty}/100) + strict compliance record.`
          : `Clean municipal record (Police Attention ${attention}/100).`,
        recruitId: loyalRecruit?.id,
        businessId: biz?.id,
        resolved: false,
        choices: [
          {
            id: 'bank_rebate',
            label: 'Collect Freight & Insurance Rebate (+$140)',
            cost: 0,
            cashGain: 140,
            policeDelta: -3,
            loyaltyDelta: 4,
            effectSummary: '+$140 cash treasury, -3 Police Attention, +4 team loyalty.',
            tradeOff: 'None—reward for disciplined operations.',
          },
          {
            id: 'reinvest_crews',
            label: 'Share Bonus With Yard Crews (+$70 Cash, +12 Loyalty)',
            cost: 0,
            cashGain: 70,
            policeDelta: -5,
            loyaltyDelta: 12,
            effectSummary: '+$70 net cash, -5 Police Attention, +12 recruit loyalty.',
            tradeOff: 'Takes $70 less immediate cash in exchange for stronger retention.',
          },
        ],
      }),
    });
  }

  // 5. Sector Spot Demand Surge (Positive / Mixed Opportunity)
  if (ownedIds.length > 0) {
    const pickId = ownedIds[Math.floor(rng() * ownedIds.length)];
    const biz = state.businesses[pickId];
    candidates.push({
      weight: 1.8,
      build: () => ({
        id: `evt_r${state.round}_spot_surge_${pickId}`,
        round: state.round,
        title: `Regional Port Rush Order: ${biz.shortName}`,
        summary: `A diversion at outer anchorages pushed urgent spot demand toward ${biz.name} (${biz.sector.replace('_', ' ')}).`,
        kind: 'positive',
        triggerContext: `Active operations in ${biz.sector.replace('_', ' ')} sector.`,
        businessId: biz.id,
        resolved: false,
        choices: [
          {
            id: 'accept_rush_dispatch',
            label: 'Commit Crew for Rush Turnaround (+$165 Net, +4 Attention)',
            cost: 0,
            cashGain: 165,
            policeDelta: 4,
            loyaltyDelta: -4,
            effectSummary: '+$165 immediate spot revenue.',
            tradeOff: 'Minor crew strain (-4 Loyalty) and +4 traffic/police attention.',
          },
          {
            id: 'standard_priority',
            label: 'Serve Regular Contract Clients First (+$85 Clean)',
            cost: 0,
            cashGain: 85,
            policeDelta: -2,
            loyaltyDelta: 3,
            effectSummary: '+$85 steady surplus, -2 Police Attention, +3 Loyalty.',
            tradeOff: 'Foregoes $80 extra peak margin to avoid strain.',
          },
        ],
      }),
    });
  }

  // 6. Broken Promises / Civic Fine Warning
  if (brokenObs > 0) {
    candidates.push({
      weight: 2.1,
      build: () => ({
        id: `evt_r${state.round}_broker_caution`,
        round: state.round,
        title: 'Commercial Clearing House Deposit Demand',
        summary: `Past broken commitments (${brokenObs}) prompted port suppliers to ask for an escrow reassurance bond.`,
        kind: 'negative',
        triggerContext: `Triggered by ${brokenObs} broken obligation record(s).`,
        resolved: false,
        choices: [
          {
            id: 'post_escrow',
            label: 'Post Good-Faith Supplier Bond ($100)',
            cost: 100,
            cashGain: 0,
            policeDelta: -5,
            loyaltyDelta: 3,
            effectSummary: 'Steadies vendor confidence and trims -5 Police Attention.',
            tradeOff: 'Costs $100 cash.',
          },
          {
            id: 'refuse_escrow',
            label: 'Decline Extra Bond ($0)',
            cost: 0,
            cashGain: 0,
            policeDelta: 6,
            loyaltyDelta: -5,
            effectSummary: 'Keeps $100 cash.',
            tradeOff: '+6 Police Attention and -5 recruit loyalty.',
          },
        ],
      }),
    });
  }

  if (candidates.length === 0) return [];

  // Weighted deterministic draw (1 event per round; 78% chance so rounds breathe cleanly)
  const triggerRoll = rng();
  if (triggerRoll > 0.82 && state.round > 2) return [];

  const totalWeight = candidates.reduce((s, c) => s + c.weight, 0);
  let pick = rng() * totalWeight;
  for (const c of candidates) {
    pick -= c.weight;
    if (pick <= 0) {
      return [c.build()];
    }
  }
  return [candidates[0].build()];
}
