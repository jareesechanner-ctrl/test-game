import { createInitialAdviserFollowUps, BUSINESS_ORDER } from './data';
import { createInitialObjectives, evaluateObjectives } from './objectives';
import {
  buildInitialConnectedContract,
  buildInitialDiplomacy,
  buildInitialFamilies,
  buildInitialPolitics,
  buildInitialRecruits,
  buildRoundVisitors,
  CLAN_SPECS,
  getSectorPostures,
} from './scenarios';
import { BusinessSector, CampaignDuration, ClanId, GameState, ZoneKind } from './types';

export const SAVE_VERSION = 3;
const STORAGE_KEY_V3 = 'blood_and_stone_save_v3';
const STORAGE_KEY_V2 = 'blood_and_stone_save_v2';
const STORAGE_KEY_V1 = 'blood_and_stone_save_v1';

const LEGACY_SECTOR_MAP: Record<string, { sector: BusinessSector; zoneKind: ZoneKind; mapPos: { x: number; y: number } }> = {
  harbor_coldhouse: { sector: 'storage', zoneKind: 'waterfront', mapPos: { x: 185, y: 315 } },
  saltwind_chandlery: { sector: 'shipping', zoneKind: 'waterfront', mapPos: { x: 300, y: 375 } },
  veridian_stoneworks: { sector: 'construction', zoneKind: 'industrial', mapPos: { x: 405, y: 185 } },
  mercer_exchange: { sector: 'retail', zoneKind: 'commercial', mapPos: { x: 530, y: 215 } },
  redbrick_tannery: { sector: 'farming', zoneKind: 'rural', mapPos: { x: 545, y: 365 } },
  ironworks_depot: { sector: 'real_estate', zoneKind: 'residential', mapPos: { x: 645, y: 270 } },
};

export function saveGameToLocal(state: GameState): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(STORAGE_KEY_V3, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors safely
  }
}

export function loadGameFromLocal(): GameState | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    for (const key of [STORAGE_KEY_V3, STORAGE_KEY_V2, STORAGE_KEY_V1]) {
      const raw = window.localStorage.getItem(key);
      if (raw) {
        const parsed = JSON.parse(raw);
        const valid = validateSaveState(parsed);
        if (valid) return valid;
      }
    }
    return null;
  } catch {
    return null;
  }
}

export function hasLegacyV1Save(): boolean {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return false;
    return Boolean(
      window.localStorage.getItem(STORAGE_KEY_V1) || window.localStorage.getItem(STORAGE_KEY_V2)
    );
  } catch {
    return false;
  }
}

export function clearLocalSave(): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.removeItem(STORAGE_KEY_V3);
    window.localStorage.removeItem(STORAGE_KEY_V2);
  } catch {
    // Ignore
  }
}

