import type { ReactNode } from 'react';
import recipeSnapshot from '../../output/design-snapshots/2026-11-12-userflow-v2/09-manual-recipe-hub.png';
import tofuSnapshot from '../../output/design-snapshots/2026-11-12-userflow-v2/04-stage-3-cuisine-ingredients.png';
import chewySnapshot from '../../output/design-snapshots/2026-11-12-userflow-v2/03-stage-2-sensory-ratings.png';
import './artwork.css';

export type PhotoKind = 'pasta' | 'udon' | 'rice' | 'cucumber' | 'tofu' | 'chewy';

const photos: Record<PhotoKind, { source: string; viewBox: string; description: string }> = {
  pasta: { source: recipeSnapshot, viewBox: '67 548 421 219', description: 'Tomato and garlic pasta with fresh basil in a ceramic bowl' },
  udon: { source: recipeSnapshot, viewBox: '537 548 421 219', description: 'Thick udon noodles with mushrooms and spring onion in broth' },
  rice: { source: recipeSnapshot, viewBox: '67 1027 421 203', description: 'Golden rice with garlic, browned mushrooms, and herbs' },
  cucumber: { source: recipeSnapshot, viewBox: '537 1027 421 203', description: 'Crunchy sliced cucumber with sesame dressing' },
  tofu: { source: tofuSnapshot, viewBox: '149 568 504 278', description: 'Crisp golden tofu cubes with sesame seeds' },
  chewy: { source: chewySnapshot, viewBox: '117 585 530 303', description: 'Glossy chewy udon noodles lifted above a bowl' },
};

/** The viewport reuses food photography from the approved concepts without altering the source images. */
export function Photo({ kind, className = '' }: { kind: PhotoKind; className?: string }) {
  const photo = photos[kind];
  return (
    <svg
      className={`food-photo ${className}`}
      viewBox={photo.viewBox}
      preserveAspectRatio="xMidYMid slice"
      role="img"
      aria-label={photo.description}
      focusable="false"
    >
      <image href={photo.source} width="1024" height="1536" />
    </svg>
  );
}

export function Mascot({ className = '', pose = 'happy' }: { className?: string; pose?: 'happy' | 'thinking' | 'reading' }) {
  return (
    <svg className={`mascot ${className}`} viewBox="0 0 240 220" fill="none" aria-hidden="true" focusable="false">
      <g stroke="#17181B" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round">
        <ellipse cx="120" cy="199" rx="80" ry="12" fill="#36373A" stroke="none" />
        {pose === 'happy' && <>
          <path d="M55 145C37 148 31 126 20 126C7 125 8 145 19 152C27 158 34 173 55 169" fill="#FF7255" />
          <path d="M185 145C203 148 209 126 220 126C233 125 232 145 221 152C213 158 206 173 185 169" fill="#FF7255" />
        </>}
        <path d="M118 70C78 57 40 86 42 133C43 176 73 194 120 192C167 194 197 174 198 133C200 86 163 57 124 70" fill="#FF7255" />
        <path d="M119 71C117 59 93 57 90 46C85 32 106 32 115 47C109 22 120 12 128 23C135 32 124 47 127 52C143 31 157 35 153 46C151 55 133 57 127 71" fill="#A6DB55" />
        <path d="M83 113C84 125 101 128 106 114M139 114C141 126 157 126 161 114" strokeWidth="7" />
        <path d={pose === 'thinking' ? 'M113 143C119 146 125 144 128 140' : 'M111 140C115 151 128 154 135 141'} strokeWidth="6" />
        <path d="M72 133L68 137M80 138L77 141M163 135L159 139M171 140L167 144" strokeWidth="4" />
        {pose !== 'reading' && <>
          <path d="M85 178C74 179 64 192 66 202C79 206 92 205 102 203C104 191 97 180 85 178Z" fill="#FF7255" />
          <path d="M155 178C166 179 176 192 174 202C161 206 148 205 138 203C136 191 143 180 155 178Z" fill="#FF7255" />
        </>}
        {pose === 'thinking' && <>
          <path d="M174 170C166 181 145 178 141 166C138 159 144 153 153 157C159 147 170 151 173 157" fill="#FF7255" />
          <path d="M47 162L34 146M34 146L36 111M27 111L27 131Q35 143 44 131L45 111M36 112L36 132" stroke="#FFF7E6" strokeWidth="6" />
        </>}
        {pose === 'reading' && <>
          <path d="M55 143C80 139 102 148 120 158C139 148 164 139 187 143L181 204C158 202 137 208 120 215C99 206 79 201 59 202Z" fill="#FFE16B" />
          <path d="M51 136C79 134 101 143 120 156C141 144 164 137 190 137L184 194C160 193 139 201 120 209C100 198 79 192 55 192Z" fill="#FFF7E6" />
          <path d="M120 157V207M68 154L100 165M68 168L100 178M142 169L173 158M141 182L171 172" strokeWidth="4" />
          <path d="M52 161C34 159 30 180 42 188C49 194 58 185 58 176Z" fill="#FF7255" />
          <path d="M187 160C205 157 209 179 198 188C191 194 181 186 181 176Z" fill="#FF7255" />
        </>}
      </g>
      <g stroke="#FFE16B" strokeWidth="6" strokeLinecap="round">
        <path d="M173 29L178 16M188 39L199 29M197 53L211 49" />
      </g>
    </svg>
  );
}

