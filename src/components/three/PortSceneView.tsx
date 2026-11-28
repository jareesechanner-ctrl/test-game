import { ArrowLeft, Camera, ChevronDown, ChevronUp, Eye, Truck } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { getBusinessIds, SECTOR_META } from '../../game/data';
import {
  getBusinessAccounting,
  getOperatorClan,
  getSectorMarketBreakdown,
} from '../../game/economy';
import { CLAN_SPECS, MAP_CONFIGS } from '../../game/scenarios';
import {
  BusinessCommercialState,
  BusinessId,
  ClanId,
  DistrictId,
  GameState,
  ProposalKind,
} from '../../game/types';
import { BusinessInspectorPanel } from '../BusinessInspectorPanel';
import {
  AnimatedVehicle,
  buildPortDioramaScene,
  mapBusinessToWorldCoord,
} from './portBuilders';
import { createPortMaterialKit, detectSoftwareGl } from './portMaterials';

interface PortSceneViewProps {
  state: GameState;
  onSelectBusiness: (id: BusinessId) => void;
  onBackToHq: () => void;
  onSwitchTo2DMap: () => void;
  onOpenBuyModal: (id: BusinessId) => void;
  onOpenProposalModal?: (
    kind: ProposalKind,
    businessId: BusinessId,
    options?: { targetClan?: ClanId; stakePercent?: 25 | 50; sector?: 'shipping' | 'storage' }
  ) => void;
  onOpenDiplomacyTarget?: (clanId: ClanId, businessId?: BusinessId) => void;
  onBuyStake: (id: BusinessId, percent: 25 | 50) => string | null;
  onSellBusiness: (id: BusinessId) => string | null;
  onSetSectorPosture: (id: BusinessId, postureId: string) => void;
  onUpdateCommercialControl?: (
    id: BusinessId,
    patch: Partial<Pick<BusinessCommercialState, 'priceMode' | 'outreachActive' | 'serviceFocus'>>
  ) => void;
  onContestBusiness: (id: BusinessId) => string | null;
  onOpenDisputeModal: (id: BusinessId) => void;
  onOpenTacticalBriefing: (id: BusinessId) => void;
  onUpgrade: (id: BusinessId) => void;
  onRepair: (id: BusinessId) => void;
  onInvestigate: (id: BusinessId) => void;
  onBuildDistrictImprovement: (id: DistrictId) => void;
}

type CameraPreset = 'overview' | 'waterfront' | 'commercial' | 'focus';

interface ProjectedLabel {
  id: BusinessId;
  shortName: string;
  x: number;
  y: number;
  visible: boolean;
  isSelected: boolean;
  ownerHex: string;
  hasAlert: boolean;
  netIncome: number;
  ordersFulfilled: number;
  capacityOrders: number;
  priceTag: string;
  rivalCount: number;
}

function disposeThreeHierarchy(root: THREE.Object3D): void {
  const geoSet = new Set<THREE.BufferGeometry>();
  root.traverse((obj) => {
    if (obj instanceof THREE.Mesh && obj.geometry) {
      geoSet.add(obj.geometry);
    }
  });
  for (const g of geoSet) {
    g.dispose();
  }
}

