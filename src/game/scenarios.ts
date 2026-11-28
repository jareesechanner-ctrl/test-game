import {
  Business,
  BusinessId,
  BusinessSector,
  CampaignDuration,
  ClanId,
  ConnectedContractState,
  District,
  DistrictId,
  FamilyActorState,
  FamilyDiplomacyRelation,
  FamilyProfileId,
  MapId,
  MatchMode,
  Obligation,
  PoliticsState,
  PortraitKey,
  RecruitProfile,
  SectorPostureSpec,
  VisitorAudience,
  ZoneKind,
} from './types';

export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface ClanSpec {
  id: ClanId;
  familyName: string;
  headName: string;
  portraitKey: PortraitKey;
  primaryColor: string;
  accentColor: string;
  textOnPrimary: string;
  motto: string;
  crestShape: 'anchor' | 'scales' | 'shield' | 'key';
  personality: 'mercantile' | 'civic' | 'enforcer' | 'broker';
}

export const CLAN_SPECS: Record<ClanId, ClanSpec> = {
  bellini: {
    id: 'bellini',
    familyName: 'House Bellini',
    headName: 'Julian Bellini',
    portraitKey: 'head_bellini',
    primaryColor: '#1F3A60',
    accentColor: '#C99A3B',
    textOnPrimary: '#FFFFFF',
    motto: 'Bonded Ledgers & Maritime Contracts',
    crestShape: 'anchor',
    personality: 'mercantile',
  },
  valenti: {
    id: 'valenti',
    familyName: 'House Valenti',
    headName: 'Valeria Valenti',
    portraitKey: 'head_valenti',
    primaryColor: '#6B1426',
    accentColor: '#F4ECE0',
    textOnPrimary: '#FFFFFF',
    motto: 'Civic Debt & Customs Leverage',
    crestShape: 'scales',
    personality: 'civic',
  },
  ferraro: {
    id: 'ferraro',
    familyName: 'House Ferraro',
    headName: 'Carlo Ferraro',
    portraitKey: 'head_ferraro',
    primaryColor: '#234F36',
    accentColor: '#C8D1D8',
    textOnPrimary: '#FFFFFF',
    motto: 'Dockyard Watch & Iron Discipline',
    crestShape: 'shield',
    personality: 'enforcer',
  },
  moretti: {
    id: 'moretti',
    familyName: 'House Moretti',
    headName: 'Matteo Moretti',
    portraitKey: 'head_moretti',
    primaryColor: '#4B2D63',
    accentColor: '#B57644',
    textOnPrimary: '#FFFFFF',
    motto: 'Back-Alley Brokers & Guild Writs',
    crestShape: 'key',
    personality: 'broker',
  },
};

export interface FamilyProfileSpec {
  id: FamilyProfileId;
  title: string;
  clanId: ClanId;
  tagline: string;
  startingCash: number;
  rivalStartingCash: number;
  startingTeams: number;
  startingUpgradeOnHome: 0 | 1;
  startingGrossBonus: number;
  startingWatchShields: number;
  startingVoucher: number;
  investigateCost: number;
  startingObligation: {
    title: string;
    description: string;
    amountPerRound: number;
    roundsRemaining: number;
  } | null;
  strengths: string[];
  weaknesses: string[];
}

export const FAMILY_PROFILES: Record<FamilyProfileId, FamilyProfileSpec> = {
  merchant: {
    id: 'merchant',
    title: 'Merchant Syndicate',
    clanId: 'bellini',
    tagline: 'Deep maritime cash reserves and steady port credit.',
    startingCash: 2150,
    rivalStartingCash: 1950,
    startingTeams: 2,
    startingUpgradeOnHome: 0,
    startingGrossBonus: 35,
    startingWatchShields: 0,
    startingVoucher: 0,
    investigateCost: 90,
    startingObligation: {
      title: 'Syndicate Quay Debenture',
      description: 'Early liquidity note held by harbor insurers ($40/rd for 4 rounds).',
      amountPerRound: 40,
      roundsRemaining: 4,
    },
    strengths: [
      'Higher opening treasury ($2,150) and +$35/rd flagship gross throughput',
      'Strong early counteroffer and acquisition liquidity',
    ],
    weaknesses: [
      'Carries a $40/rd debenture for the first 4 rounds',
      'Standard 2 operational security teams',
    ],
  },
  established: {
    id: 'established',
    title: 'Established House',
    clanId: 'valenti',
    tagline: 'Old civic lineage with an upgraded flagship and clean ledgers.',
    startingCash: 1850,
    rivalStartingCash: 1950,
    startingTeams: 2,
    startingUpgradeOnHome: 1,
    startingGrossBonus: 0,
    startingWatchShields: 0,
    startingVoucher: 0,
    investigateCost: 90,
    startingObligation: null,
    strengths: [
      'Flagship business begins at Upgrade Level 1/2 (+$350 asset resale)',
      'Zero opening debt or recurring obligations',
    ],
    weaknesses: [
      'Leaner starting cash ($1,850) requires disciplined early pacing',
      'Rival houses contest civic contracts aggressively',
    ],
  },
  security: {
    id: 'security',
    title: 'Security & Watch',
    clanId: 'ferraro',
    tagline: 'Disciplined dockyard squads built to hold chokepoints and deter rivals.',
    startingCash: 1880,
    rivalStartingCash: 1950,
    startingTeams: 3,
    startingUpgradeOnHome: 0,
    startingGrossBonus: 0,
    startingWatchShields: 1,
    startingVoucher: 0,
    investigateCost: 90,
    startingObligation: {
      title: 'Night-Watch Payroll Retainer',
      description: 'Standing wardens contract ($35/rd for 4 rounds).',
      amountPerRound: 35,
      roundsRemaining: 4,
    },
    strengths: [
      'Begins with 3 security teams and 1 preventative Dispute Shield',
      'Absorbs tactical deployments without stalling board operations',
    ],
    weaknesses: [
      'Carries a $35/rd watch retainer for 4 rounds',
      'Lower opening cash buffer than Merchant houses',
    ],
  },
  connected: {
    id: 'connected',
    title: 'Connected Brokers',
    clanId: 'moretti',
    tagline: 'Back-channel archivists, discounted audits, and purchase writs.',
    startingCash: 1950,
    rivalStartingCash: 1950,
    startingTeams: 2,
    startingUpgradeOnHome: 0,
    startingGrossBonus: 0,
    startingWatchShields: 0,
    startingVoucher: 140,
    investigateCost: 60,
    startingObligation: {
      title: 'Chancery Filing Retainer',
      description: 'Quiet clerkship guarantee ($45/rd for 3 rounds).',
      amountPerRound: 45,
      roundsRemaining: 3,
    },
    strengths: [
      'Opens with a $140 acquisition voucher and reduced $60 investigation cost',
      'Fastest noncombat leverage on disputed deeds',
    ],
    weaknesses: [
      'Owes $45/rd chancery fees across Rounds 1–3',
      'Standard 2 teams with no starting Watch Shield',
    ],
  },
};

export interface MapHexBiome {
  id: MapId;
  name: string;
  subtitle: string;
  summary: string;
  waterStyle: 'harbor_south' | 'canal_diagonal' | 'river_bend' | 'central_channel';
  parchmentTint: string;
  waterTint: string;
  roadPaths: string[];
  contestedZoneLabel: string;
  openingSituationNote: string;
  tacticalSiteName: string;
}

export const MAP_CONFIGS: Record<MapId, MapHexBiome> = {
  harbour_city: {
    id: 'harbour_city',
    name: 'Harbour City',
    subtitle: 'Container Quays · Commercial Arcade · Outskirts Farms',
    summary:
      'Contemporary deepwater reefer terminals and feeder piers anchor the waterfront, flanked by commercial exchanges, civil yards, apartment lofts, and peri-urban produce farms.',
    waterStyle: 'harbor_south',
    parchmentTint: '#F4E8D6',
    waterTint: '#C8D8E4',
    roadPaths: [
      'M 135 280 Q 290 250 410 195 T 625 145',
      'M 210 370 Q 380 330 580 355',
      'M 365 105 L 405 330',
    ],
    contestedZoneLabel: 'Slipway 4 & Reefer Basin',
    openingSituationNote:
      'Autumn export charters open this month. Independent operators across waterfront cold-chains, commercial arcades, and outer greenhouses are weighing outside capital.',
    tacticalSiteName: 'Saltwind Marine Terminal',
  },
  industrial_ward: {
    id: 'industrial_ward',
    name: 'Industrial Basin',
    subtitle: 'Barge Locks · Heavy Civil Yards · Intermodal Spur',
    summary:
      'Modern barge locks cut past concrete plants, cold-chain depots, residential loft conversions, and valley greenhouses.',
    waterStyle: 'canal_diagonal',
    parchmentTint: '#EFE3D1',
    waterTint: '#BFD0D8',
    roadPaths: [
      'M 110 155 Q 320 205 560 150',
      'M 170 355 L 620 305',
      'M 290 110 L 320 400',
    ],
    contestedZoneLabel: 'Lock 7 Intermodal Wharf',
    openingSituationNote:
      'Haulage bottlenecks along the industrial locks have strained independent depots, opening titles to disciplined operators.',
    tacticalSiteName: 'Lock 7 Feeder Quay',
  },
  market_quarter: {
    id: 'market_quarter',
    name: 'Market Quarter',
    subtitle: 'Port Exchange · Midtown Lofts · Greenhouse Belt',
    summary:
      'Dense wholesale exchanges, cold-storage cellars, residential leases, and direct-to-market farms where municipal permits shift margins fast.',
    waterStyle: 'river_bend',
    parchmentTint: '#F6EBD9',
    waterTint: '#CAD9E0',
    roadPaths: [
      'M 145 145 Q 380 120 615 170',
      'M 155 320 Q 390 270 610 340',
      'M 415 95 L 390 390',
    ],
    contestedZoneLabel: 'Exchange Basin & Wharf 2',
    openingSituationNote:
      'Quarter-day municipal audits left central wholesalers and midtown landlords short on working capital.',
    tacticalSiteName: 'Exchange Basin Freight Terminal',
  },
  divided_capital: {
    id: 'divided_capital',
    name: 'Divided Estuary',
    subtitle: 'Customs Pier · Chancery Retail · Northside Lofts',
    summary:
      'An estuary splits bonded port cold storage and civil contractors from wholesale exchanges and outlying agricultural estates.',
    waterStyle: 'central_channel',
    parchmentTint: '#F1E5D3',
    waterTint: '#C2D3DF',
    roadPaths: [
      'M 125 220 Q 380 215 635 200',
      'M 175 110 L 210 385',
      'M 525 115 L 555 390',
    ],
    contestedZoneLabel: 'Estuary Bridge & Berth 4',
    openingSituationNote:
      'Inspection checkpoints across the estuary bridge slowed cross-bank freight, rewarding families who lock logistics capacity early.',
    tacticalSiteName: 'North Bridge Marine Shed',
  },
};

export const MAP_ORDER: MapId[] = [
  'harbour_city',
  'industrial_ward',
  'market_quarter',
  'divided_capital',
];

export const FAMILY_PROFILE_ORDER: FamilyProfileId[] = [
  'merchant',
  'established',
  'security',
  'connected',
];

export const CLAN_ORDER: ClanId[] = ['bellini', 'valenti', 'ferraro', 'moretti'];

