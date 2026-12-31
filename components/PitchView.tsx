// components/PitchView.tsx
'use client';
import ApiImage from '@/components/ApiImage';

type Player = {
  id?: string | number;
  player_id?: string | number;
  player?: any;
  jersey_number?: number | string;
  shirt_number?: number | string;
  number?: number | string;
  short_name?: string;
  name?: string;
  player_name?: string;
  position?: string;
  pos?: string;
  is_substitute?: boolean;
  substitute?: boolean;
};

type SideLineup = {
  formation?: string;
  formation_name?: string;
  starters?: Player[];
  starting?: Player[];
  starting_lineups?: Player[];
  startingLineups?: Player[];
  startXI?: Player[];
  start_xi?: Player[];
  starters_list?: Player[];
  players?: Player[];
  lineup?: Player[];
  lineups?: Player[];
  eleven?: Player[];
  substitutes?: Player[];
  bench?: Player[];
};

type LineupsProp =
  | {
      lineups?: {
        home?: SideLineup;
        away?: SideLineup;
      };
      home?: SideLineup;
      away?: SideLineup;
      formation?: string;
    }
  | null
  | undefined;

function getSide(lineups: LineupsProp, side: 'home' | 'away'): SideLineup | undefined {
  if (!lineups) return undefined;
  if (lineups.lineups?.[side]) return lineups.lineups[side];
  return lineups[side];
}

function getFormationString(lineups: LineupsProp, sideData?: SideLineup): string {
  return sideData?.formation || sideData?.formation_name || lineups?.formation || '';
}

function getJersey(p: Player): string | number {
  return p.jersey_number ?? p.shirt_number ?? p.number ?? '-';
}

function getPlayerName(p: Player): string {
  return p.short_name || p.name || p.player_name || '';
}

function getPosition(p: Player): string {
  return (p.position || p.pos || '').toUpperCase();
}

function isGoalkeeper(p: Player): boolean {
  const pos = getPosition(p);
  return (
    pos === 'G' ||
    pos === 'GK' ||
    pos === 'KIPER' ||
    pos.includes('GOALKEEPER') ||
    pos === 'POR'
  );
}

function isDefender(p: Player): boolean {
  const pos = getPosition(p);
  return (
    pos === 'D' ||
    pos === 'DF' ||
    pos === 'CB' ||
    pos === 'LB' ||
    pos === 'RB' ||
    pos === 'LWB' ||
    pos === 'RWB' ||
    pos.includes('DEF') ||
    pos.includes('BACK')
  );
}

function isMidfielder(p: Player): boolean {
  const pos = getPosition(p);
  return (
    pos === 'M' ||
    pos === 'MF' ||
    pos === 'CM' ||
    pos === 'DM' ||
    pos === 'CDM' ||
    pos === 'AM' ||
    pos === 'CAM' ||
    pos === 'LM' ||
    pos === 'RM' ||
    pos.includes('MID')
  );
}

function isForward(p: Player): boolean {
  const pos = getPosition(p);
  return (
    pos === 'F' ||
    pos === 'FW' ||
    pos === 'ST' ||
    pos === 'CF' ||
    pos === 'LW' ||
    pos === 'RW' ||
    pos === 'SS' ||
    pos.includes('FORW') ||
    pos.includes('ATT') ||
    pos.includes('STRIKER') ||
    pos.includes('WINGER')
  );
}

function positionRank(p: Player): number {
  const pos = getPosition(p);
  if (isGoalkeeper(p)) return -1;
  if (isDefender(p)) return 0;
  if (isMidfielder(p)) {
    if (pos.includes('DM') || pos.includes('CDM') || pos === 'DM') return 0.5;
    if (pos.includes('AM') || pos.includes('CAM') || pos === 'AM') return 1.5;
    return 1;
  }
  if (isForward(p)) return 2;
  return 1;
}

