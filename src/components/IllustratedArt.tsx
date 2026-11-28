import claraImg from '../assets/images/adviser_elena_1795828094639.jpg';
import marcusImg from '../assets/images/adviser_marcus_1795828095434.jpg';
import silasImg from '../assets/images/adviser_silas_1795828096080.jpg';
import { CLAN_SPECS } from '../game/scenarios';
import { ClanId, PortraitKey } from '../game/types';

export function ClanCrest({
  clan,
  size = 32,
  className = '',
}: {
  clan: ClanId;
  size?: number;
  className?: string;
}) {
  const spec = CLAN_SPECS[clan];
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      className={className}
      aria-label={`${spec.familyName} crest`}
    >
      <path
        d="M6 6 H34 V21 C34 30 20 37 20 37 C20 37 6 30 6 21 Z"
        fill={spec.primaryColor}
        stroke={spec.accentColor}
        strokeWidth="2.2"
      />
      <path
        d="M9 9 H31 V20 C31 27 20 33 20 33 C20 33 9 27 9 20 Z"
        fill="none"
        stroke={spec.accentColor}
        strokeOpacity="0.45"
        strokeWidth="1"
      />
      {spec.crestShape === 'anchor' && (
        <g stroke={spec.accentColor} strokeWidth="2" strokeLinecap="round" fill="none">
          <circle cx="20" cy="14" r="2.3" />
          <line x1="20" y1="16.5" x2="20" y2="27" />
          <line x1="15" y1="19" x2="25" y2="19" />
          <path d="M13 23 C14 27 26 27 27 23" />
        </g>
      )}
      {spec.crestShape === 'scales' && (
        <g stroke={spec.accentColor} strokeWidth="1.9" strokeLinecap="round" fill="none">
          <line x1="20" y1="12" x2="20" y2="27" />
          <line x1="13" y1="15" x2="27" y2="15" />
          <path d="M13 15 L10.5 21 H15.5 Z" />
          <path d="M27 15 L24.5 21 H29.5 Z" />
          <line x1="16" y1="27" x2="24" y2="27" />
        </g>
      )}
      {spec.crestShape === 'shield' && (
        <g fill={spec.accentColor}>
          <path d="M20 12 L26 16 L24 25 L20 28 L16 25 L14 16 Z" opacity="0.92" />
          <path d="M20 14 V26" stroke={spec.primaryColor} strokeWidth="1.5" />
        </g>
      )}
      {spec.crestShape === 'key' && (
        <g stroke={spec.accentColor} strokeWidth="2" strokeLinecap="round" fill="none">
          <circle cx="16.5" cy="17" r="3.5" />
          <line x1="20" y1="17" x2="28" y2="17" />
          <line x1="24" y1="17" x2="24" y2="21" />
          <line x1="27" y1="17" x2="27" y2="20" />
        </g>
      )}
    </svg>
  );
}

interface PortraitPalette {
  bgTop: string;
  bgBottom: string;
  coat: string;
  collar: string;
  skin: string;
  hair: string;
  accent: string;
  glasses?: boolean;
  hat?: 'cap' | 'fedora' | 'beret' | 'none';
  beard?: boolean;
  scarf?: boolean;
  female?: boolean;
}