export function getSectorPostures(sector: BusinessSector): SectorPostureSpec[] {
  switch (sector) {
    case 'real_estate':
      return [
        {
          id: 'balanced_leases',
          label: 'Standard Commercial & Loft Leases',
          summary: 'Balanced tenant mix with steady rent collection and routine upkeep.',
          grossDelta: 0,
          opCostDelta: 0,
          capacityDelta: 0,
        },
        {
          id: 'premium_renovation',
          label: 'Premium Long-Term Tenant Fit-Out',
          summary: 'Higher rent (+$55/rd gross) with +$25/rd concierge upkeep and low scrutiny.',
          grossDelta: 55,
          opCostDelta: 25,
          capacityDelta: 0,
          policeAttentionDelta: -1,
        },
        {
          id: 'short_stay_squeeze',
          label: 'High-Turnover Short-Stay Squeeze',
          summary: 'Pushes yield (+$85/rd gross, +$15/rd op) but draws +3/rd zoning attention.',
          grossDelta: 85,
          opCostDelta: 15,
          capacityDelta: 0,
          policeAttentionDelta: 3,
        },
      ];
    case 'shipping':
      return [
        {
          id: 'scheduled_feeder',
          label: 'Scheduled Port Feeder Routes',
          summary: 'Standard 2-unit berth capacity with predictable fuel and crew costs.',
          grossDelta: 0,
          opCostDelta: 0,
          capacityDelta: 0,
        },
        {
          id: 'express_charter',
          label: 'Priority Reefer Freight Slot (+1 Cap)',
          summary: 'Adds +1 shipping unit and +$60/rd freight fees at +$45/rd fuel burn.',
          grossDelta: 60,
          opCostDelta: 45,
          capacityDelta: 1,
          policeAttentionDelta: 2,
        },
        {
          id: 'coastal_consolidation',
          label: 'Eco-Berth Slow Steaming',
          summary: 'Trims operating cost by -$30/rd and cools scrutiny, reducing gross -$15/rd.',
          grossDelta: -15,
          opCostDelta: -30,
          capacityDelta: 0,
          policeAttentionDelta: -2,
        },
      ];
    case 'farming':
      return [
        {
          id: 'fresh_direct',
          label: 'Daily Local Market Harvest',
          summary: 'Consistent weekly greenhouse produce sold directly at port markets.',
          grossDelta: 0,
          opCostDelta: 0,
          capacityDelta: 0,
        },
        {
          id: 'export_harvest_prep',
          label: 'Export Crop Cycle (Delayed Harvest)',
          summary: 'Invests +$30/rd inputs (-$25/rd near gross) to trigger +$180 delayed harvest payout in 2 rounds.',
          grossDelta: -25,
          opCostDelta: 30,
          capacityDelta: 0,
          deferredPayoutAmount: 180,
          deferredPayoutRounds: 2,
        },
        {
          id: 'soil_rest_cover',
          label: 'Controlled Irrigation Conservation',
          summary: 'Cuts water & nutrient costs -$40/rd with modest -$25/rd lower output.',
          grossDelta: -25,
          opCostDelta: -40,
          capacityDelta: 0,
          policeAttentionDelta: -1,
        },
      ];
    case 'storage':
      return [
        {
          id: 'standard_bonded',
          label: 'Standard Cold-Chain Warehousing',
          summary: '2-unit cold-storage allocation for bonded regional imports.',
          grossDelta: 0,
          opCostDelta: 0,
          capacityDelta: 0,
        },
        {
          id: 'blast_chill_reserve',
          label: 'High-Density Reefer Allocation (+1 Cap)',
          summary: 'Adds +1 storage capacity and +$55/rd throughput at +$35/rd power draw.',
          grossDelta: 55,
          opCostDelta: 35,
          capacityDelta: 1,
        },
        {
          id: 'dry_pallet_flex',
          label: 'Ambient Pallet Consolidation',
          summary: 'Shuts off auxiliary chillers (-$35/rd power, -$20/rd gross) to preserve margin.',
          grossDelta: -20,
          opCostDelta: -35,
          capacityDelta: -1,
        },
      ];
    case 'construction':
      return [
        {
          id: 'commercial_pads',
          label: 'Commercial Site Foundations',
          summary: 'Steady concrete batching and crane crew utilization.',
          grossDelta: 0,
          opCostDelta: 0,
          capacityDelta: 0,
        },
        {
          id: 'municipal_works',
          label: 'Staged Civic Infrastructure Bid',
          summary: 'Adds +$25/rd bid prep overhead now, paying a +$195 progress draw in 2 rounds.',
          grossDelta: -15,
          opCostDelta: 25,
          capacityDelta: 0,
          deferredPayoutAmount: 195,
          deferredPayoutRounds: 2,
          policeAttentionDelta: -1,
        },
        {
          id: 'equipment_lease',
          label: 'Crane & Fleet Sub-Leasing',
          summary: 'Leases idle excavators (+$50/rd gross, +$15/rd wear) with low compliance risk.',
          grossDelta: 50,
          opCostDelta: 15,
          capacityDelta: 0,
        },
      ];
    case 'retail':
      return [
        {
          id: 'steady_wholesale',
          label: 'Balanced Wholesale & Arcade Trade',
          summary: 'Reliable tenant merchants and wholesale clearing volume.',
          grossDelta: 0,
          opCostDelta: 0,
          capacityDelta: 0,
        },
        {
          id: 'promotional_volume',
          label: 'High-Volume Bulk Distribution',
          summary: 'Discounts wholesale pallets (+$75/rd gross, +$35/rd dock staffing).',
          grossDelta: 75,
          opCostDelta: 35,
          capacityDelta: 0,
        },
        {
          id: 'boutique_margin',
          label: 'Curated Import Margin',
          summary: 'Focuses on higher-margin bonded goods (-$20/rd ops, +$25/rd gross).',
          grossDelta: 25,
          opCostDelta: -20,
          capacityDelta: 0,
        },
      ];
  }
}

interface MapFlavorPatch {
  districts: Record<
    string,
    { name: string; subtitle: string; sharedImprovementName: string }
  >;
  businesses: Record<
    string,
    {
      name: string;
      shortName: string;
      proprietorName: string;
      proprietorRole: string;
      hexCoord: string;
    }
  >;
}

const MAP_FLAVOR_PATCHES: Record<MapId, MapFlavorPatch> = {
  harbour_city: {
    districts: {
      old_quay: {
        name: 'The Old Quay',
        subtitle: 'Waterfront Reefer & Marine Berths',
        sharedImprovementName: 'Automated Container Crane',
      },
      stonebridge: {
        name: 'Stonebridge Arcade',
        subtitle: 'Industrial Civil & Wholesale Hub',
        sharedImprovementName: 'Intermodal Freight Terminal',
      },
      foundry_ward: {
        name: 'Riverbend & Lofts',
        subtitle: 'Greenhouse Farms & Quay Housing',
        sharedImprovementName: 'Solar Microgrid & Water Loop',
      },
    },
    businesses: {
      harbor_coldhouse: {
        name: 'Harbour Cold Storage & Reefer Terminal',
        shortName: 'Cold Storage',
        proprietorName: 'Tomasz Marek',
        proprietorRole: 'Cold-Chain Director',
        hexCoord: 'H-B2',
      },
      saltwind_chandlery: {
        name: 'Saltwind Marine Logistics & Quay',
        shortName: 'Saltwind Quay',
        proprietorName: 'Nora Castell',
        proprietorRole: 'Fleet Dispatcher',
        hexCoord: 'H-C3',
      },
      veridian_stoneworks: {
        name: 'Veridian Concrete & Heavy Civil',
        shortName: 'Veridian Civil',
        proprietorName: 'Gideon Mercer',
        proprietorRole: 'Site Operations Lead',
        hexCoord: 'H-D1',
      },
      mercer_exchange: {
        name: 'Mercer St. Wholesale & Retail Arcade',
        shortName: 'Mercer Arcade',
        proprietorName: 'Clara Valen',
        proprietorRole: 'Merchandising Broker',
        hexCoord: 'H-E2',
      },
      redbrick_tannery: {
        name: 'Riverbend Hydro & Produce Farms',
        shortName: 'Riverbend Farms',
        proprietorName: 'Hector Solis',
        proprietorRole: 'Agronomy Director',
        hexCoord: 'H-E3',
      },
      ironworks_depot: {
        name: 'Ironworks Quay Lofts & Leasing',
        shortName: 'Quay Lofts',
        proprietorName: 'Miriam Vance',
        proprietorRole: 'Leasing Director',
        hexCoord: 'H-F2',
      },
    },
  },
  industrial_ward: {
    districts: {
      old_quay: {
        name: 'Lock 7 Basin',
        subtitle: 'Barge Shipping & Cold Vaults',
        sharedImprovementName: 'Automated Lock Dredger',
      },
      stonebridge: {
        name: 'Brickyard Commons',
        subtitle: 'Precast Concrete & Supply',
        sharedImprovementName: 'Covered Logistics Gantry',
      },
      foundry_ward: {
        name: 'Valley Outskirts',
        subtitle: 'Glasshouses & Worker Lofts',
        sharedImprovementName: 'District Utility Substation',
      },
    },
    businesses: {
      harbor_coldhouse: {
        name: 'Canal Reefer & Provisions Terminal',
        shortName: 'Canal Reefer',
        proprietorName: 'Tomasz Marek',
        proprietorRole: 'Terminal Manager',
        hexCoord: 'I-B2',
      },
      saltwind_chandlery: {
        name: 'Lock 7 Marine Freight & Barges',
        shortName: 'Lock 7 Freight',
        proprietorName: 'Nora Castell',
        proprietorRole: 'Barge Dispatcher',
        hexCoord: 'I-C3',
      },
      veridian_stoneworks: {
        name: 'Old Kiln Precast & Civil Works',
        shortName: 'Kiln Civil',
        proprietorName: 'Gideon Mercer',
        proprietorRole: 'Plant Foreman',
        hexCoord: 'I-D1',
      },
      mercer_exchange: {
        name: 'Foundry Trade & Supply Mart',
        shortName: 'Supply Mart',
        proprietorName: 'Clara Valen',
        proprietorRole: 'Wholesale Broker',
        hexCoord: 'I-E2',
      },
      redbrick_tannery: {
        name: 'Canal Glasshouse & Produce Farm',
        shortName: 'Canal Farms',
        proprietorName: 'Hector Solis',
        proprietorRole: 'Grower Lead',
        hexCoord: 'I-E3',
      },
      ironworks_depot: {
        name: 'Siding Nine Commercial Lofts',
        shortName: 'Siding Lofts',
        proprietorName: 'Miriam Vance',
        proprietorRole: 'Property Manager',
        hexCoord: 'I-F2',
      },
    },
  },
  market_quarter: {
    districts: {
      old_quay: {
        name: 'Port Exchange Pier',
        subtitle: 'Feeder Berths & Cold Cellars',
        sharedImprovementName: 'Chartered Reefer Pier',
      },
      stonebridge: {
        name: 'Midtown Exchange Row',
        subtitle: 'Retail Arcades & Contractors',
        sharedImprovementName: 'Covered Transit Concourse',
      },
      foundry_ward: {
        name: 'Eastgate Terrace',
        subtitle: 'Urban Farms & Residences',
        sharedImprovementName: 'Civic Greenbelt Loop',
      },
    },
    businesses: {
      harbor_coldhouse: {
        name: 'Exchange Cold Storage & Chillers',
        shortName: 'Exchange Chillers',
        proprietorName: 'Tomasz Marek',
        proprietorRole: 'Cold-Chain Lead',
        hexCoord: 'M-B2',
      },
      saltwind_chandlery: {
        name: 'Basin Marine Shuttle & Rigging',
        shortName: 'Basin Marine',
        proprietorName: 'Nora Castell',
        proprietorRole: 'Dispatch Mistress',
        hexCoord: 'M-C3',
      },
      veridian_stoneworks: {
        name: 'Arcade Build & Structural Corp',
        shortName: 'Arcade Civil',
        proprietorName: 'Gideon Mercer',
        proprietorRole: 'Chief Contractor',
        hexCoord: 'M-D1',
      },
      mercer_exchange: {
        name: 'Clothiers Row Wholesale Hall',
        shortName: 'Wholesale Hall',
        proprietorName: 'Clara Valen',
        proprietorRole: 'Senior Merchandiser',
        hexCoord: 'M-E2',
      },
      redbrick_tannery: {
        name: 'Eastgate Vertical Produce Farm',
        shortName: 'Eastgate Farm',
        proprietorName: 'Hector Solis',
        proprietorRole: 'Farm Director',
        hexCoord: 'M-E3',
      },
      ironworks_depot: {
        name: 'Eastgate Court Apartments & Shops',
        shortName: 'Eastgate Court',
        proprietorName: 'Miriam Vance',
        proprietorRole: 'Portfolio Manager',
        hexCoord: 'M-F2',
      },
    },
  },
  divided_capital: {
    districts: {
      old_quay: {
        name: 'Customs Pier North',
        subtitle: 'Bonded Logistics & Reefer Docks',
        sharedImprovementName: 'Customs Fast-Lane Gantry',
      },
      stonebridge: {
        name: 'Chancery Commercial',
        subtitle: 'Wholesale Halls & Builders',
        sharedImprovementName: 'Chancery Loading Concourse',
      },
      foundry_ward: {
        name: 'Southbank Estates',
        subtitle: 'Estuary Farms & Residential Quays',
        sharedImprovementName: 'Southbank Utility Commons',
      },
    },
    businesses: {
      harbor_coldhouse: {
        name: 'North Bank Bonded Cold Storage',
        shortName: 'North Coldhouse',
        proprietorName: 'Tomasz Marek',
        proprietorRole: 'Storage Steward',
        hexCoord: 'D-B2',
      },
      saltwind_chandlery: {
        name: 'North Bridge Container & Feeder Quay',
        shortName: 'Bridge Quay',
        proprietorName: 'Nora Castell',
        proprietorRole: 'Quay Dispatcher',
        hexCoord: 'D-C3',
      },
      veridian_stoneworks: {
        name: 'Chancery Civil & Ready-Mix',
        shortName: 'Chancery Civil',
        proprietorName: 'Gideon Mercer',
        proprietorRole: 'Civil Engineer',
        hexCoord: 'D-D1',
      },
      mercer_exchange: {
        name: 'Royal Exchange Retail & Wholesale',
        shortName: 'Royal Wholesale',
        proprietorName: 'Clara Valen',
        proprietorRole: 'Trade Broker',
        hexCoord: 'D-E2',
      },
      redbrick_tannery: {
        name: 'South Bank Hydroponic Farms',
        shortName: 'South Farms',
        proprietorName: 'Hector Solis',
        proprietorRole: 'Estate Agronomist',
        hexCoord: 'D-E3',
      },
      ironworks_depot: {
        name: 'Arsenal Residences & Office Park',
        shortName: 'Arsenal Lofts',
        proprietorName: 'Miriam Vance',
        proprietorRole: 'Estate Steward',
        hexCoord: 'D-F2',
      },
    },
  },
};

