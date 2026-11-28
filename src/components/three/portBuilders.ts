import * as THREE from 'three';
import { getBusinessIds } from '../../game/data';
import { getOperatorClan } from '../../game/economy';
import { CLAN_SPECS, MAP_CONFIGS } from '../../game/scenarios';
import { Business, GameState } from '../../game/types';
import { PortMaterialKit } from './portMaterials';

export interface WorldCoord {
  x: number;
  z: number;
}

export interface AnimatedVehicle {
  group: THREE.Group;
  kind: 'barge' | 'truck';
  startX: number;
  startZ: number;
  endX: number;
  endZ: number;
  speed: number;
  phase: number;
}

export function mapBusinessToWorldCoord(business: Business, state: GameState): WorldCoord {
  const isFour = state.matchMode === 'four_family';
  const maxW = isFour ? 1060 : 760;
  const maxH = isFour ? 640 : 520;
  const nx = (business.mapPos.x / maxW) * 2 - 1;
  const nz = (business.mapPos.y / maxH) * 2 - 1;
  return {
    x: Number((nx * (isFour ? 33 : 24)).toFixed(2)),
    z: Number((nz * (isFour ? 21 : 16)).toFixed(2)),
  };
}

function getDistrictHexColor(themeColor: 'tannery' | 'stoneworks' | 'waterfront'): string {
  if (themeColor === 'waterfront') return '#3A5A78';
  if (themeColor === 'stoneworks') return '#3F6A4E';
  return '#B85435';
}

function tagInteractiveTree(obj: THREE.Object3D, businessId: string, castShadow: boolean): void {
  obj.userData.businessId = businessId;
  if (obj instanceof THREE.Mesh) {
    obj.castShadow = castShadow;
    obj.receiveShadow = true;
  }
  for (const child of obj.children) {
    tagInteractiveTree(child, businessId, castShadow);
  }
}

