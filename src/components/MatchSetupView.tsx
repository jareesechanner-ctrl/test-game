import {
  CheckCircle2,
  Compass,
  Dices,
  Play,
  RefreshCw,
  Shield,
  Upload,
  Users,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import titleCityImg from '../assets/images/title_city_tabletop_1795828094272.jpg';
import {
  CLAN_ORDER,
  CLAN_SPECS,
  FAMILY_PROFILE_ORDER,
  FAMILY_PROFILES,
  MAP_CONFIGS,
  MAP_ORDER,
  pickRivalClan,
  rollRandomSetupConfig,
  validateMatchSetupCompatibility,
} from '../game/scenarios';
import {
  CampaignDuration,
  ClanId,
  FamilyProfileId,
  GameState,
  MapId,
  MatchMode,
} from '../game/types';
import { CharacterPortrait, ClanCrest } from './IllustratedArt';

interface MatchSetupViewProps {
  hasSavedMatch: boolean;
  savedStatePreview: GameState | null;
  onContinueMatch: () => void;
  onStartConfiguredMatch: (options: {
    seed: number;
    mapId: MapId;
    matchMode: MatchMode;
    duration: CampaignDuration;
    familyProfileId: FamilyProfileId;
    rivalClan: ClanId;
  }) => void;
  onOpenImport: () => void;
}

export function MatchSetupView({
  hasSavedMatch,
  savedStatePreview,
  onContinueMatch,
  onStartConfiguredMatch,
  onOpenImport,
}: MatchSetupViewProps) {
  const initialRoll = useMemo(() => rollRandomSetupConfig(), []);
  const [seed, setSeed] = useState<number>(initialRoll.seed);
  const [mapId, setMapId] = useState<MapId>(initialRoll.mapId);
  const [matchMode, setMatchMode] = useState<MatchMode>('four_family');
  const [duration, setDuration] = useState<CampaignDuration>(20);
  const [familyProfileId, setFamilyProfileId] = useState<FamilyProfileId>(initialRoll.familyProfileId);
  const [rivalClan, setRivalClan] = useState<ClanId>(initialRoll.rivalClan);
  const [confirmOverwrite, setConfirmOverwrite] = useState(false);
  const [pendingMode, setPendingMode] = useState<'configured' | 'random' | null>(null);

  const selectedProfile = FAMILY_PROFILES[familyProfileId];
  const playerClanSpec = CLAN_SPECS[selectedProfile.clanId];
  const rivalClanSpec = CLAN_SPECS[rivalClan];
  const selectedMap = MAP_CONFIGS[mapId];
  const compatibility = validateMatchSetupCompatibility(
    mapId,
    familyProfileId,
    rivalClan,
    matchMode,
    duration
  );

  const handleSelectProfile = (nextProfileId: FamilyProfileId) => {
    setFamilyProfileId(nextProfileId);
    const nextPlayerClan = FAMILY_PROFILES[nextProfileId].clanId;
    if (rivalClan === nextPlayerClan) {
      setRivalClan(pickRivalClan(nextPlayerClan, seed));
    }
  };

  const handleRerollRandom = () => {
    const rolled = rollRandomSetupConfig();
    setSeed(rolled.seed);
    setMapId(rolled.mapId);
    setFamilyProfileId(rolled.familyProfileId);
    setRivalClan(rolled.rivalClan);
  };

  const launchMatch = (mode: 'configured' | 'random') => {
    if (hasSavedMatch && !confirmOverwrite) {
      setPendingMode(mode);
      setConfirmOverwrite(true);
      return;
    }

    if (mode === 'random') {
      const rolled = rollRandomSetupConfig();
      onStartConfiguredMatch({ ...rolled, matchMode, duration });
      return;
    }

    onStartConfiguredMatch({
      seed,
      mapId,
      matchMode,
      duration,
      familyProfileId,
      rivalClan,
    });
  };

  return (
    <div className="min-h-dvh bg-[#F5EDE0] text-[#261914] px-4 py-6 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Masthead & Tabletop Banner */}
        <header className="rounded-2xl border border-[#DFCEBE] bg-[#FFF8F4] parchment-shadow-lg overflow-hidden">
          <div className="grid grid-cols-1 lg:grid-cols-12">
            <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between space-y-5">
              <div className="space-y-3">
                <div className="flex items-center gap-2.5 text-xs font-semibold text-[#5C0B1D]">
                  <ClanCrest clan={selectedProfile.clanId} size={26} />
                  <span>
                    {duration}-Round Port Economy, 6 Sectors &amp;{' '}
                    {matchMode === 'four_family' ? '4-Family Metropolis' : '2-Family Classic'}
                  </span>
                </div>
                <h1 className="font-headline text-3xl sm:text-4xl font-bold tracking-tight text-[#261914]">
                  Blood &amp; Stone: The City Board
                </h1>
                <p className="text-sm text-[#4A3B34] leading-relaxed max-w-2xl">
                  Receive petitioners and advisers in your family study, question verified facts
                  against rumor, negotiate contracts across an illustrated city map, and command
                  squads directly when dockyard disputes turn urgent.
                </p>
              </div>

              {/* Primary Launch Bar */}
              <div className="flex flex-wrap items-center gap-2.5 pt-2">
                {hasSavedMatch && savedStatePreview && (
                  <button
                    type="button"
                    onClick={onContinueMatch}
                    className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#5C0B1D] hover:bg-[#400412] text-white text-sm font-bold shadow-sm transition-colors cursor-pointer"
                  >
                    <Play className="w-4 h-4" />
                    Continue {savedStatePreview.playerFamilyName} (Round {savedStatePreview.round}/
                    {savedStatePreview.maxRounds})
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => launchMatch('configured')}
                  disabled={!compatibility.ok}
                  className={`inline-flex items-center gap-2 px-5 py-3 rounded-xl text-sm font-bold transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                    hasSavedMatch
                      ? 'bg-[#B88A2C] hover:bg-[#A17722] text-[#261914]'
                      : 'bg-[#5C0B1D] hover:bg-[#400412] text-white'
                  }`}
                >
                  <Compass className="w-4 h-4" />
                  Start Match with Selected Setup
                </button>

                <button
                  type="button"
                  onClick={() => launchMatch('random')}
                  className="inline-flex items-center gap-2 px-4 py-3 rounded-xl bg-[#F9EED4] hover:bg-[#EFE0CF] border border-[#B88A2C] text-[#2D1600] text-sm font-semibold transition-colors cursor-pointer"
                >
                  <Dices className="w-4 h-4" />
                  Random Match
                </button>

                <button
                  type="button"
                  onClick={handleRerollRandom}
                  className="inline-flex items-center gap-1.5 px-3.5 py-3 rounded-xl bg-[#FFF1E6] hover:bg-[#EFE0CF] border border-[#DFCEBE] text-[#261914] text-xs font-semibold transition-colors cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5 text-[#5C0B1D]" />
                  Reroll Preview
                </button>

                <button
                  type="button"
                  onClick={onOpenImport}
                  className="inline-flex items-center gap-1.5 px-3.5 py-3 rounded-xl bg-white hover:bg-[#F7E5D6] border border-[#DFCEBE] text-[#4A3B34] text-xs font-medium transition-colors cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5 text-[#5C0B1D]" />
                  Import JSON
                </button>
              </div>
            </div>

            <div className="lg:col-span-5 relative min-h-[210px] border-t lg:border-t-0 lg:border-l border-[#DFCEBE] bg-[#261914]">
              <img
                src={titleCityImg}
                alt="Illustrated city harbor tabletop view"
                className="w-full h-full object-cover opacity-90"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#261914]/90 via-[#261914]/25 to-transparent flex items-end p-5">
                <div className="text-white space-y-1">
                  <div className="text-[11px] font-mono text-[#F9EED4]">
                    SEED #{seed} · 4 MAPS · 4 FAMILY PROFILES
                  </div>
                  <div className="font-headline text-lg font-bold">
                    {selectedMap.name} — {playerClanSpec.familyName} vs {rivalClanSpec.familyName}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </header>

        {/* Confirm Replacing Existing Autosave */}
        {confirmOverwrite && hasSavedMatch && savedStatePreview && (
          <div className="rounded-xl border border-[#BA1A1A]/45 bg-[#FFE8E6] p-4 flex flex-wrap items-center justify-between gap-4">
            <div className="text-xs text-[#261914] space-y-0.5">
              <div className="font-bold text-[#BA1A1A]">
                Replace Existing Match ({savedStatePreview.playerFamilyName} · Round{' '}
                {savedStatePreview.round})?
              </div>
              <p className="text-[#4A3B34]">
                Starting a new match will overwrite your browser autosave. You can continue your
                saved match instead or export it first.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setConfirmOverwrite(false);
                  setPendingMode(null);
                }}
                className="px-3.5 py-2 rounded-lg border border-[#DFCEBE] bg-white text-xs font-semibold text-[#261914] cursor-pointer"
              >
                Keep Saved Match
              </button>
              <button
                type="button"
                onClick={() => {
                  const mode = pendingMode ?? 'configured';
                  setConfirmOverwrite(false);
                  setPendingMode(null);
                  if (mode === 'random') {
                    onStartConfiguredMatch({ ...rollRandomSetupConfig(), matchMode, duration });
                  } else {
                    onStartConfiguredMatch({
                      seed,
                      mapId,
                      matchMode,
                      duration,
                      familyProfileId,
                      rivalClan,
                    });
                  }
                }}
                className="px-4 py-2 rounded-lg bg-[#BA1A1A] hover:bg-[#93000A] text-white text-xs font-bold cursor-pointer"
              >
                Confirm Start Fresh Match
              </button>
            </div>
          </div>
        )}

        {/* Setup Grid: Choose Map + Choose Family Profile + Match Preview */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Left 8 Cols: Maps & Profiles */}
          <div className="lg:col-span-8 space-y-5">
            {/* Step 0: Match Scope & Campaign Length */}
            <section className="rounded-2xl border border-[#DFCEBE] bg-[#FFF8F4] p-5 parchment-shadow grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <h2 className="font-headline text-lg font-bold text-[#261914]">
                  Match Scope (Families &amp; Map Scale)
                </h2>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <button
                    type="button"
                    onClick={() => setMatchMode('two_family')}
                    className={`p-3 rounded-xl border text-left cursor-pointer ${
                      matchMode === 'two_family'
                        ? 'border-2 border-[#5C0B1D] bg-[#FFF1E6]'
                        : 'border-[#DFCEBE] bg-white hover:bg-[#FFF1E6]/60'
                    }`}
                  >
                    <div className="font-bold text-[#261914]">2-Family Classic</div>
                    <div className="text-[11px] text-[#615048] mt-0.5">
                      6 Holdings · 3 Districts · Focused Duel
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => setMatchMode('four_family')}
                    className={`p-3 rounded-xl border text-left cursor-pointer ${
                      matchMode === 'four_family'
                        ? 'border-2 border-[#5C0B1D] bg-[#FFF1E6]'
                        : 'border-[#DFCEBE] bg-white hover:bg-[#FFF1E6]/60'
                    }`}
                  >
                    <div className="font-bold text-[#261914]">4-Family Metropolis</div>
                    <div className="text-[11px] text-[#615048] mt-0.5">
                      24 Holdings · 12 Districts · Multi-House
                    </div>
                  </button>
                </div>
              </div>

              <div className="space-y-2">
                <h2 className="font-headline text-lg font-bold text-[#261914]">
                  Campaign Length
                </h2>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <button
                    type="button"
                    onClick={() => setDuration(12)}
                    className={`p-3 rounded-xl border text-left cursor-pointer ${
                      duration === 12
                        ? 'border-2 border-[#5C0B1D] bg-[#FFF1E6]'
                        : 'border-[#DFCEBE] bg-white hover:bg-[#FFF1E6]/60'
                    }`}
                  >
                    <div className="font-bold text-[#261914]">12 Rounds</div>
                    <div className="text-[11px] text-[#615048] mt-0.5">
                      Single-sitting match (~20 min)
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => setDuration(20)}
                    className={`p-3 rounded-xl border text-left cursor-pointer ${
                      duration === 20
                        ? 'border-2 border-[#5C0B1D] bg-[#FFF1E6]'
                        : 'border-[#DFCEBE] bg-white hover:bg-[#FFF1E6]/60'
                    }`}
                  >
                    <div className="font-bold text-[#261914]">20 Rounds</div>
                    <div className="text-[11px] text-[#615048] mt-0.5">
                      Extended multi-sector expansion
                    </div>
                  </button>
                </div>
              </div>
            </section>

            {/* Step 1: Select City Map */}
            <section className="rounded-2xl border border-[#DFCEBE] bg-[#FFF8F4] p-5 parchment-shadow space-y-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="font-headline text-xl font-bold text-[#261914]">
                    1. Choose City Territory Map
                  </h2>
                  <p className="text-xs text-[#615048]">
                    Each map reshapes waterways, district names, proprietor rosters, and contested
                    freight corridors.
                  </p>
                </div>
                <span className="font-mono text-xs text-[#5C0B1D] font-semibold">4 Maps</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {MAP_ORDER.map((id) => {
                  const m = MAP_CONFIGS[id];
                  const active = mapId === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setMapId(id)}
                      className={`text-left p-4 rounded-xl border transition-colors cursor-pointer ${
                        active
                          ? 'border-2 border-[#5C0B1D] bg-[#FFF1E6]'
                          : 'border-[#DFCEBE] bg-white hover:bg-[#FFF1E6]/60'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-headline text-base font-bold text-[#261914]">
                          {m.name}
                        </span>
                        {active && (
                          <span className="text-[11px] font-bold text-[#5C0B1D]">Selected</span>
                        )}
                      </div>
                      <div className="text-[11px] font-medium text-[#B88A2C] mt-0.5">
                        {m.subtitle}
                      </div>
                      <p className="text-xs text-[#4A3B34] mt-1.5 leading-relaxed">{m.summary}</p>
                      <div className="text-[11px] text-[#615048] mt-2 font-mono">
                        Flashpoint: {m.tacticalSiteName}
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Step 2: Select Family Profile */}
            <section className="rounded-2xl border border-[#DFCEBE] bg-[#FFF8F4] p-5 parchment-shadow space-y-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="font-headline text-xl font-bold text-[#261914]">
                    2. Choose Family Profile &amp; Clan
                  </h2>
                  <p className="text-xs text-[#615048]">
                    Select your starting leadership house, liquidity profile, operational squads, and
                    obligations.
                  </p>
                </div>
                <span className="font-mono text-xs text-[#5C0B1D] font-semibold">4 Profiles</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {FAMILY_PROFILE_ORDER.map((id) => {
                  const prof = FAMILY_PROFILES[id];
                  const clan = CLAN_SPECS[prof.clanId];
                  const active = familyProfileId === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => handleSelectProfile(id)}
                      className={`text-left p-4 rounded-xl border transition-colors cursor-pointer space-y-2.5 ${
                        active
                          ? 'border-2 border-[#5C0B1D] bg-[#FFF1E6]'
                          : 'border-[#DFCEBE] bg-white hover:bg-[#FFF1E6]/60'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2.5">
                        <div className="flex items-center gap-2.5">
                          <ClanCrest clan={prof.clanId} size={30} />
                          <div>
                            <div className="font-headline text-base font-bold text-[#261914]">
                              {prof.title}
                            </div>
                            <div className="text-[11px] text-[#615048]">
                              {clan.familyName} · {clan.headName}
                            </div>
                          </div>
                        </div>
                        <span className="font-mono text-xs font-bold text-[#2D6A4F] tabular-nums">
                          ${prof.startingCash.toLocaleString()}
                        </span>
                      </div>

                      <p className="text-xs text-[#4A3B34] leading-snug">{prof.tagline}</p>

                      <div className="flex flex-wrap gap-3 pt-1 text-[11px] font-mono text-[#615048] tabular-nums">
                        <span>{prof.startingTeams} Squads</span>
                        {prof.startingUpgradeOnHome > 0 && <span>Flagship Lv 1</span>}
                        {prof.startingWatchShields > 0 && <span>1 Shield</span>}
                        {prof.startingVoucher > 0 && <span>${prof.startingVoucher} Writ</span>}
                        <span>
                          {prof.startingObligation
                            ? `-$${prof.startingObligation.amountPerRound}/rd note`
                            : 'No opening debt'}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Rival Clan Choice */}
              <div className="pt-2 border-t border-[#DFCEBE] flex flex-wrap items-center justify-between gap-3">
                <div className="text-xs font-semibold text-[#261914] flex items-center gap-1.5">
                  <Users className="w-4 h-4 text-[#5C0B1D]" />
                  Primary Rival House:
                </div>
                <div className="flex flex-wrap gap-2">
                  {CLAN_ORDER.filter((c) => c !== selectedProfile.clanId).map((c) => {
                    const spec = CLAN_SPECS[c];
                    const active = rivalClan === c;
                    return (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setRivalClan(c)}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                          active
                            ? 'border-[#5C0B1D] bg-[#5C0B1D] text-white'
                            : 'border-[#DFCEBE] bg-white hover:bg-[#FFF1E6] text-[#261914]'
                        }`}
                      >
                        <ClanCrest clan={c} size={18} />
                        {spec.familyName}
                      </button>
                    );
                  })}
                </div>
              </div>
            </section>
          </div>

          {/* Right 4 Cols: Selected Dossier Preview */}
          <aside className="lg:col-span-4 rounded-2xl border border-[#DFCEBE] bg-[#FFF8F4] p-5 parchment-shadow flex flex-col justify-between space-y-4">
            <div className="space-y-4">
              <div className="flex items-center gap-3 pb-3 border-b border-[#DFCEBE]">
                <CharacterPortrait
                  portrait={playerClanSpec.portraitKey}
                  size={62}
                  alt={playerClanSpec.headName}
                />
                <div className="min-w-0">
                  <div className="text-[11px] font-semibold text-[#5C0B1D]">
                    {playerClanSpec.familyName} · {selectedProfile.title}
                  </div>
                  <h3 className="font-headline text-xl font-bold text-[#261914] truncate">
                    {playerClanSpec.headName}
                  </h3>
                  <div className="text-xs text-[#615048] italic">{playerClanSpec.motto}</div>
                </div>
              </div>

              {/* Matchup Summary */}
              <div className="p-3.5 rounded-xl bg-[#FFF1E6] border border-[#DFCEBE] space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-[#615048]">Territory</span>
                  <span className="font-bold text-[#261914]">{selectedMap.name}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[#615048]">Starting Treasury</span>
                  <span className="font-mono font-bold text-[#2D6A4F] tabular-nums">
                    ${selectedProfile.startingCash.toLocaleString()}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[#615048]">Operational Squads</span>
                  <span className="font-mono font-bold text-[#261914] tabular-nums">
                    {selectedProfile.startingTeams} Ready
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[#615048]">Rival House</span>
                  <span className="font-bold text-[#5C0B1D] inline-flex items-center gap-1">
                    <ClanCrest clan={rivalClan} size={15} />
                    {rivalClanSpec.familyName}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[#615048]">Opening Obligation</span>
                  <span className="font-mono text-[#9A6700] tabular-nums">
                    {selectedProfile.startingObligation
                      ? `$${selectedProfile.startingObligation.amountPerRound}/rd × ${selectedProfile.startingObligation.roundsRemaining} rds`
                      : 'None'}
                  </span>
                </div>
              </div>

              {/* Strengths & Trade-offs */}
              <div className="space-y-2 text-xs">
                <div className="font-bold text-[#2D6A4F] flex items-center gap-1.5">
                  <Shield className="w-3.5 h-3.5" />
                  Family Strengths
                </div>
                <ul className="space-y-1 text-[#261914]">
                  {selectedProfile.strengths.map((s) => (
                    <li key={s}>• {s}</li>
                  ))}
                </ul>

                <div className="font-bold text-[#9A6700] pt-1.5">Opening Vulnerabilities</div>
                <ul className="space-y-1 text-[#4A3B34]">
                  {selectedProfile.weaknesses.map((w) => (
                    <li key={w}>• {w}</li>
                  ))}
                </ul>
              </div>

              {/* Opening Briefing Note */}
              <div className="p-3.5 rounded-xl bg-[#F7E5D6]/75 border border-[#DFCEBE] text-xs space-y-1">
                <div className="font-bold text-[#261914]">Opening Situation</div>
                <p className="text-[#4A3B34] leading-relaxed">{selectedMap.openingSituationNote}</p>
              </div>
            </div>

            {/* Compatibility Status */}
            <div
              className={`p-3 rounded-xl border text-xs flex items-start gap-2 ${
                compatibility.ok
                  ? 'bg-[#D8F3DC]/65 border-[#2D6A4F]/35 text-[#0B2E1E]'
                  : 'bg-[#FFE8E6] border-[#BA1A1A]/40 text-[#410002]'
              }`}
            >
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{compatibility.note}</span>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