export interface GeneratedSetupPreview {
  seed: number;
  mapId: MapId;
  matchMode: MatchMode;
  duration: CampaignDuration;
  familyProfileId: FamilyProfileId;
  playerClan: ClanId;
  rivalClan: ClanId;
  openingVisitorName: string;
  openingProblemTitle: string;
  compatibilityOk: boolean;
  compatibilityNote: string;
}

export function pickRivalClan(playerClan: ClanId, seed: number): ClanId {
  const others = CLAN_ORDER.filter((c) => c !== playerClan);
  const rng = mulberry32(seed ^ 0x9e3779b9);
  const idx = Math.floor(rng() * others.length);
  return others[idx] ?? 'valenti';
}

export function rollRandomSetupConfig(seedInput?: number): {
  seed: number;
  mapId: MapId;
  familyProfileId: FamilyProfileId;
  rivalClan: ClanId;
} {
  const seed = seedInput ?? Math.floor(Math.random() * 899999 + 100000);
  const rng = mulberry32(seed);
  const mapId = MAP_ORDER[Math.floor(rng() * MAP_ORDER.length)] ?? 'harbour_city';
  const familyProfileId =
    FAMILY_PROFILE_ORDER[Math.floor(rng() * FAMILY_PROFILE_ORDER.length)] ?? 'merchant';
  const playerClan = FAMILY_PROFILES[familyProfileId].clanId;
  const rivalClan = pickRivalClan(playerClan, seed);
  return { seed, mapId, familyProfileId, rivalClan };
}

export function validateMatchSetupCompatibility(
  mapId: MapId,
  familyProfileId: FamilyProfileId,
  rivalClan: ClanId,
  matchMode: MatchMode = 'two_family',
  duration: CampaignDuration = 12
): { ok: boolean; note: string } {
  const profile = FAMILY_PROFILES[familyProfileId];
  const playerClan = profile.clanId;
  if (playerClan === rivalClan) {
    return { ok: false, note: 'Player and lead rival must belong to distinct clans.' };
  }
  if (profile.startingCash < 1200 || profile.startingTeams < 2) {
    return { ok: false, note: 'Insufficient starting liquidity or squads for viable noncombat and tactical paths.' };
  }
  const map = MAP_CONFIGS[mapId];
  const scopeLabel =
    matchMode === 'four_family' ? '4-Family Metropolis (24 holdings / 12 districts)' : '2-Family Classic (6 holdings / 3 districts)';
  return {
    ok: true,
    note: `${map.name} · ${scopeLabel} · ${duration} Rounds verified: all 6 sectors, supply-chain routes, and ${map.tacticalSiteName} are active.`,
  };
}

// =========================================================================
// 4-FAMILY METROPOLIS DISTRICT & BUSINESS DEFINITIONS (12 Districts / 24 Holdings)
// =========================================================================

interface FourFamilyDistrictSeed {
  id: DistrictId;
  name: string;
  subtitle: string;
  themeColor: 'tannery' | 'stoneworks' | 'waterfront';
  sharedImprovementName: string;
  cost: number;
  grossPerBiz: number;
  costRedPerBiz: number;
  repairDiscount: number;
  disputeShield: number;
}

const FOUR_FAMILY_EXTRA_DISTRICTS: FourFamilyDistrictSeed[] = [
  {
    id: 'north_harbor',
    name: 'North Container Pier',
    subtitle: 'Deepwater Berths & Refrigerated Transit',
    themeColor: 'waterfront',
    sharedImprovementName: 'Automated Quay Electrification',
    cost: 740,
    grossPerBiz: 85,
    costRedPerBiz: 0,
    repairDiscount: 75,
    disputeShield: 0,
  },
  {
    id: 'greenbelt_flats',
    name: 'Greenbelt Valley',
    subtitle: 'Hydroponic Estates & Cold Packhouse',
    themeColor: 'tannery',
    sharedImprovementName: 'District Drip-Irrigation Grid',
    cost: 720,
    grossPerBiz: 85,
    costRedPerBiz: 20,
    repairDiscount: 0,
    disputeShield: 0,
  },
  {
    id: 'brickworks_basin',
    name: 'Westgate Batchworks',
    subtitle: 'Heavy Civil & Commercial Leasing',
    themeColor: 'stoneworks',
    sharedImprovementName: 'Shared Crane & Conduit Corridor',
    cost: 780,
    grossPerBiz: 90,
    costRedPerBiz: 15,
    repairDiscount: 0,
    disputeShield: 40,
  },
  {
    id: 'customs_point',
    name: 'Customs Point Terminal',
    subtitle: 'Export Shipping & Wholesale Clearing',
    themeColor: 'waterfront',
    sharedImprovementName: 'Bonded Customs Fast-Lane',
    cost: 760,
    grossPerBiz: 85,
    costRedPerBiz: 0,
    repairDiscount: 60,
    disputeShield: 35,
  },
  {
    id: 'mill_creek',
    name: 'Mill Creek Commons',
    subtitle: 'Residential Townhomes & Retail Plazas',
    themeColor: 'stoneworks',
    sharedImprovementName: 'Pedestrian Transit Promenade',
    cost: 730,
    grossPerBiz: 80,
    costRedPerBiz: 20,
    repairDiscount: 0,
    disputeShield: 45,
  },
  {
    id: 'st_jude_terrace',
    name: 'St. Jude Waterfront',
    subtitle: 'Midtown Residences & Builders Yard',
    themeColor: 'stoneworks',
    sharedImprovementName: 'District Heating & Roof Solar',
    cost: 790,
    grossPerBiz: 95,
    costRedPerBiz: 15,
    repairDiscount: 0,
    disputeShield: 0,
  },
  {
    id: 'eastgate_mart',
    name: 'Eastgate Logistics Park',
    subtitle: 'Cold Storage & Wholesale Cash-and-Carry',
    themeColor: 'tannery',
    sharedImprovementName: 'Cross-Dock Pallet Loop',
    cost: 750,
    grossPerBiz: 85,
    costRedPerBiz: 25,
    repairDiscount: 0,
    disputeShield: 0,
  },
  {
    id: 'riverbend_valley',
    name: 'Orchard Ridge Outskirts',
    subtitle: 'Peri-Urban Orchards & Agri-Logistics',
    themeColor: 'tannery',
    sharedImprovementName: 'Cold-Pack Field Spur',
    cost: 710,
    grossPerBiz: 80,
    costRedPerBiz: 25,
    repairDiscount: 50,
    disputeShield: 0,
  },
  {
    id: 'steel_pier',
    name: 'South Pier Dredgeworks',
    subtitle: 'Marine Haulage & Marine Civil Depot',
    themeColor: 'waterfront',
    sharedImprovementName: 'Heavy Barge Slipway Crane',
    cost: 810,
    grossPerBiz: 95,
    costRedPerBiz: 20,
    repairDiscount: 70,
    disputeShield: 0,
  },
];

interface FourFamilyBizSeed {
  id: BusinessId;
  name: string;
  shortName: string;
  districtId: DistrictId;
  sector: BusinessSector;
  zoneKind: ZoneKind;
  purchasePrice: number;
  baseResale: number;
  baseGross: number;
  baseOp: number;
  proprietorName: string;
  proprietorRole: string;
  portrait: PortraitKey;
  hexCoord: string;
  mapPos: { x: number; y: number };
  anchorIndex?: 2 | 3; // Assign 1 each to the 3rd and 4th families
}

