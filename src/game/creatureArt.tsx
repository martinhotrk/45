import React, { useMemo, useState } from 'react';
import { useCreatureThumbnail } from '../three/creatureThumbnailRenderer';

export type CreatureArtType = 'icone' | 'arte';

export const CREATURE_TYPE_COLORS: Record<string, string> = {
  FOGO: '#EE7B30',
  ÁGUA: '#3AA5BE',
  AGUA: '#3AA5BE',
  PLANTA: '#72A24A',
  ELÉTRICO: '#F5C518',
  ELETRICO: '#F5C518',
  VOADOR: '#8FA6EE',
  MÍSTICO: '#CF7FBF',
  MISTICO: '#CF7FBF',
  COMBATE: '#C03A2B',
  AÇO: '#AEB2C6',
  ACO: '#AEB2C6',
  FERA: '#72A24A',
  LUNAR: '#93C5FD',
  ELÁSTICO: '#2DD4BF',
  ELASTICO: '#2DD4BF',
  'TINTA & SELOS': '#B9A5E8',
  FLECHA: '#2F6B43',
};

export function getCreatureTypeColor(typeLabel?: string): string {
  if (!typeLabel) return '#72A24A';
  const clean = typeLabel.trim().toUpperCase();
  return CREATURE_TYPE_COLORS[clean] ?? '#72A24A';
}

interface SvgRecipe {
  bg1: string;
  bg2: string;
  body: string;
  accent: string;
  eye: string;
  silhouette: string;
}

