import {
  BookOpen,
  Box,
  Briefcase,
  Building2,
  ClipboardList,
  Compass,
  FolderArchive,
  PlusCircle,
  Target,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { getSideProjectedNetPerRound } from '../game/economy';
import { MAP_CONFIGS } from '../game/scenarios';
import { GameState, PlayScene } from '../game/types';
import { ClanCrest } from './IllustratedArt';
import { StrategicOpsTab } from './StrategicOpsModals';

interface TopHudProps {
  state: GameState;
  muted: boolean;
  onSwitchScene: (scene: PlayScene) => void;
  onOpenOps: (tab?: StrategicOpsTab) => void;
  onOpenObjectives: () => void;
  onOpenDecisionLog: () => void;
  onOpenAdvisers: () => void;
  onToggleMute: () => void;
  onOpenSaveLoad: () => void;
  onOpenRules: () => void;
  onRequestNewMatch: () => void;
}

export function TopHud({
  state,
  muted,
  onSwitchScene,
  onOpenOps,
  onOpenObjectives,
  onOpenDecisionLog,
  onOpenAdvisers,
  onToggleMute,
  onOpenSaveLoad,
  onOpenRules,
  onRequestNewMatch,
}: TopHudProps) {
  const projectedNet = getSideProjectedNetPerRound(state, 'player');
  const activeScene = state.hqDraft.activeScene;
  const unresolvedReports = state.returningReports.filter((r) => !r.resolved).length;
  const completedObjectives = state.objectives.filter((o) => o.status === 'completed').length;
  const opsAlert =
    state.politics.policeAttention >= 50 ||
    state.connectedContract?.status === 'offered';

  return (
    <header className="sticky top-0 z-30 border-b border-[#DFCEBE] bg-[#FFF8F4]/95 backdrop-blur-sm px-3 lg:px-5 py-2">
      <div className="max-w-[1400px] mx-auto flex flex-wrap items-center justify-between gap-3">
        {/* Zone 1: Brand + Family Crest */}
        <div className="flex items-center gap-2.5 shrink-0">
          <ClanCrest clan={state.playerClan} size={30} />
          <div className="leading-tight">
            <div className="font-headline text-base lg:text-lg font-bold tracking-tight text-[#261914] whitespace-nowrap">
              Blood &amp; Stone
            </div>
            <div className="text-[11px] text-[#615048] whitespace-nowrap">
              {state.playerFamilyName} · {MAP_CONFIGS[state.mapId].name}
            </div>
          </div>
        </div>

        {/* Zone 2: Primary Ledger & Round Telemetry (Tabular Numerals) */}
        <div className="flex flex-wrap items-center gap-2 sm:gap-4 px-3 py-1.5 rounded-xl bg-[#F7E5D6]/80 border border-[#DFCEBE]">
          <div className="flex flex-col leading-tight">
            <span className="text-[10px] font-medium text-[#615048] whitespace-nowrap">Treasury</span>
            <span className="font-mono text-sm font-semibold text-[#261914] tabular-nums whitespace-nowrap">
              ${state.playerCash.toLocaleString()}
            </span>
          </div>
          <div className="h-5 w-px bg-[#DFCEBE]" aria-hidden="true" />
          <div className="flex flex-col leading-tight">
            <span className="text-[10px] font-medium text-[#615048] whitespace-nowrap">Projected Net</span>
            <span
              className={`font-mono text-sm font-semibold tabular-nums whitespace-nowrap ${
                projectedNet >= 0 ? 'text-[#2D6A4F]' : 'text-[#BA1A1A]'
              }`}
            >
              {projectedNet >= 0 ? '+' : '-'}${Math.abs(projectedNet)}/rd
            </span>
          </div>
          <div className="h-5 w-px bg-[#DFCEBE]" aria-hidden="true" />
          <div className="flex flex-col leading-tight">
            <span className="text-[10px] font-medium text-[#615048] whitespace-nowrap">Squads</span>
            <span className="font-mono text-sm font-semibold text-[#261914] tabular-nums whitespace-nowrap">
              {state.playerTeamsAvailable}/{state.playerTeamsMax}
              {state.playerTeamsRecovering > 0 ? ' (1 resting)' : ''}
            </span>
          </div>
          <div className="h-5 w-px bg-[#DFCEBE]" aria-hidden="true" />
          <div className="flex flex-col leading-tight">
            <span className="text-[10px] font-medium text-[#615048] whitespace-nowrap">Round</span>
            <span className="font-mono text-sm font-semibold text-[#5C0B1D] tabular-nums whitespace-nowrap">
              {state.round} / {state.maxRounds}
            </span>
          </div>
          <div className="h-5 w-px bg-[#DFCEBE]" aria-hidden="true" />
          <div className="flex flex-col leading-tight">
            <span className="text-[10px] font-medium text-[#615048] whitespace-nowrap">Actions</span>
            <span className="font-mono text-sm font-semibold text-[#5C0B1D] tabular-nums whitespace-nowrap">
              {state.actionsRemaining} / {state.maxActionsPerRound}
            </span>
          </div>
        </div>

        {/* Zone 3: Scene Navigation & Secondary Tools */}
        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
          <div className="inline-flex items-center p-0.5 rounded-lg bg-[#EFE0CF] border border-[#DFCEBE] mr-1">
            <button
              type="button"
              onClick={() => onSwitchScene('hq')}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeScene === 'hq'
                  ? 'bg-[#5C0B1D] text-white shadow-sm'
                  : 'text-[#615048] hover:text-[#261914]'
              }`}
            >
              <Building2 className="w-3.5 h-3.5" />
              Headquarters
              {unresolvedReports > 0 && (
                <span className="ml-0.5 px-1.5 py-0.2 rounded bg-[#B88A2C] text-[#261914] font-mono text-[10px]">
                  {unresolvedReports}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => onSwitchScene('map')}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeScene === 'map'
                  ? 'bg-[#5C0B1D] text-white shadow-sm'
                  : 'text-[#615048] hover:text-[#261914]'
              }`}
            >
              <Compass className="w-3.5 h-3.5" />
              2D Map
            </button>
            <button
              type="button"
              onClick={() => onSwitchScene('city3d')}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeScene === 'city3d'
                  ? 'bg-[#5C0B1D] text-white shadow-sm'
                  : 'text-[#615048] hover:text-[#261914]'
              }`}
            >
              <Box className="w-3.5 h-3.5" />
              3D Port
            </button>
          </div>

          <button
            type="button"
            onClick={() => onOpenOps('contract')}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#B88A2C] bg-[#F9EED4] hover:bg-[#EFE0CF] text-xs font-semibold text-[#261914] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Briefcase className="w-3.5 h-3.5 text-[#5C0B1D]" />
            Operations
            {opsAlert && (
              <span className="font-mono text-[10px] text-[#BA1A1A] font-bold">!</span>
            )}
          </button>

          <button
            type="button"
            onClick={onOpenAdvisers}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#DFCEBE] bg-[#FFF8F4] hover:bg-[#F7E5D6] text-xs font-medium text-[#261914] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Users className="w-3.5 h-3.5 text-[#5C0B1D]" />
            Advisers
            {state.pendingFollowUpId && (
              <span className="font-mono text-[10px] text-[#BA1A1A] font-bold">!</span>
            )}
          </button>

          <button
            type="button"
            onClick={onOpenObjectives}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#DFCEBE] bg-[#FFF8F4] hover:bg-[#F7E5D6] text-xs font-medium text-[#261914] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Target className="w-3.5 h-3.5 text-[#835418]" />
            Goals ({completedObjectives}/{state.objectives.length})
          </button>

          <button
            type="button"
            onClick={onOpenDecisionLog}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#DFCEBE] bg-[#FFF8F4] hover:bg-[#F7E5D6] text-xs font-medium text-[#261914] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ClipboardList className="w-3.5 h-3.5 text-[#3A5A78]" />
            History ({state.decisionHistory.length})
          </button>

          <button
            type="button"
            onClick={onOpenSaveLoad}
            title="Save or load match JSON"
            className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg border border-[#DFCEBE] bg-[#FFF8F4] hover:bg-[#F7E5D6] text-xs font-medium text-[#615048] hover:text-[#261914] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <FolderArchive className="w-3.5 h-3.5" />
            Save
          </button>

          <button
            type="button"
            onClick={onOpenRules}
            title="Rules & economy guide"
            className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg border border-[#DFCEBE] bg-[#FFF8F4] hover:bg-[#F7E5D6] text-xs font-medium text-[#615048] hover:text-[#261914] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <BookOpen className="w-3.5 h-3.5" />
            Rules
          </button>

          <button
            type="button"
            onClick={onRequestNewMatch}
            title="Start or roll a new match"
            className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg border border-[#DFCEBE] bg-[#FFF8F4] hover:bg-[#F7E5D6] text-xs font-medium text-[#615048] hover:text-[#261914] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <PlusCircle className="w-3.5 h-3.5" />
            New
          </button>

          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? 'Unmute audio cues' : 'Mute audio cues'}
            className="inline-flex items-center justify-center p-1.5 rounded-lg border border-[#DFCEBE] bg-[#FFF8F4] hover:bg-[#F7E5D6] text-[#615048] hover:text-[#261914] transition-colors shrink-0 cursor-pointer"
          >
            {muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>
    </header>
  );
}