const FOUR_FAMILY_EXTRA_BUSINESSES: FourFamilyBizSeed[] = [
  {
    id: 'north_container_line',
    name: 'North Pier Container Line',
    shortName: 'North Line',
    districtId: 'north_harbor',
    sector: 'shipping',
    zoneKind: 'waterfront',
    purchasePrice: 980,
    baseResale: 810,
    baseGross: 440,
    baseOp: 165,
    proprietorName: 'Nora Castell',
    proprietorRole: 'Route Coordinator',
    portrait: 'nora',
    hexCoord: 'N-A1',
    mapPos: { x: 160, y: 120 },
    anchorIndex: 2, // House Ferraro (or 3rd clan) anchor
  },
  {
    id: 'deepwater_freezer_vault',
    name: 'Deepwater Freezer Vaults',
    shortName: 'Freezer Vaults',
    districtId: 'north_harbor',
    sector: 'storage',
    zoneKind: 'waterfront',
    purchasePrice: 920,
    baseResale: 760,
    baseGross: 410,
    baseOp: 155,
    proprietorName: 'Tomasz Marek',
    proprietorRole: 'Vault Supervisor',
    portrait: 'tomasz',
    hexCoord: 'N-A2',
    mapPos: { x: 265, y: 145 },
  },
  {
    id: 'greenbelt_hydro_co',
    name: 'Greenbelt Hydroponics Co.',
    shortName: 'Greenbelt Hydro',
    districtId: 'greenbelt_flats',
    sector: 'farming',
    zoneKind: 'rural',
    purchasePrice: 870,
    baseResale: 720,
    baseGross: 390,
    baseOp: 145,
    proprietorName: 'Hector Solis',
    proprietorRole: 'Lead Agronomist',
    portrait: 'hector',
    hexCoord: 'G-B1',
    mapPos: { x: 890, y: 125 },
  },
  {
    id: 'valley_packhouse',
    name: 'Valley Cold Packhouse',
    shortName: 'Packhouse',
    districtId: 'greenbelt_flats',
    sector: 'storage',
    zoneKind: 'rural',
    purchasePrice: 860,
    baseResale: 710,
    baseGross: 385,
    baseOp: 140,
    proprietorName: 'Tomasz Marek',
    proprietorRole: 'Cooling Factor',
    portrait: 'tomasz',
    hexCoord: 'G-B2',
    mapPos: { x: 950, y: 215 },
  },
  {
    id: 'westgate_concrete',
    name: 'Westgate Concrete & Cranes',
    shortName: 'Westgate Civil',
    districtId: 'brickworks_basin',
    sector: 'construction',
    zoneKind: 'industrial',
    purchasePrice: 1020,
    baseResale: 850,
    baseGross: 455,
    baseOp: 175,
    proprietorName: 'Gideon Mercer',
    proprietorRole: 'Batching Engineer',
    portrait: 'gideon',
    hexCoord: 'W-C1',
    mapPos: { x: 185, y: 265 },
  },
  {
    id: 'westgate_residences',
    name: 'Westgate Harbor Flats',
    shortName: 'Westgate Flats',
    districtId: 'brickworks_basin',
    sector: 'real_estate',
    zoneKind: 'residential',
    purchasePrice: 990,
    baseResale: 830,
    baseGross: 435,
    baseOp: 155,
    proprietorName: 'Miriam Vance',
    proprietorRole: 'Leasing Steward',
    portrait: 'miriam',
    hexCoord: 'W-C2',
    mapPos: { x: 295, y: 275 },
  },
  {
    id: 'customs_feeder_pier',
    name: 'Customs Point Feeder Berth',
    shortName: 'Customs Berth',
    districtId: 'customs_point',
    sector: 'shipping',
    zoneKind: 'waterfront',
    purchasePrice: 940,
    baseResale: 780,
    baseGross: 425,
    baseOp: 155,
    proprietorName: 'Nora Castell',
    proprietorRole: 'Berth Master',
    portrait: 'nora',
    hexCoord: 'C-D1',
    mapPos: { x: 195, y: 520 },
  },
  {
    id: 'customs_wholesale_plaza',
    name: 'Port Duty-Free & Wholesale',
    shortName: 'Port Wholesale',
    districtId: 'customs_point',
    sector: 'retail',
    zoneKind: 'commercial',
    purchasePrice: 970,
    baseResale: 800,
    baseGross: 440,
    baseOp: 165,
    proprietorName: 'Clara Valen',
    proprietorRole: 'Clearing Broker',
    portrait: 'clara_valen',
    hexCoord: 'C-D2',
    mapPos: { x: 315, y: 540 },
    anchorIndex: 3, // 4th family anchor
  },
  {
    id: 'mill_creek_townhomes',
    name: 'Mill Creek Townhomes & Shops',
    shortName: 'Mill Townhomes',
    districtId: 'mill_creek',
    sector: 'real_estate',
    zoneKind: 'residential',
    purchasePrice: 960,
    baseResale: 805,
    baseGross: 420,
    baseOp: 145,
    proprietorName: 'Miriam Vance',
    proprietorRole: 'Estate Factor',
    portrait: 'miriam',
    hexCoord: 'M-E1',
    mapPos: { x: 465, y: 135 },
  },
  {
    id: 'mill_creek_grocers',
    name: 'Mill Creek Regional Grocers',
    shortName: 'Mill Grocers',
    districtId: 'mill_creek',
    sector: 'retail',
    zoneKind: 'commercial',
    purchasePrice: 900,
    baseResale: 745,
    baseGross: 405,
    baseOp: 150,
    proprietorName: 'Clara Valen',
    proprietorRole: 'Supply Buyer',
    portrait: 'clara_valen',
    hexCoord: 'M-E2',
    mapPos: { x: 585, y: 130 },
  },
  {
    id: 'st_jude_towers',
    name: 'St. Jude Marina Apartments',
    shortName: 'St. Jude Apts',
    districtId: 'st_jude_terrace',
    sector: 'real_estate',
    zoneKind: 'residential',
    purchasePrice: 1080,
    baseResale: 900,
    baseGross: 475,
    baseOp: 170,
    proprietorName: 'Miriam Vance',
    proprietorRole: 'Tower Manager',
    portrait: 'miriam',
    hexCoord: 'J-F1',
    mapPos: { x: 705, y: 150 },
  },
  {
    id: 'st_jude_builders',
    name: 'St. Jude Structural & Steel',
    shortName: 'St. Jude Civil',
    districtId: 'st_jude_terrace',
    sector: 'construction',
    zoneKind: 'industrial',
    purchasePrice: 1040,
    baseResale: 870,
    baseGross: 465,
    baseOp: 180,
    proprietorName: 'Gideon Mercer',
    proprietorRole: 'Structural Lead',
    portrait: 'gideon',
    hexCoord: 'J-F2',
    mapPos: { x: 765, y: 245 },
  },
  {
    id: 'eastgate_cold_hub',
    name: 'Eastgate Cross-Dock Cold Hub',
    shortName: 'Eastgate Cold',
    districtId: 'eastgate_mart',
    sector: 'storage',
    zoneKind: 'industrial',
    purchasePrice: 930,
    baseResale: 775,
    baseGross: 420,
    baseOp: 155,
    proprietorName: 'Tomasz Marek',
    proprietorRole: 'Hub Director',
    portrait: 'tomasz',
    hexCoord: 'E-G1',
    mapPos: { x: 735, y: 390 },
  },
  {
    id: 'eastgate_cash_carry',
    name: 'Eastgate Cash & Carry Market',
    shortName: 'Eastgate Mart',
    districtId: 'eastgate_mart',
    sector: 'retail',
    zoneKind: 'commercial',
    purchasePrice: 950,
    baseResale: 790,
    baseGross: 430,
    baseOp: 160,
    proprietorName: 'Clara Valen',
    proprietorRole: 'Floor Director',
    portrait: 'clara_valen',
    hexCoord: 'E-G2',
    mapPos: { x: 845, y: 380 },
  },
  {
    id: 'orchard_ridge_farms',
    name: 'Orchard Ridge Produce Estates',
    shortName: 'Orchard Ridge',
    districtId: 'riverbend_valley',
    sector: 'farming',
    zoneKind: 'rural',
    purchasePrice: 840,
    baseResale: 700,
    baseGross: 380,
    baseOp: 135,
    proprietorName: 'Hector Solis',
    proprietorRole: 'Orchard Master',
    portrait: 'hector',
    hexCoord: 'O-H1',
    mapPos: { x: 920, y: 475 },
  },
  {
    id: 'riverbend_dairy_co',
    name: 'Riverbend Dairy & Berry Co-op',
    shortName: 'Riverbend Co-op',
    districtId: 'riverbend_valley',
    sector: 'farming',
    zoneKind: 'rural',
    purchasePrice: 880,
    baseResale: 730,
    baseGross: 395,
    baseOp: 145,
    proprietorName: 'Hector Solis',
    proprietorRole: 'Co-op Liaison',
    portrait: 'hector',
    hexCoord: 'O-H2',
    mapPos: { x: 940, y: 575 },
  },
  {
    id: 'south_pier_barge',
    name: 'South Pier Tug & Barge Co.',
    shortName: 'South Barge',
    districtId: 'steel_pier',
    sector: 'shipping',
    zoneKind: 'waterfront',
    purchasePrice: 1010,
    baseResale: 840,
    baseGross: 450,
    baseOp: 165,
    proprietorName: 'Nora Castell',
    proprietorRole: 'Marine Captain',
    portrait: 'nora',
    hexCoord: 'S-I1',
    mapPos: { x: 540, y: 550 },
  },
  {
    id: 'south_pier_dredge',
    name: 'South Pier Marine Civil & Docks',
    shortName: 'Marine Civil',
    districtId: 'steel_pier',
    sector: 'construction',
    zoneKind: 'industrial',
    purchasePrice: 1060,
    baseResale: 885,
    baseGross: 470,
    baseOp: 180,
    proprietorName: 'Gideon Mercer',
    proprietorRole: 'Marine Engineer',
    portrait: 'gideon',
    hexCoord: 'S-I2',
    mapPos: { x: 675, y: 545 },
  },
];

export function buildScenarioDistricts(
  mapId: MapId,
  matchMode: MatchMode = 'two_family'
): Record<DistrictId, District> {
  const patch = MAP_FLAVOR_PATCHES[mapId];
  const base: Record<DistrictId, District> = {
    old_quay: {
      id: 'old_quay',
      name: patch.districts.old_quay.name,
      subtitle: patch.districts.old_quay.subtitle,
      themeColor: 'waterfront',
      sharedImprovementName: patch.districts.old_quay.sharedImprovementName,
      sharedImprovementDescription: `Adds +$80 gross income per ${patch.districts.old_quay.name} business each round (+$160 total) and cuts district repair costs by $80.`,
      sharedImprovementCost: 700,
      sharedImprovementResale: 350,
      sharedImprovementGrossPerBusiness: 80,
      sharedImprovementCostReductionPerBusiness: 0,
      repairDiscount: 80,
      disputeShield: 0,
      improvementOwner: 'none',
      improvementOwnerClan: 'none',
    },
    stonebridge: {
      id: 'stonebridge',
      name: patch.districts.stonebridge.name,
      subtitle: patch.districts.stonebridge.subtitle,
      themeColor: 'stoneworks',
      sharedImprovementName: patch.districts.stonebridge.sharedImprovementName,
      sharedImprovementDescription: `Adds +$90 gross income per ${patch.districts.stonebridge.name} business each round (+$180 total) and adds +$60 counter-leverage.`,
      sharedImprovementCost: 750,
      sharedImprovementResale: 375,
      sharedImprovementGrossPerBusiness: 90,
      sharedImprovementCostReductionPerBusiness: 0,
      repairDiscount: 0,
      disputeShield: 60,
      improvementOwner: 'none',
      improvementOwnerClan: 'none',
    },
    foundry_ward: {
      id: 'foundry_ward',
      name: patch.districts.foundry_ward.name,
      subtitle: patch.districts.foundry_ward.subtitle,
      themeColor: 'tannery',
      sharedImprovementName: patch.districts.foundry_ward.sharedImprovementName,
      sharedImprovementDescription: `Adds +$100 gross income and cuts operating costs by $30 per ${patch.districts.foundry_ward.name} business each round (+$260 net swing).`,
      sharedImprovementCost: 800,
      sharedImprovementResale: 400,
      sharedImprovementGrossPerBusiness: 100,
      sharedImprovementCostReductionPerBusiness: 30,
      repairDiscount: 0,
      disputeShield: 0,
      improvementOwner: 'none',
      improvementOwnerClan: 'none',
    },
  };

  if (matchMode === 'four_family') {
    for (const d of FOUR_FAMILY_EXTRA_DISTRICTS) {
      base[d.id] = {
        id: d.id,
        name: d.name,
        subtitle: d.subtitle,
        themeColor: d.themeColor,
        sharedImprovementName: d.sharedImprovementName,
        sharedImprovementDescription: `Adds +$${d.grossPerBiz} gross${d.costRedPerBiz > 0 ? ` and -$${d.costRedPerBiz} operating cost` : ''} per ${d.name} holding each round.`,
        sharedImprovementCost: d.cost,
        sharedImprovementResale: Math.round(d.cost / 2),
        sharedImprovementGrossPerBusiness: d.grossPerBiz,
        sharedImprovementCostReductionPerBusiness: d.costRedPerBiz,
        repairDiscount: d.repairDiscount,
        disputeShield: d.disputeShield,
        improvementOwner: 'none',
        improvementOwnerClan: 'none',
      };
    }
  }

  return base;
}