export function createSectorBuildingGroup(
  business: Business,
  state: GameState,
  kit: PortMaterialKit
): THREE.Group {
  const group = new THREE.Group();
  const isSelected = state.selectedBusinessId === business.id;
  const opClan = getOperatorClan(business, state);
  const district = state.districts[business.districtId];
  const distHex = getDistrictHexColor(district?.themeColor ?? 'waterfront');
  const ownerHex =
    opClan === 'independent' ? '#6D5D54' : CLAN_SPECS[opClan]?.primaryColor ?? '#5C0B1D';
  const castShadow = !kit.isSoftwareGl;

  // 1. Base Plinth + District Rim + Ownership Collar
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.35, 3.6), kit.quaysideConcrete);
  plinth.position.y = 0.175;
  group.add(plinth);

  const distStrip = new THREE.Mesh(
    new THREE.BoxGeometry(4.32, 0.14, 3.72),
    kit.districtMaterial(distHex)
  );
  distStrip.position.y = 0.08;
  group.add(distStrip);

  const ownerRing = new THREE.Mesh(
    new THREE.CylinderGeometry(2.55, 2.68, 0.1, 8),
    kit.clanMaterial(ownerHex)
  );
  ownerRing.position.y = 0.04;
  ownerRing.rotation.y = Math.PI / 8;
  group.add(ownerRing);

  if (isSelected) {
    const selHalo = new THREE.Mesh(
      new THREE.RingGeometry(2.78, 3.16, 24),
      kit.upgradeGold
    );
    selHalo.rotation.x = -Math.PI / 2;
    selHalo.position.y = 0.06;
    group.add(selHalo);
  }

  // 2. Sector-Specific Multi-Part Silhouette (4–10 sub-meshes)
  const sectorGroup = new THREE.Group();
  sectorGroup.position.y = 0.35;

  if (business.sector === 'shipping') {
    const apron = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.2, 2.2), kit.woodDeck);
    apron.position.set(0, 0.1, -0.5);
    sectorGroup.add(apron);

    // Gantry crane uprights + boom
    const legL = new THREE.Mesh(new THREE.BoxGeometry(0.24, 2.3, 0.24), kit.craneYellow);
    legL.position.set(-1.1, 1.25, -0.4);
    const legR = new THREE.Mesh(new THREE.BoxGeometry(0.24, 2.3, 0.24), kit.craneYellow);
    legR.position.set(1.1, 1.25, -0.4);
    const beam = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.26, 0.36), kit.craneYellow);
    beam.position.set(0, 2.38, -0.4);
    const jib = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.22, 2.5), kit.craneYellow);
    jib.position.set(0, 2.42, 0.55);
    sectorGroup.add(legL, legR, beam, jib);

    // Stacked containers
    const c1 = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.58, 0.56), kit.containerBlue);
    c1.position.set(-0.95, 0.49, -0.95);
    const c2 = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.58, 0.56), kit.containerRust);
    c2.position.set(-0.95, 1.07, -0.95);
    const c3 = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.58, 0.56), kit.containerTeal);
    c3.position.set(0.35, 0.49, -0.95);
    sectorGroup.add(c1, c2, c3);

    // Moored coastal feeder ship
    const hull = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.48, 0.86), kit.vesselHull);
    hull.position.set(0.1, 0.12, 0.95);
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.52, 0.68), kit.limestone);
    cabin.position.set(-0.85, 0.6, 0.95);
    sectorGroup.add(hull, cabin);
  } else if (business.sector === 'storage') {
    const bayMain = new THREE.Mesh(new THREE.BoxGeometry(2.9, 1.35, 2.0), kit.insulatedMetal);
    bayMain.position.set(-0.2, 0.675, -0.15);
    const roofTrim = new THREE.Mesh(new THREE.BoxGeometry(3.02, 0.14, 2.12), kit.vesselHull);
    roofTrim.position.set(-0.2, 1.4, -0.15);
    sectorGroup.add(bayMain, roofTrim);

    // Rooftop chiller condensers
    for (let i = 0; i < 3; i++) {
      const fanBox = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.34, 0.56), kit.limestone);
      fanBox.position.set(-0.95 + i * 0.78, 1.62, -0.15);
      sectorGroup.add(fanBox);
    }

    // Loading canopy + side reefer tank
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.12, 0.65), kit.awningBurgundy);
    canopy.position.set(-0.2, 0.82, 1.08);
    const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 1.3, 12), kit.limestone);
    tank.position.set(1.52, 0.65, -0.45);
    sectorGroup.add(canopy, tank);
  } else if (business.sector === 'farming') {
    const plot = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.16, 2.9), kit.farmSoil);
    plot.position.set(0, 0.08, 0);
    sectorGroup.add(plot);

    // Three hydroponic glasshouses
    for (let i = 0; i < 2; i++) {
      const gh = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.95, 2.2), kit.glassHouse);
      gh.position.set(-0.92 + i * 1.3, 0.58, -0.15);
      const ridge = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 2.2, 4), kit.glassHouse);
      ridge.rotation.x = Math.PI / 2;
      ridge.rotation.z = Math.PI / 4;
      ridge.position.set(-0.92 + i * 1.3, 1.06, -0.15);
      sectorGroup.add(gh, ridge);
    }

    // Water tower + crop hedge rows
    const towerStand = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.34, 0.9, 6), kit.woodDeck);
    towerStand.position.set(1.38, 0.5, -0.8);
    const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.65, 10), kit.insulatedMetal);
    tank.position.set(1.38, 1.25, -0.8);
    const hedge = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.38, 1.2), kit.farmCropGreen);
    hedge.position.set(1.3, 0.3, 0.6);
    sectorGroup.add(towerStand, tank, hedge);
  } else if (business.sector === 'construction') {
    // Aggregate batching silo
    const silo = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.56, 2.0, 12), kit.insulatedMetal);
    silo.position.set(-1.1, 1.0, -0.5);
    const siloCap = new THREE.Mesh(new THREE.ConeGeometry(0.62, 0.45, 12), kit.limestone);
    siloCap.position.set(-1.1, 2.2, -0.5);
    sectorGroup.add(silo, siloCap);

    // Lattice tower crane
    const mast = new THREE.Mesh(new THREE.BoxGeometry(0.28, 2.75, 0.28), kit.craneYellow);
    mast.position.set(0.35, 1.38, -0.45);
    const jib = new THREE.Mesh(new THREE.BoxGeometry(2.65, 0.2, 0.24), kit.craneYellow);
    jib.position.set(0.55, 2.72, -0.45);
    const counterWeight = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.35, 0.36), kit.hqObsidian);
    counterWeight.position.set(-0.55, 2.66, -0.45);
    sectorGroup.add(mast, jib, counterWeight);

    // Precast concrete yard stacks
    const stackA = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.45, 0.8), kit.quaysideConcrete);
    stackA.position.set(0.75, 0.23, 0.75);
    const stackB = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.42, 0.7), kit.containerRust);
    stackB.position.set(-0.65, 0.21, 0.85);
    sectorGroup.add(stackA, stackB);
  } else if (business.sector === 'retail') {
    // Wholesale market arcade hall
    const hall = new THREE.Mesh(new THREE.BoxGeometry(2.9, 1.3, 1.9), kit.brickWarm);
    hall.position.set(0, 0.65, -0.2);
    const roof = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 0.92, 2.94, 8, 1, false, 0, Math.PI), kit.insulatedMetal);
    roof.rotation.z = Math.PI / 2;
    roof.position.set(0, 1.3, -0.2);
    const awning = new THREE.Mesh(new THREE.BoxGeometry(2.96, 0.16, 0.65), kit.awningBurgundy);
    awning.position.set(0, 0.85, 0.92);
    const crate1 = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.42, 0.55), kit.woodDeck);
    crate1.position.set(-0.95, 0.21, 1.02);
    const crate2 = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.42, 0.55), kit.containerTeal);
    crate2.position.set(0.95, 0.21, 1.02);
    sectorGroup.add(hall, roof, awning, crate1, crate2);
  } else {
    // real_estate: Stepped brick + limestone apartment/commercial block
    const podium = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.95, 2.2), kit.limestone);
    podium.position.set(0, 0.475, 0);
    const midTower = new THREE.Mesh(new THREE.BoxGeometry(2.35, 1.25, 1.65), kit.brickWarm);
    midTower.position.set(-0.15, 1.55, -0.1);
    const penthouse = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.62, 1.15), kit.limestone);
    penthouse.position.set(-0.15, 2.48, -0.1);
    const planter = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.3, 1.6), kit.farmCropGreen);
    planter.position.set(1.15, 1.1, 0);
    sectorGroup.add(podium, midTower, penthouse, planter);
  }

  // 3. Upgrade Markers (Lv 1 / Lv 2 gold rooftop beacons)
  if (business.upgradeLevel >= 1) {
    const upg1 = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.42, 0.42), kit.upgradeGold);
    upg1.position.set(-1.35, 1.9, 1.15);
    sectorGroup.add(upg1);
  }
  if (business.upgradeLevel >= 2) {
    const upg2 = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), kit.upgradeGold);
    upg2.position.set(1.35, 2.15, 1.15);
    sectorGroup.add(upg2);
  }

  // 4. Disruption Warning Beacon (static high-contrast mast, zero pulsing CSS)
  if (business.disruption) {
    const alertMat = business.disruption.supportsTeamDeployment ? kit.alertCrimson : kit.alertAmber;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 2.6, 8), kit.hqObsidian);
    pole.position.set(1.55, 1.3, 1.25);
    const diamond = new THREE.Mesh(new THREE.OctahedronGeometry(0.45, 0), alertMat);
    diamond.position.set(1.55, 2.85, 1.25);
    sectorGroup.add(pole, diamond);
  }

  group.add(sectorGroup);

  const pos = mapBusinessToWorldCoord(business, state);
  group.position.set(pos.x, 0, pos.z);
  tagInteractiveTree(group, business.id, castShadow);
  return group;
}

