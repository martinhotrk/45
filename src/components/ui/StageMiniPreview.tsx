import React, { useMemo } from 'react';
import type { BiomeType, StageDef } from '../../types/game';

interface StageMiniPreviewProps {
  stage: StageDef;
  className?: string;
}

const BIOME_PALETTE: Record<
  BiomeType,
  { build: string; blocked: string; water: string; path: string }
> = {
  grassland: {
    build: '#4d9b4b',
    blocked: '#255c32',
    water: '#38bdf8',
    path: '#d6b47c',
  },
  snow: {
    build: '#cbd5e1',
    blocked: '#64748b',
    water: '#60a5fa',
    path: '#e2d4b7',
  },
  forest: {
    build: '#3f7d47',
    blocked: '#1f4729',
    water: '#38bdf8',
    path: '#c49e6c',
  },
  arid: {
    build: '#c29258',
    blocked: '#7c5334',
    water: '#38bdf8',
    path: '#e6c999',
  },
  graveyard: {
    build: '#475569',
    blocked: '#1e293b',
    water: '#6366f1',
    path: '#94a3b8',
  },
  coast: {
    build: '#d9b36c',
    blocked: '#4d7c49',
    water: '#0ea5e9',
    path: '#f3dfb6',
  },
  town: {
    build: '#66a35c',
    blocked: '#7c5c43',
    water: '#38bdf8',
    path: '#cbd5e1',
  },
  castle: {
    build: '#64748b',
    blocked: '#334155',
    water: '#38bdf8',
    path: '#cbd5e1',
  },
};

export const StageMiniPreview: React.FC<StageMiniPreviewProps> = ({
  stage,
  className = 'w-14 h-14',
}) => {
  const { gridLayout, biome, waypoints } = stage;
  const colors = BIOME_PALETTE[biome] ?? BIOME_PALETTE.grassland;

  const pathPoints = useMemo(() => {
    const halfCols = (gridLayout.cols - 1) / 2;
    const halfRows = (gridLayout.rows - 1) / 2;
    return waypoints
      .map(([wx, , wz]) => {
        const col = wx / gridLayout.tileSize + halfCols;
        const row = wz / gridLayout.tileSize + halfRows;
        return `${((col + 0.5) * 10).toFixed(1)},${((row + 0.5) * 10).toFixed(1)}`;
      })
      .join(' ');
  }, [gridLayout, waypoints]);

  return (
    <svg
      viewBox={`0 0 ${gridLayout.cols * 10} ${gridLayout.rows * 10}`}
      className={`rounded-lg border border-[#30204E]/45 bg-[#201336] shrink-0 ${className}`}
      aria-hidden="true"
    >
      {gridLayout.cells.map((cell) => {
        let fill = colors.build;
        if (cell.kind === 'blocked') fill = colors.blocked;
        else if (cell.kind === 'water') fill = colors.water;
        else if (
          cell.kind === 'path' ||
          cell.kind === 'start' ||
          cell.kind === 'end'
        ) {
          fill = colors.path;
        }
        return (
          <rect
            key={`${cell.col}-${cell.row}`}
            x={cell.col * 10 + 0.4}
            y={cell.row * 10 + 0.4}
            width={9.2}
            height={9.2}
            rx={1.2}
            fill={fill}
          />
        );
      })}
      {pathPoints && (
        <>
          <polyline
            points={pathPoints}
            fill="none"
            stroke="#30204E"
            strokeWidth="3.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            opacity={0.55}
          />
          <polyline
            points={pathPoints}
            fill="none"
            stroke="#F3E9D2"
            strokeWidth="1.9"
            strokeLinecap="round"
            strokeLinejoin="round"
            opacity={0.95}
          />
        </>
      )}
      <circle
        cx={(gridLayout.startCell.col + 0.5) * 10}
        cy={(gridLayout.startCell.row + 0.5) * 10}
        r={3.5}
        fill="#5B3A92"
        stroke="#F3E9D2"
        strokeWidth="1.1"
      />
      <rect
        x={(gridLayout.endCell.col + 0.5) * 10 - 3.3}
        y={(gridLayout.endCell.row + 0.5) * 10 - 3.3}
        width={6.6}
        height={6.6}
        rx={1.5}
        fill="#E8A317"
        stroke="#30204E"
        strokeWidth="1.1"
      />
    </svg>
  );
};
