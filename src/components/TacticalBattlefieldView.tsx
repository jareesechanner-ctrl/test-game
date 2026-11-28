import {
  BookOpen,
  ChevronDown,
  ChevronUp,
  Flag,
  Grid,
  HelpCircle,
  Lock,
  MessageSquare,
  Play,
  Unlock,
} from 'lucide-react';
import { useState } from 'react';
import {
  getAvailableOrdersForUnit,
  getReachableNodesForUnit,
  ROLE_RULES,
  TACTICAL_NODES,
} from '../game/tactical';
import { getTacticalThinkThrough } from '../game/teaching';
import { GameState, TacticalNodeId, TacticalQueuedOrder } from '../game/types';
import { CharacterPortrait } from './IllustratedArt';
import {
  PixelClanSprite,
  UnitClanReferenceModal,
  UnknownContactToken,
} from './TacticalSprites';

interface TacticalBattlefieldViewProps {
  state: GameState;
  onSelectUnit: (unitId: string | null) => void;
  onToggleGrid: (key: 'showFaintGrid' | 'showCoords') => void;
  onQueueOrder: (order: TacticalQueuedOrder) => void;
  onClearOrder: (unitId: string) => void;
  onCommitExchange: () => void;
  onContinueFromReport: () => void;
  onOpenParley: () => void;
  onWithdraw: () => void;
}