const CREATURE_SVG_RECIPES: Record<string, SvgRecipe> = {
  cipoalho: {
    bg1: '#dcfce7',
    bg2: '#86efac',
    body: '#22c55e',
    accent: '#15803d',
    eye: '#fef08a',
    silhouette:
      '<path d="M22 66 C18 44 30 30 50 30 C70 30 82 44 78 66 C74 78 62 82 50 82 C38 82 26 78 22 66 Z" fill="#22c55e" stroke="#18181b" stroke-width="4"/><path d="M50 30 C44 16 32 14 28 24 C38 26 44 30 50 30 Z" fill="#15803d" stroke="#18181b" stroke-width="3"/><path d="M50 30 C56 14 68 14 72 24 C62 26 56 30 50 30 Z" fill="#4ade80" stroke="#18181b" stroke-width="3"/><circle cx="39" cy="54" r="5" fill="#fef08a" stroke="#18181b" stroke-width="2.5"/><circle cx="61" cy="54" r="5" fill="#fef08a" stroke="#18181b" stroke-width="2.5"/><path d="M36 68 Q50 75 64 68" fill="none" stroke="#18181b" stroke-width="3" stroke-linecap="round"/>',
  },
  lamparim: {
    bg1: '#ffedd5',
    bg2: '#fdba74',
    body: '#f97316',
    accent: '#c2410c',
    eye: '#fef9c3',
    silhouette:
      '<path d="M36 22 L64 22 L70 34 L30 34 Z" fill="#7c2d12" stroke="#18181b" stroke-width="3.5"/><rect x="28" y="34" width="44" height="40" rx="14" fill="#f97316" stroke="#18181b" stroke-width="4"/><path d="M50 40 C58 48 58 62 50 68 C42 62 42 48 50 40 Z" fill="#fde047" stroke="#c2410c" stroke-width="2.5"/><circle cx="38" cy="52" r="4" fill="#18181b"/><circle cx="62" cy="52" r="4" fill="#18181b"/><path d="M32 74 L68 74 L60 84 L40 84 Z" fill="#9a3412" stroke="#18181b" stroke-width="3.5"/>',
  },
  conchelo: {
    bg1: '#e0f2fe',
    bg2: '#7dd3fc',
    body: '#38bdf8',
    accent: '#0369a1',
    eye: '#ffffff',
    silhouette:
      '<path d="M22 64 C22 36 38 22 54 22 C74 22 82 38 78 60 C75 74 62 78 46 78 C30 78 22 72 22 64 Z" fill="#38bdf8" stroke="#18181b" stroke-width="4"/><path d="M48 32 C62 32 68 46 60 56 C52 62 42 56 42 46" fill="none" stroke="#0369a1" stroke-width="4" stroke-linecap="round"/><circle cx="50" cy="78" r="7" fill="#facc15" stroke="#18181b" stroke-width="3"/><circle cx="34" cy="54" r="4.5" fill="#ffffff" stroke="#18181b" stroke-width="2.5"/><circle cx="34" cy="54" r="2" fill="#18181b"/>',
  },
  zunzal: {
    bg1: '#fef9c3',
    bg2: '#fde047',
    body: '#facc15',
    accent: '#ca8a04',
    eye: '#0f172a',
    silhouette:
      '<polygon points="50,18 84,48 50,82 16,48" fill="#facc15" stroke="#18181b" stroke-width="4"/><polygon points="50,26 66,48 50,68 34,48" fill="#fef08a" stroke="#ca8a04" stroke-width="2.5"/><circle cx="42" cy="46" r="4" fill="#0f172a"/><circle cx="58" cy="46" r="4" fill="#0f172a"/><path d="M40 76 L32 88 M60 76 L68 88" stroke="#18181b" stroke-width="3.5" stroke-linecap="round"/>',
  },
  bumbatu: {
    bg1: '#dcfce7',
    bg2: '#bbf7d0',
    body: '#4ade80',
    accent: '#166534',
    eye: '#fef08a',
    silhouette:
      '<rect x="24" y="34" width="52" height="42" rx="12" fill="#166534" stroke="#18181b" stroke-width="4"/><ellipse cx="50" cy="36" rx="26" ry="10" fill="#fef3c7" stroke="#18181b" stroke-width="3.5"/><line x1="16" y1="24" x2="36" y2="42" stroke="#92400e" stroke-width="4" stroke-linecap="round"/><line x1="84" y1="24" x2="64" y2="42" stroke="#92400e" stroke-width="4" stroke-linecap="round"/><circle cx="15" cy="23" r="5" fill="#4ade80" stroke="#18181b" stroke-width="2.5"/><circle cx="85" cy="23" r="5" fill="#4ade80" stroke="#18181b" stroke-width="2.5"/><circle cx="41" cy="56" r="4" fill="#fef08a" stroke="#18181b" stroke-width="2"/><circle cx="59" cy="56" r="4" fill="#fef08a" stroke="#18181b" stroke-width="2"/>',
  },
  quartzico: {
    bg1: '#f1f5f9',
    bg2: '#cbd5e1',
    body: '#94a3b8',
    accent: '#334155',
    eye: '#38bdf8',
    silhouette:
      '<polygon points="50,14 74,40 66,82 34,82 26,40" fill="#94a3b8" stroke="#18181b" stroke-width="4"/><polygon points="50,14 62,40 50,82 38,40" fill="#e2e8f0" stroke="#334155" stroke-width="2.5"/><circle cx="50" cy="46" r="8" fill="#38bdf8" stroke="#18181b" stroke-width="3"/><rect x="14" y="38" width="10" height="24" rx="4" fill="#475569" stroke="#18181b" stroke-width="3"/><rect x="76" y="38" width="10" height="24" rx="4" fill="#475569" stroke="#18181b" stroke-width="3"/>',
  },
  birutim: {
    bg1: '#d1fae5',
    bg2: '#6ee7b7',
    body: '#34d399',
    accent: '#065f46',
    eye: '#ffffff',
    silhouette:
      '<path d="M50 18 C64 26 68 56 62 82 L38 82 C32 56 36 26 50 18 Z" fill="#34d399" stroke="#18181b" stroke-width="4"/><path d="M24 38 C16 52 22 68 38 70" fill="none" stroke="#facc15" stroke-width="4.5" stroke-linecap="round"/><line x1="25" y1="42" x2="36" y2="54" stroke="#fef08a" stroke-width="2"/><line x1="22" y1="54" x2="36" y2="62" stroke="#fef08a" stroke-width="2"/><circle cx="46" cy="38" r="3.5" fill="#18181b"/><circle cx="56" cy="38" r="3.5" fill="#18181b"/>',
  },
  nevoar: {
    bg1: '#dbeafe',
    bg2: '#93c5fd',
    body: '#60a5fa',
    accent: '#1d4ed8',
    eye: '#e0f2fe',
    silhouette:
      '<ellipse cx="50" cy="72" rx="32" ry="12" fill="#93c5fd" stroke="#18181b" stroke-width="3.5"/><path d="M28 66 C26 40 36 24 50 24 C64 24 74 40 72 66 Z" fill="#60a5fa" stroke="#18181b" stroke-width="4"/><circle cx="50" cy="22" r="9" fill="#bfdbfe" stroke="#18181b" stroke-width="3"/><circle cx="42" cy="48" r="4" fill="#e0f2fe" stroke="#18181b" stroke-width="2.5"/><circle cx="58" cy="48" r="4" fill="#e0f2fe" stroke="#18181b" stroke-width="2.5"/>',
  },
  lunalito: {
    bg1: '#e0e7ff',
    bg2: '#818cf8',
    body: '#94a3b8',
    accent: '#4338ca',
    eye: '#93c5fd',
    silhouette:
      '<path d="M18 68 C16 42 28 24 50 22 C72 24 84 42 82 68 L74 82 L58 82 L56 72 L44 72 L42 82 L26 82 Z" fill="#94a3b8" stroke="#18181b" stroke-width="4"/><path d="M30 34 C44 26 56 26 70 34 L66 56 L34 56 Z" fill="#64748b" stroke="#18181b" stroke-width="3"/><circle cx="50" cy="64" r="7" fill="#93c5fd" stroke="#312e81" stroke-width="2.5"/><circle cx="41" cy="44" r="4.5" fill="#93c5fd" stroke="#18181b" stroke-width="2.5"/><circle cx="59" cy="44" r="4.5" fill="#93c5fd" stroke="#18181b" stroke-width="2.5"/><polygon points="16,34 22,22 27,32" fill="#a5b4fc" stroke="#18181b" stroke-width="2.5"/><polygon points="84,32 78,20 73,30" fill="#a5b4fc" stroke="#18181b" stroke-width="2.5"/>',
  },
  dobrim: {
    bg1: '#ccfbf1',
    bg2: '#5eead4',
    body: '#0f766e',
    accent: '#fb7185',
    eye: '#f3e9d2',
    silhouette:
      '<path d="M22 68 C14 54 18 38 30 34" fill="none" stroke="#f3e9d2" stroke-width="7" stroke-linecap="round"/><path d="M78 66 C88 52 84 36 70 34" fill="none" stroke="#f3e9d2" stroke-width="7" stroke-linecap="round"/><rect x="34" y="42" width="32" height="34" rx="10" fill="#0f766e" stroke="#18181b" stroke-width="3.5"/><path d="M34 50 L66 50 L62 58 L38 58 Z" fill="#fb7185" stroke="#18181b" stroke-width="2.5"/><circle cx="50" cy="54" r="4.5" fill="#e8a317" stroke="#18181b" stroke-width="2"/><circle cx="50" cy="28" r="14" fill="#f3e9d2" stroke="#18181b" stroke-width="3.5"/><path d="M38 22 C44 12 58 12 63 22 Z" fill="#134e4a" stroke="#18181b" stroke-width="2.5"/><circle cx="44" cy="29" r="2.8" fill="#0f766e"/><circle cx="56" cy="29" r="2.8" fill="#0f766e"/><path d="M44 35 Q50 39 56 35" fill="none" stroke="#18181b" stroke-width="2.5" stroke-linecap="round"/><circle cx="20" cy="68" r="5" fill="#fb7185" stroke="#18181b" stroke-width="2.5"/><circle cx="80" cy="66" r="5" fill="#fb7185" stroke="#18181b" stroke-width="2.5"/>',
  },
  pactario: {
    bg1: '#ede9fe',
    bg2: '#b9a5e8',
    body: '#30204e',
    accent: '#e8a317',
    eye: '#f3e9d2',
    silhouette:
      '<path d="M30 50 C26 66 28 80 34 84 L66 84 C72 80 74 66 70 50 Z" fill="#30204e" stroke="#18181b" stroke-width="3.5"/><path d="M32 50 Q50 60 68 50 L64 42 Q50 48 36 42 Z" fill="#5b3a92" stroke="#18181b" stroke-width="2.5"/><circle cx="50" cy="52" r="4" fill="#e8a317" stroke="#18181b" stroke-width="2"/><rect x="18" y="54" width="20" height="22" rx="3" fill="#f3e9d2" stroke="#6d3b26" stroke-width="3"/><line x1="28" y1="56" x2="28" y2="74" stroke="#6d3b26" stroke-width="2"/><path d="M74 36 C82 32 86 44 78 52 L68 62" fill="none" stroke="#e8a317" stroke-width="3.5" stroke-linecap="round"/><circle cx="78" cy="66" r="5.5" fill="#f3e9d2" stroke="#e8a317" stroke-width="2.5"/><circle cx="50" cy="30" r="14" fill="#f5e6d3" stroke="#18181b" stroke-width="3.5"/><ellipse cx="50" cy="18" rx="19" ry="5" fill="#30204e" stroke="#18181b" stroke-width="3"/><path d="M36 17 C39 9 61 9 64 17 Z" fill="#5b3a92" stroke="#18181b" stroke-width="2.5"/><circle cx="44" cy="31" r="2.8" fill="#30204e"/><circle cx="56" cy="31" r="2.8" fill="#e8a317"/><path d="M44 37 Q50 40 57 36" fill="none" stroke="#30204e" stroke-width="2.5" stroke-linecap="round"/>',
  },
  potira: {
    bg1: '#dcfce7',
    bg2: '#5b3a92',
    body: '#2f6b43',
    accent: '#e8a317',
    eye: '#30204e',
    silhouette:
      '<path d="M22 40 L34 24" stroke="#6b3e26" stroke-width="6" stroke-linecap="round"/><path d="M20 28 L27 20 M24 31 L31 23" stroke="#f3e9d2" stroke-width="2.5" stroke-linecap="round"/><path d="M32 48 L68 48 L72 78 L28 78 Z" fill="#2f6b43" stroke="#18181b" stroke-width="3.5"/><path d="M34 52 L64 68" stroke="#6b3e26" stroke-width="4" stroke-linecap="round"/><rect x="30" y="64" width="40" height="5" rx="2" fill="#30204e" stroke="#18181b" stroke-width="2"/><rect x="46" y="63" width="8" height="7" rx="1.5" fill="#e8a317" stroke="#18181b" stroke-width="1.5"/><circle cx="50" cy="32" r="14" fill="#c48b5c" stroke="#18181b" stroke-width="3.5"/><path d="M36 28 C37 16 63 16 64 28 Z" fill="#30204e" stroke="#18181b" stroke-width="2.5"/><rect x="36" y="23" width="28" height="5.5" rx="2.5" fill="#b9a5e8" stroke="#18181b" stroke-width="2"/><circle cx="44" cy="34" r="2.8" fill="#30204e"/><circle cx="56" cy="34" r="2.8" fill="#30204e"/><path d="M44 40 Q50 43 56 40" fill="none" stroke="#18181b" stroke-width="2.2" stroke-linecap="round"/><path d="M74 34 C84 44 84 68 74 78" fill="none" stroke="#8a4f28" stroke-width="4.5" stroke-linecap="round"/><line x1="74" y1="36" x2="74" y2="76" stroke="#f3e9d2" stroke-width="1.8"/>',
  },
  melirio: {
    bg1: '#fef3c7',
    bg2: '#E6A820',
    body: '#FAF3DE',
    accent: '#5C3317',
    eye: '#78350f',
    silhouette:
      '<path d="M26 52 L74 52 L70 80 L30 80 Z" fill="#FAF3DE" stroke="#18181b" stroke-width="3.5"/><polygon points="24,52 34,44 40,56 26,60" fill="#E6A820" stroke="#18181b" stroke-width="2.5"/><polygon points="76,52 66,44 60,56 74,60" fill="#E6A820" stroke="#18181b" stroke-width="2.5"/><path d="M36 52 L50 64 L64 52" fill="#E6A820" stroke="#18181b" stroke-width="2.5"/><circle cx="50" cy="44" r="15" fill="#FAF3DE" stroke="#18181b" stroke-width="3.5"/><ellipse cx="50" cy="31" rx="22" ry="7" fill="#E5C06A" stroke="#18181b" stroke-width="3"/><path d="M35 30 C37 19 63 19 65 30 Z" fill="#E5C06A" stroke="#18181b" stroke-width="3"/><circle cx="44" cy="43" r="2.8" fill="#78350f"/><circle cx="56" cy="43" r="2.8" fill="#78350f"/><path d="M45 50 Q50 53 55 50" fill="none" stroke="#5C3317" stroke-width="2.2" stroke-linecap="round"/><circle cx="22" cy="36" r="4" fill="#F5D033" stroke="#18181b" stroke-width="1.8"/><circle cx="78" cy="36" r="4" fill="#F5D033" stroke="#18181b" stroke-width="1.8"/>',
  },
  marulhinho: {
    bg1: '#e0f2fe',
    bg2: '#2ABDB4',
    body: '#1B4A6B',
    accent: '#7EE2D8',
    eye: '#0c4a6e',
    silhouette:
      '<path d="M28 54 L72 54 L70 80 L30 80 Z" fill="#1B4A6B" stroke="#18181b" stroke-width="3.5"/><path d="M36 80 L50 58 L64 80" fill="#0F2C42" stroke="#F3D794" stroke-width="2.5"/><path d="M24 52 Q36 42 50 50 Q64 42 76 52 Q66 64 50 58 Q34 64 24 52 Z" fill="#7EE2D8" stroke="#18181b" stroke-width="3"/><circle cx="50" cy="56" r="5" fill="#F8FAFC" stroke="#18181b" stroke-width="2"/><polygon points="50,18 65,26 66,44 50,50 34,44 35,26" fill="#2ABDB4" stroke="#18181b" stroke-width="3.5"/><circle cx="43" cy="36" r="3" fill="#0c4a6e"/><circle cx="57" cy="36" r="3" fill="#0c4a6e"/><path d="M45 43 Q50 47 55 43" fill="none" stroke="#0c4a6e" stroke-width="2.2" stroke-linecap="round"/>',
  },
  alquimista: {
    bg1: '#fef3c7',
    bg2: '#434C63',
    body: '#434C63',
    accent: '#D4A76A',
    eye: '#78350f',
    silhouette:
      '<path d="M28 52 L72 52 L70 80 L30 80 Z" fill="#434C63" stroke="#18181b" stroke-width="3.5"/><rect x="37" y="54" width="26" height="24" rx="3" fill="#D4A76A" stroke="#18181b" stroke-width="2.5"/><line x1="36" y1="54" x2="64" y2="72" stroke="#5A3825" stroke-width="3.5"/><line x1="64" y1="54" x2="36" y2="72" stroke="#5A3825" stroke-width="3.5"/><circle cx="50" cy="38" r="15" fill="#F5EDE0" stroke="#18181b" stroke-width="3.5"/><path d="M34 30 C35 20 65 20 66 30 Z" fill="#434C63" stroke="#18181b" stroke-width="3"/><circle cx="43" cy="25" r="5.5" fill="#14B8A6" stroke="#C59A45" stroke-width="2.5"/><circle cx="57" cy="25" r="5.5" fill="#14B8A6" stroke="#C59A45" stroke-width="2.5"/><circle cx="44" cy="39" r="3" fill="#78350f"/><circle cx="56" cy="39" r="3" fill="#78350f"/><path d="M45 45 Q50 48 55 45" fill="none" stroke="#5A3825" stroke-width="2.2" stroke-linecap="round"/><circle cx="75" cy="62" r="6" fill="#22C55E" stroke="#18181b" stroke-width="2"/>',
  },
  penumbrim: {
    bg1: '#ede9fe',
    bg2: '#27233D',
    body: '#27233D',
    accent: '#C59A45',
    eye: '#C7E8FA',
    silhouette:
      '<path d="M30 52 L70 52 L68 82 L32 82 Z" fill="#3A3047" stroke="#18181b" stroke-width="3.5"/><line x1="43" y1="60" x2="57" y2="60" stroke="#C59A45" stroke-width="3.5" stroke-linecap="round"/><line x1="43" y1="68" x2="57" y2="68" stroke="#C59A45" stroke-width="3.5" stroke-linecap="round"/><path d="M28 48 C28 24 40 16 50 15 C60 16 72 24 72 48 Q50 60 28 48 Z" fill="#27233D" stroke="#18181b" stroke-width="3.5"/><ellipse cx="50" cy="38" rx="13" ry="11" fill="#161324"/><path d="M37 42 Q50 49 63 42 L61 48 Q50 53 39 48 Z" fill="#32354C"/><ellipse cx="44" cy="36" rx="4.2" ry="2.8" fill="#C7E8FA"/><ellipse cx="56" cy="36" rx="4.2" ry="2.8" fill="#C7E8FA"/>',
  },
  cofrelo: {
    bg1: '#f8fafc',
    bg2: '#cbd5e1',
    body: '#94a3b8',
    accent: '#e8a317',
    eye: '#fde047',
    silhouette:
      '<ellipse cx="50" cy="58" rx="28" ry="20" fill="#94a3b8" stroke="#18181b" stroke-width="4"/><path d="M30 52 C30 32 40 22 50 22 C60 22 70 32 70 52 Z" fill="#64748b" stroke="#18181b" stroke-width="3.5"/><rect x="42" y="22" width="16" height="5" rx="2" fill="#e8a317" stroke="#18181b" stroke-width="2"/><ellipse cx="50" cy="20" rx="4" ry="4" fill="#fde047" stroke="#e8a317" stroke-width="1.5"/><circle cx="34" cy="62" r="5" fill="#e8a317" stroke="#18181b" stroke-width="2"/><circle cx="66" cy="62" r="5" fill="#e8a317" stroke="#18181b" stroke-width="2"/><circle cx="42" cy="48" r="4.5" fill="#fde047" stroke="#18181b" stroke-width="2.5"/><circle cx="58" cy="48" r="4.5" fill="#fde047" stroke="#18181b" stroke-width="2.5"/><circle cx="42" cy="48" r="2" fill="#18181b"/><circle cx="58" cy="48" r="2" fill="#18181b"/><path d="M44 56 Q50 60 56 56" fill="none" stroke="#18181b" stroke-width="2.5" stroke-linecap="round"/>',
  },
  'tiquim-cap': {
    bg1: '#f3e8ff',
    bg2: '#c084fc',
    body: '#9d4edd',
    accent: '#2e3192',
    eye: '#fde047',
    silhouette:
      '<ellipse cx="50" cy="64" rx="22" ry="13" fill="#2e3192" stroke="#18181b" stroke-width="3.5"/><polygon points="26,38 20,20 38,30" fill="#4c1d95" stroke="#18181b" stroke-width="3"/><polygon points="74,38 80,20 62,30" fill="#4c1d95" stroke="#18181b" stroke-width="3"/><ellipse cx="50" cy="46" rx="26" ry="20" fill="#9d4edd" stroke="#18181b" stroke-width="4"/><circle cx="40" cy="44" r="5" fill="#fde047" stroke="#18181b" stroke-width="2.5"/><circle cx="60" cy="44" r="5" fill="#fde047" stroke="#18181b" stroke-width="2.5"/><path d="M40 55 Q50 61 60 55" fill="none" stroke="#18181b" stroke-width="2.5" stroke-linecap="round"/><path d="M36 70 L32 82 M64 70 L68 82" stroke="#7c3aed" stroke-width="5" stroke-linecap="round"/>',
  },
  'assovio-cap': {
    bg1: '#e0e7ff',
    bg2: '#818cf8',
    body: '#666cd8',
    accent: '#1d1d4e',
    eye: '#f59e0b',
    silhouette:
      '<path d="M32 52 C32 30 40 20 50 20 C60 20 68 30 68 52 L74 72 L60 66 L50 82 L40 66 L26 72 Z" fill="#666cd8" stroke="#18181b" stroke-width="4"/><path d="M27 46 C27 20 73 20 73 46" fill="none" stroke="#1d1d4e" stroke-width="6" stroke-linecap="round"/><rect x="34" y="34" width="32" height="16" rx="8" fill="none" stroke="#1d1d4e" stroke-width="3"/><circle cx="43" cy="42" r="4.5" fill="#f59e0b" stroke="#18181b" stroke-width="2"/><circle cx="57" cy="42" r="4.5" fill="#f59e0b" stroke="#18181b" stroke-width="2"/><circle cx="50" cy="56" r="5.5" fill="#7dd3fc" stroke="#18181b" stroke-width="2.5"/>',
  },
  'lajota-cap': {
    bg1: '#e2e8f0',
    bg2: '#94a3b8',
    body: '#7e8d9f',
    accent: '#334155',
    eye: '#38bdf8',
    silhouette:
      '<polygon points="18,40 26,30 28,44 20,50" fill="#1e293b" stroke="#18181b" stroke-width="2.5"/><polygon points="82,40 74,30 72,44 80,50" fill="#1e293b" stroke="#18181b" stroke-width="2.5"/><rect x="26" y="40" width="48" height="34" rx="12" fill="#7e8d9f" stroke="#18181b" stroke-width="4"/><polygon points="50,44 62,56 50,68 38,56" fill="#1e293b" stroke="#18181b" stroke-width="2.5"/><ellipse cx="50" cy="56" rx="6.5" ry="7.5" fill="#99f6e4" stroke="#18181b" stroke-width="2"/><path d="M32 38 C32 22 40 16 50 16 C60 16 68 22 68 38 Z" fill="#7e8d9f" stroke="#18181b" stroke-width="3.5"/><ellipse cx="50" cy="30" rx="13" ry="9" fill="#64748b" stroke="#18181b" stroke-width="2"/><circle cx="44" cy="29" r="3.5" fill="#38bdf8" stroke="#18181b" stroke-width="2"/><circle cx="56" cy="29" r="3.5" fill="#38bdf8" stroke="#18181b" stroke-width="2"/><rect x="30" y="72" width="14" height="12" rx="3" fill="#334155" stroke="#18181b" stroke-width="3"/><rect x="56" y="72" width="14" height="12" rx="3" fill="#334155" stroke="#18181b" stroke-width="3"/>',
  },
  bordao: {
    bg1: '#dcfce7',
    bg2: '#4ade80',
    body: '#16a34a',
    accent: '#14532d',
    eye: '#ef4444',
    silhouette:
      '<rect x="20" y="28" width="60" height="52" rx="10" fill="#15803d" stroke="#18181b" stroke-width="4"/><rect x="14" y="16" width="12" height="26" rx="4" fill="#1e293b" stroke="#18181b" stroke-width="3"/><rect x="74" y="16" width="12" height="26" rx="4" fill="#1e293b" stroke="#18181b" stroke-width="3"/><polygon points="50,12 62,28 38,28" fill="#facc15" stroke="#18181b" stroke-width="3"/><circle cx="38" cy="46" r="5" fill="#ef4444" stroke="#18181b" stroke-width="2.5"/><circle cx="62" cy="46" r="5" fill="#ef4444" stroke="#18181b" stroke-width="2.5"/><circle cx="50" cy="64" r="8" fill="#fbbf24" stroke="#18181b" stroke-width="3"/>',
  },
  sussurio: {
    bg1: '#d1fae5',
    bg2: '#34d399',
    body: '#10b981',
    accent: '#065f46',
    eye: '#ecfdf5',
    silhouette:
      '<path d="M28 62 C28 34 38 20 50 20 C62 20 72 34 72 62 L78 78 L60 72 L50 82 L40 72 L22 78 Z" fill="#10b981" stroke="#18181b" stroke-width="4"/><path d="M36 46 Q50 56 64 46" fill="none" stroke="#065f46" stroke-width="4" stroke-linecap="round"/><circle cx="42" cy="40" r="4" fill="#ecfdf5" stroke="#18181b" stroke-width="2"/><circle cx="58" cy="40" r="4" fill="#ecfdf5" stroke="#18181b" stroke-width="2"/><circle cx="78" cy="36" r="7" fill="#6ee7b7" stroke="#065f46" stroke-width="3"/><line x1="78" y1="43" x2="74" y2="74" stroke="#78350f" stroke-width="4" stroke-linecap="round"/>',
  },
  cascalho: {
    bg1: '#fef3c7',
    bg2: '#f59e0b',
    body: '#b45309',
    accent: '#78350f',
    eye: '#fde047',
    silhouette:
      '<polygon points="24,68 20,38 36,24 64,24 80,38 76,68 62,82 38,82" fill="#b45309" stroke="#18181b" stroke-width="4"/><path d="M50 24 L46 44 L54 58 L48 82" fill="none" stroke="#fbbf24" stroke-width="4" stroke-linecap="round"/><circle cx="38" cy="44" r="4.5" fill="#fde047" stroke="#18181b" stroke-width="2.5"/><circle cx="62" cy="44" r="4.5" fill="#fde047" stroke="#18181b" stroke-width="2.5"/>',
  },
  'cascalho-frag': {
    bg1: '#ffedd5',
    bg2: '#fb923c',
    body: '#d97706',
    accent: '#92400e',
    eye: '#fef08a',
    silhouette:
      '<polygon points="32,68 28,44 46,26 68,36 72,66 54,78" fill="#d97706" stroke="#18181b" stroke-width="4"/><circle cx="44" cy="48" r="4" fill="#fef08a" stroke="#18181b" stroke-width="2"/><circle cx="60" cy="48" r="4" fill="#fef08a" stroke="#18181b" stroke-width="2"/><circle cx="50" cy="64" r="5" fill="#fbbf24" stroke="#18181b" stroke-width="2"/>',
  },
  berranteiro: {
    bg1: '#ede9fe',
    bg2: '#6e52a3',
    body: '#4a3272',
    accent: '#e0a42c',
    eye: '#ffffff',
    silhouette:
      '<rect x="24" y="34" width="52" height="44" rx="14" fill="#4a3272" stroke="#18181b" stroke-width="4"/><path d="M26 42 Q50 56 74 42" fill="none" stroke="#6b4428" stroke-width="6" stroke-linecap="round"/><circle cx="38" cy="36" r="3.5" fill="#ffffff" stroke="#18181b" stroke-width="2"/><circle cx="62" cy="36" r="3.5" fill="#ffffff" stroke="#18181b" stroke-width="2"/><circle cx="50" cy="54" r="15" fill="#e0a42c" stroke="#18181b" stroke-width="3.5"/><circle cx="50" cy="54" r="7" fill="#2b1810" stroke="#6b4428" stroke-width="2.5"/>',
  },
  escudeco: {
    bg1: '#e2e8f0',
    bg2: '#64748b',
    body: '#7a8694',
    accent: '#f5b935',
    eye: '#18181b',
    silhouette:
      '<polygon points="34,28 50,16 66,28 66,44 34,44" fill="#55606e" stroke="#18181b" stroke-width="3.5"/><rect x="34" y="30" width="32" height="14" rx="4" fill="#e5dcc5" stroke="#18181b" stroke-width="2.5"/><polygon points="28,44 72,44 68,68 50,82 32,68" fill="#7a8694" stroke="#18181b" stroke-width="4"/><path d="M50 48 L50 74 M50 56 L58 50 M50 60 L42 54" fill="none" stroke="#f5b935" stroke-width="3" stroke-linecap="round"/>',
  },
  desatador: {
    bg1: '#ecfdf5',
    bg2: '#6b7d72',
    body: '#6b7d72',
    accent: '#9f95c4',
    eye: '#a855f7',
    silhouette:
      '<rect x="32" y="42" width="36" height="34" rx="10" fill="#9f95c4" stroke="#18181b" stroke-width="3.5"/><circle cx="50" cy="32" r="15" fill="#6b7d72" stroke="#18181b" stroke-width="3.5"/><ellipse cx="50" cy="35" rx="11" ry="8" fill="#e6dfd1"/><circle cx="44" cy="32" r="3" fill="#a855f7" stroke="#18181b" stroke-width="1.5"/><circle cx="56" cy="32" r="3" fill="#a855f7" stroke="#18181b" stroke-width="1.5"/><path d="M26 48 Q50 56 74 48" fill="none" stroke="#c2b28f" stroke-width="4" stroke-linecap="round"/>',
  },
  quebra_selo: {
    bg1: '#ede9fe',
    bg2: '#5e498a',
    body: '#5e498a',
    accent: '#e8a828',
    eye: '#362859',
    silhouette:
      '<polygon points="32,28 50,16 68,28 74,74 26,74" fill="#5e498a" stroke="#18181b" stroke-width="4"/><ellipse cx="50" cy="32" rx="12" ry="9" fill="#b6bccb" stroke="#18181b" stroke-width="2.5"/><polygon points="50,42 64,56 50,70 36,56" fill="#362859" stroke="#18181b" stroke-width="2.5"/><circle cx="50" cy="56" r="7.5" fill="#e8a828" stroke="#18181b" stroke-width="2"/><polygon points="20,44 26,34 30,44" fill="#e8a828" stroke="#18181b" stroke-width="2"/><polygon points="80,44 74,34 70,44" fill="#e8a828" stroke="#18181b" stroke-width="2"/>',
  },
  rastreiro: {
    bg1: '#dcfce7',
    bg2: '#467354',
    body: '#3c2c66',
    accent: '#fde047',
    eye: '#fde047',
    silhouette:
      '<ellipse cx="50" cy="44" rx="20" ry="16" fill="#3c2c66" stroke="#18181b" stroke-width="3.5"/><polygon points="32,38 50,32 68,38 62,52 38,52" fill="#467354" stroke="#18181b" stroke-width="2.5"/><rect x="40" y="16" width="20" height="14" rx="5" fill="#467354" stroke="#18181b" stroke-width="3"/><circle cx="50" cy="23" r="5" fill="#fde047" stroke="#d8a436" stroke-width="2"/><circle cx="43" cy="42" r="3" fill="#fde047"/><circle cx="57" cy="42" r="3" fill="#fde047"/><path d="M38 60 L62 60 L56 80 L44 80 Z" fill="#467354" stroke="#18181b" stroke-width="3"/>',
  },
};