function enrichToV3(base: GameState): GameState {
  const playerClan: ClanId = base.playerClan || 'bellini';
  const rivalClan: ClanId = base.rivalClan || 'valenti';
  const matchMode = base.matchMode || 'two_family';
  const maxRounds: CampaignDuration = base.maxRounds === 20 ? 20 : 12;

  let missingCommercialOnActiveRun = false;
  const patchedBusinesses = { ...base.businesses };
  for (const id of Object.keys(patchedBusinesses)) {
    const b = patchedBusinesses[id];
    if (!b.commercial) {
      missingCommercialOnActiveRun = true;
    }
    const meta = LEGACY_SECTOR_MAP[id] ?? { sector: 'retail' as BusinessSector, zoneKind: 'commercial' as ZoneKind, mapPos: { x: 380, y: 250 } };
    const opClan: ClanId | 'independent' =
      b.operatorClan && b.operatorClan !== 'independent'
        ? b.operatorClan
        : b.owner === 'player'
          ? playerClan
          : b.owner === 'rival'
            ? rivalClan
            : 'independent';
    b.sector = b.sector || meta.sector;
    b.zoneKind = b.zoneKind || meta.zoneKind;
    b.ownerClan = b.ownerClan || opClan;
    b.operatorClan = b.operatorClan || opClan;
    b.ownershipStakes =
      b.ownershipStakes && Object.keys(b.ownershipStakes).length > 0
        ? b.ownershipStakes
        : opClan === 'independent'
          ? {}
          : { [opClan]: 100 };
    b.sectorPostures =
      Array.isArray(b.sectorPostures) && b.sectorPostures.length > 0
        ? b.sectorPostures
        : getSectorPostures(b.sector);
    b.activePostureId = b.activePostureId || b.sectorPostures[0].id;
    b.commercial = {
      priceMode: b.commercial?.priceMode ?? 'standard',
      outreachActive: b.commercial?.outreachActive ?? false,
      serviceFocus: b.commercial?.serviceFocus ?? 'standard',
      reliability: typeof b.commercial?.reliability === 'number' ? b.commercial.reliability : 1.0,
      lastOrdersWon: b.commercial?.lastOrdersWon,
      lastOrdersFulfilled: b.commercial?.lastOrdersFulfilled,
      lastRoundSnapshot: b.commercial?.lastRoundSnapshot,
    };
    b.capacityUnits = typeof b.capacityUnits === 'number' ? b.capacityUnits : 2;
    b.allocatedCapacity = typeof b.allocatedCapacity === 'number' ? b.allocatedCapacity : 0;
    b.deferredPayouts = Array.isArray(b.deferredPayouts) ? b.deferredPayouts : [];
    b.mapPos = b.mapPos || meta.mapPos;
  }

  const patchedDistricts = { ...base.districts };
  for (const dId of Object.keys(patchedDistricts)) {
    const d = patchedDistricts[dId];
    if (!d.improvementOwnerClan) {
      d.improvementOwnerClan =
        d.improvementOwner === 'player'
          ? playerClan
          : d.improvementOwner === 'rival'
            ? rivalClan
            : 'none';
    }
  }

  const initFam = buildInitialFamilies(
    playerClan,
    rivalClan,
    base.familyProfileId || 'merchant',
    matchMode
  );
  if (initFam.families[playerClan]) initFam.families[playerClan].cash = base.playerCash;
  if (initFam.families[rivalClan]) initFam.families[rivalClan].cash = base.rivalCash;

  const migrated: GameState = {
    ...base,
    version: SAVE_VERSION,
    matchMode,
    maxRounds,
    businesses: patchedBusinesses,
    districts: patchedDistricts,
    families: base.families || initFam.families,
    activeClanOrder:
      Array.isArray(base.activeClanOrder) && base.activeClanOrder.length >= 2
        ? base.activeClanOrder
        : initFam.activeClanOrder,
    diplomacy: base.diplomacy || buildInitialDiplomacy(playerClan),
    agreements: Array.isArray(base.agreements) ? base.agreements : [],
    connectedContract:
      base.connectedContract !== undefined
        ? base.connectedContract
        : buildInitialConnectedContract(maxRounds),
    recruits: Array.isArray(base.recruits) ? base.recruits : buildInitialRecruits(),
    activeEvents: Array.isArray(base.activeEvents) ? base.activeEvents : [],
    politics: base.politics || buildInitialPolitics(matchMode, maxRounds),
    rulesNotice:
      base.rulesNotice ??
      (missingCommercialOnActiveRun && (base.round ?? 1) > 1
        ? 'Competitive sector demand, rival negotiation counteroffers, and disruption counterplay apply from this round forward; prior settled ledgers are preserved.'
        : undefined),
  };

  if (
    migrated.hqDraft &&
    migrated.hqDraft.activeScene !== 'hq' &&
    migrated.hqDraft.activeScene !== 'map' &&
    migrated.hqDraft.activeScene !== 'city3d'
  ) {
    migrated.hqDraft.activeScene = 'hq';
  }

  return migrated;
}