export function buildScenarioBusinesses(
  mapId: MapId,
  familyProfileId: FamilyProfileId,
  rivalClan: ClanId,
  seed: number,
  matchMode: MatchMode = 'two_family'
): Record<BusinessId, Business> {
  const patch = MAP_FLAVOR_PATCHES[mapId];
  const profile = FAMILY_PROFILES[familyProfileId];
  const playerClan = profile.clanId;
  const rivalName = CLAN_SPECS[rivalClan].familyName;
  const rng = mulberry32(seed ^ 0x41c64e6d);
  const variance = () => (Math.floor(rng() * 5) - 2) * 15;

  const coldhouseGross = 420 + profile.startingGrossBonus;
  const otherClans = CLAN_ORDER.filter((c) => c !== playerClan && c !== rivalClan);
  const clan3 = otherClans[0] ?? 'ferraro';
  const clan4 = otherClans[1] ?? 'moretti';

  const makePostures = (sector: BusinessSector) => getSectorPostures(sector);

  const businesses: Record<BusinessId, Business> = {
    harbor_coldhouse: {
      id: 'harbor_coldhouse',
      name: patch.businesses.harbor_coldhouse.name,
      shortName: patch.businesses.harbor_coldhouse.shortName,
      districtId: 'old_quay',
      sector: 'storage',
      zoneKind: 'waterfront',
      owner: 'player',
      ownerClan: playerClan,
      operatorClan: playerClan,
      ownershipStakes: { [playerClan]: 100 },
      purchasePrice: 900,
      baseResaleValue: 750,
      baseGrossIncome: coldhouseGross,
      baseOperatingCost: 160,
      upgradeLevel: profile.startingUpgradeOnHome,
      upgrades: [
        {
          level: 1,
          name: 'Automated Blast-Chillers',
          cost: 500,
          grossDelta: 180,
          costDelta: 40,
          resaleValue: 350,
        },
        {
          level: 2,
          name: 'Deepwater Reefer Cross-Dock',
          cost: 750,
          grossDelta: 260,
          costDelta: 60,
          resaleValue: 525,
        },
      ],
      activePostureId: 'standard_bonded',
      sectorPostures: makePostures('storage'),
      capacityUnits: 2,
      allocatedCapacity: 0,
      deferredPayouts: [],
      condition: 'intact',
      proprietorName: patch.businesses.harbor_coldhouse.proprietorName,
      proprietorRole: patch.businesses.harbor_coldhouse.proprietorRole,
      proprietorPortrait: 'tomasz',
      proprietorConcern:
        'Worries port compliance inspectors will audit night reefer manifests if watch guards double shifts.',
      proprietorReaction:
        'Tomasz keeps the ammonia chillers steady and your morning cold-chain capacity logs current.',
      counterOfferDiscount: 0,
      counterOfferStipendPerRound: 0,
      counterOfferRounds: 0,
      counterOfferLabel: '',
      disruption: null,
      playerPurchaseDiscount: 0,
      playerLoyaltyBonus: 0,
      verifiedFacts: [
        `Anchor family holding generating $${coldhouseGross} gross / $160 operating cost per round (2 Cold Storage units).`,
        'Bonded reefer vaults hold clear port safety certification.',
      ],
      unknowns: [
        `Whether ${rivalName} will pressure neighboring ${patch.districts.old_quay.name} slips next round.`,
      ],
      hexCoord: patch.businesses.harbor_coldhouse.hexCoord,
      mapPos: matchMode === 'four_family' ? { x: 375, y: 270 } : { x: 185, y: 315 },
    },
    saltwind_chandlery: {
      id: 'saltwind_chandlery',
      name: patch.businesses.saltwind_chandlery.name,
      shortName: patch.businesses.saltwind_chandlery.shortName,
      districtId: 'old_quay',
      sector: 'shipping',
      zoneKind: 'waterfront',
      owner: 'independent',
      ownerClan: 'independent',
      operatorClan: 'independent',
      ownershipStakes: {},
      purchasePrice: 850 + variance(),
      baseResaleValue: 700,
      baseGrossIncome: 380,
      baseOperatingCost: 140,
      upgradeLevel: 0,
      upgrades: [
        {
          level: 1,
          name: 'Feeder Container Reach-Stacker',
          cost: 450,
          grossDelta: 160,
          costDelta: 35,
          resaleValue: 315,
        },
        {
          level: 2,
          name: 'Dedicated Reefer Vessel Charter',
          cost: 680,
          grossDelta: 240,
          costDelta: 55,
          resaleValue: 475,
        },
      ],
      activePostureId: 'scheduled_feeder',
      sectorPostures: makePostures('shipping'),
      capacityUnits: 2,
      allocatedCapacity: 0,
      deferredPayouts: [],
      condition: 'intact',
      proprietorName: patch.businesses.saltwind_chandlery.proprietorName,
      proprietorRole: patch.businesses.saltwind_chandlery.proprietorRole,
      proprietorPortrait: 'nora',
      proprietorConcern:
        'Fears dock pickets and stevedore dispatchers will squeeze berth turnaround before export charters lock.',
      proprietorReaction:
        'Nora keeps her coastal feeder quay open to reliable buyers, provided Slipway 4 stays clear.',
      counterOfferDiscount: 160,
      counterOfferStipendPerRound: 40,
      counterOfferRounds: 5,
      counterOfferLabel:
        'Pay $160 less upfront in exchange for a $40/round dockside haulage guarantee for 5 rounds ($200 total obligation).',
      disruption: null,
      playerPurchaseDiscount: 0,
      playerLoyaltyBonus: 0,
      verifiedFacts: [
        'Independent marine shipping terminal (2 Shipping units) pairing directly with Cold Storage.',
        'Nora Castell owns clean title to the berth lease and feeder cranes.',
      ],
      unknowns: [
        'Rumors of unpaid dock pickets gathering along Slipway 4 before Round 2.',
      ],
      hexCoord: patch.businesses.saltwind_chandlery.hexCoord,
      mapPos: matchMode === 'four_family' ? { x: 400, y: 425 } : { x: 300, y: 375 },
    },
    veridian_stoneworks: {
      id: 'veridian_stoneworks',
      name: patch.businesses.veridian_stoneworks.name,
      shortName: patch.businesses.veridian_stoneworks.shortName,
      districtId: 'stonebridge',
      sector: 'construction',
      zoneKind: 'industrial',
      owner: 'independent',
      ownerClan: 'independent',
      operatorClan: 'independent',
      ownershipStakes: {},
      purchasePrice: 1050 + variance(),
      baseResaleValue: 875,
      baseGrossIncome: 460,
      baseOperatingCost: 170,
      upgradeLevel: 0,
      upgrades: [
        {
          level: 1,
          name: 'Tower Crane & Fleet Telematics',
          cost: 520,
          grossDelta: 190,
          costDelta: 40,
          resaleValue: 360,
        },
        {
          level: 2,
          name: 'Municipal Port Civil Contracts',
          cost: 780,
          grossDelta: 280,
          costDelta: 65,
          resaleValue: 545,
        },
      ],
      activePostureId: 'commercial_pads',
      sectorPostures: makePostures('construction'),
      capacityUnits: 2,
      allocatedCapacity: 0,
      deferredPayouts: [],
      condition: 'strained',
      proprietorName: patch.businesses.veridian_stoneworks.proprietorName,
      proprietorRole: patch.businesses.veridian_stoneworks.proprietorRole,
      proprietorPortrait: 'gideon',
      proprietorConcern:
        'Needs steady civil concrete pours and protection from disputed municipal permit assessments.',
      proprietorReaction:
        'Gideon is behind on guild dues after an unexpected municipal zoning reassessment.',
      counterOfferDiscount: 180,
      counterOfferStipendPerRound: 45,
      counterOfferRounds: 5,
      counterOfferLabel:
        'Pay $180 less upfront by promising Gideon a $45/round yard protection stipend for 5 rounds ($225 total obligation).',
      disruption: {
        id: 'stoneworks_dues',
        kind: 'dues_arrears',
        title: 'Municipal Permit Reassessment',
        summary:
          'A disputed municipal assessment freezes half of Gideon’s concrete pad invoices (-$70 gross/round).',
        incomePenalty: 70,
        repairCost: 220,
        investigatedRepairCost: 120,
        settleCost: 200,
        counterSettleCost: 110,
        counterTradeOffLabel: 'Pay $110 now and carry a $35/rd permit audit fee for 3 rounds ($105 obligation).',
        counterStipendPerRound: 35,
        counterStipendRounds: 3,
        investigated: false,
        investigationFinding: `Silas traced the reassessment to a clerk on ${rivalName}’s payroll; presenting the forged stamp cuts resolution cost to $120.`,
        fundedByRival: false,
        supportsTeamDeployment: false,
      },
      playerPurchaseDiscount: 0,
      playerLoyaltyBonus: 0,
      verifiedFacts: [
        'Strained by an unpaid municipal permit reassessment (-$70 gross/round).',
        'High construction output ($460/rd) once the site invoices clear.',
      ],
      unknowns: [
        `Whether the permit reassessment stamp was issued legitimately or pushed by ${rivalName}.`,
      ],
      hexCoord: patch.businesses.veridian_stoneworks.hexCoord,
      mapPos: matchMode === 'four_family' ? { x: 525, y: 270 } : { x: 405, y: 185 },
    },
    mercer_exchange: {
      id: 'mercer_exchange',
      name: patch.businesses.mercer_exchange.name,
      shortName: patch.businesses.mercer_exchange.shortName,
      districtId: 'stonebridge',
      sector: 'retail',
      zoneKind: 'commercial',
      owner: 'rival',
      ownerClan: rivalClan,
      operatorClan: rivalClan,
      ownershipStakes: { [rivalClan]: 100 },
      purchasePrice: 1100,
      baseResaleValue: 920,
      baseGrossIncome: 480,
      baseOperatingCost: 180,
      upgradeLevel: 0,
      upgrades: [
        {
          level: 1,
          name: 'Digital Wholesale Clearing Desk',
          cost: 550,
          grossDelta: 200,
          costDelta: 45,
          resaleValue: 385,
        },
        {
          level: 2,
          name: 'Bonded Flagship Concourse',
          cost: 800,
          grossDelta: 290,
          costDelta: 70,
          resaleValue: 560,
        },
      ],
      activePostureId: 'steady_wholesale',
      sectorPostures: makePostures('retail'),
      capacityUnits: 2,
      allocatedCapacity: 0,
      deferredPayouts: [],
      condition: 'intact',
      proprietorName: patch.businesses.mercer_exchange.proprietorName,
      proprietorRole: patch.businesses.mercer_exchange.proprietorRole,
      proprietorPortrait: 'clara_valen',
      proprietorConcern:
        `Resents carrying short-term wholesale credit for ${rivalName} without municipal backing.`,
      proprietorReaction:
        `Clara runs ${rivalName}’s commercial arcade and clearing desk with sharp precision.`,
      counterOfferDiscount: 0,
      counterOfferStipendPerRound: 0,
      counterOfferRounds: 0,
      counterOfferLabel: '',
      disruption: null,
      playerPurchaseDiscount: 0,
      playerLoyaltyBonus: 0,
      verifiedFacts: [
        `Controlled by ${rivalName} as their anchor commercial holding (+$300/rd net).`,
      ],
      unknowns: [
        `Whether ${rivalName} plans to acquire neighboring ${patch.businesses.veridian_stoneworks.shortName} to lock the district bonus.`,
      ],
      hexCoord: patch.businesses.mercer_exchange.hexCoord,
      mapPos: matchMode === 'four_family' ? { x: 565, y: 385 } : { x: 530, y: 215 },
    },
    redbrick_tannery: {
      id: 'redbrick_tannery',
      name: patch.businesses.redbrick_tannery.name,
      shortName: patch.businesses.redbrick_tannery.shortName,
      districtId: 'foundry_ward',
      sector: 'farming',
      zoneKind: 'rural',
      owner: 'independent',
      ownerClan: 'independent',
      operatorClan: 'independent',
      ownershipStakes: {},
      purchasePrice: 950 + variance(),
      baseResaleValue: 800,
      baseGrossIncome: 430,
      baseOperatingCost: 170,
      upgradeLevel: 0,
      upgrades: [
        {
          level: 1,
          name: 'Climate-Controlled Glasshouses',
          cost: 480,
          grossDelta: 175,
          costDelta: 40,
          resaleValue: 335,
        },
        {
          level: 2,
          name: 'Automated Cold-Pack Export Line',
          cost: 720,
          grossDelta: 260,
          costDelta: 60,
          resaleValue: 500,
        },
      ],
      activePostureId: 'fresh_direct',
      sectorPostures: makePostures('farming'),
      capacityUnits: 2,
      allocatedCapacity: 0,
      deferredPayouts: [],
      condition: 'strained',
      proprietorName: patch.businesses.redbrick_tannery.proprietorName,
      proprietorRole: patch.businesses.redbrick_tannery.proprietorRole,
      proprietorPortrait: 'hector',
      proprietorConcern:
        'Worried environmental inspectors will fine his runoff settling ponds unless an old drainage complaint is cleared.',
      proprietorReaction:
        'Hector welcomes reliable family capital so long as irrigation runoff stays compliant.',
      counterOfferDiscount: 160,
      counterOfferStipendPerRound: 40,
      counterOfferRounds: 5,
      counterOfferLabel:
        'Pay $160 less upfront in exchange for a $40/round water-filtration stipend for 5 rounds ($200 total obligation).',
      disruption: {
        id: 'tannery_drainage',
        kind: 'drainage_complaint',
        title: 'Water-Board Runoff Notice',
        summary:
          'Environmental inspectors threaten a greenhouse curtailment until filtration compliance or fees are filed (-$50 gross/round).',
        incomePenalty: 50,
        repairCost: 190,
        investigatedRepairCost: 100,
        settleCost: 180,
        counterSettleCost: 90,
        counterTradeOffLabel: 'Pay $90 now and cover a $35/rd filtration levy for 3 rounds ($105 obligation).',
        counterStipendPerRound: 35,
        counterStipendRounds: 3,
        investigated: false,
        investigationFinding:
          'Silas proved the nutrient runoff came from an upstream municipal culvert—filing the survey drops compliance costs to $100.',
        fundedByRival: false,
        supportsTeamDeployment: false,
      },
      playerPurchaseDiscount: 0,
      playerLoyaltyBonus: 0,
      verifiedFacts: [
        'Water-board runoff notice currently trims -$50/rd gross output.',
        'Anchor supplier for the regional Perishable Export Harvest Contract.',
      ],
      unknowns: [
        'Whether runoff originated from Hector’s greenhouses or an upstream municipal culvert.',
      ],
      hexCoord: patch.businesses.redbrick_tannery.hexCoord,
      mapPos: matchMode === 'four_family' ? { x: 640, y: 470 } : { x: 545, y: 365 },
    },
    ironworks_depot: {
      id: 'ironworks_depot',
      name: patch.businesses.ironworks_depot.name,
      shortName: patch.businesses.ironworks_depot.shortName,
      districtId: 'foundry_ward',
      sector: 'real_estate',
      zoneKind: 'residential',
      owner: 'independent',
      ownerClan: 'independent',
      operatorClan: 'independent',
      ownershipStakes: {},
      purchasePrice: 1150 + variance(),
      baseResaleValue: 960,
      baseGrossIncome: 510,
      baseOperatingCost: 200,
      upgradeLevel: 0,
      upgrades: [
        {
          level: 1,
          name: 'Mixed-Use Atrium & Retail Ground',
          cost: 580,
          grossDelta: 210,
          costDelta: 50,
          resaleValue: 405,
        },
        {
          level: 2,
          name: 'Penthouse & Corporate Wing',
          cost: 850,
          grossDelta: 310,
          costDelta: 75,
          resaleValue: 595,
        },
      ],
      activePostureId: 'balanced_leases',
      sectorPostures: makePostures('real_estate'),
      capacityUnits: 2,
      allocatedCapacity: 0,
      deferredPayouts: [],
      condition: 'disrupted',
      proprietorName: patch.businesses.ironworks_depot.proprietorName,
      proprietorRole: patch.businesses.ironworks_depot.proprietorRole,
      proprietorPortrait: 'miriam',
      proprietorConcern:
        'Refuses to sign new corporate leases until disputed commercial occupancy permits and loading access are cleared.',
      proprietorReaction:
        'Miriam holds strong tenant demand, stalled by two disputed municipal loading bay citations.',
      counterOfferDiscount: 200,
      counterOfferStipendPerRound: 50,
      counterOfferRounds: 5,
      counterOfferLabel:
        'Pay $200 less upfront in exchange for a $50/round tenant upkeep guarantee for 5 rounds ($250 total obligation).',
      disruption: {
        id: 'ironworks_wagons',
        kind: 'missing_wagons',
        title: 'Occupancy & Service Wing Hold',
        summary:
          'Two residential wings and service bays sit vacant under an unresolved occupancy citation (-$110 gross/round).',
        incomePenalty: 110,
        repairCost: 270,
        investigatedRepairCost: 150,
        settleCost: 250,
        counterSettleCost: 140,
        counterTradeOffLabel: 'Pay $140 now and split inspection retrofits at $40/rd for 3 rounds ($120 obligation).',
        counterStipendPerRound: 40,
        counterStipendRounds: 3,
        investigated: false,
        investigationFinding:
          'Silas discovered the occupancy hold stemmed from an expired signage filing—clearing it directly costs just $150.',
        fundedByRival: false,
        supportsTeamDeployment: false,
      },
      playerPurchaseDiscount: 0,
      playerLoyaltyBonus: 0,
      verifiedFacts: [
        'Highest gross real-estate holding ($510/rd intact), currently hampered by vacant wings (-$110/rd).',
      ],
      unknowns: [
        'Why city building clerks delayed releasing the North Wing occupancy certificate.',
      ],
      hexCoord: patch.businesses.ironworks_depot.hexCoord,
      mapPos: matchMode === 'four_family' ? { x: 425, y: 195 } : { x: 645, y: 270 },
    },
  };

  if (matchMode === 'four_family') {
    for (const item of FOUR_FAMILY_EXTRA_BUSINESSES) {
      const assignedClan: ClanId | 'independent' =
        item.anchorIndex === 2
          ? clan3
          : item.anchorIndex === 3
            ? clan4
            : 'independent';
      const ownerType = assignedClan === 'independent' ? 'independent' : 'rival';
      const clanLabel = assignedClan !== 'independent' ? CLAN_SPECS[assignedClan].familyName : '';

      businesses[item.id] = {
        id: item.id,
        name: item.name,
        shortName: item.shortName,
        districtId: item.districtId,
        sector: item.sector,
        zoneKind: item.zoneKind,
        owner: ownerType,
        ownerClan: assignedClan,
        operatorClan: assignedClan,
        ownershipStakes: assignedClan === 'independent' ? {} : { [assignedClan]: 100 },
        purchasePrice: item.purchasePrice + (assignedClan === 'independent' ? variance() : 0),
        baseResaleValue: item.baseResale,
        baseGrossIncome: item.baseGross,
        baseOperatingCost: item.baseOp,
        upgradeLevel: 0,
        upgrades: [
          {
            level: 1,
            name: 'Modern Capacity Expansion',
            cost: Math.round(item.purchasePrice * 0.52),
            grossDelta: Math.round(item.baseGross * 0.38),
            costDelta: 35,
            resaleValue: Math.round(item.purchasePrice * 0.36),
          },
          {
            level: 2,
            name: 'Flagship Automation Suite',
            cost: Math.round(item.purchasePrice * 0.78),
            grossDelta: Math.round(item.baseGross * 0.56),
            costDelta: 60,
            resaleValue: Math.round(item.purchasePrice * 0.54),
          },
        ],
        activePostureId: makePostures(item.sector)[0].id,
        sectorPostures: makePostures(item.sector),
        capacityUnits: 2,
        allocatedCapacity: 0,
        deferredPayouts: [],
        condition: 'intact',
        proprietorName: item.proprietorName,
        proprietorRole: item.proprietorRole,
        proprietorPortrait: item.portrait,
        proprietorConcern:
          assignedClan === 'independent'
            ? 'Weighing expansion bids across the four port families.'
            : `Maintains strict commercial ledgers under ${clanLabel}.`,
        proprietorReaction:
          assignedClan === 'independent'
            ? `${item.proprietorName} keeps operations steady and books open to credible offers.`
            : `${item.proprietorName} reports daily operating margins directly to ${clanLabel}.`,
        counterOfferDiscount: Math.min(160, Math.round(item.purchasePrice * 0.16)),
        counterOfferStipendPerRound: 40,
        counterOfferRounds: 5,
        counterOfferLabel: `Pay $${Math.min(160, Math.round(item.purchasePrice * 0.16))} less upfront with a $40/round guarantee for 5 rounds.`,
        disruption: null,
        playerPurchaseDiscount: 0,
        playerLoyaltyBonus: 0,
        verifiedFacts: [
          assignedClan === 'independent'
            ? `Independent ${item.sector.replace('_', ' ')} holding yielding +$${item.baseGross - item.baseOp}/rd net.`
            : `Controlled by ${clanLabel} (+$${item.baseGross - item.baseOp}/rd net).`,
        ],
        unknowns: [
          assignedClan === 'independent'
            ? 'Competing families may bid for district synergy next round.'
            : `${clanLabel}’s medium-term expansion targets in adjacent districts.`,
        ],
        hexCoord: item.hexCoord,
        mapPos: item.mapPos,
      };
    }
  }

  return businesses;
}

