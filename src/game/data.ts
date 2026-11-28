import {
  AdviserFollowUp,
  AdviserId,
  Business,
  BusinessId,
  BusinessSector,
  CampaignDuration,
  District,
  DistrictId,
  GameState,
  PortraitKey,
  ZoneKind,
} from './types';
import { buildScenarioBusinesses, buildScenarioDistricts } from './scenarios';

export interface AdviserProfile {
  id: AdviserId;
  name: string;
  role: string;
  domain: string;
  portraitKey: PortraitKey;
}

export const ADVISER_PROFILES: Record<AdviserId, AdviserProfile> = {
  elena: {
    id: 'elena',
    name: 'Clara Ashford',
    role: 'Chief Steward · Treasury & Obligations',
    domain: 'Acquisitions, commercial leases, proprietor terms, and municipal dues.',
    portraitKey: 'clara',
  },
  marcus: {
    id: 'marcus',
    name: 'Commander Marcus',
    role: 'Security Director · Operations & Watch',
    domain: 'Field squads, pier security, tactical operations, and personnel discipline.',
    portraitKey: 'marcus',
  },
  silas: {
    id: 'silas',
    name: 'Silas Thorne',
    role: 'Archivist · Evidence & Uncertainty',
    domain: 'Investigations, audit trails, compliance politics, and supply-chain verification.',
    portraitKey: 'silas',
  },
};

export const SECTOR_META: Record<
  BusinessSector,
  {
    label: string;
    shortLabel: string;
    color: string;
    bgTint: string;
    description: string;
  }
> = {
  real_estate: {
    label: 'Real Estate & Leasing',
    shortLabel: 'Real Estate',
    color: '#6C3D28',
    bgTint: '#F5EAE1',
    description: 'Residential lofts, commercial blocks, lease yields, and tenant upkeep.',
  },
  shipping: {
    label: 'Marine & Freight Shipping',
    shortLabel: 'Shipping',
    color: '#1F4B6E',
    bgTint: '#E5EFF6',
    description: 'Quay berths, feeder charters, freight capacity, and delivery reliability.',
  },
  farming: {
    label: 'Hydroponics & Produce Farming',
    shortLabel: 'Farming',
    color: '#2E603A',
    bgTint: '#E7F2E9',
    description: 'Crop outputs, irrigation inputs, export prep, and delayed harvest settlements.',
  },
  storage: {
    label: 'Warehousing & Cold Storage',
    shortLabel: 'Cold Storage',
    color: '#2B5E68',
    bgTint: '#E5F2F4',
    description: 'Reefer vaults, bonded handling agreements, and perishable throughput.',
  },
  construction: {
    label: 'Construction & Heavy Civil',
    shortLabel: 'Construction',
    color: '#7A541F',
    bgTint: '#F6EFE1',
    description: 'Concrete plants, civil bids, crane capacity, and staged milestone draws.',
  },
  retail: {
    label: 'Retail & Wholesale Trade',
    shortLabel: 'Retail & Wholesale',
    color: '#5C1833',
    bgTint: '#F5E8EE',
    description: 'Wholesale clearing halls, retail arcades, inventory turns, and pricing margins.',
  },
};

export const ZONE_LABELS: Record<ZoneKind, string> = {
  waterfront: 'Waterfront Infrastructure',
  commercial: 'Commercial District',
  industrial: 'Industrial Facility',
  residential: 'Residential Neighbourhood',
  rural: 'Rural Outskirts',
};

export const DISTRICT_ORDER: DistrictId[] = ['old_quay', 'stonebridge', 'foundry_ward'];
export const BUSINESS_ORDER: BusinessId[] = [
  'harbor_coldhouse',
  'saltwind_chandlery',
  'veridian_stoneworks',
  'mercer_exchange',
  'redbrick_tannery',
  'ironworks_depot',
];

export const FOUR_FAMILY_DISTRICT_ORDER: DistrictId[] = [
  'old_quay',
  'stonebridge',
  'foundry_ward',
  'north_harbor',
  'greenbelt_flats',
  'brickworks_basin',
  'customs_point',
  'mill_creek',
  'st_jude_terrace',
  'eastgate_mart',
  'riverbend_valley',
  'steel_pier',
];

export function getDistrictIds(state: Pick<GameState, 'districts' | 'matchMode'>): DistrictId[] {
  const keys = Object.keys(state.districts);
  if (state.matchMode === 'two_family' && keys.length <= 3) {
    return DISTRICT_ORDER.filter((id) => Boolean(state.districts[id]));
  }
  const ordered = FOUR_FAMILY_DISTRICT_ORDER.filter((id) => Boolean(state.districts[id]));
  for (const k of keys) {
    if (!ordered.includes(k)) ordered.push(k);
  }
  return ordered;
}