export function HeroArt() {
  return (
    <div className="hero-art" aria-hidden="true">
      <div className="hero-mini-card hero-mini-card--left">
        <Photo kind="pasta" />
        <div className="hero-card-caption"><span /><span className="hero-card-heart">♥</span></div>
      </div>
      <div className="hero-mini-card hero-mini-card--right">
        <Photo kind="udon" />
        <div className="hero-card-caption"><span /><span className="hero-card-heart">♥</span></div>
      </div>
      <span className="hero-spark hero-spark--left">✦</span>
      <span className="hero-spark hero-spark--right">✦</span>
      <Mascot className="hero-mascot" />
    </div>
  );
}

export type IconName = 'arrow-right' | 'arrow-left' | 'check' | 'close' | 'clock' | 'people' | 'search' | 'shuffle' | 'chef' | 'book' | 'bowl' | 'spark' | 'target' | 'home' | 'settings' | 'calendar' | 'wallet';

const iconShapes: Record<IconName, ReactNode> = {
  calendar: <><rect x="3" y="5" width="18" height="16" rx="3" /><path d="M7 3v4m10-4v4M3 10h18m-14 4h2m3 0h2m-7 3h2" /></>,
  wallet: <><path d="M4 7V5l13-3v5M4 7h16v13H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2Z" /><path d="M20 11h-5v5h5m-3-2.5h.2" /></>,
  settings: <><path d="m10 3-.6 2.2-1.8 1L5.4 5.6l-2 3.5L5 10.7v2.6l-1.6 1.6 2 3.5 2.2-.6 1.8 1L10 21h4l.6-2.2 1.8-1 2.2.6 2-3.5-1.6-1.6v-2.6l1.6-1.6-2-3.5-2.2.6-1.8-1L14 3z" /><circle cx="12" cy="12" r="3" /></>,
  'arrow-right': <path d="M4 12H20M13 5L20 12L13 19" />,
  'arrow-left': <path d="M20 12H4M11 5L4 12L11 19" />,
  check: <path d="M4 12L9 17L20 6" />,
  close: <path d="M6 6L18 18M6 18L18 6" />,
  clock: <><circle cx="12" cy="12" r="9" /><path d="M12 6V12L16 14" /></>,
  people: <><circle cx="9" cy="7" r="3" /><path d="M3 21V18C3 11 15 11 15 18V21ZM16 4C20 4 21 10 17 10M19 14C22 15 22 18 22 21" /></>,
  search: <><circle cx="10.5" cy="10.5" r="6.5" /><path d="M16 16L21 21" /></>,
  shuffle: <><path d="M3 6H6C11 6 13 18 18 18H21M17 14L21 18L17 22M3 18H6C8 18 10 15 12 12M14 8C15 6 17 6 18 6H21M17 2L21 6L17 10" /></>,
  chef: <><path d="M6 15C-1 14 2 5 7 7C9 1 16 2 17 7C23 5 25 14 18 15V21H6ZM6 17H18M10 17V21M14 17V21" /></>,
  book: <><path d="M12 5C9 3 5 3 2 4V20C6 19 9 20 12 22C15 20 18 19 22 20V4C18 3 15 3 12 5ZM12 5V22M6 8L9 9M6 12L9 13M15 9L18 8M15 13L18 12" /></>,
  bowl: <><path d="M3 12H21C21 19 17 21 12 21C7 21 3 19 3 12ZM7 3C4 6 10 6 7 9M12 2C9 5 15 6 12 9M17 3C14 6 20 6 17 9" /></>,
  spark: <><path d="M12 3L14 10L21 12L14 14L12 21L10 14L3 12L10 10ZM20 2V6M18 4H22" /></>,
  target: <><circle cx="11" cy="13" r="9" /><circle cx="11" cy="13" r="5" /><path d="M11 13L20 4M17 2V7H22" /></>,
  home: <><path d="M3 10L12 3L21 10V21H15V14H9V21H3ZM1 11L12 2L23 11" /></>,
};

export function Icon({ name, size = 22, className = '' }: { name: IconName; size?: number; className?: string }) {
  return (
    <svg className={`icon ${className}`} viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      {iconShapes[name]}
    </svg>
  );
}