const PORTRAIT_PALETTES: Record<Exclude<PortraitKey, 'clara' | 'marcus' | 'silas'>, PortraitPalette> = {
  head_bellini: {
    bgTop: '#243C5A',
    bgBottom: '#162538',
    coat: '#1F3A60',
    collar: '#F5EDE0',
    skin: '#DFB695',
    hair: '#352620',
    accent: '#C99A3B',
    beard: true,
    hat: 'none',
  },
  head_valenti: {
    bgTop: '#5C0B1D',
    bgBottom: '#340510',
    coat: '#4A0D1B',
    collar: '#F4ECE0',
    skin: '#E6BEA1',
    hair: '#2B1B18',
    accent: '#B88A2C',
    female: true,
    scarf: true,
    hat: 'none',
  },
  head_ferraro: {
    bgTop: '#234F36',
    bgBottom: '#142F20',
    coat: '#284534',
    collar: '#C8D1D8',
    skin: '#D6A987',
    hair: '#433834',
    accent: '#C8D1D8',
    beard: true,
    hat: 'none',
  },
  head_moretti: {
    bgTop: '#4B2D63',
    bgBottom: '#2B183B',
    coat: '#3B234E',
    collar: '#F5EDE0',
    skin: '#DEB593',
    hair: '#221C24',
    accent: '#B57644',
    glasses: true,
    hat: 'none',
  },
  hector: {
    bgTop: '#7D3B28',
    bgBottom: '#4A2116',
    coat: '#5E3828',
    collar: '#EFE0CF',
    skin: '#D1A07C',
    hair: '#5A4A42',
    accent: '#B85435',
    beard: true,
    scarf: true,
    hat: 'cap',
  },
  nora: {
    bgTop: '#2E4C66',
    bgBottom: '#1C3042',
    coat: '#345269',
    collar: '#F7E5D6',
    skin: '#E5BCA0',
    hair: '#6B3E26',
    accent: '#B88A2C',
    female: true,
    scarf: true,
    hat: 'none',
  },
  dante: {
    bgTop: '#4E1D23',
    bgBottom: '#2C0F13',
    coat: '#3B2527',
    collar: '#DFCEBE',
    skin: '#CD9B7A',
    hair: '#1E1918',
    accent: '#B88A2C',
    beard: true,
    hat: 'cap',
  },
  gideon: {
    bgTop: '#365843',
    bgBottom: '#1F3427',
    coat: '#465249',
    collar: '#EFE0CF',
    skin: '#DFB694',
    hair: '#78716B',
    accent: '#3F6A4E',
    glasses: true,
    beard: true,
    hat: 'none',
  },
  miriam: {
    bgTop: '#4D3D35',
    bgBottom: '#2C221D',
    coat: '#3E322C',
    collar: '#F5EDE0',
    skin: '#D9AE8C',
    hair: '#342621',
    accent: '#B88A2C',
    female: true,
    hat: 'cap',
  },
  clara_valen: {
    bgTop: '#5C0B1D',
    bgBottom: '#390612',
    coat: '#3A1922',
    collar: '#F4ECE0',
    skin: '#E7C2A6',
    hair: '#332522',
    accent: '#B88A2C',
    female: true,
    glasses: true,
    hat: 'none',
  },
  tomasz: {
    bgTop: '#2F485E',
    bgBottom: '#1B2B39',
    coat: '#3A4A58',
    collar: '#EAE0D2',
    skin: '#DCB290',
    hair: '#6B6059',
    accent: '#C99A3B',
    beard: true,
    hat: 'beret',
  },
};