export function TacticalBattlefieldView({
  state,
  onSelectUnit,
  onToggleGrid,
  onQueueOrder,
  onClearOrder,
  onCommitExchange,
  onContinueFromReport,
  onOpenParley,
  onWithdraw,
}: TacticalBattlefieldViewProps) {
  const [marcusCollapsed, setMarcusCollapsed] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [mathOpen, setMathOpen] = useState(false);
  const [thinkOpen, setThinkOpen] = useState(false);

  const op = state.tactical;
  if (!op || (op.step !== 'battlefield' && op.step !== 'report')) return null;

  const isReport = op.step === 'report';
  const playerUnits = op.units.filter((u) => u.side === 'player');
  const selectedUnit =
    playerUnits.find((u) => u.id === op.selectedUnitId) ?? playerUnits[0] ?? null;

  const reachableNodes: TacticalNodeId[] =
    !isReport && selectedUnit ? getReachableNodesForUnit(op, selectedUnit) : [];

  const availableOrders =
    !isReport && selectedUnit
      ? getAvailableOrdersForUnit(op, selectedUnit, state.playerCash)
      : [];

  const queuedForSelected = selectedUnit ? op.queuedOrders[selectedUnit.id] : undefined;
  const unusedReserve = Math.max(0, op.reserveCommitted - op.reserveSpent);
  const thinkAnalysis = getTacticalThinkThrough(state);

  // Offset units sharing the same node slightly so none overlap completely
  const nodeOccupancyCount = new Map<TacticalNodeId, number>();
  const getUnitPosition = (nodeId: TacticalNodeId) => {
    const meta = TACTICAL_NODES[nodeId];
    const count = nodeOccupancyCount.get(nodeId) ?? 0;
    nodeOccupancyCount.set(nodeId, count + 1);
    const dx = count === 0 ? 0 : count % 2 === 1 ? 26 : -26;
    const dy = count >= 2 ? 18 : 0;
    return { x: meta.x + dx, y: meta.y + dy };
  };

  return (
    <div className="min-h-[calc(100dvh-64px)] bg-[#F5EDE0] px-3 sm:px-4 py-4 space-y-3">
      <div className="max-w-[1380px] mx-auto space-y-3">
        {/* Collapsible Commander Marcus Summary Strip */}
        <section className="rounded-2xl border border-[#DFCEBE] bg-[#261914] text-[#FFF8F4] px-4 py-3 parchment-shadow">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <CharacterPortrait
                portrait="marcus"
                size={44}
                alt="Commander Marcus"
                className="border-[#B88A2C]"
              />
              <div>
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="font-bold text-[#F9EED4]">{op.businessName}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono">
                    Exchange {op.exchange} / {op.maxExchanges}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono text-[#D8F3DC]">
                    Workers Escorted: {op.workersEscorted}/{op.workersTotal}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1 font-mono text-[#F9EED4]">
                    {op.gateChained ? (
                      <>
                        <Lock className="w-3 h-3 text-[#BA1A1A]" /> Front Gate B2 Chained
                      </>
                    ) : (
                      <>
                        <Unlock className="w-3 h-3 text-[#D8F3DC]" /> Front Gate B2 Open
                      </>
                    )}
                  </span>
                </div>
                {!marcusCollapsed && (
                  <p className="text-xs text-[#DFCEBE] mt-0.5">
                    Commander Marcus: “
                    {isReport
                      ? 'Exchange report compiled below—review what was observed before issuing next orders.'
                      : 'Keep Scouts in the North Service Alley or recon south tarps; only Specialists can shear B2 chains and escort riggers out to Pier EX.'}
                    ”
                  </p>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-xs text-[#F9EED4] px-2.5 py-1 rounded-lg bg-white/10">
                Refundable Reserve: ${unusedReserve}
              </span>
              <button
                type="button"
                onClick={() => setSheetOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#DFCEBE]/35 bg-white/10 hover:bg-white/20 text-xs font-semibold cursor-pointer"
              >
                <BookOpen className="w-3.5 h-3.5 text-[#F9EED4]" />
                Unit &amp; Clan Sheet
              </button>
              <button
                type="button"
                onClick={onOpenParley}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#F9EED4] text-[#2D1600] hover:bg-[#FFF8F4] text-xs font-bold cursor-pointer"
              >
                <MessageSquare className="w-3.5 h-3.5" />
                Open Parley (0 exch)
              </button>
              <button
                type="button"
                onClick={onWithdraw}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#DFCEBE]/35 bg-[#5C0B1D] hover:bg-[#400412] text-white text-xs font-semibold cursor-pointer"
              >
                <Flag className="w-3.5 h-3.5" />
                Withdraw
              </button>
              <button
                type="button"
                onClick={() => setMarcusCollapsed((p) => !p)}
                aria-label="Toggle Marcus strip"
                className="p-1.5 rounded-lg hover:bg-white/10 cursor-pointer"
              >
                {marcusCollapsed ? (
                  <ChevronDown className="w-4 h-4" />
                ) : (
                  <ChevronUp className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>
        </section>

        {/* Main Tactical Split: Continuous Warehouse & Quay SVG + Orders/Report */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
          {/* Continuous Warehouse & Quay Map */}
          <div className="xl:col-span-7 rounded-2xl border border-[#DFCEBE] bg-[#FFF8F4] p-3 parchment-shadow space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2 px-1">
              <div className="text-xs font-bold text-[#261914]">
                Saltwind Warehouse &amp; Quay · Top-Down Sector View
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onToggleGrid('showFaintGrid')}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-[11px] font-semibold cursor-pointer ${
                    op.showFaintGrid
                      ? 'bg-[#EFE0CF] border-[#B88A2C] text-[#261914]'
                      : 'bg-[#FFF8F4] border-[#DFCEBE] text-[#615048]'
                  }`}
                >
                  <Grid className="w-3 h-3" />
                  Faint Grid
                </button>
                <button
                  type="button"
                  onClick={() => onToggleGrid('showCoords')}
                  className={`px-2.5 py-1 rounded-lg border text-[11px] font-semibold cursor-pointer ${
                    op.showCoords
                      ? 'bg-[#EFE0CF] border-[#B88A2C] text-[#261914]'
                      : 'bg-[#FFF8F4] border-[#DFCEBE] text-[#615048]'
                  }`}
                >
                  Coords (A–D, 1–4)
                </button>
              </div>
            </div>

            <div className="rounded-xl overflow-hidden border border-[#DFCEBE] bg-[#D9CCB9]">
              <svg
                viewBox="0 0 920 650"
                className="w-full h-auto block select-none"
                role="img"
                aria-label="Saltwind Warehouse and Quay continuous tactical battlefield"
              >
                <defs>
                  <pattern id="cobble" width="24" height="24" patternUnits="userSpaceOnUse">
                    <rect width="24" height="24" fill="#CFC4B2" />
                    <rect x="2" y="2" width="9" height="9" rx="2" fill="#C4B7A4" />
                    <rect x="13" y="3" width="9" height="8" rx="2" fill="#D8CEBE" />
                    <rect x="3" y="13" width="10" height="8" rx="2" fill="#D5C9B6" />
                    <rect x="15" y="14" width="7" height="8" rx="2" fill="#BEB19E" />
                  </pattern>
                  <pattern id="stonefloor" width="36" height="36" patternUnits="userSpaceOnUse">
                    <rect width="36" height="36" fill="#E8DCCB" />
                    <path d="M 0 18 H 36 M 18 0 V 36" stroke="#D2C3AE" strokeWidth="1" />
                  </pattern>
                  <pattern id="timberdeck" width="40" height="16" patternUnits="userSpaceOnUse">
                    <rect width="40" height="16" fill="#B68B5C" />
                    <line x1="0" y1="8" x2="40" y2="8" stroke="#8C643B" strokeWidth="1.2" />
                    <line x1="20" y1="0" x2="20" y2="16" stroke="#8C643B" strokeWidth="0.9" />
                  </pattern>
                </defs>

                {/* Base Harbor Water (East) */}
                <rect x="650" y="0" width="270" height="650" fill="#A9C2D1" />
                <path
                  d="M 675 0 Q 685 160 672 320 T 680 650"
                  fill="none"
                  stroke="#E8F1F5"
                  strokeWidth="2"
                  strokeOpacity="0.55"
                />

                {/* West Cobblestone Street & Deployment Approach */}
                <rect x="0" y="0" width="195" height="650" fill="url(#cobble)" />

                {/* Narrow North Service Alley (A1 -> A4) */}
                <rect x="195" y="24" width="455" height="73" fill="#D7C8B5" stroke="#8D7E74" strokeWidth="1.5" />
                <text x="395" y="42" textAnchor="middle" fill="#615048" fontSize="11" fontWeight="700" fontFamily="Red Hat Mono, monospace">
                  NARROW SERVICE ALLEY (Scouts &amp; Specialists Only)
                </text>

                {/* Main Warehouse Stone Floor */}
                <rect x="195" y="97" width="465" height="323" fill="url(#stonefloor)" />

                {/* South Cargo Quay Apron */}
                <rect x="195" y="420" width="465" height="190" fill="url(#cobble)" />
                <rect x="0" y="608" width="665" height="42" fill="#8C643B" />

                {/* Timber Extraction Pier (EX) */}
                <rect x="660" y="274" width="140" height="96" rx="4" fill="url(#timberdeck)" stroke="#5E4022" strokeWidth="2.5" />
                <rect x="668" y="282" width="124" height="80" rx="4" fill="none" stroke="#FFF8F4" strokeDasharray="5 4" strokeOpacity="0.65" />
                <text x="730" y="264" textAnchor="middle" fill="#1C2E3D" fontSize="12" fontWeight="700" fontFamily="Red Hat Mono, monospace">
                  EXTRACTION PIER (EX)
                </text>

                {/* Masonry Walls & Open Doorways */}
                <g stroke="#3A2821" strokeWidth="7" strokeLinecap="square" fill="none">
                  {/* North warehouse wall with North Office service doorway gap (510..562) */}
                  <line x1="195" y1="97" x2="508" y2="97" />
                  <line x1="564" y1="97" x2="660" y2="97" />

                  {/* West warehouse wall with Front Gate B2 gap (202..278) */}
                  <line x1="195" y1="97" x2="195" y2="200" />
                  <line x1="195" y1="280" x2="195" y2="420" />

                  {/* East warehouse wall with Extraction Pier doorway (292..354) */}
                  <line x1="660" y1="97" x2="660" y2="290" />
                  <line x1="660" y1="356" x2="660" y2="420" />

                  {/* South warehouse wall with South Cargo doorway (385..445) */}
                  <line x1="195" y1="420" x2="383" y2="420" />
                  <line x1="447" y1="420" x2="660" y2="420" />
                </g>

                {/* Interior Partitions */}
                <g stroke="#615048" strokeWidth="4" fill="none">
                  {/* North Office partition (door gap x: 488..540 on y=242) */}
                  <line x1="480" y1="97" x2="480" y2="175" />
                  <line x1="480" y1="220" x2="480" y2="242" />
                  <line x1="544" y1="242" x2="660" y2="242" />
                  {/* Loading Bay / Storage Hall divider (door gap x: 255..310) */}
                  <line x1="195" y1="312" x2="252" y2="312" />
                  <line x1="312" y1="312" x2="365" y2="312" />
                </g>

                {/* Chained Front Gate B2 graphic */}
                {op.gateChained ? (
                  <g>
                    <line x1="195" y1="202" x2="195" y2="278" stroke="#BA1A1A" strokeWidth="6" strokeDasharray="8 5" />
                    <rect x="172" y="226" width="46" height="24" rx="5" fill="#BA1A1A" />
                    <text x="195" y="242" textAnchor="middle" fill="#FFFFFF" fontSize="10" fontWeight="700" fontFamily="Red Hat Mono, monospace">
                      CHAINED
                    </text>
                  </g>
                ) : (
                  <g>
                    <rect x="174" y="228" width="42" height="20" rx="5" fill="#2D6A4F" />
                    <text x="195" y="241" textAnchor="middle" fill="#FFFFFF" fontSize="9.5" fontWeight="700" fontFamily="Red Hat Mono, monospace">
                      OPEN B2
                    </text>
                  </g>
                )}

                {/* Physical Cover Props: Timber Crates, Crane, Desks */}
                <g>
                  {/* Timber Crates */}
                  <rect x="385" y="195" width="76" height="54" rx="4" fill="#A67B4E" stroke="#5E4022" strokeWidth="2" />
                  <line x1="385" y1="195" x2="461" y2="249" stroke="#7A5632" strokeWidth="1.5" />
                  <line x1="461" y1="195" x2="385" y2="249" stroke="#7A5632" strokeWidth="1.5" />
                  {/* North Office desk */}
                  <rect x="572" y="132" width="66" height="32" rx="3" fill="#7D5236" stroke="#4A2E1B" strokeWidth="1.5" />
                  {/* East Crane */}
                  <circle cx="608" cy="458" r="24" fill="#6C757D" fillOpacity="0.45" stroke="#343A40" strokeWidth="2" />
                  <line x1="608" y1="458" x2="660" y2="410" stroke="#343A40" strokeWidth="4" />
                </g>

                {/* Faint Grid overlay */}
                {op.showFaintGrid && (
                  <g stroke="#261914" strokeOpacity="0.10" strokeWidth="1">
                    {[195, 345, 495, 660].map((x) => (
                      <line key={`gx_${x}`} x1={x} y1="0" x2={x} y2="610" />
                    ))}
                    {[97, 255, 420].map((y) => (
                      <line key={`gy_${y}`} x1="0" y1={y} x2="795" y2={y} />
                    ))}
                  </g>
                )}

                {/* Room & Node Interactive Targets */}
                {(Object.keys(TACTICAL_NODES) as TacticalNodeId[]).map((nId) => {
                  const meta = TACTICAL_NODES[nId];
                  const isReachable = reachableNodes.includes(nId);
                  const isQueuedTarget = queuedForSelected?.targetNodeId === nId;

                  return (
                    <g key={nId}>
                      {/* Route preview dashed line from selected squad to reachable nodes */}
                      {isReachable && selectedUnit && (
                        <line
                          x1={TACTICAL_NODES[selectedUnit.nodeId].x}
                          y1={TACTICAL_NODES[selectedUnit.nodeId].y}
                          x2={meta.x}
                          y2={meta.y}
                          stroke="#5C0B1D"
                          strokeWidth="2.2"
                          strokeDasharray="6 4"
                          strokeOpacity="0.65"
                        />
                      )}

                      <g
                        transform={`translate(${meta.x}, ${meta.y})`}
                        onClick={() => {
                          if (!isReport && selectedUnit && isReachable) {
                            const isExtract =
                              nId === 'extraction_pier' && selectedUnit.carryingWorkers > 0;
                            onQueueOrder({
                              unitId: selectedUnit.id,
                              kind: isExtract ? 'escort_extract' : 'move',
                              targetNodeId: nId,
                              label: isExtract
                                ? `Escort ${selectedUnit.carryingWorkers} Riggers → Pier EX`
                                : `Move → ${meta.label} (${meta.coordLabel})`,
                              cashCost: 0,
                            });
                          }
                        }}
                        className={isReachable ? 'cursor-pointer' : ''}
                      >
                        <circle
                          cx="0"
                          cy="0"
                          r={isReachable ? 24 : 18}
                          fill={
                            isQueuedTarget
                              ? 'rgba(92, 11, 29, 0.20)'
                              : isReachable
                                ? 'rgba(184, 138, 44, 0.24)'
                                : 'rgba(255, 248, 244, 0.45)'
                          }
                          stroke={
                            isQueuedTarget
                              ? '#5C0B1D'
                              : isReachable
                                ? '#B88A2C'
                                : '#8D7E74'
                          }
                          strokeWidth={isReachable || isQueuedTarget ? '2.2' : '1'}
                          strokeDasharray={isReachable ? '4 3' : undefined}
                        />
                        {op.showCoords && (
                          <text
                            x="0"
                            y="34"
                            textAnchor="middle"
                            fill="#261914"
                            fontSize="10"
                            fontWeight="700"
                            fontFamily="Red Hat Mono, monospace"
                          >
                            {meta.coordLabel} · {meta.label}
                          </text>
                        )}
                      </g>
                    </g>
                  );
                })}

                {/* Units (Sprites, Unknown ?, Civilians x6) */}
                {op.units
                  .filter((u) => u.condition !== 'pinned' && u.condition !== 'extracted')
                  .map((u) => {
                    const pos = getUnitPosition(u.nodeId);
                    const isSelected = selectedUnit?.id === u.id;
                    const isHiddenEnemy = u.side === 'enemy' && !u.observedByPlayer;

                    return (
                      <g
                        key={u.id}
                        transform={`translate(${pos.x - 20}, ${pos.y - 24})`}
                        onClick={() => {
                          if (u.side === 'player') onSelectUnit(u.id);
                        }}
                        className={u.side === 'player' ? 'cursor-pointer' : ''}
                      >
                        {/* Neutral selection halo */}
                        {isSelected && (
                          <circle
                            cx="20"
                            cy="24"
                            r="26"
                            fill="none"
                            stroke="#B88A2C"
                            strokeWidth="3"
                          />
                        )}

                        {isHiddenEnemy ? (
                          <g transform="translate(2, 4)">
                            <rect
                              width="36"
                              height="36"
                              rx="9"
                              fill="#F9EED4"
                              stroke="#9A6700"
                              strokeWidth="2"
                              strokeDasharray="4 3"
                            />
                            <text
                              x="18"
                              y="25"
                              textAnchor="middle"
                              fill="#9A6700"
                              fontSize="20"
                              fontWeight="700"
                              fontFamily="Crimson Pro, serif"
                            >
                              ?
                            </text>
                          </g>
                        ) : (
                          <foreignObject x="0" y="0" width="44" height="50">
                            <div className="flex items-center justify-center">
                              <PixelClanSprite role={u.role} clan={u.clan} size={38} />
                            </div>
                          </foreignObject>
                        )}

                        {/* Personnel Count Badge */}
                        <rect
                          x="26"
                          y="-2"
                          width="20"
                          height="15"
                          rx="4"
                          fill={
                            u.side === 'player'
                              ? '#261914'
                              : u.side === 'civilian'
                                ? '#2D6A4F'
                                : '#BA1A1A'
                          }
                        />
                        <text
                          x="36"
                          y="8.5"
                          textAnchor="middle"
                          fill="#FFFFFF"
                          fontSize="9"
                          fontWeight="700"
                          fontFamily="Red Hat Mono, monospace"
                        >
                          ×{u.side === 'civilian' ? op.workersInOffice : u.personnel}
                        </text>

                        {u.condition === 'bruised' && (
                          <circle cx="6" cy="4" r="5" fill="#9A6700" stroke="#FFF8F4" strokeWidth="1.5" />
                        )}
                      </g>
                    );
                  })}
              </svg>
            </div>
          </div>

          {/* Right Panel: Tactical Squad Orders OR Tactical 4 Commander Report */}
          <aside className="xl:col-span-5 rounded-2xl border border-[#DFCEBE] bg-[#FFF8F4] p-5 parchment-shadow space-y-4">
            {isReport && op.lastReport ? (
              <div className="space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-[#DFCEBE]">
                  <div>
                    <div className="text-xs font-semibold text-[#5C0B1D]">
                      Commander Marcus · After-Exchange Report
                    </div>
                    <h2 className="font-headline text-2xl font-bold text-[#261914]">
                      Exchange {op.lastReport.exchange} Report
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => setMathOpen((p) => !p)}
                    className="text-xs font-semibold text-[#3A5A78] hover:underline cursor-pointer"
                  >
                    {mathOpen ? 'Hide status math' : 'Positional status'}
                  </button>
                </div>

                {mathOpen && (
                  <div className="p-3 rounded-xl bg-[#EFE0CF]/80 border border-[#DFCEBE] font-mono text-xs text-[#261914]">
                    {op.lastReport.positionalMath}
                  </div>
                )}

                <div className="space-y-2.5 text-xs">
                  <div className="p-3 rounded-xl bg-[#FFF1E6] border border-[#DFCEBE]">
                    <div className="font-bold text-[#615048]">1. What You Ordered</div>
                    {op.lastReport.whatYouOrdered.map((line, i) => (
                      <p key={i} className="mt-1 text-[#261914]">
                        • {line}
                      </p>
                    ))}
                  </div>
                  <div className="p-3 rounded-xl bg-[#FFF1E6] border border-[#DFCEBE]">
                    <div className="font-bold text-[#2D6A4F]">2. What Actually Happened</div>
                    {op.lastReport.whatActuallyHappened.map((line, i) => (
                      <p key={i} className="mt-1 text-[#261914]">
                        • {line}
                      </p>
                    ))}
                  </div>
                  <div className="p-3 rounded-xl bg-[#D8F3DC]/45 border border-[#2D6A4F]/25">
                    <div className="font-bold text-[#0B2E1E]">3. What Was Observed</div>
                    {op.lastReport.whatWasObserved.map((line, i) => (
                      <p key={i} className="mt-1 text-[#261914]">
                        • {line}
                      </p>
                    ))}
                  </div>
                  <div className="p-3 rounded-xl bg-[#F9EED4]/65 border border-[#9A6700]/30">
                    <div className="font-bold text-[#9A6700]">4. What Remains Uncertain</div>
                    {op.lastReport.whatRemainsUncertain.map((line, i) => (
                      <p key={i} className="mt-1 text-[#261914]">
                        • {line}
                      </p>
                    ))}
                  </div>
                  <div className="p-3 rounded-xl bg-[#F7E5D6] border border-[#DFCEBE]">
                    <div className="font-bold text-[#5C0B1D]">5. Decision Now Available</div>
                    <p className="mt-1 text-[#261914]">{op.lastReport.decisionNowAvailable}</p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#DFCEBE]">
                  <button
                    type="button"
                    onClick={onOpenParley}
                    className="px-3.5 py-2 rounded-xl border border-[#B88A2C] bg-[#F9EED4] text-xs font-bold text-[#2D1600] cursor-pointer"
                  >
                    Open Parley (0 exch)
                  </button>
                  <button
                    type="button"
                    onClick={onContinueFromReport}
                    className="px-5 py-2.5 rounded-xl bg-[#5C0B1D] hover:bg-[#400412] text-white text-xs sm:text-sm font-bold cursor-pointer"
                  >
                    Issue Exchange {op.exchange} Orders →
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                {/* Squad Selector Strip */}
                <div>
                  <div className="text-xs font-bold text-[#615048] mb-2">
                    Your Deployed Squads (Click to Command)
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    {playerUnits.map((u) => {
                      const isSel = selectedUnit?.id === u.id;
                      const queued = op.queuedOrders[u.id];
                      return (
                        <button
                          key={u.id}
                          type="button"
                          onClick={() => onSelectUnit(u.id)}
                          className={`p-2 rounded-xl border text-left transition-colors cursor-pointer ${
                            isSel
                              ? 'border-2 border-[#5C0B1D] bg-[#F9EED4]/70'
                              : 'border-[#DFCEBE] bg-[#FFF1E6] hover:border-[#B88A2C]'
                          }`}
                        >
                          <div className="flex items-center gap-2">
                            <PixelClanSprite role={u.role} clan={u.clan} size={28} />
                            <div className="min-w-0">
                              <div className="text-xs font-bold text-[#261914] truncate">
                                {u.callsign}
                              </div>
                              <div className="font-mono text-[10px] text-[#615048]">
                                {TACTICAL_NODES[u.nodeId].coordLabel} · Coh {u.cohesion}/{u.maxCohesion}
                              </div>
                            </div>
                          </div>
                          <div className="text-[10px] font-semibold mt-1 truncate text-[#5C0B1D]">
                            {queued ? `Queued: ${queued.label}` : u.carryingWorkers > 0 ? `Escorting ${u.carryingWorkers}` : 'Standing by'}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Selected Squad Role Summary */}
                {selectedUnit && (
                  <div className="p-3.5 rounded-xl bg-[#FFF1E6] border border-[#DFCEBE] space-y-1 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-sm text-[#261914]">
                        {selectedUnit.name} ({ROLE_RULES[selectedUnit.role].label})
                      </span>
                      <span className="font-mono text-[#615048]">
                        At {TACTICAL_NODES[selectedUnit.nodeId].label} (
                        {TACTICAL_NODES[selectedUnit.nodeId].coordLabel})
                      </span>
                    </div>
                    <p className="text-[#2D6A4F]">{ROLE_RULES[selectedUnit.role].strengths}</p>
                    <p className="text-[#9A6700]">
                      Limitation: {ROLE_RULES[selectedUnit.role].limitation}
                    </p>
                  </div>
                )}

                {/* Orders for Selected Squad */}
                {selectedUnit && (
                  <div className="space-y-2 max-h-[310px] overflow-y-auto pr-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-[#261914]">
                        Select Order for {selectedUnit.callsign}
                      </span>
                      {queuedForSelected && (
                        <button
                          type="button"
                          onClick={() => onClearOrder(selectedUnit.id)}
                          className="text-[11px] text-[#BA1A1A] hover:underline cursor-pointer"
                        >
                          Clear queued
                        </button>
                      )}
                    </div>

                    {availableOrders.map((ord) => {
                      const active =
                        queuedForSelected &&
                        queuedForSelected.kind === ord.kind &&
                        queuedForSelected.targetNodeId === ord.targetNodeId;
                      return (
                        <button
                          key={ord.id}
                          type="button"
                          onClick={() =>
                            onQueueOrder({
                              unitId: selectedUnit.id,
                              kind: ord.kind,
                              targetNodeId: ord.targetNodeId,
                              label: ord.label,
                              cashCost: ord.cashCost,
                            })
                          }
                          className={`w-full text-left p-2.5 rounded-xl border text-xs transition-colors cursor-pointer ${
                            active
                              ? 'border-2 border-[#5C0B1D] bg-[#F9EED4]'
                              : 'border-[#DFCEBE] bg-[#FFF8F4] hover:border-[#B88A2C]'
                          }`}
                        >
                          <div className="font-bold text-[#261914]">{ord.label}</div>
                          <div className="text-[11px] text-[#2D6A4F] mt-0.5">
                            Guarantees: {ord.achieves}
                          </div>
                          <div className="text-[11px] text-[#9A6700] mt-0.5">
                            Risk: {ord.risks}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}

                {/* Commit Exchange Footer */}
                <div className="pt-3 border-t border-[#DFCEBE] space-y-2.5">
                  <button
                    type="button"
                    onClick={onCommitExchange}
                    className="w-full py-3 px-4 rounded-xl bg-[#5C0B1D] hover:bg-[#400412] text-white text-sm font-bold flex items-center justify-center gap-2 cursor-pointer transition-colors"
                  >
                    <Play className="w-4 h-4" />
                    Confirm &amp; Execute Exchange {op.exchange} ({Object.keys(op.queuedOrders).length} order
                    {Object.keys(op.queuedOrders).length === 1 ? '' : 's'})
                  </button>

                  {thinkAnalysis && (
                    <div>
                      <button
                        type="button"
                        onClick={() => setThinkOpen((p) => !p)}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#5C0B1D] hover:underline cursor-pointer"
                      >
                        <HelpCircle className="w-3.5 h-3.5" />
                        {thinkOpen ? 'Hide thinking aid' : 'Help me think this through'}
                      </button>
                      {thinkOpen && (
                        <div className="mt-2 p-3 rounded-xl bg-[#FFF1E6] border border-[#DFCEBE] text-xs space-y-1">
                          {thinkAnalysis.factsAndFigures.map((line, i) => (
                            <p key={i}>• {line}</p>
                          ))}
                          <p className="text-[#9A6700] font-medium">Watch out: {thinkAnalysis.watchOut}</p>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            )}
          </aside>
        </div>
      </div>

      <UnitClanReferenceModal
        open={sheetOpen}
        playerClan={state.playerClan}
        rivalClan={state.rivalClan}
        onClose={() => setSheetOpen(false)}
      />
    </div>
  );
}