export function buildCreatureSvgDataUri(
  characterId: string | undefined,
  fallbackColor: string,
): string {
  const recipe = characterId ? CREATURE_SVG_RECIPES[characterId] : undefined;
  const bg1 = recipe?.bg1 ?? '#fefce8';
  const bg2 = recipe?.bg2 ?? fallbackColor;
  const body =
    recipe?.silhouette ??
    `<circle cx="50" cy="50" r="24" fill="${fallbackColor}" stroke="#18181b" stroke-width="4"/>`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><defs><radialGradient id="g" cx="50%" cy="40%" r="60%"><stop offset="0%" stop-color="${bg1}"/><stop offset="100%" stop-color="${bg2}"/></radialGradient></defs><circle cx="50" cy="50" r="46" fill="url(#g)" stroke="#18181b" stroke-width="4"/>${body}</svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

interface CreatureImageProps {
  characterId?: string;
  name: string;
  tipo?: CreatureArtType;
  size?: number;
  className?: string;
  fallbackColor?: string;
  grayscale?: boolean;
}

export const CreatureImage: React.FC<CreatureImageProps> = ({
  characterId,
  name,
  tipo = 'icone',
  size = 56,
  className = '',
  fallbackColor = '#72A24A',
  grayscale = false,
}) => {
  const rendered3dSrc = useCreatureThumbnail(characterId);
  const svgFallbackSrc = useMemo(
    () => buildCreatureSvgDataUri(characterId, fallbackColor),
    [characterId, fallbackColor],
  );
  const src = rendered3dSrc ?? svgFallbackSrc;
  const isInlineDataUri = src.startsWith('data:');
  const [loaded, setLoaded] = useState(isInlineDataUri);
  const [hasError, setHasError] = useState(false);

  if (!characterId || hasError) {
    return (
      <div
        className={`rounded-full shrink-0 flex items-center justify-center font-bold text-white text-xs border-2 border-[#232038] ${className}`}
        style={{
          width: size,
          height: size,
          backgroundColor: fallbackColor,
        }}
        aria-label={name}
      >
        {name.slice(0, 2).toUpperCase()}
      </div>
    );
  }

  const isArteKind = tipo === 'arte';

  return (
    <div
      className={`relative shrink-0 inline-flex items-center justify-center overflow-hidden ${
        isArteKind
          ? 'bg-[radial-gradient(circle,rgba(243,233,210,0.45)_0%,transparent_72%)]'
          : ''
      } ${className}`}
      style={{ width: size, height: size }}
    >
      {!loaded && !isInlineDataUri && (
        <div
          className="absolute inset-0 rounded-full bg-amber-100/80 animate-pulse border border-amber-900/20"
          aria-hidden="true"
        />
      )}
      <img
        src={src}
        alt={name}
        data-art-kind={tipo}
        data-portrait-source={rendered3dSrc ? 'model3d' : 'svg'}
        width={size}
        height={size}
        loading={isInlineDataUri ? 'eager' : 'lazy'}
        decoding={isInlineDataUri ? 'sync' : 'async'}
        onLoad={() => setLoaded(true)}
        onError={() => setHasError(true)}
        className={`w-full h-full object-contain pointer-events-none select-none transition-opacity duration-150 ${
          isArteKind ? 'scale-100 p-0.5' : 'scale-110'
        } ${
          loaded || isInlineDataUri ? 'opacity-100' : 'opacity-0'
        } ${grayscale ? 'grayscale opacity-60' : ''}`}
      />
    </div>
  );
};

export const CreatureDisc: React.FC<{
  size?: number;
  children?: React.ReactNode;
  isPlaced?: boolean;
  className?: string;
}> = ({ size = 56, children, isPlaced = false, className = '' }) => (
  <div
    className={`relative rounded-full overflow-hidden shrink-0 flex items-center justify-center border-2 border-[#232038] shadow-sm select-none bg-[#F3E9D2] ${
      isPlaced ? 'grayscale opacity-75' : ''
    } ${className}`}
    style={{ width: size, height: size }}
  >
    {/* Emblema geométrico de Bibitopia (cristal dourado e base roxa) */}
    <div
      className="absolute inset-x-0 top-0 h-1/2 bg-[#2B59C3]/15"
      aria-hidden="true"
    />
    <div
      className="absolute inset-x-0 bottom-0 h-1/2 bg-[#D99B26]/20"
      aria-hidden="true"
    />
    <div
      className="absolute inset-1 rounded-full border border-[#232038]/25"
      aria-hidden="true"
    />
    <div className="relative z-10 flex items-center justify-center pointer-events-none">
      {children}
    </div>
  </div>
);

export const CreatureTypeBadge: React.FC<{
  typeLabel?: string;
  className?: string;
}> = ({ typeLabel, className = '' }) => {
  if (!typeLabel) return null;
  const upper = typeLabel.trim().toUpperCase();
  const color = getCreatureTypeColor(upper);

  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded-full font-display text-xs tracking-wider text-slate-950 font-bold shadow-sm whitespace-nowrap ${className}`}
      style={{ backgroundColor: color }}
    >
      {upper}
    </span>
  );
};