export function buildOpeningObligations(
  familyProfileId: FamilyProfileId
): Obligation[] {
  const spec = FAMILY_PROFILES[familyProfileId];
  if (!spec.startingObligation) return [];
  return [
    {
      id: `starting_ob_${familyProfileId}`,
      owner: 'player',
      ownerClan: spec.clanId,
      title: spec.startingObligation.title,
      description: spec.startingObligation.description,
      amountPerRound: spec.startingObligation.amountPerRound,
      roundsRemaining: spec.startingObligation.roundsRemaining,
      endgamePenalty: 0,
      fulfilled: false,
      broken: false,
    },
  ];
}

export function buildInitialFamilies(
  playerClan: ClanId,
  rivalClan: ClanId,
  familyProfileId: FamilyProfileId,
  matchMode: MatchMode
): {
  families: Record<ClanId, FamilyActorState>;
  activeClanOrder: ClanId[];
} {
  const profile = FAMILY_PROFILES[familyProfileId];
  const activeClanOrder: ClanId[] =
    matchMode === 'two_family'
      ? [playerClan, rivalClan]
      : [playerClan, rivalClan, ...CLAN_ORDER.filter((c) => c !== playerClan && c !== rivalClan)];

  const families = {} as Record<ClanId, FamilyActorState>;
  for (const clanId of CLAN_ORDER) {
    const spec = CLAN_SPECS[clanId];
    families[clanId] = {
      clanId,
      familyName: spec.familyName,
      headName: spec.headName,
      personality: spec.personality,
      cash: clanId === playerClan ? profile.startingCash : profile.rivalStartingCash,
      opCostReduction: 0,
      disputesFundedCount: 0,
      policeAttention: 12,
      auditShield: false,
      lastMoves: [],
    };
  }

  return { families, activeClanOrder };
}

export function buildInitialDiplomacy(
  playerClan: ClanId
): Record<ClanId, FamilyDiplomacyRelation> {
  const rels = {} as Record<ClanId, FamilyDiplomacyRelation>;
  const notes: Record<ClanId, { envoyName: string; envoyNote: string; standing: number }> = {
    bellini: {
      envoyName: 'Lorenzo Bellini',
      envoyNote: 'Values bonded maritime charters and clean payment schedules.',
      standing: 10,
    },
    valenti: {
      envoyName: 'Beatrice Valenti',
      envoyNote: 'Guarded on civic districts; responds to fair leases or credible deterrence.',
      standing: -10,
    },
    ferraro: {
      envoyName: 'Giacomo Ferraro',
      envoyNote: 'Respects firm security commitments and punctual pier coordination.',
      standing: 0,
    },
    moretti: {
      envoyName: 'Silvio Moretti',
      envoyNote: 'Pragmatic broker open to joint ventures, swaps, and commercial access pacts.',
      standing: 5,
    },
  };

  for (const clanId of CLAN_ORDER) {
    rels[clanId] = {
      clanId,
      standing: clanId === playerClan ? 100 : notes[clanId].standing,
      truceRoundsRemaining: 0,
      lastContactRound: 0,
      envoyName: notes[clanId].envoyName,
      envoyNote: notes[clanId].envoyNote,
    };
  }
  return rels;
}

export function buildInitialRecruits(): RecruitProfile[] {
  return [
    {
      id: 'rec_lena_shipping',
      name: 'Lena Kowalski',
      role: 'Port Logistics Coordinator',
      portraitKey: 'nora',
      specialtySector: 'shipping',
      hireCost: 110,
      wagePerRound: 25,
      strengthSummary: '+$70/rd net freight yield & faster quay dispatch on assigned Shipping holdings.',
      netBonusPerRound: 70,
      riskTrait: 'overzealous',
      riskDescription: 'Overzealous: pushes dock crews hard if given an Aggressive Margin mandate (+Police Attention risk).',
      status: 'candidate',
      assignedBusinessId: null,
      loyalty: 72,
      fatigue: 15,
      level: 1,
      mandate: {
        discretion: 'balanced',
        prohibitUnlicensedForce: true,
        reportingCadence: 'every_round',
      },
    },
    {
      id: 'rec_devon_storage',
      name: 'Devon Thorne',
      role: 'Cold-Chain Engineer',
      portraitKey: 'tomasz',
      specialtySector: 'storage',
      hireCost: 105,
      wagePerRound: 25,
      strengthSummary: '+$65/rd reefer throughput and tighter temperature compliance on Storage sites.',
      netBonusPerRound: 65,
      riskTrait: 'cautious_slow',
      riskDescription: 'Cautious & Slow: flags minor compliance holds conservatively before expanding throughput.',
      status: 'candidate',
      assignedBusinessId: null,
      loyalty: 78,
      fatigue: 10,
      level: 1,
      mandate: {
        discretion: 'strict_charter',
        prohibitUnlicensedForce: true,
        reportingCadence: 'every_round',
      },
    },
    {
      id: 'rec_sofia_farming',
      name: 'Sofia Alverez',
      role: 'Hydroponics & Export Planner',
      portraitKey: 'hector',
      specialtySector: 'farming',
      hireCost: 95,
      wagePerRound: 20,
      strengthSummary: '+$60/rd crop yield and steadier export packing on Farming holdings.',
      netBonusPerRound: 60,
      riskTrait: 'union_sympathetic',
      riskDescription: 'Crew-First Advocate: expects fair wages; loyalty drops quickly if bonuses are withheld during disputes.',
      status: 'candidate',
      assignedBusinessId: null,
      loyalty: 74,
      fatigue: 12,
      level: 1,
      mandate: {
        discretion: 'balanced',
        prohibitUnlicensedForce: true,
        reportingCadence: 'every_round',
      },
    },
    {
      id: 'rec_tariq_construction',
      name: 'Tariq Mansour',
      role: 'Civil Site Superintendent',
      portraitKey: 'gideon',
      specialtySector: 'construction',
      hireCost: 125,
      wagePerRound: 30,
      strengthSummary: '+$80/rd civil contract margin on Construction yards.',
      netBonusPerRound: 80,
      riskTrait: 'underpaid',
      riskDescription: 'Ambitious Earner: demands retention bonuses or promotion when fatigue climbs.',
      status: 'candidate',
      assignedBusinessId: null,
      loyalty: 66,
      fatigue: 18,
      level: 1,
      mandate: {
        discretion: 'balanced',
        prohibitUnlicensedForce: true,
        reportingCadence: 'exceptions_only',
      },
    },
    {
      id: 'rec_hannah_retail',
      name: 'Hannah Park',
      role: 'Wholesale Merchandiser',
      portraitKey: 'clara_valen',
      specialtySector: 'retail',
      hireCost: 115,
      wagePerRound: 25,
      strengthSummary: '+$75/rd wholesale clearing margin on Retail & Wholesale sites.',
      netBonusPerRound: 75,
      riskTrait: 'political_leak',
      riskDescription: 'Talkative Broker: gossip around municipal clerks raises scrutiny if Police Attention climbs.',
      status: 'candidate',
      assignedBusinessId: null,
      loyalty: 70,
      fatigue: 14,
      level: 1,
      mandate: {
        discretion: 'balanced',
        prohibitUnlicensedForce: true,
        reportingCadence: 'every_round',
      },
    },
    {
      id: 'rec_vito_realestate',
      name: 'Vito DeLuca',
      role: 'Commercial Leasing Agent',
      portraitKey: 'miriam',
      specialtySector: 'real_estate',
      hireCost: 120,
      wagePerRound: 30,
      strengthSummary: '+$80/rd occupancy & corporate rent capture on Real Estate holdings.',
      netBonusPerRound: 80,
      riskTrait: 'overzealous',
      riskDescription: 'Hard-Nosed Collector: aggressive eviction pressure can trigger tenant complaints.',
      status: 'candidate',
      assignedBusinessId: null,
      loyalty: 68,
      fatigue: 16,
      level: 1,
      mandate: {
        discretion: 'strict_charter',
        prohibitUnlicensedForce: true,
        reportingCadence: 'every_round',
      },
    },
  ];
}