export function getBusinessIds(state: Pick<GameState, 'businesses' | 'districts' | 'matchMode'>): BusinessId[] {
  const keys = Object.keys(state.businesses);
  if (state.matchMode === 'two_family' && keys.length <= 6) {
    return BUSINESS_ORDER.filter((id) => Boolean(state.businesses[id]));
  }
  const ordered: BusinessId[] = [];
  for (const id of BUSINESS_ORDER) {
    if (state.businesses[id]) ordered.push(id);
  }
  for (const k of keys) {
    if (!ordered.includes(k)) ordered.push(k);
  }
  return ordered;
}

export function createInitialDistricts(): Record<DistrictId, District> {
  return buildScenarioDistricts('harbour_city', 'two_family');
}

export function createInitialBusinesses(): Record<BusinessId, Business> {
  return buildScenarioBusinesses('harbour_city', 'merchant', 'valenti', 42019, 'two_family');
}

export function createInitialAdviserFollowUps(
  rivalFamilyName = 'House Valenti',
  maxRounds: CampaignDuration = 12
): AdviserFollowUp[] {
  const r1 = maxRounds === 20 ? 5 : 4;
  const r2 = maxRounds === 20 ? 9 : 6;
  const r3 = maxRounds === 20 ? 13 : 8;

  return [
    {
      id: 'elena_charter_audit',
      adviserId: 'elena',
      title: 'Clara’s Follow-Up: Municipal Charter & Credit Terms',
      prompt:
        'City assessors have opened quarterly ledger reviews. Clara can either lock in a discounted Fixed Guild Charter for all your holdings or draw an immediate credit advance against final settlement.',
      triggeredRound: r1,
      resolved: false,
      chosenOptionId: null,
      chosenSummary: null,
      choices: [
        {
          id: 'lock_charter',
          label: 'Pay $180 for Fixed Guild Charter',
          cost: 180,
          cashGain: 0,
          effectSummary: 'Reduces operating costs by $35/round on every business you control for the rest of the match.',
          tradeOffSummary: 'Costs $180 cash now.',
        },
        {
          id: 'draw_advance',
          label: 'Draw $220 Municipal Credit Advance',
          cost: 0,
          cashGain: 220,
          effectSummary: 'Adds +$220 immediate cash to your treasury.',
          tradeOffSummary: `Creates a $280 charter obligation deducted at Round ${maxRounds} settlement.`,
        },
      ],
    },
    {
      id: 'marcus_patrol_retainer',
      adviserId: 'marcus',
      title: 'Marcus’s Follow-Up: Night Watch Retainer',
      prompt:
        'Following the early harbor tensions, Commander Marcus asks how to structure the family watch for the middle rounds.',
      triggeredRound: r2,
      resolved: false,
      chosenOptionId: null,
      chosenSummary: null,
      choices: [
        {
          id: 'authorize_patrols',
          label: 'Fund Armed Watch Patrols ($200)',
          cost: 200,
          cashGain: 0,
          effectSummary: 'Grants 1 Shield Charge that blocks the next rival-funded dispute and adds +1 Reserve Team.',
          tradeOffSummary: 'Costs $200 cash now.',
        },
        {
          id: 'trim_watch',
          label: 'Trim Surplus Watch (+$100 / -$20/rd ops)',
          cost: 0,
          cashGain: 100,
          effectSummary: 'Reclaims $100 equipment stipend now and reduces watch overhead by $20/round per controlled business.',
          tradeOffSummary: 'Leaves no automatic shield against late-game rival disputes.',
        },
      ],
    },
    {
      id: 'silas_customs_dossier',
      adviserId: 'silas',
      title: 'Silas’s Follow-Up: Customs Informant Dossier',
      prompt:
        'Silas has compiled sworn freight discrepancies from the port authority vault. Decide how to spend this leverage before the closing rounds.',
      triggeredRound: r3,
      resolved: false,
      chosenOptionId: null,
      chosenSummary: null,
      choices: [
        {
          id: 'press_dossier',
          label: 'Serve Customs Writ ($220 Acquisition Voucher)',
          cost: 0,
          cashGain: 0,
          effectSummary: `Grants a $220 discount on your next business purchase and levies a $150 fine on ${rivalFamilyName}.`,
          tradeOffSummary: 'Consumes the dossier immediately; offers no protection for your own disruptions.',
        },
        {
          id: 'hold_leverage',
          label: 'Hold Dossier as Audit Immunity',
          cost: 0,
          cashGain: 0,
          effectSummary: 'Clears any active disruption on your businesses at no cash cost and shields you from endgame audit penalties.',
          tradeOffSummary: 'Forgoes the $220 acquisition voucher and rival fine.',
        },
      ],
    },
  ];
}
