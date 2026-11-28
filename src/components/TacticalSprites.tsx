import { X } from 'lucide-react';
import { CLAN_SPECS, CLAN_ORDER } from '../game/scenarios';
import { ROLE_RULES } from '../game/tactical';
import { ClanId, TacticalRole } from '../game/types';

export const ROLE_ORDER: TacticalRole[] = ['scout', 'guard', 'enforcer', 'specialist'];

interface ClanPalette {
  coat: string;
  trim: string;
  dark: string;
  highlight: string;
}

function getPalette(clan: ClanId | 'civilian'): ClanPalette {
  if (clan === 'civilian') {
    return { coat: '#8A7356', trim: '#F5EDE0', dark: '#4A3A28', highlight: '#C7B299' };
  }
  const spec = CLAN_SPECS[clan];
  return {
    coat: spec.primaryColor,
    trim: spec.accentColor,
    dark: '#1C1412',
    highlight: '#F5EDE0',
  };
}

/**
 * Crisp 16x18 pixel-art tactical token matching the 4 Roles x 4 Clans design sheet.
 */
export function PixelClanSprite({
  role,
  clan,
  size = 44,
}: {
  role: TacticalRole;
  clan: ClanId | 'civilian';
  size?: number;
}) {
  const p = getPalette(clan);
  const skin = '#E0B591';

  return (
    <svg
      width={size}
      height={Math.round(size * 1.125)}
      viewBox="0 0 16 18"
      shapeRendering="crispEdges"
      className="block select-none"
      aria-label={`${clan} ${role} sprite`}
    >
      {/* Shadow */}
      <rect x="3" y="16" width="10" height="2" fill="#1C1412" fillOpacity="0.28" />

      {/* Headgear / Hair per role */}
      {role === 'scout' && (
        <>
          <rect x="5" y="1" width="6" height="2" fill={p.coat} />
          <rect x="4" y="2" width="8" height="1" fill={p.trim} />
        </>
      )}
      {role === 'guard' && (
        <>
          <rect x="5" y="1" width="6" height="2" fill={p.dark} />
          <rect x="4" y="2" width="8" height="1" fill={p.coat} />
          <rect x="6" y="1" width="4" height="1" fill={p.trim} />
        </>
      )}
      {role === 'enforcer' && (
        <>
          <rect x="4" y="1" width="8" height="2" fill={p.coat} />
          <rect x="3" y="3" width="10" height="1" fill={p.dark} />
        </>
      )}
      {role === 'specialist' && (
        <>
          <rect x="5" y="1" width="6" height="2" fill={p.trim} />
          <rect x="5" y="2" width="2" height="1" fill={p.dark} />
          <rect x="9" y="2" width="2" height="1" fill={p.dark} />
        </>
      )}

      {/* Face */}
      <rect x="5" y="3" width="6" height="4" fill={skin} />
      <rect x="6" y="4" width="1" height="1" fill={p.dark} />
      <rect x="9" y="4" width="1" height="1" fill={p.dark} />
      {clan === 'civilian' && <rect x="5" y="1" width="6" height="2" fill="#5A4636" />}

      {/* Torso / Coat */}
      <rect x="4" y="7" width="8" height="6" fill={p.coat} />
      {/* Role-specific uniform detail */}
      {role === 'scout' && (
        <>
          {/* Diagonal sash / spyglass strap */}
          <rect x="5" y="7" width="2" height="2" fill={p.trim} />
          <rect x="7" y="9" width="2" height="2" fill={p.trim} />
          <rect x="12" y="6" width="2" height="4" fill="#6E4E34" />
        </>
      )}
      {role === 'guard' && (
        <>
          {/* Shield & armor trim */}
          <rect x="6" y="8" width="4" height="1" fill={p.trim} />
          <rect x="2" y="7" width="3" height="6" fill={p.trim} />
          <rect x="3" y="8" width="1" height="4" fill={p.coat} />
          <rect x="12" y="5" width="1" height="8" fill="#8D99AE" />
        </>
      )}
      {role === 'enforcer' && (
        <>
          {/* Broad shoulders & heavy baton */}
          <rect x="3" y="7" width="10" height="3" fill={p.coat} />
          <rect x="6" y="7" width="4" height="1" fill={p.trim} />
          <rect x="12" y="7" width="2" height="5" fill="#4A3728" />
          <rect x="12" y="6" width="2" height="1" fill={p.trim} />
        </>
      )}
      {role === 'specialist' && (
        <>
          {/* Tool satchel & cutters */}
          <rect x="5" y="8" width="6" height="1" fill={p.trim} />
          <rect x="10" y="9" width="3" height="3" fill="#6E4E34" />
          <rect x="2" y="8" width="2" height="3" fill="#9AA5B1" />
        </>
      )}

      {/* Belt & Boots */}
      <rect x="4" y="12" width="8" height="1" fill={p.dark} />
      <rect x="5" y="13" width="2" height="3" fill={p.dark} />
      <rect x="9" y="13" width="2" height="3" fill={p.dark} />
    </svg>
  );
}