export function buildInitialPolitics(
  matchMode: MatchMode,
  maxRounds: CampaignDuration
): PoliticsState {
  const targetHoldings = matchMode === 'four_family' ? 4 : 3;
  const deadline = maxRounds === 20 ? 11 : 7;

  return {
    policeAttention: 12,
    lastCauseNote: 'Routine port licensing baseline. No municipal flags active.',
    complianceSurchargeActive: false,
    hearingActive: false,
    restrictionCooldownRounds: 0,
    officials: [
      {
        id: 'off_harbormaster',
        name: 'Harbormaster Evelyn Lin',
        role: 'Port Authority & Marine Berths',
        department: 'Harbour Operations',
        standing: 10,
        permitFee: 140,
        activePermitRounds: 0,
        stanceNote: 'Permit cuts Shipping & Cold Storage operating overhead by -$35/rd per site for 4 rounds.',
      },
      {
        id: 'off_alderman',
        name: 'Alderman Arthur Pendelton',
        role: 'Zoning & Municipal Works Chair',
        department: 'Civic Planning',
        standing: 5,
        permitFee: 150,
        activePermitRounds: 0,
        stanceNote: 'Zoning Variance cuts Real Estate & Construction overhead by -$35/rd per site and trims -3 Attention/rd.',
      },
      {
        id: 'off_inspector',
        name: 'Inspector Carla Ortiz',
        role: 'Trade Compliance & Labor Board',
        department: 'Municipal Enforcement',
        standing: 0,
        permitFee: 130,
        activePermitRounds: 0,
        stanceNote: 'Compliance Fast-Track shields against Police Attention surcharges & hearing fines for 4 rounds.',
      },
    ],
    storyline: {
      id: 'story_cold_chain_accord',
      title: 'Port Authority Cold-Chain Modernization Accord',
      officialId: 'off_harbormaster',
      officialName: 'Harbormaster Evelyn Lin',
      stage: 'offered',
      committedClan: null,
      deadlineRound: deadline,
      targetOwnedHoldings: targetHoldings,
      rewardCash: 420,
      policeRelief: 18,
      summary: `Maintain at least ${targetHoldings} controlled holdings and keep Police Attention at 45 or below by Round ${deadline} to collect a +$420 municipal grant and -18 Police Attention.`,
    },
  };
}

export function buildInitialConnectedContract(
  maxRounds: CampaignDuration
): ConnectedContractState {
  const deadlineRound = maxRounds === 20 ? 9 : 6;
  return {
    id: 'contract_export_perishable_harvest',
    title: 'Perishable Export Harvest Charter',
    clientName: 'Vanguard Maritime Produce',
    farmBusinessId: 'redbrick_tannery',
    status: 'offered',
    requiredShippingUnits: 2,
    requiredStorageUnits: 2,
    grossReward: 560,
    deliveryRounds: 2,
    roundsRemaining: 2,
    deadlineRound,
    spotShippingCost: 115,
    spotStorageCost: 100,
    shippingSource: 'none',
    storageSource: 'none',
    shippingBusinessId: null,
    storageBusinessId: null,
    awardedClan: null,
    askedQuestionIds: [],
    spoilageRiskNote:
      'Requires 2 Shipping units + 2 Cold Storage units across 2 rounds. You may combine owned sites, commercial service leases, or spot charters—no full-chain monopoly required.',
  };
}