export function createFamilyHqGroup(state: GameState, kit: PortMaterialKit): THREE.Group {
  const group = new THREE.Group();
  const isFour = state.matchMode === 'four_family';
  const castShadow = !kit.isSoftwareGl;

  const plinth = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.4, 4.4), kit.quaysideConcrete);
  plinth.position.y = 0.2;
  const manor = new THREE.Mesh(new THREE.BoxGeometry(3.8, 1.65, 3.0), kit.hqObsidian);
  manor.position.y = 1.225;
  const roofCap = new THREE.Mesh(new THREE.BoxGeometry(4.0, 0.24, 3.2), kit.upgradeGold);
  roofCap.position.y = 2.15;
  const spire = new THREE.Mesh(new THREE.ConeGeometry(0.65, 1.4, 4), kit.awningBurgundy);
  spire.rotation.y = Math.PI / 4;
  spire.position.y = 2.95;

  for (const m of [plinth, manor, roofCap, spire]) {
    m.castShadow = castShadow;
    m.receiveShadow = true;
    group.add(m);
  }

  group.position.set(isFour ? -26 : -19, 0, isFour ? -15 : -11.5);
  return group;
}

export function buildPortDioramaScene(
  state: GameState,
  kit: PortMaterialKit
): {
  root: THREE.Group;
  buildingGroups: Map<string, THREE.Group>;
  vehicles: AnimatedVehicle[];
} {
  const root = new THREE.Group();
  const buildingGroups = new Map<string, THREE.Group>();
  const vehicles: AnimatedVehicle[] = [];
  const isFour = state.matchMode === 'four_family';
  const boardW = isFour ? 82 : 62;
  const boardD = isFour ? 54 : 42;
  const mapBiome = MAP_CONFIGS[state.mapId];

  // Ground terrain slab
  const terrain = new THREE.Mesh(new THREE.BoxGeometry(boardW, 0.8, boardD), kit.groundTerrain);
  terrain.position.y = -0.4;
  terrain.receiveShadow = true;
  root.add(terrain);

  // Harbor water basin / channel (matches biome geometry cleanly)
  const waterY = 0.03;
  if (mapBiome.waterStyle === 'harbor_south' || isFour) {
    const channel = new THREE.Mesh(
      new THREE.BoxGeometry(boardW + 0.4, 0.14, isFour ? 13 : 11),
      kit.harborWater
    );
    channel.position.set(0, waterY, isFour ? 18.5 : 13.5);
    channel.receiveShadow = true;
    root.add(channel);

    // Stone quay retaining wall
    const quayWall = new THREE.Mesh(
      new THREE.BoxGeometry(boardW, 0.42, 1.1),
      kit.quaysideConcrete
    );
    quayWall.position.set(0, 0.18, isFour ? 11.8 : 7.8);
    quayWall.receiveShadow = true;
    root.add(quayWall);
  } else if (mapBiome.waterStyle === 'central_channel') {
    const channel = new THREE.Mesh(new THREE.BoxGeometry(boardW + 0.4, 0.14, 7.5), kit.harborWater);
    channel.position.set(0, waterY, 0.5);
    channel.receiveShadow = true;
    root.add(channel);
  } else {
    const channel = new THREE.Mesh(new THREE.BoxGeometry(boardW + 0.4, 0.14, 7.2), kit.harborWater);
    channel.position.set(0, waterY, 10.5);
    channel.rotation.y = mapBiome.waterStyle === 'canal_diagonal' ? 0.24 : -0.14;
    channel.receiveShadow = true;
    root.add(channel);
  }

  // Main Logistics Corridors (east-west & north-south arterial avenues)
  const roadEW = new THREE.Mesh(new THREE.BoxGeometry(boardW - 8, 0.08, 1.8), kit.roadAsphalt);
  roadEW.position.set(0, 0.04, isFour ? -1.5 : -2.2);
  roadEW.receiveShadow = true;
  const roadNS = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.08, boardD - 10), kit.roadAsphalt);
  roadNS.position.set(isFour ? -3 : -2, 0.04, -2);
  roadNS.receiveShadow = true;
  root.add(roadEW, roadNS);

  // Family HQ Anchor
  root.add(createFamilyHqGroup(state, kit));

  // All Business Holdings (6 in 2-Family or 24 in 4-Family)
  const ids = getBusinessIds(state);
  for (const id of ids) {
    const b = state.businesses[id];
    const grp = createSectorBuildingGroup(b, state, kit);
    buildingGroups.set(id, grp);
    root.add(grp);
  }

  // Animated Container Barges & Freight Trucks
  const bargeSpecs: { startX: number; endX: number; z: number; speed: number; phase: number }[] = [
    { startX: -boardW * 0.42, endX: boardW * 0.42, z: isFour ? 18.5 : 13.5, speed: 0.045, phase: 0.1 },
    { startX: boardW * 0.38, endX: -boardW * 0.38, z: isFour ? 16.0 : 11.4, speed: 0.036, phase: 0.6 },
  ];
  for (const spec of bargeSpecs) {
    const barge = new THREE.Group();
    const hull = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.45, 1.25), kit.vesselHull);
    hull.position.y = 0.25;
    const deckBox1 = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.5, 0.72), kit.containerRust);
    deckBox1.position.set(-0.6, 0.7, 0);
    const deckBox2 = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.5, 0.72), kit.containerBlue);
    deckBox2.position.set(0.7, 0.7, 0);
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.6, 0.9), kit.limestone);
    cabin.position.set(-1.55, 0.75, 0);
    barge.add(hull, deckBox1, deckBox2, cabin);
    barge.position.set(spec.startX, 0.05, spec.z);
    root.add(barge);
    vehicles.push({
      group: barge,
      kind: 'barge',
      startX: spec.startX,
      startZ: spec.z,
      endX: spec.endX,
      endZ: spec.z,
      speed: spec.speed,
      phase: spec.phase,
    });
  }

  const truckSpecs: {
    startX: number;
    endX: number;
    z?: number;
    startZ?: number;
    endZ?: number;
    speed: number;
    phase: number;
  }[] = [
    { startX: -boardW * 0.36, endX: boardW * 0.36, z: isFour ? -1.5 : -2.2, speed: 0.07, phase: 0.25 },
    { startX: isFour ? -3 : -2, endX: isFour ? -3 : -2, startZ: -boardD * 0.36, endZ: boardD * 0.16, speed: 0.06, phase: 0.75 },
  ];
  for (const spec of truckSpecs) {
    const truck = new THREE.Group();
    const cab = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.55, 0.65), kit.awningBurgundy);
    cab.position.set(0.65, 0.32, 0);
    const trailer = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.65, 0.68), kit.limestone);
    trailer.position.set(-0.35, 0.38, 0);
    truck.add(cab, trailer);
    const sz = spec.startZ ?? spec.z ?? -2;
    const ez = spec.endZ ?? spec.z ?? -2;
    truck.position.set(spec.startX, 0.06, sz);
    root.add(truck);
    vehicles.push({
      group: truck,
      kind: 'truck',
      startX: spec.startX,
      startZ: sz,
      endX: spec.endX,
      endZ: ez,
      speed: spec.speed,
      phase: spec.phase,
    });
  }

  return { root, buildingGroups, vehicles };
}