function migrateLegacyV1State(raw: Record<string, unknown>): GameState | null {
  if (
    raw.version !== 1 ||
    typeof raw.round !== 'number' ||
    typeof raw.playerCash !== 'number' ||
    typeof raw.rivalCash !== 'number' ||
    !raw.businesses ||
    !raw.districts
  ) {
    return null;
  }
  const v1 = raw as unknown as GameState;
  const patchedBusinesses = { ...v1.businesses };
  for (const id of BUSINESS_ORDER) {
    const b = patchedBusinesses[id];
    if (b) {
      b.shortName = b.shortName || b.name.split(' ')[0];
      b.proprietorPortrait =
        b.proprietorPortrait ||
        (id === 'harbor_coldhouse'
          ? 'tomasz'
          : id === 'saltwind_chandlery'
            ? 'nora'
            : id === 'veridian_stoneworks'
              ? 'gideon'
              : id === 'mercer_exchange'
                ? 'clara_valen'
                : id === 'redbrick_tannery'
                  ? 'hector'
                  : 'miriam');
      b.verifiedFacts = Array.isArray(b.verifiedFacts) ? b.verifiedFacts : [b.proprietorReaction];
      b.unknowns = Array.isArray(b.unknowns) ? b.unknowns : [b.proprietorConcern];
      b.hexCoord = b.hexCoord || 'H-B2';
    }
  }

  const patchedDistricts = { ...v1.districts };
  if (patchedDistricts.old_quay) patchedDistricts.old_quay.themeColor = 'waterfront';
  if (patchedDistricts.stonebridge) patchedDistricts.stonebridge.themeColor = 'stoneworks';
  if (patchedDistricts.foundry_ward) patchedDistricts.foundry_ward.themeColor = 'tannery';

  const v2Base: GameState = {
    ...v1,
    version: 2,
    seed: 100001,
    matchMode: 'two_family',
    mapId: 'harbour_city',
    familyProfileId: 'merchant',
    playerClan: 'bellini',
    rivalClan: 'valenti',
    playerFamilyName: CLAN_SPECS.bellini.familyName,
    rivalFamilyName: CLAN_SPECS.valenti.familyName,
    playerHeadName: CLAN_SPECS.bellini.headName,
    rivalHeadName: CLAN_SPECS.valenti.headName,
    playerInvestigateCost: 90,
    businesses: patchedBusinesses,
    districts: patchedDistricts,
    adviserFollowUps: v1.adviserFollowUps ?? createInitialAdviserFollowUps('House Valenti'),
    hqVisitors: buildRoundVisitors({
      round: v1.round,
      mapId: 'harbour_city',
      rivalFamilyName: 'House Valenti',
      businesses: patchedBusinesses,
      investigateCost: 90,
      slipwayActive: v1.slipwayConflictStatus === 'active',
      slipwayResolved:
        v1.slipwayConflictStatus === 'resolved_peace' ||
        v1.slipwayConflictStatus === 'resolved_force' ||
        v1.slipwayConflictStatus === 'compromised',
    }),
    returningReports: [],
    hqDraft: {
      activeScene: 'hq',
      selectedVisitorIndex: 0,
      negotiationDraft: null,
      expectationNote: { expected: '', evidence: '', reconsiderIf: '' },
    },
    tactical: null,
    decisionHistory: Array.isArray(v1.decisionHistory) ? v1.decisionHistory : [],
    lastReceipt: v1.lastReceipt ?? null,
    objectives: Array.isArray(v1.objectives) ? v1.objectives : createInitialObjectives(),
  };

  const v3 = enrichToV3(v2Base);
  v3.objectives = evaluateObjectives(v3, false);
  return v3;
}

export function validateSaveState(candidate: unknown): GameState | null {
  if (!candidate || typeof candidate !== 'object') return null;
  const obj = candidate as Partial<GameState>;
  if (obj.version === 1) {
    return migrateLegacyV1State(candidate as Record<string, unknown>);
  }
  if (
    (obj.version !== 2 && obj.version !== SAVE_VERSION) ||
    typeof obj.round !== 'number' ||
    typeof obj.playerCash !== 'number' ||
    typeof obj.rivalCash !== 'number' ||
    !obj.businesses ||
    !obj.districts
  ) {
    return null;
  }
  const base = obj as GameState;
  if (!Array.isArray(base.decisionHistory)) base.decisionHistory = [];
  if (base.lastReceipt === undefined) base.lastReceipt = null;
  if (!Array.isArray(base.hqVisitors)) base.hqVisitors = [];
  if (!Array.isArray(base.returningReports)) base.returningReports = [];
  if (!base.hqDraft) {
    base.hqDraft = {
      activeScene: 'hq',
      selectedVisitorIndex: 0,
      negotiationDraft: null,
      expectationNote: { expected: '', evidence: '', reconsiderIf: '' },
    };
  }
  const normalized = enrichToV3(base);
  if (!Array.isArray(normalized.objectives)) {
    normalized.objectives = createInitialObjectives(
      normalized.rivalFamilyName || 'House Valenti',
      normalized.districts.old_quay?.name || 'The Old Quay',
      normalized.businesses.saltwind_chandlery?.shortName || 'Saltwind Quay',
      normalized.maxRounds === 20 ? 20 : 12,
      normalized.matchMode || 'two_family'
    );
    normalized.objectives = evaluateObjectives(normalized, false);
  }
  return normalized;
}

export function exportSaveJson(state: GameState): string {
  return JSON.stringify(state, null, 2);
}

export function importSaveJson(raw: string): { state: GameState | null; error: string | null } {
  try {
    const parsed = JSON.parse(raw);
    const validated = validateSaveState(parsed);
    if (!validated) {
      return {
        state: null,
        error: 'Save file format is invalid or missing required Blood & Stone ledger fields.',
      };
    }
    return { state: validated, error: null };
  } catch {
    return {
      state: null,
      error: 'Could not parse JSON save data. Please check the file contents.',
    };
  }
}