export function buildRoundVisitors(params: {
  round: number;
  mapId: MapId;
  rivalFamilyName: string;
  businesses: Record<BusinessId, Business>;
  investigateCost: number;
  slipwayActive: boolean;
  slipwayResolved: boolean;
  connectedContract?: ConnectedContractState | null;
  politics?: PoliticsState;
}): VisitorAudience[] {
  const {
    round,
    mapId,
    rivalFamilyName,
    businesses,
    investigateCost,
    slipwayActive,
    slipwayResolved,
    connectedContract,
    politics,
  } = params;
  const visitors: VisitorAudience[] = [];

  if (round === 1) {
    const farms = businesses.redbrick_tannery;
    const quay = businesses.saltwind_chandlery;
    const civil = businesses.veridian_stoneworks;

    visitors.push({
      id: `vis_r1_hector`,
      round: 1,
      kind: 'opening_problem',
      visitorName: farms.proprietorName,
      visitorRole: `${farms.proprietorRole} · ${farms.name}`,
      portraitKey: 'hector',
      businessId: 'redbrick_tannery',
      headline: `Runoff Notice Threatens ${farms.shortName}`,
      plea: `"Inspectors served a water-board runoff notice on our greenhouses this morning, trimming -$50/round while buyers circle. Back the title—or settle the complaint—and our next export harvest can feed your port cold-chain."`,
      confirmedFacts: [
        `Asking price is $${farms.purchasePrice}; net income is +$${farms.baseGrossIncome - farms.baseOperatingCost - 50}/rd while strained (+$${farms.baseGrossIncome - farms.baseOperatingCost}/rd intact).`,
        'Farming posture can also shift into a 2-round Export Crop Cycle (+$180 delayed harvest payout).',
      ],
      uncertainties: [
        'Whether nutrient runoff came from Hector’s catch-basins or an upstream culvert.',
        `Whether ${rivalFamilyName} brokers intend to bid on outer farming deeds next round.`,
      ],
      questions: [
        {
          id: 'q_hector_runoff',
          label: 'Ask whether his greenhouse catch-basins leaked.',
          answer:
            '"Not a drop since autumn! Our recirculation loops were certified in October—the discharge came down the municipal culvert above the flats."',
          revealsFact: 'Hector reports closed recirculation loops; runoff likely comes from upstream.',
          clearsUncertainty: 'Confirmed October closed-loop water certification.',
        },
        {
          id: 'q_hector_terms',
          label: 'Ask what terms he needs to sign a clean deed today.',
          answer: `"I’m asking $${farms.purchasePrice} outright, or $${farms.purchasePrice - farms.counterOfferDiscount} upfront with a $${farms.counterOfferStipendPerRound}/rd filtration guarantee so our growers stay paid."`,
          revealsFact: `Proprietor accepts $${farms.purchasePrice - farms.counterOfferDiscount} + stipend counterproposal.`,
        },
      ],
      askedQuestionIds: [],
      actions: [
        {
          id: 'act_hector_buy',
          kind: 'open_buy',
          label: `Negotiate Deed (${farms.shortName})`,
          detail: 'Compare asking price, partial stake, or counteroffer.',
          cashCost: 0,
          actionCost: 1,
          businessId: 'redbrick_tannery',
          variant: 'primary',
        },
        {
          id: 'act_hector_investigate',
          kind: 'investigate_business',
          label: `Send Silas to Survey Culvert ($${investigateCost})`,
          detail: 'Verify upstream runoff before committing repair capital.',
          cashCost: investigateCost,
          actionCost: 1,
          businessId: 'redbrick_tannery',
          variant: 'secondary',
        },
        {
          id: 'act_hector_defer',
          kind: 'dismiss_visitor',
          label: 'Note & Dismiss to Queue',
          detail: 'Keep actions free and hear the next visitor ($0 / 0 actions).',
          cashCost: 0,
          actionCost: 0,
          variant: 'outline',
        },
      ],
      resolved: false,
    });

    visitors.push({
      id: `vis_r1_nora`,
      round: 1,
      kind: 'proprietor_plea',
      visitorName: quay.proprietorName,
      visitorRole: `${quay.proprietorRole} · ${quay.name}`,
      portraitKey: 'nora',
      businessId: 'saltwind_chandlery',
      headline: `Paired Waterfront Shipping at ${quay.shortName}`,
      plea: `"Export reefers dock next week. Since your house already runs ${businesses.harbor_coldhouse.shortName}, pairing our feeder berths completes the Old Quay corridor and secures 2 Shipping units before ${rivalFamilyName} bids."`,
      confirmedFacts: [
        `Asking price: $${quay.purchasePrice} (or $${quay.purchasePrice - quay.counterOfferDiscount} + $${quay.counterOfferStipendPerRound}/rd × ${quay.counterOfferRounds} rds).`,
        'Provides 2 Shipping capacity units; owning both Old Quay sites unlocks the district improvement (+$160/rd gross).',
      ],
      uncertainties: [
        'Dock stevedore ring led by Dante Reyes has threatened informal slipway tolls.',
      ],
      questions: [
        {
          id: 'q_nora_stevedores',
          label: 'Ask who is behind the talk of slipway tolls.',
          answer:
            '"Dante Reyes’s harbor crew has been hanging around Slipway 4. So far it’s only threats—if we lock berths early, they may stay off the apron."',
          revealsFact: 'Dante Reyes’s stevedores are eyeing Slipway 4 ahead of export shipping.',
        },
      ],
      askedQuestionIds: [],
      actions: [
        {
          id: 'act_nora_buy',
          kind: 'open_buy',
          label: `Negotiate Deed (${quay.shortName})`,
          detail: 'Inspect asking price, stake option, or counteroffer.',
          cashCost: 0,
          actionCost: 1,
          businessId: 'saltwind_chandlery',
          variant: 'primary',
        },
        {
          id: 'act_nora_map',
          kind: 'inspect_map',
          label: 'Inspect Territory Map',
          detail: 'Check port logistics alignment ($0 / 0 actions).',
          cashCost: 0,
          actionCost: 0,
          businessId: 'saltwind_chandlery',
          variant: 'outline',
        },
        {
          id: 'act_nora_defer',
          kind: 'dismiss_visitor',
          label: 'Keep Under Advisement',
          detail: 'Move to next visitor without spending actions.',
          cashCost: 0,
          actionCost: 0,
          variant: 'outline',
        },
      ],
      resolved: false,
    });

    visitors.push({
      id: `vis_r1_gideon`,
      round: 1,
      kind: 'broker_offer',
      visitorName: civil.proprietorName,
      visitorRole: `${civil.proprietorRole} · ${civil.name}`,
      portraitKey: 'gideon',
      businessId: 'veridian_stoneworks',
      headline: `Disputed Permit Reassessment at ${civil.shortName}`,
      plea: `"A municipal clerk slapped a double zoning bill on my concrete yard right as ${rivalFamilyName} began scouting commercial districts. Help me verify the seal or step in as owner."`,
      confirmedFacts: [
        `Active permit hold trims -$70/rd from ${civil.shortName}’s $460 gross.`,
      ],
      uncertainties: [
        `Whether the zoning clerk acted on city orders or ${rivalFamilyName}’s quiet retainer.`,
      ],
      questions: [
        {
          id: 'q_gideon_stamp',
          label: 'Inspect the reassessment seal Gideon brought.',
          answer:
            '"Look at the filing stamp—two digits are altered without the City Planning counter-seal. Silas could trace that ink in one afternoon."',
          revealsFact: 'Reassessment document lacks the Planning counter-seal.',
        },
      ],
      askedQuestionIds: [],
      actions: [
        {
          id: 'act_gideon_inv',
          kind: 'investigate_business',
          label: `Verify Forged Seal ($${investigateCost})`,
          detail: 'Cuts resolution cost once proven.',
          cashCost: investigateCost,
          actionCost: 1,
          businessId: 'veridian_stoneworks',
          variant: 'secondary',
        },
        {
          id: 'act_gideon_buy',
          kind: 'open_buy',
          label: `Negotiate Deed (${civil.shortName})`,
          detail: 'Review full deed or equity stake terms.',
          cashCost: 0,
          actionCost: 1,
          businessId: 'veridian_stoneworks',
          variant: 'primary',
        },
        {
          id: 'act_gideon_defer',
          kind: 'dismiss_visitor',
          label: 'Hear Later',
          detail: 'Return to queue ($0 / 0 actions).',
          cashCost: 0,
          actionCost: 0,
          variant: 'outline',
        },
      ],
      resolved: false,
    });

    return visitors;
  }

  // Round 2+: Tactical incident first if active
  const chandlery = businesses.saltwind_chandlery;
  if (slipwayActive && !slipwayResolved && chandlery.disruption) {
    visitors.push({
      id: `vis_r${round}_nora_crisis`,
      round,
      kind: 'tactical_incident',
      visitorName: chandlery.proprietorName,
      visitorRole: `${chandlery.proprietorRole} · ${MAP_CONFIGS[mapId].tacticalSiteName}`,
      portraitKey: 'nora',
      businessId: 'saltwind_chandlery',
      headline: `Emergency: Chains Across ${chandlery.shortName} & Six Crew Inside`,
      plea: `"Dante Reyes’s armed stevedores chained the terminal gate before dawn! Six dispatchers are trapped in the north office while freight sits frozen (-$120/rd). Will you settle their toll or send Commander Marcus’s squads?"`,
      confirmedFacts: [
        'Front Gate (B2) is chained with opposing pickets in the Loading Bay.',
        'Six staff are sheltered in North Office; the narrow north service alley appears open.',
        `Commercial blockade costs -$120/rd until resolved (Due end of Round ${chandlery.disruption.deadlineRound ?? 4}).`,
      ],
      uncertainties: [
        'Number and role of defenders stacked behind South Cargo containers.',
        'Whether Dante Reyes will accept a lesser berth fee at parley.',
      ],
      questions: [
        {
          id: 'q_nora_alley',
          label: 'Ask about the narrow north service alley behind the terminal.',
          answer:
            '"The side door into my north office isn’t chained—just narrow stone flagstones. A nimble scout team can slip past the main gate."',
          revealsFact: 'North Service Alley connects directly to North Office without passing the chained front gate.',
          clearsUncertainty: 'Confirmed an unchained side door links North Office to the Service Alley.',
        },
        {
          id: 'q_nora_dante',
          label: 'Ask what Dante Reyes actually wants.',
          answer:
            '"Dante demands cash and berth privileges—$220+ if he senses panic, or less if he sees our squads holding real leverage on the quay."',
          revealsFact: 'Dante Reyes respects positional leverage; parleying after securing positions drops his floor.',
        },
      ],
      askedQuestionIds: [],
      actions: [
        {
          id: 'act_tactical_deploy',
          kind: 'open_tactical_briefing',
          label: `Brief & Deploy Squads ($${chandlery.disruption.conflictEntryCost ?? 180})`,
          detail: 'Open Tactical Briefing to stage squads at A1/B1/C1 and direct the rescue.',
          cashCost: chandlery.disruption.conflictEntryCost ?? 180,
          actionCost: 1,
          businessId: 'saltwind_chandlery',
          variant: 'primary',
        },
        {
          id: 'act_tactical_dispute',
          kind: 'open_dispute',
          label: `Negotiate Peaceful Settlement ($${chandlery.disruption.counterSettleCost}–$${chandlery.disruption.settleCost})`,
          detail: 'Settle Dante Reyes’s toll diplomatically without risking crew strain.',
          cashCost: 0,
          actionCost: 1,
          businessId: 'saltwind_chandlery',
          variant: 'secondary',
        },
        {
          id: 'act_tactical_investigate',
          kind: 'investigate_business',
          label: `Audit Expired Permit ($${investigateCost})`,
          detail: 'Silas checks port toll permits before paying or fighting.',
          cashCost: investigateCost,
          actionCost: 1,
          businessId: 'saltwind_chandlery',
          variant: 'outline',
        },
      ],
      resolved: false,
    });
  }

  // Round 2+: Connected Perishable Harvest Contract offer while still open
  if (connectedContract && connectedContract.status === 'offered' && round <= connectedContract.deadlineRound) {
    visitors.push({
      id: `vis_r${round}_contract_harvest`,
      round,
      kind: 'supply_chain_offer',
      visitorName: 'Vanguard Export Broker',
      visitorRole: `${connectedContract.clientName} · Supply-Chain Tender`,
      portraitKey: 'clara_valen',
      businessId: connectedContract.farmBusinessId,
      headline: `Tender Open: ${connectedContract.title} (+$${connectedContract.grossReward} Gross)`,
      plea: `"We need 2 Shipping units and 2 Cold Storage units across ${connectedContract.deliveryRounds} rounds to move fresh regional harvests before Round ${connectedContract.deadlineRound} closes. You can fulfill links via owned sites, family service leases, or spot charters—but competing families are eyeing this tender."`,
      confirmedFacts: [
        `Gross payout: +$${connectedContract.grossReward} across ${connectedContract.deliveryRounds} rounds once both capacity links are booked.`,
        `Spot charter rates if unowned: Shipping $${connectedContract.spotShippingCost}, Cold Storage $${connectedContract.spotStorageCost}.`,
      ],
      uncertainties: [
        'Whether a rival family will lock the charter at settlement if left unbooked.',
      ],
      questions: [
        {
          id: 'q_contract_spoilage',
          label: 'Ask whether owning the entire farm-to-ship chain is mandatory.',
          answer:
            '"Not at all—we care about verified capacity! Pair owned terminals, commercial service leases with another house, or spot market charters."',
          revealsFact: 'Supply-chain contract accepts any mix of owned sites, commercial leases, or spot charters.',
        },
      ],
      askedQuestionIds: [],
      actions: [
        {
          id: 'act_open_contract',
          kind: 'open_contract',
          label: 'Configure & Accept Contract',
          detail: 'Book Shipping & Cold Storage links (owned, leased, or spot charter).',
          cashCost: 0,
          actionCost: 1,
          variant: 'primary',
        },
        {
          id: 'act_defer_contract',
          kind: 'dismiss_visitor',
          label: 'Keep Under Advisement',
          detail: 'Open anytime from Headquarters Supply Chain panel.',
          cashCost: 0,
          actionCost: 0,
          variant: 'outline',
        },
      ],
      resolved: false,
    });
  }

  // Round 3+: Official Storyline Summons if still offered
  if (politics && politics.storyline.stage === 'offered' && round >= 3 && round <= politics.storyline.deadlineRound) {
    visitors.push({
      id: `vis_r${round}_official_accord`,
      round,
      kind: 'official_summons',
      visitorName: politics.storyline.officialName,
      visitorRole: 'Port Authority · Municipal Accord',
      portraitKey: 'clara',
      headline: `Civic Accord Open: Cold-Chain Modernization (+$${politics.storyline.rewardCash})`,
      plea: `"City Hall will award a +$${politics.storyline.rewardCash} modernization grant and clear -${politics.storyline.policeRelief} Police Attention to the house that holds ${politics.storyline.targetOwnedHoldings}+ clean properties (Attention <= 45) by Round ${politics.storyline.deadlineRound}."`,
      confirmedFacts: [
        `Target: ${politics.storyline.targetOwnedHoldings}+ controlled holdings & Police Attention <= 45 at Round ${politics.storyline.deadlineRound}.`,
        `Current Police Attention: ${politics.policeAttention}/100.`,
      ],
      uncertainties: [
        'Other families may commit to this civic tender starting next round.',
      ],
      questions: [],
      askedQuestionIds: [],
      actions: [
        {
          id: 'act_open_politics',
          kind: 'open_politics',
          label: 'Open Politics & Permits Desk',
          detail: 'Commit to the Cold-Chain Accord or request municipal permits.',
          cashCost: 0,
          actionCost: 0,
          variant: 'primary',
        },
        {
          id: 'act_defer_official',
          kind: 'dismiss_visitor',
          label: 'Acknowledge Summons',
          detail: 'Access Politics Desk anytime from the top bar.',
          cashCost: 0,
          actionCost: 0,
          variant: 'outline',
        },
      ],
      resolved: false,
    });
  }

  // Include remaining disrupted or independent businesses (prioritize core + unsettled)
  const candidateIds = Object.keys(businesses);
  for (const id of candidateIds) {
    if (visitors.length >= 4) break;
    const b = businesses[id];
    if (b.owner === 'rival') continue;
    if (visitors.some((v) => v.businessId === id)) continue;

    if (b.disruption) {
      visitors.push({
        id: `vis_r${round}_${id}_disp`,
        round,
        kind: 'proprietor_plea',
        visitorName: b.proprietorName,
        visitorRole: `${b.proprietorRole} · ${b.name}`,
        portraitKey: b.proprietorPortrait,
        businessId: id,
        headline: `${b.disruption.title} at ${b.shortName}`,
        plea: `"${b.proprietorConcern} This stoppage bleeds -$${b.disruption.incomePenalty}/round—how would your family prefer we settle it?"`,
        confirmedFacts: [
          `Disruption penalty: -$${b.disruption.incomePenalty}/rd (${b.owner === 'player' ? 'reducing your revenue' : 'weighing down deed value'}).`,
          b.disruption.investigated
            ? `Silas verified: ${b.disruption.investigationFinding}`
            : `Direct resolution costs $${b.disruption.settleCost} (or investigate for $${investigateCost} first).`,
        ],
        uncertainties: b.unknowns,
        questions: [
          {
            id: `q_${id}_r${round}`,
            label: `Ask ${b.proprietorName} what sparked the disruption.`,
            answer: `"${b.proprietorReaction}"`,
            revealsFact: b.proprietorReaction,
          },
        ],
        askedQuestionIds: [],
        actions: [
          ...(b.owner === 'player'
            ? [
                {
                  id: `act_rep_${id}`,
                  kind: 'repair_business' as const,
                  label: `Clear Stoppage ($${b.disruption.investigated ? b.disruption.investigatedRepairCost : b.disruption.repairCost})`,
                  detail: 'Restore full intact revenue immediately.',
                  cashCost: b.disruption.investigated ? b.disruption.investigatedRepairCost : b.disruption.repairCost,
                  actionCost: 1,
                  businessId: id,
                  variant: 'primary' as const,
                },
              ]
            : [
                {
                  id: `act_buy_${id}`,
                  kind: 'open_buy' as const,
                  label: `Negotiate Deed (${b.shortName})`,
                  detail: 'Open full acquisition, equity stake, or counterterms.',
                  cashCost: 0,
                  actionCost: 1,
                  businessId: id,
                  variant: 'primary' as const,
                },
              ]),
          {
            id: `act_disp_${id}`,
            kind: 'open_dispute',
            label: `Negotiate Settlement ($${b.disruption.counterSettleCost}–$${b.disruption.settleCost})`,
            detail: 'Review full settlement vs structured counterterms.',
            cashCost: 0,
            actionCost: 1,
            businessId: id,
            variant: 'secondary',
          },
          ...(!b.disruption.investigated
            ? [
                {
                  id: `act_inv_${id}`,
                  kind: 'investigate_business' as const,
                  label: `Investigate Cause ($${investigateCost})`,
                  detail: 'Uncover root cause and cut settlement fees.',
                  cashCost: investigateCost,
                  actionCost: 1,
                  businessId: id,
                  variant: 'outline' as const,
                },
              ]
            : []),
        ],
        resolved: false,
      });
    } else if (b.owner === 'independent') {
      visitors.push({
        id: `vis_r${round}_${id}_ind`,
        round,
        kind: 'broker_offer',
        visitorName: b.proprietorName,
        visitorRole: `${b.proprietorRole} · ${b.name}`,
        portraitKey: b.proprietorPortrait,
        businessId: id,
        headline: `Open Charter Talks: ${b.name}`,
        plea: `"${b.name} (${b.sector.replace('_', ' ')}) is operating cleanly at +$${b.baseGrossIncome - b.baseOperatingCost}/rd net. If your family wants clear title or an equity stake before competing houses bid, let us put terms on paper."`,
        confirmedFacts: [
          `Asking price: $${b.purchasePrice - b.playerPurchaseDiscount}; counteroffer drops upfront by $${b.counterOfferDiscount}.`,
          `Intact output: +$${b.baseGrossIncome - b.baseOperatingCost}/rd net income.`,
        ],
        uncertainties: b.unknowns,
        questions: [
          {
            id: `q_${id}_r${round}_terms`,
            label: 'Confirm counteroffer guarantee expectations.',
            answer: `"${b.counterOfferLabel}"`,
          },
        ],
        askedQuestionIds: [],
        actions: [
          {
            id: `act_buy_${id}`,
            kind: 'open_buy',
            label: 'Open Acquisition / Stake Table',
            detail: 'Compare full deed, equity stake, or counteroffer.',
            cashCost: 0,
            actionCost: 1,
            businessId: id,
            variant: 'primary',
          },
          {
            id: `act_map_${id}`,
            kind: 'inspect_map',
            label: 'View on Territory Map',
            detail: 'Check district control before buying ($0 / 0 actions).',
            cashCost: 0,
            actionCost: 0,
            businessId: id,
            variant: 'outline',
          },
        ],
        resolved: false,
      });
    }
  }

  if (visitors.length === 0) {
    visitors.push({
      id: `vis_r${round}_clara_council`,
      round,
      kind: 'council_brief',
      visitorName: 'Clara Ashford',
      visitorRole: 'Chief Steward · Family Ledger',
      portraitKey: 'clara',
      headline: `Round ${round} Treasury & Sector Review`,
      plea: `"Our core sites are running smoothly. Use your actions to adjust sector postures, build district improvements, expand equity stakes, or manage diplomacy and municipal permits."`,
      confirmedFacts: [
        'All currently controlled family holdings are operating without disruption.',
      ],
      uncertainties: [
        'Competing houses’ capital moves at round settlement.',
      ],
      questions: [],
      askedQuestionIds: [],
      actions: [
        {
          id: `act_council_map_r${round}`,
          kind: 'inspect_map',
          label: 'Open Territory Map & Upgrades',
          detail: 'Upgrade holdings, switch sector postures, or build improvements.',
          cashCost: 0,
          actionCost: 0,
          variant: 'primary',
        },
        {
          id: `act_council_ack_r${round}`,
          kind: 'dismiss_visitor',
          label: 'Close Morning Audience',
          detail: 'Proceed freely or end the round.',
          cashCost: 0,
          actionCost: 0,
          variant: 'outline',
        },
      ],
      resolved: false,
    });
  }

  return visitors;
}