export function UnknownContactToken({ size = 40 }: { size?: number }) {
  return (
    <div
      style={{ width: size, height: size }}
      className="rounded-xl border-2 border-dashed border-[#9A6700] bg-[#F9EED4] text-[#9A6700] flex items-center justify-center font-headline text-xl font-bold shadow-sm select-none"
      title="Unverified contact — send a Scout to inspect"
    >
      ?
    </div>
  );
}

export function UnitClanReferenceModal({
  open,
  playerClan,
  rivalClan,
  onClose,
}: {
  open: boolean;
  playerClan: ClanId;
  rivalClan: ClanId;
  onClose: () => void;
}) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#261914]/65 backdrop-blur-xs p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Unit Roles & Clan Sheet"
    >
      <div className="w-full max-w-4xl rounded-2xl border border-[#DFCEBE] bg-[#FFF8F4] parchment-shadow-lg overflow-hidden my-auto">
        <div className="px-6 py-4 bg-[#261914] text-[#FFF8F4] flex items-center justify-between">
          <div>
            <div className="text-[11px] uppercase tracking-wider text-[#F9EED4]">
              Tactical Reference Sheet
            </div>
            <h2 className="font-headline text-2xl font-bold">
              Unit Roles, Limitations &amp; Clan Colors
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg hover:bg-white/10 cursor-pointer"
            aria-label="Close reference sheet"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 sm:p-6 space-y-5 max-h-[80vh] overflow-y-auto text-xs">
          {/* 4x4 Sprite Matrix */}
          <div className="overflow-x-auto">
            <table className="w-full border-collapse">
              <thead>
                <tr className="border-b border-[#DFCEBE] text-left text-[#615048]">
                  <th className="py-2 pr-3 font-bold">Role &amp; Limitations</th>
                  {CLAN_ORDER.map((c) => {
                    const spec = CLAN_SPECS[c];
                    const tag =
                      c === playerClan ? ' (You)' : c === rivalClan ? ' (Rival)' : '';
                    return (
                      <th key={c} className="py-2 px-2 text-center font-bold">
                        <span style={{ color: spec.primaryColor }}>
                          {spec.familyName.replace('House ', '')}
                          {tag}
                        </span>
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DFCEBE]">
                {ROLE_ORDER.map((role) => {
                  const rule = ROLE_RULES[role];
                  return (
                    <tr key={role}>
                      <td className="py-3 pr-3 align-top max-w-xs">
                        <div className="font-bold text-sm text-[#261914]">{rule.label}</div>
                        <div className="text-[#2D6A4F] mt-0.5">{rule.strengths}</div>
                        <div className="text-[#9A6700] mt-0.5">
                          Limitation: {rule.limitation}
                        </div>
                      </td>
                      {CLAN_ORDER.map((clan) => (
                        <td key={clan} className="py-3 px-2 text-center align-middle">
                          <div className="inline-flex flex-col items-center p-2 rounded-xl bg-[#FFF1E6] border border-[#DFCEBE]">
                            <PixelClanSprite role={role} clan={clan} size={38} />
                          </div>
                        </td>
                      ))}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Civilians, Unknowns & Condition Indicators */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-[#DFCEBE]">
            <div className="p-3 rounded-xl bg-[#FFF1E6] border border-[#DFCEBE] flex items-center gap-3">
              <PixelClanSprite role="specialist" clan="civilian" size={34} />
              <div>
                <div className="font-bold text-[#261914]">Civilians (Riggers ×6)</div>
                <div className="text-[#615048]">Escort out of North Office to Pier EX via Specialist.</div>
              </div>
            </div>
            <div className="p-3 rounded-xl bg-[#FFF1E6] border border-[#DFCEBE] flex items-center gap-3">
              <UnknownContactToken size={38} />
              <div>
                <div className="font-bold text-[#261914]">Unverified Contact (?)</div>
                <div className="text-[#615048]">Hidden strength/role until a Scout or adjacent squad observes.</div>
              </div>
            </div>
            <div className="p-3 rounded-xl bg-[#FFF1E6] border border-[#DFCEBE]">
              <div className="font-bold text-[#261914]">Condition Badges</div>
              <div className="text-[#615048] mt-1 space-y-0.5">
                <div>• Ready / Acted: Neutral gold ring when selected</div>
                <div>• Bruised: -1 Cohesion; rests 1 round post-operation</div>
                <div>• Pinned: Forced out of doorway lane</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