export function PortSceneView({
  state,
  onSelectBusiness,
  onBackToHq,
  onSwitchTo2DMap,
  onOpenBuyModal,
  onOpenProposalModal,
  onOpenDiplomacyTarget,
  onBuyStake,
  onSellBusiness,
  onSetSectorPosture,
  onUpdateCommercialControl,
  onContestBusiness,
  onOpenDisputeModal,
  onOpenTacticalBriefing,
  onUpgrade,
  onRepair,
  onInvestigate,
  onBuildDistrictImprovement,
}: PortSceneViewProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [preset, setPreset] = useState<CameraPreset>('overview');
  const [showVehicles, setShowVehicles] = useState(true);
  const [showLabels, setShowLabels] = useState(true);
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [webglUnavailable, setWebglUnavailable] = useState(false);
  const [hoveredBusinessId, setHoveredBusinessId] = useState<BusinessId | null>(null);
  const [labels, setLabels] = useState<ProjectedLabel[]>([]);

  const onSelectRef = useRef(onSelectBusiness);
  onSelectRef.current = onSelectBusiness;
  const showVehiclesRef = useRef(showVehicles);
  showVehiclesRef.current = showVehicles;
  const showLabelsRef = useRef(showLabels);
  showLabelsRef.current = showLabels;
  const presetTriggerRef = useRef<{ preset: CameraPreset; version: number }>({
    preset: 'overview',
    version: 0,
  });

  const selected = state.businesses[state.selectedBusinessId] ?? Object.values(state.businesses)[0];
  const mapBiome = MAP_CONFIGS[state.mapId];

  const businessIds = useMemo(() => getBusinessIds(state), [state]);
  const hoveredBusiness = hoveredBusinessId ? state.businesses[hoveredBusinessId] : null;

  const triggerCameraPreset = (nextPreset: CameraPreset) => {
    setPreset(nextPreset);
    presetTriggerRef.current = {
      preset: nextPreset,
      version: presetTriggerRef.current.version + 1,
    };
  };

  // Update Three.js diorama cleanly whenever businesses/selection/map change
  const sceneBundleRef = useRef<{
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    controls: OrbitControls;
    renderer: THREE.WebGLRenderer;
    kit: ReturnType<typeof createPortMaterialKit>;
    dioramaRoot: THREE.Group | null;
    vehicles: AnimatedVehicle[];
    buildingCoords: {
      id: BusinessId;
      shortName: string;
      x: number;
      z: number;
      isSelected: boolean;
      ownerHex: string;
      hasAlert: boolean;
      netIncome: number;
      ordersFulfilled: number;
      capacityOrders: number;
      priceTag: string;
      rivalCount: number;
    }[];
  } | null>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container || typeof window === 'undefined') return;

    let renderer: THREE.WebGLRenderer | null = null;
    try {
      const probeSoft = detectSoftwareGl();
      renderer = new THREE.WebGLRenderer({
        antialias: !probeSoft,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglUnavailable(true);
      return;
    }

    const isSwGl = detectSoftwareGl(renderer);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.02;
    renderer.setPixelRatio(isSwGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = !isSwGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const width = Math.max(320, container.clientWidth || 720);
    const height = Math.max(360, container.clientHeight || 560);
    renderer.setSize(width, height, false);
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#E8DCCB');
    scene.fog = new THREE.FogExp2('#E8DCCB', 0.0068);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.5, 220);
    const isFour = state.matchMode === 'four_family';
    camera.position.set(isFour ? 32 : 24, isFour ? 34 : 26, isFour ? 44 : 33);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 0.6, 0);
    controls.enableDamping = !isSwGl;
    controls.dampingFactor = 0.08;
    controls.maxPolarAngle = Math.PI * 0.44;
    controls.minPolarAngle = 0.25;
    controls.minDistance = 12;
    controls.maxDistance = 95;
    controls.update();

    const hemi = new THREE.HemisphereLight('#DCE8F4', '#8B7963', 0.9);
    scene.add(hemi);

    const sun = new THREE.DirectionalLight('#FFF2DF', 2.15);
    sun.position.set(28, 42, 24);
    if (!isSwGl) {
      sun.castShadow = true;
      sun.shadow.mapSize.set(2048, 2048);
      sun.shadow.camera.near = 5;
      sun.shadow.camera.far = 130;
      const bound = isFour ? 46 : 34;
      sun.shadow.camera.left = -bound;
      sun.shadow.camera.right = bound;
      sun.shadow.camera.top = bound;
      sun.shadow.camera.bottom = -bound;
      sun.shadow.bias = -0.0005;
    }
    scene.add(sun);

    const kit = createPortMaterialKit(isSwGl, mapBiome.parchmentTint, mapBiome.waterTint);
    sceneBundleRef.current = {
      scene,
      camera,
      controls,
      renderer,
      kit,
      dioramaRoot: null,
      vehicles: [],
      buildingCoords: [],
    };

    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    const projVec = new THREE.Vector3();
    const camGoalPos = new THREE.Vector3();
    const camGoalTarget = new THREE.Vector3();
    let animatingCamera = false;
    let lastHandledPresetVersion = presetTriggerRef.current.version;
    let pointerDownXY = { x: 0, y: 0 };

    const findBusinessFromPointer = (clientX: number, clientY: number): BusinessId | null => {
      if (!sceneBundleRef.current?.dioramaRoot) return null;
      const rect = renderer!.domElement.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return null;
      pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects(sceneBundleRef.current.dioramaRoot.children, true);
      for (const h of hits) {
        const bId = h.object.userData?.businessId as BusinessId | undefined;
        if (bId) return bId;
      }
      return null;
    };

    const onPointerDown = (e: PointerEvent) => {
      pointerDownXY = { x: e.clientX, y: e.clientY };
      animatingCamera = false;
    };

    const onPointerMove = (e: PointerEvent) => {
      const hit = findBusinessFromPointer(e.clientX, e.clientY);
      renderer!.domElement.style.cursor = hit ? 'pointer' : 'grab';
      setHoveredBusinessId((prev) => (prev === hit ? prev : hit));
    };

    const onPointerUp = (e: PointerEvent) => {
      const dist = Math.hypot(e.clientX - pointerDownXY.x, e.clientY - pointerDownXY.y);
      if (dist > 6) return;
      const hit = findBusinessFromPointer(e.clientX, e.clientY);
      if (hit) {
        onSelectRef.current(hit);
      }
    };

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setWebglUnavailable(true);
    };
    const onContextRestored = () => {
      setWebglUnavailable(false);
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerup', onPointerUp);
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.max(300, Math.floor(entry.contentRect.width));
        const h = Math.max(340, Math.floor(entry.contentRect.height));
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer!.setSize(w, h, false);
      }
    });
    resizeObserver.observe(container);

    let rafId = 0;
    let lastTime = performance.now();
    let labelTick = 0;
    let disposed = false;

    const animate = (now: number) => {
      if (disposed) return;
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const bundle = sceneBundleRef.current;
      if (!bundle) return;

      // Apply camera preset trigger if updated
      if (presetTriggerRef.current.version !== lastHandledPresetVersion) {
        lastHandledPresetVersion = presetTriggerRef.current.version;
        const p = presetTriggerRef.current.preset;
        const f = state.matchMode === 'four_family';
        if (p === 'overview') {
          camGoalTarget.set(0, 0.6, 0);
          camGoalPos.set(f ? 32 : 24, f ? 34 : 26, f ? 44 : 33);
        } else if (p === 'waterfront') {
          camGoalTarget.set(0, 0.6, f ? 14 : 10);
          camGoalPos.set(-14, 18, f ? 34 : 26);
        } else if (p === 'commercial') {
          camGoalTarget.set(6, 0.8, -5);
          camGoalPos.set(22, 18, 16);
        } else {
          const sel = bundle.buildingCoords.find((c) => c.isSelected);
          if (sel) {
            camGoalTarget.set(sel.x, 1.0, sel.z);
            camGoalPos.set(sel.x + 11, 13, sel.z + 13);
          } else {
            camGoalTarget.set(0, 0.6, 0);
            camGoalPos.set(24, 24, 30);
          }
        }
        animatingCamera = true;
      }

      if (animatingCamera) {
        camera.position.lerp(camGoalPos, 0.08);
        controls.target.lerp(camGoalTarget, 0.1);
        if (camera.position.distanceTo(camGoalPos) < 0.25) {
          animatingCamera = false;
        }
      }

      // Animate barges & freight trucks smoothly
      const elapsedSec = now * 0.001;
      for (const v of bundle.vehicles) {
        v.group.visible = showVehiclesRef.current;
        if (!showVehiclesRef.current) continue;
        const rawT = (elapsedSec * v.speed + v.phase) % 2;
        const pingPong = rawT <= 1 ? rawT : 2 - rawT;
        const dir = rawT <= 1 ? 1 : -1;
        v.group.position.x = THREE.MathUtils.lerp(v.startX, v.endX, pingPong);
        v.group.position.z = THREE.MathUtils.lerp(v.startZ, v.endZ, pingPong);
        const dx = (v.endX - v.startX) * dir;
        const dz = (v.endZ - v.startZ) * dir;
        if (Math.abs(dx) + Math.abs(dz) > 0.01) {
          v.group.rotation.y = Math.atan2(-dz, dx);
        }
        if (v.kind === 'barge') {
          v.group.position.y = 0.06 + Math.sin(elapsedSec * 1.8 + v.phase * 6) * 0.04;
        }
      }

      controls.update();
      renderer!.render(scene, camera);

      const glCtx = renderer!.getContext() as WebGLRenderingContext & { afterDraw?: () => void };
      glCtx.afterDraw?.();

      // Project crisp HTML labels ~15fps when enabled
      labelTick += dt;
      if (labelTick >= 0.066) {
        labelTick = 0;
        if (showLabelsRef.current) {
          const cw = renderer!.domElement.clientWidth;
          const ch = renderer!.domElement.clientHeight;
          const projected: ProjectedLabel[] = bundle.buildingCoords.map((bc) => {
            projVec.set(bc.x, 3.3, bc.z);
            projVec.project(camera);
            const inFront = projVec.z > -1 && projVec.z < 1;
            const px = (projVec.x * 0.5 + 0.5) * cw;
            const py = (-projVec.y * 0.5 + 0.5) * ch;
            return {
              id: bc.id,
              shortName: bc.shortName,
              x: px,
              y: py,
              visible: inFront && px > 24 && px < cw - 24 && py > 20 && py < ch - 65,
              isSelected: bc.isSelected,
              ownerHex: bc.ownerHex,
              hasAlert: bc.hasAlert,
              netIncome: bc.netIncome,
              ordersFulfilled: bc.ordersFulfilled,
              capacityOrders: bc.capacityOrders,
              priceTag: bc.priceTag,
              rivalCount: bc.rivalCount,
            };
          });
          setLabels(projected);
        } else {
          setLabels((prev) => (prev.length === 0 ? prev : []));
        }
      }

      rafId = requestAnimationFrame(animate);
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      renderer?.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer?.domElement.removeEventListener('pointermove', onPointerMove);
      renderer?.domElement.removeEventListener('pointerup', onPointerUp);
      renderer?.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer?.domElement.removeEventListener('webglcontextrestored', onContextRestored);

      const b = sceneBundleRef.current;
      if (b?.dioramaRoot) {
        disposeThreeHierarchy(b.dioramaRoot);
        scene.remove(b.dioramaRoot);
      }
      controls.dispose();
      envTarget.dispose();
      pmrem.dispose();
      kit.dispose();
      renderer?.dispose();
      sceneBundleRef.current = null;
    };
  }, [state.mapId, state.matchMode]);

  // Rebuild interactive building meshes cleanly when state holdings / selection / disruptions change
  useEffect(() => {
    const bundle = sceneBundleRef.current;
    if (!bundle) return;

    if (bundle.dioramaRoot) {
      disposeThreeHierarchy(bundle.dioramaRoot);
      bundle.scene.remove(bundle.dioramaRoot);
    }

    const built = buildPortDioramaScene(state, bundle.kit);
    bundle.dioramaRoot = built.root;
    bundle.vehicles = built.vehicles;
    bundle.scene.add(built.root);

    bundle.buildingCoords = businessIds.map((id) => {
      const biz = state.businesses[id];
      const wc = mapBusinessToWorldCoord(biz, state);
      const clan = getOperatorClan(biz, state);
      const bAcc = getBusinessAccounting(biz, state);
      const pool = getSectorMarketBreakdown(state, biz.sector);
      const rivalCount = pool.participants.filter((p) => p.businessId !== biz.id).length;
      const priceTag =
        bAcc.priceMode === 'value' ? 'Val' : bAcc.priceMode === 'premium' ? 'Prem' : 'Std';
      return {
        id,
        shortName: biz.shortName,
        x: wc.x,
        z: wc.z,
        isSelected: state.selectedBusinessId === id,
        ownerHex: clan === 'independent' ? '#615048' : CLAN_SPECS[clan]?.primaryColor ?? '#5C0B1D',
        hasAlert: Boolean(biz.disruption),
        netIncome: bAcc.netIncome,
        ordersFulfilled: bAcc.ordersFulfilled,
        capacityOrders: bAcc.capacityOrders,
        priceTag,
        rivalCount,
      };
    });
  }, [state, businessIds]);

  return (
    <div className="max-w-[1400px] mx-auto px-4 py-4 space-y-4">
      {/* Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-xs text-[#615048]">
            <span>Interactive 3D Port &amp; Sector Diorama</span>
            <span aria-hidden="true">·</span>
            <span>{state.matchMode === 'four_family' ? '24 Holdings · 12 Districts' : '6 Holdings · 3 Districts'}</span>
          </div>
          <h1 className="font-headline text-2xl font-bold text-[#261914]">
            {mapBiome.name} — Live 3D Waterfront &amp; Operations
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onSwitchTo2DMap}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#DFCEBE] bg-[#FFF8F4] hover:bg-[#F7E5D6] text-xs font-semibold text-[#261914] cursor-pointer"
          >
            2D Hex Map
          </button>
          <button
            type="button"
            onClick={onBackToHq}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[#DFCEBE] bg-[#FFF8F4] hover:bg-[#F7E5D6] text-xs font-semibold text-[#261914] cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4 text-[#5C0B1D]" />
            Headquarters
          </button>
        </div>
      </div>

      {/* Main Split: 3D Viewport + Semantic DOM Inspector */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        <div className="xl:col-span-7 relative rounded-2xl border border-[#DFCEBE] bg-[#E8DCCB] overflow-hidden parchment-shadow h-[540px] lg:h-[620px]">
          {webglUnavailable ? (
            <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center space-y-4 bg-[#F5EDE0]">
              <div className="font-headline text-xl font-bold text-[#5C0B1D]">
                3D Port Diorama (Standard Fallback Mode)
              </div>
              <p className="text-xs text-[#4A3B34] max-w-md">
                Hardware/software WebGL context is disabled in this browser window. Click any sector
                tile below to inspect or use the 2D Territory Map.
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 w-full max-w-xl max-h-80 overflow-y-auto">
                {businessIds.map((id) => {
                  const b = state.businesses[id];
                  const isSel = b.id === state.selectedBusinessId;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => onSelectBusiness(id)}
                      className={`p-2.5 rounded-xl border text-left text-xs cursor-pointer ${
                        isSel
                          ? 'bg-[#FFF8F4] border-2 border-[#5C0B1D]'
                          : 'bg-[#FFF1E6] border-[#DFCEBE]'
                      }`}
                    >
                      <div className="font-bold text-[#261914] truncate">{b.shortName}</div>
                      <div className="text-[11px] text-[#615048]">{SECTOR_META[b.sector].shortLabel}</div>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            <>
              <div ref={mountRef} className="w-full h-full" />

              {/* Projected Floating Sector Markers (pointer-events-none, zero backdrop-filter) */}
              {showLabels &&
                labels.map(
                  (lbl) =>
                    lbl.visible && (
                      <div
                        key={lbl.id}
                        style={{
                          transform: `translate(${Math.round(lbl.x)}px, ${Math.round(lbl.y)}px) translate(-50%, -100%)`,
                        }}
                        className="pointer-events-none absolute top-0 left-0 z-10 select-none"
                      >
                        <div
                          className={`px-2 py-0.5 rounded-md border text-[10px] font-semibold whitespace-nowrap shadow-sm tabular-nums ${
                            lbl.isSelected
                              ? 'bg-[#5C0B1D] text-white border-[#F9EED4]'
                              : 'bg-[#FFF8F4] text-[#261914] border-[#DFCEBE]'
                          }`}
                        >
                          <span
                            className="inline-block w-2 h-2 rounded-full mr-1 align-middle"
                            style={{ backgroundColor: lbl.ownerHex }}
                          />
                          {lbl.shortName} · +${lbl.netIncome} · {lbl.ordersFulfilled}/{lbl.capacityOrders}o · {lbl.priceTag} · {lbl.rivalCount}r
                          {lbl.hasAlert && <span className="ml-1 text-[#BA1A1A] font-bold">!</span>}
                        </div>
                      </div>
                    )
                )}

              {/* Solid Corner Hover / Selection Readout (no backdrop-filter over canvas) */}
              {(() => {
                const focusBiz = hoveredBusiness ?? selected;
                const focusAcc = getBusinessAccounting(focusBiz, state);
                const focusPool = getSectorMarketBreakdown(state, focusBiz.sector);
                const rivals = focusPool.participants.filter((p) => p.businessId !== focusBiz.id);
                return (
                  <div className="pointer-events-none absolute top-3 left-3 z-20 max-w-sm rounded-xl border border-[#DFCEBE] bg-[#FFF8F4] px-3 py-2 text-xs shadow-sm space-y-0.5">
                    <div className="font-bold text-[#261914]">
                      {hoveredBusiness ? hoveredBusiness.name : `${selected.name} (Selected)`}
                    </div>
                    <div className="font-mono text-[10px] text-[#4A3B34] tabular-nums">
                      Customers {focusAcc.ordersWon}/{focusAcc.marketDemand} · Fulfilled {focusAcc.ordersFulfilled}/{focusAcc.capacityOrders} cap · ${focusAcc.unitPrice}/ord ({focusAcc.priceMode}) · {rivals.length} rival(s)
                    </div>
                    <div className="text-[10px] text-[#615048]">
                      Drag to orbit · Scroll to zoom · Click any 3D sector facility
                    </div>
                  </div>
                );
              })()}

              {/* Collapsible Bottom Control Dock (<= 14% viewport height) */}
              <div className="absolute bottom-3 left-3 right-3 z-20 flex flex-col items-start gap-1.5">
                <button
                  type="button"
                  onClick={() => setDockCollapsed((c) => !c)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[#DFCEBE] bg-[#FFF8F4] text-[11px] font-semibold text-[#261914] shadow-sm cursor-pointer"
                >
                  <Camera className="w-3.5 h-3.5 text-[#5C0B1D]" />
                  Camera &amp; Layers
                  {dockCollapsed ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                </button>

                {!dockCollapsed && (
                  <div className="w-full rounded-xl border border-[#DFCEBE] bg-[#FFF8F4] px-3 py-2 flex flex-wrap items-center justify-between gap-2 shadow-sm text-xs">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {(
                        [
                          { id: 'overview', label: 'Port Overview' },
                          { id: 'waterfront', label: 'Waterfront Quays' },
                          { id: 'commercial', label: 'Commercial Core' },
                          { id: 'focus', label: 'Focus Selected' },
                        ] as { id: CameraPreset; label: string }[]
                      ).map((cam) => (
                        <button
                          key={cam.id}
                          type="button"
                          onClick={() => triggerCameraPreset(cam.id)}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold cursor-pointer transition-colors ${
                            preset === cam.id
                              ? 'bg-[#5C0B1D] text-white'
                              : 'bg-[#FFF1E6] text-[#261914] hover:bg-[#EFE0CF]'
                          }`}
                        >
                          {cam.label}
                        </button>
                      ))}
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setShowVehicles((v) => !v)}
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-[11px] font-semibold cursor-pointer ${
                          showVehicles
                            ? 'bg-[#2D6A4F] text-white border-[#2D6A4F]'
                            : 'bg-[#FFF1E6] text-[#615048] border-[#DFCEBE]'
                        }`}
                      >
                        <Truck className="w-3 h-3" />
                        Traffic
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowLabels((v) => !v)}
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-[11px] font-semibold cursor-pointer ${
                          showLabels
                            ? 'bg-[#2D6A4F] text-white border-[#2D6A4F]'
                            : 'bg-[#FFF1E6] text-[#615048] border-[#DFCEBE]'
                        }`}
                      >
                        <Eye className="w-3 h-3" />
                        Labels
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </>
          )}
        </div>

        {/* Right-Hand Sector & Operations Inspector */}
        <BusinessInspectorPanel
          state={state}
          onSelectBusiness={onSelectBusiness}
          onOpenBuyModal={onOpenBuyModal}
          onOpenProposalModal={onOpenProposalModal}
          onOpenDiplomacyTarget={onOpenDiplomacyTarget}
          onBuyStake={onBuyStake}
          onSellBusiness={onSellBusiness}
          onSetSectorPosture={onSetSectorPosture}
          onUpdateCommercialControl={onUpdateCommercialControl}
          onContestBusiness={onContestBusiness}
          onOpenDisputeModal={onOpenDisputeModal}
          onOpenTacticalBriefing={onOpenTacticalBriefing}
          onUpgrade={onUpgrade}
          onRepair={onRepair}
          onInvestigate={onInvestigate}
          onBuildDistrictImprovement={onBuildDistrictImprovement}
        />
      </div>
    </div>
  );
}