function getStarters(side?: SideLineup): Player[] {
  if (!side) return [];

  const candidates: (Player[] | undefined)[] = [
    side.starters,
    side.starting,
    side.starting_lineups,
    side.startingLineups,
    side.startXI,
    side.start_xi,
    side.starters_list,
    side.eleven,
    side.lineup,
    side.lineups,
    side.players,
  ];

  const substitutes = side.substitutes || side.bench || [];
  const subIds = new Set(
    substitutes.map((s) => String(s.id ?? '')).filter((id) => id !== '')
  );

  for (const list of candidates) {
    if (!Array.isArray(list) || list.length === 0) continue;
    if (list.length === 11) return list;

    const nonSubs = list.filter((p) => {
      if (p.is_substitute === true || p.substitute === true) return false;
      if (p.id != null && subIds.has(String(p.id))) return false;
      return true;
    });

    if (nonSubs.length === 11) return nonSubs;
    if (nonSubs.length > 0) return nonSubs;
    return list;
  }

  return [];
}

function parseFormationRows(formation: string): number[] {
  if (!formation) return [];
  return formation
    .replace(/[^0-9-–—\s]/g, '')
    .split(/[-–—\s]+/)
    .map((n) => parseInt(n, 10))
    .filter((n) => Number.isFinite(n) && n > 0);
}

function buildRows(
  lineups: LineupsProp,
  sideName: 'home' | 'away'
): {
  rows: Player[][];
  gk?: Player;
  formationLabel: string;
} {
  const sideData = getSide(lineups, sideName);
  const starters = getStarters(sideData);
  if (starters.length === 0) {
    return { rows: [], formationLabel: getFormationString(lineups, sideData) };
  }

  let gk = starters.find(isGoalkeeper);
  let outfield = starters.filter((p) => p !== gk);

  if (!gk && starters.length === 11) {
    gk = starters[0];
    outfield = starters.slice(1);
  }

  const indexed = outfield.map((p, idx) => ({ p, idx }));
  indexed.sort((a, b) => {
    const diff = positionRank(a.p) - positionRank(b.p);
    if (diff !== 0) return diff;
    return a.idx - b.idx;
  });
  outfield = indexed.map((x) => x.p);

  const formationStr = getFormationString(lineups, sideData);
  const formationNums = parseFormationRows(formationStr);
  const totalFromFormation = formationNums.reduce((a, b) => a + b, 0);

  if (formationNums.length > 0 && totalFromFormation === outfield.length) {
    const rows: Player[][] = [];
    let cursor = 0;
    for (const count of formationNums) {
      rows.push(outfield.slice(cursor, cursor + count));
      cursor += count;
    }
    return {
      rows,
      gk,
      formationLabel: formationStr || formationNums.join('-'),
    };
  }

  const defs = outfield.filter(isDefender);
  const dms = outfield.filter(
    (p) =>
      isMidfielder(p) &&
      (getPosition(p).includes('DM') ||
        getPosition(p).includes('CDM') ||
        getPosition(p) === 'DM')
  );
  const ams = outfield.filter(
    (p) =>
      isMidfielder(p) &&
      (getPosition(p).includes('AM') ||
        getPosition(p).includes('CAM') ||
        getPosition(p) === 'AM')
  );
  const otherMids = outfield.filter(
    (p) => isMidfielder(p) && !dms.includes(p) && !ams.includes(p)
  );
  const fwds = outfield.filter(isForward);

  const fallbackRows: Player[][] = [];
  if (defs.length) fallbackRows.push(defs);
  if (dms.length) fallbackRows.push(dms);
  if (ams.length || otherMids.length) {
    fallbackRows.push([...otherMids, ...ams]);
  }
  if (fwds.length) fallbackRows.push(fwds);

  const rows = fallbackRows.filter((r) => r.length > 0);

  return {
    rows,
    gk,
    formationLabel: formationStr || rows.map((r) => r.length).join('-'),
  };
}

function getYPositions(count: number): number[] {
  if (count <= 1) return [50];

  const compact: Record<number, number[]> = {
    2: [38, 62],
    3: [29, 50, 71],
    4: [24, 41.33, 58.67, 76],
    5: [20, 35, 50, 65, 80],
  };

  if (compact[count]) return compact[count];

  const minY = 20;
  const maxY = 80;
  const step = (maxY - minY) / (count - 1);
  return Array.from({ length: count }, (_, i) => minY + i * step);
}