export function CharacterPortrait({
  portrait,
  size = 64,
  alt,
  className = '',
}: {
  portrait: PortraitKey;
  size?: number;
  alt: string;
  className?: string;
}) {
  if (portrait === 'clara' || portrait === 'marcus' || portrait === 'silas') {
    const src =
      portrait === 'clara' ? claraImg : portrait === 'marcus' ? marcusImg : silasImg;
    return (
      <div
        style={{ width: size, height: size }}
        className={`relative overflow-hidden rounded-xl border border-[#DFCEBE] bg-[#261914] shrink-0 ${className}`}
      >
        <img
          src={src}
          alt={alt}
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover object-top"
        />
      </div>
    );
  }

  const p = PORTRAIT_PALETTES[portrait] ?? PORTRAIT_PALETTES.hector;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 96 96"
      role="img"
      aria-label={alt}
      className={`rounded-xl border border-[#DFCEBE] shrink-0 ${className}`}
    >
      <defs>
        <linearGradient id={`bg_${portrait}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={p.bgTop} />
          <stop offset="100%" stopColor={p.bgBottom} />
        </linearGradient>
      </defs>
      <rect width="96" height="96" fill={`url(#bg_${portrait})`} />
      {/* Subtle architectural arch */}
      <circle cx="48" cy="44" r="35" fill="#F5EDE0" fillOpacity="0.06" stroke={p.accent} strokeOpacity="0.25" strokeWidth="1" />
      {/* Shoulders & Coat */}
      <path d="M12 96 C15 70 28 64 48 64 C68 64 81 70 84 96 Z" fill={p.coat} stroke="#1B110D" strokeWidth="1.5" />
      {/* Collar / Lapels */}
      <path d="M36 65 L48 82 L60 65 L54 62 L48 70 L42 62 Z" fill={p.collar} />
      {p.scarf && <path d="M33 67 Q48 76 63 67 L58 75 Q48 82 38 75 Z" fill={p.accent} opacity="0.9" />}
      {/* Neck */}
      <rect x="42" y="53" width="12" height="14" rx="4" fill={p.skin} />
      {/* Hair back for female */}
      {p.female && (
        <path d="M29 38 C28 54 31 64 36 65 L60 65 C65 64 68 54 67 38 C66 22 30 22 29 38 Z" fill={p.hair} />
      )}
      {/* Face */}
      <path d="M33 34 C33 22 63 22 63 34 L62 49 C61 57 54 61 48 61 C42 61 35 57 34 49 Z" fill={p.skin} stroke="#261914" strokeWidth="1.2" />
      {/* Hair top */}
      <path d="M32 36 C32 20 64 19 64 36 C60 28 38 28 32 36 Z" fill={p.hair} />
      {/* Cap / Beret */}
      {p.hat === 'cap' && (
        <g>
          <path d="M30 29 C32 18 64 18 66 29 Z" fill={p.coat} stroke="#1B110D" strokeWidth="1.2" />
          <path d="M28 29 H67 L63 33 H32 Z" fill="#1B110D" opacity="0.85" />
        </g>
      )}
      {p.hat === 'beret' && (
        <path d="M29 27 C34 15 65 17 67 28 C58 31 35 30 29 27 Z" fill={p.coat} stroke="#1B110D" strokeWidth="1.2" />
      )}
      {/* Eyes & Brows */}
      <g fill="#261914">
        <rect x="38" y="38" width="6" height="1.6" rx="0.8" />
        <rect x="52" y="38" width="6" height="1.6" rx="0.8" />
        <circle cx="41" cy="42" r="1.8" />
        <circle cx="55" cy="42" r="1.8" />
      </g>
      {/* Glasses */}
      {p.glasses && (
        <g stroke={p.accent} strokeWidth="1.4" fill="none">
          <circle cx="41" cy="42" r="4.8" />
          <circle cx="55" cy="42" r="4.8" />
          <line x1="45.8" y1="42" x2="50.2" y2="42" />
        </g>
      )}
      {/* Nose & Expression */}
      <path d="M48 42 V48 L46 49" fill="none" stroke="#8C5D43" strokeWidth="1.3" strokeLinecap="round" />
      {p.beard ? (
        <path d="M35 49 C36 58 43 62 48 62 C53 62 60 58 61 49 C57 52 52 53 48 53 C44 53 39 52 35 49 Z" fill={p.hair} opacity="0.92" />
      ) : null}
      <path d="M43 53 Q48 55 53 53" fill="none" stroke="#6E3B2B" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

export function HeadquartersStudyBackdrop() {
  return (
    <svg
      viewBox="0 0 960 210"
      className="w-full h-full object-cover"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="hqWall" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#3B231B" />
          <stop offset="100%" stopColor="#261712" />
        </linearGradient>
        <linearGradient id="hqWindow" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#C8D6DF" />
          <stop offset="100%" stopColor="#E9D7BC" />
        </linearGradient>
        <linearGradient id="hqDesk" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#4F281A" />
          <stop offset="50%" stopColor="#633322" />
          <stop offset="100%" stopColor="#462216" />
        </linearGradient>
      </defs>
      <rect width="960" height="210" fill="url(#hqWall)" />
      {/* Wainscoting */}
      <rect x="0" y="138" width="960" height="72" fill="#2D1A14" />
      <line x1="0" y1="138" x2="960" y2="138" stroke="#B88A2C" strokeOpacity="0.35" strokeWidth="2" />
      {/* Left Bookshelf */}
      <rect x="34" y="18" width="168" height="120" fill="#23140F" stroke="#5A392B" strokeWidth="2" />
      <line x1="34" y1="58" x2="202" y2="58" stroke="#5A392B" strokeWidth="2" />
      <line x1="34" y1="98" x2="202" y2="98" stroke="#5A392B" strokeWidth="2" />
      {[42, 54, 66, 80, 92, 108, 122, 134, 152, 166, 180].map((x, idx) => (
        <rect
          key={x}
          x={x}
          y={26 + (idx % 3) * 3}
          width="9"
          height={30 - (idx % 3) * 3}
          fill={idx % 3 === 0 ? '#5C0B1D' : idx % 3 === 1 ? '#3A5A78' : '#835418'}
          opacity="0.88"
        />
      ))}
      {[44, 58, 74, 88, 104, 120, 136, 150, 170].map((x, idx) => (
        <rect
          key={`b2_${x}`}
          x={x}
          y={66}
          width="11"
          height="30"
          fill={idx % 2 === 0 ? '#3F6A4E' : '#6A3A28'}
          opacity="0.86"
        />
      ))}
      {/* Arched Harbor Window */}
      <path d="M360 132 V54 C360 20 450 20 450 54 V132 Z" fill="url(#hqWindow)" stroke="#B88A2C" strokeWidth="2.5" />
      <path d="M510 132 V54 C510 20 600 20 600 54 V132 Z" fill="url(#hqWindow)" stroke="#B88A2C" strokeWidth="2.5" />
      {/* Distant skyline silhouettes through window */}
      <path d="M362 130 V96 L382 86 L402 98 L420 76 L448 92 V130 Z" fill="#465866" opacity="0.55" />
      <path d="M512 130 V94 L536 82 L558 96 L580 78 L598 95 V130 Z" fill="#465866" opacity="0.55" />
      <line x1="405" y1="26" x2="405" y2="132" stroke="#4D3327" strokeWidth="2" />
      <line x1="555" y1="26" x2="555" y2="132" stroke="#4D3327" strokeWidth="2" />
      <line x1="360" y1="84" x2="450" y2="84" stroke="#4D3327" strokeWidth="2" />
      <line x1="510" y1="84" x2="600" y2="84" stroke="#4D3327" strokeWidth="2" />
      {/* Right City Map Frame */}
      <rect x="744" y="26" width="176" height="96" rx="4" fill="#EAE0D2" stroke="#B88A2C" strokeWidth="2.5" />
      <path d="M758 84 Q812 52 855 68 T908 46" fill="none" stroke="#3A5A78" strokeWidth="3" opacity="0.65" />
      <path d="M768 46 L822 72 L878 58" fill="none" stroke="#B85435" strokeWidth="1.8" strokeDasharray="4 3" />
      <circle cx="822" cy="72" r="4" fill="#5C0B1D" />
      <circle cx="878" cy="58" r="4" fill="#3F6A4E" />
      {/* Study Desk Foreground */}
      <rect x="0" y="156" width="960" height="54" fill="url(#hqDesk)" />
      <line x1="0" y1="156" x2="960" y2="156" stroke="#B88A2C" strokeWidth="2" strokeOpacity="0.6" />
      {/* Brass Banker Lamp & Ledger Papers */}
      <ellipse cx="480" cy="182" rx="180" ry="20" fill="#B88A2C" fillOpacity="0.14" />
      <rect x="408" y="164" width="110" height="30" rx="2" fill="#FFF8F4" stroke="#DFCEBE" transform="rotate(-2 460 179)" />
      <rect x="536" y="166" width="84" height="24" rx="2" fill="#F9EED4" stroke="#B88A2C" transform="rotate(3 578 178)" />
    </svg>
  );
}