export default function PitchView({
  lineups,
  homeTeamName,
  awayTeamName,
}: {
  lineups?: LineupsProp;
  homeTeamName: string;
  awayTeamName: string;
}) {
  const home = buildRows(lineups, 'home');
  const away = buildRows(lineups, 'away');

  const renderPlayer = (
    p: Player,
    left: number,
    top: number,
    variant: 'home' | 'away',
    delay: number
  ) => {
    const isHome = variant === 'home';
    const jersey = getJersey(p);
    const name = getPlayerName(p);

    return (
      <div
        key={`${variant}-${p.id ?? jersey}-${left}-${top}`}
        className="absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center z-10"
        style={{ left: `${left}%`, top: `${top}%` }}
        title={name}
      >
        <div
          className={`relative w-9 h-9 md:w-11 md:h-11 rounded-full flex items-center justify-center text-xs md:text-sm font-black text-white border-2 ${
            isHome
              ? 'bg-[#2a0505]/95 border-red-500 pitch-anim-home'
              : 'bg-[#04102a]/95 border-blue-500 pitch-anim-away'
          }`}
          style={{ animationDelay: `${delay}s` }}
        >
          {jersey}
          <ApiImage
            kind="player"
            id={p.player_id ?? p.player?.id ?? p.id}
            alt={name}
            className="absolute inset-0 h-full w-full rounded-full bg-slate-200 object-cover object-top"
            badge={
              <span className={`absolute -bottom-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[9px] ${isHome ? 'bg-red-600' : 'bg-blue-600'}`}>
                {jersey}
              </span>
            }
          />
        </div>
        {name && (
          <span
            className="hidden md:block text-[9px] font-semibold text-white/90 mt-0.5 max-w-[76px] truncate text-center drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)] pitch-bob-text"
            style={{ animationDelay: `${delay}s` }}
          >
            {name}
          </span>
        )}
      </div>
    );
  };

  const renderSide = (
    sideData: { rows: Player[][]; gk?: Player },
    variant: 'home' | 'away'
  ) => {
    const isHome = variant === 'home';
    const { rows, gk } = sideData;
    const rowCount = rows.length;

    const xGk = isHome ? 8 : 92;
    const xStart = isHome ? 19 : 81;
    const xEnd = isHome ? 41 : 59;

    const getRowX = (rowIndex: number) => {
      if (rowCount <= 1) return (xStart + xEnd) / 2;
      return xStart + (rowIndex / (rowCount - 1)) * (xEnd - xStart);
    };

    // Delay bertingkat supaya gerakan/kedip tidak serempak
    const baseOffset = isHome ? 0 : 0.45;
    let counter = 0;

    return (
      <>
        {gk && renderPlayer(gk, xGk, 50, variant, baseOffset + counter++ * 0.14)}
        {rows.map((row, rowIndex) => {
          const x = getRowX(rowIndex);
          const yPositions = getYPositions(row.length);
          return row.map((p, i) =>
            renderPlayer(
              p,
              x,
              yPositions[i],
              variant,
              baseOffset + counter++ * 0.14
            )
          );
        })}
      </>
    );
  };

  return (
    <div className="relative w-full aspect-[16/10] md:aspect-[16/9] rounded-2xl overflow-hidden border border-emerald-800/80 bg-[#062917] shadow-2xl">
      {/* Animasi: bergerak (bob) + berkedip (glow & brightness) */}
      <style>{`
        @keyframes pitchBob {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-5px); }
        }

        @keyframes pitchBlinkHome {
          0%, 100% {
            opacity: 0.78;
            filter: brightness(0.95);
            box-shadow: 0 0 8px rgba(239, 68, 68, 0.55), 0 0 16px rgba(239, 68, 68, 0.25);
          }
          50% {
            opacity: 1;
            filter: brightness(1.4);
            box-shadow: 0 0 22px rgba(239, 68, 68, 1), 0 0 44px rgba(239, 68, 68, 0.8), 0 0 70px rgba(239, 68, 68, 0.45);
          }
        }

        @keyframes pitchBlinkAway {
          0%, 100% {
            opacity: 0.78;
            filter: brightness(0.95);
            box-shadow: 0 0 8px rgba(59, 130, 246, 0.55), 0 0 16px rgba(59, 130, 246, 0.25);
          }
          50% {
            opacity: 1;
            filter: brightness(1.4);
            box-shadow: 0 0 22px rgba(59, 130, 246, 1), 0 0 44px rgba(59, 130, 246, 0.8), 0 0 70px rgba(59, 130, 246, 0.45);
          }
        }

        @keyframes pitchTextBob {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-5px); }
        }

        .pitch-anim-home {
          animation:
            pitchBob 2.2s ease-in-out infinite,
            pitchBlinkHome 1.4s ease-in-out infinite;
        }

        .pitch-anim-away {
          animation:
            pitchBob 2.2s ease-in-out infinite,
            pitchBlinkAway 1.4s ease-in-out infinite;
        }

        .pitch-bob-text {
          animation: pitchTextBob 2.2s ease-in-out infinite;
        }
      `}</style>

      {/* Grid lapangan */}
      <div
        className="absolute inset-0 opacity-35 pointer-events-none"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(16,185,129,0.22) 1px, transparent 1px), linear-gradient(to bottom, rgba(16,185,129,0.22) 1px, transparent 1px)',
          backgroundSize: '5.55% 10%',
        }}
      />

      {/* Garis luar */}
      <div className="absolute inset-[3.5%] border-2 border-emerald-500/40 rounded-sm pointer-events-none" />

      {/* Garis tengah & lingkaran tengah */}
      <div className="absolute top-[3.5%] bottom-[3.5%] left-1/2 w-0.5 bg-emerald-500/40 -translate-x-1/2 pointer-events-none" />
      <div className="absolute top-1/2 left-1/2 w-[16%] aspect-square border-2 border-emerald-500/40 rounded-full -translate-x-1/2 -translate-y-1/2 pointer-events-none" />
      <div className="absolute top-1/2 left-1/2 w-2 h-2 bg-emerald-500/60 rounded-full -translate-x-1/2 -translate-y-1/2 pointer-events-none" />

      {/* Kotak penalti kiri */}
      <div className="absolute left-[3.5%] top-1/2 -translate-y-1/2 w-[16%] h-[54%] border-2 border-l-0 border-emerald-500/40 pointer-events-none" />
      <div className="absolute left-[3.5%] top-1/2 -translate-y-1/2 w-[7%] h-[24%] border-2 border-l-0 border-emerald-500/40 pointer-events-none" />

      {/* Kotak penalti kanan */}
      <div className="absolute right-[3.5%] top-1/2 -translate-y-1/2 w-[16%] h-[54%] border-2 border-r-0 border-emerald-500/40 pointer-events-none" />
      <div className="absolute right-[3.5%] top-1/2 -translate-y-1/2 w-[7%] h-[24%] border-2 border-r-0 border-emerald-500/40 pointer-events-none" />

      {/* Badge formasi Home */}
      <div className="absolute top-3 left-3 z-20 flex items-center gap-2 rounded-full bg-black/65 border border-red-500/30 px-3 py-1 text-[10px] md:text-xs font-black text-white backdrop-blur-sm">
        <span className="w-2 h-2 rounded-full bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.9)] animate-pulse" />
        <span className="uppercase tracking-wide">{homeTeamName}</span>
        <span className="text-gold-400">{home.formationLabel || '-'}</span>
      </div>

      {/* Badge formasi Away */}
      <div className="absolute top-3 right-3 z-20 flex items-center gap-2 rounded-full bg-black/65 border border-blue-500/30 px-3 py-1 text-[10px] md:text-xs font-black text-white backdrop-blur-sm">
        <span className="text-gold-400">{away.formationLabel || '-'}</span>
        <span className="uppercase tracking-wide">{awayTeamName}</span>
        <span className="w-2 h-2 rounded-full bg-blue-500 shadow-[0_0_8px_rgba(59,130,246,0.9)] animate-pulse" />
      </div>

      {/* Render pemain */}
      <div className="absolute inset-0">
        {renderSide(home, 'home')}
        {renderSide(away, 'away')}
      </div>
    </div>
  );
}