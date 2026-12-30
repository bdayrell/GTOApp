import type { ComponentChildren } from 'preact'
import type { Personagem } from '../../domain/personagem.ts'

/** Cada bicho em 100x100, de frente, em formas simples. `--c` é a cor do lado do erro. */
const CREME = '#fdf3e4'
const TINTA = '#0f2027'
const C = 'var(--c)'
const ESCURO = 'color-mix(in oklab, var(--c) 62%, #0b1a20)'
const CLARO = 'color-mix(in oklab, var(--c) 55%, #fff6ea)'

const Olho = ({ x, y, r = 4.6 }: { x: number; y: number; r?: number }) => (
  <>
    <circle cx={x} cy={y} r={r} fill={TINTA} />
    <circle cx={x + r * 0.3} cy={y - r * 0.35} r={r * 0.32} fill="#fff" />
  </>
)
const Carta = ({ x, y, giro, naipe }: { x: number; y: number; giro: number; naipe: 'ouros' | 'espadas' }) => (
  <g transform={`translate(${x} ${y}) rotate(${giro})`}>
    <rect x="-6.5" y="-9" width="13" height="18" rx="2.4" fill={CREME} />
    {naipe === 'ouros' ? <path d="M0-4.4L3.4 0 0 4.4-3.4 0z" fill="#c5201f" /> : <path d="M0-4.6C1 -2.6 4 -1 4 1.2 4 3 1.6 3.4.7 2.2L1.6 4.6H-1.6L-.7 2.2C-1.6 3.4-4 3-4 1.2-4-1-1-2.6 0-4.6z" fill={TINTA} />}
  </g>
)

const DESENHOS: Record<Personagem, ComponentChildren> = {
  tartaruga: (
    <>
      <ellipse cx="25" cy="76" rx="9" ry="6.5" fill={CLARO} />
      <ellipse cx="75" cy="76" rx="9" ry="6.5" fill={CLARO} />
      <path d="M10 68C10 38 27 19 50 19S90 38 90 68z" fill={C} />
      <path d="M50 28L65 37V54L50 63 35 54V37z" fill={ESCURO} />
      <path d="M50 19V28M65 37L77 30M65 54L79 63M35 37L23 30M35 54L21 63" stroke={ESCURO} stroke-width="3.4" stroke-linecap="round" />
      <path d="M34 72C34 62 41 57 50 57S66 62 66 72 59 86 50 86 34 82 34 72z" fill={CLARO} />
      <path d="M6 66.50H36C36 61 42 57.50 50 57.50S64 61 64 66.50H94" stroke={ESCURO} stroke-width="7" stroke-linecap="round" fill="none" />
      <Olho x={43} y={72} r={3.9} />
      <Olho x={57} y={72} r={3.9} />
      <path d="M47 79.50Q50 81.50 53 79.50" stroke={TINTA} stroke-width="2" stroke-linecap="round" fill="none" />
    </>
  ),
  avestruz: (
    <>
      <path d="M22 100C22 78 32 68 50 68S78 78 78 100z" fill={ESCURO} />
      <path d="M26 88Q32 78 38 88M44 84Q50 74 56 84M62 88Q68 78 74 88" stroke={C} stroke-width="5" stroke-linecap="round" fill="none" />
      <path d="M43 78C46 66 45 58 45 48H55C55 58 54 66 57 78z" fill={CLARO} />
      <path d="M50 13C64 13 72 23 72 34S63 54 50 54 28 45 28 34 36 13 50 13z" fill={C} />
      <path d="M43 14C40 8 36 6 32 6M50 13V3M57 14C60 8 64 6 68 6" stroke={ESCURO} stroke-width="3.6" stroke-linecap="round" fill="none" />
      <circle cx="38" cy="30" r="10.5" fill={CREME} />
      <circle cx="62" cy="30" r="10.5" fill={CREME} />
      <Olho x={40} y={31} r={5} />
      <Olho x={60} y={31} r={5} />
      <path d="M26 24Q32 17 41 19M74 24Q68 17 59 19" stroke={ESCURO} stroke-width="3.4" stroke-linecap="round" fill="none" />
      <path d="M36 44Q50 35 64 44 60 53 50 53T36 44z" fill="#f0b46c" />
      <path d="M37 45Q50 49 63 45" stroke={TINTA} stroke-width="2.2" stroke-linecap="round" fill="none" />
    </>
  ),
  guaxinim: (
    <>
      <path d="M17 44C10 30 12 16 19 12 28 13 36 20 40 28zM83 44C90 30 88 16 81 12 72 13 64 20 60 28z" fill={ESCURO} />
      <path d="M22 34C18 27 19 21 22 19 27 21 31 25 33 29zM78 34C82 27 81 21 78 19 73 21 69 25 67 29z" fill={CLARO} />
      <path d="M50 20C74 20 86 36 86 52 86 66 68 84 50 84S14 66 14 52C14 36 26 20 50 20z" fill={C} />
      <path d="M50 24C54 34 55 42 54 50H46C45 42 46 34 50 24z" fill={ESCURO} />
      <path d="M46 44C36 34 20 40 15 56 24 66 40 64 47 54zM54 44C64 34 80 40 85 56 76 66 60 64 53 54z" fill={CREME} />
      <path d="M46 46C37 39 24 43 19 55 27 62 40 60 46 53zM54 46C63 39 76 43 81 55 73 62 60 60 54 53z" fill={TINTA} />
      <circle cx="35" cy="51" r="5.4" fill={CREME} />
      <circle cx="65" cy="51" r="5.4" fill={CREME} />
      <circle cx="36.50" cy="51.50" r="2.80" fill={TINTA} />
      <circle cx="63.50" cy="51.50" r="2.80" fill={TINTA} />
      <path d="M50 56C60 56 66 64 64 73 60 81 55 84 50 84S40 81 36 73C34 64 40 56 50 56z" fill={CREME} />
      <ellipse cx="50" cy="63" rx="6" ry="4.4" fill={TINTA} />
      <path d="M50 67V71M42 72Q46 77 50 71.50 54 77 58 72" stroke={TINTA} stroke-width="2.4" stroke-linecap="round" fill="none" />
      <Carta x={18} y={84} giro={-18} naipe="ouros" />
      <Carta x={82} y={84} giro={18} naipe="espadas" />
    </>
  ),
  polvo: (
    <>
      <g fill="none" stroke-linecap="round" stroke-width="9.50">
        <path d="M36 58C28 66 14 62 13 48" stroke={ESCURO} />
        <path d="M64 58C72 66 86 62 87 48" stroke={ESCURO} />
        <path d="M38 62C34 78 22 82 14 76" stroke={C} />
        <path d="M62 62C66 78 78 82 86 76" stroke={C} />
        <path d="M45 64C46 78 40 88 32 88" stroke={CLARO} />
        <path d="M55 64C54 78 60 88 68 88" stroke={CLARO} />
      </g>
      <path d="M50 10C67 10 76 23 76 38 76 54 66 66 50 66S24 54 24 38C24 23 33 10 50 10z" fill={C} />
      <ellipse cx="38" cy="24" rx="6" ry="4" transform="rotate(-35 38 24)" fill={CLARO} />
      <circle cx="40.50" cy="42" r="8" fill={CREME} />
      <circle cx="59.50" cy="42" r="8" fill={CREME} />
      <Olho x={42} y={43} r={4.6} />
      <Olho x={58} y={43} r={4.6} />
      <path d="M44 55.50Q50 60 56 55.50" stroke={TINTA} stroke-width="2.60" stroke-linecap="round" fill="none" />
      <Carta x={13} y={38} giro={-14} naipe="espadas" />
      <Carta x={87} y={38} giro={14} naipe="ouros" />
    </>
  ),
  preguica: (
    <>
      <path d="M4 22Q50 14 96 22" stroke="#8a6a50" stroke-width="8" stroke-linecap="round" fill="none" />
      <path d="M24 60C16 50 16 34 20 24M76 60C84 50 84 34 80 24" stroke={ESCURO} stroke-width="12" stroke-linecap="round" fill="none" />
      <path d="M15.50 14v11M21 13v11M26.50 13v11M73.50 13v11M79 13v11M84.50 14v11" stroke={CREME} stroke-width="3" stroke-linecap="round" />
      <circle cx="50" cy="57" r="32" fill={ESCURO} />
      <ellipse cx="50" cy="59" rx="26" ry="23.50" fill={CREME} />
      <path d="M46 51C40 45 28 48 24 60 23 64 27 66 31 64 38 62 45 60 46 51zM54 51C60 45 72 48 76 60 77 64 73 66 69 64 62 62 55 60 54 51z" fill={ESCURO} />
      <circle cx="38.50" cy="55.50" r="4.60" fill={TINTA} />
      <circle cx="61.50" cy="55.50" r="4.60" fill={TINTA} />
      <path d="M32.50 54.50Q38.50 50 45 54.50zM55 54.50Q61.50 50 67.50 54.50z" fill={C} />
      <ellipse cx="50" cy="64.50" rx="6" ry="4.20" fill={TINTA} />
      <path d="M39 72Q50 79 61 72" stroke={TINTA} stroke-width="2.60" stroke-linecap="round" fill="none" />
      <path d="M50 25C47 30 42 31 38 31 44 34 56 34 62 31 58 31 53 30 50 25z" fill={C} />
    </>
  ),
  touro: (
    <>
      <path d="M31 34C17 36 6 28 7 11 14 22 24 23 36 22zM69 34C83 36 94 28 93 11 86 22 76 23 64 22z" fill={CREME} />
      <path d="M30 40C20 36 13 40 10 47 18 52 27 51 32 47zM70 40C80 36 87 40 90 47 82 52 73 51 68 47z" fill={ESCURO} />
      <path d="M50 18C64 18 72 25 72 38 72 50 67 58 66 68H34C33 58 28 50 28 38 28 25 36 18 50 18z" fill={C} />
      <path d="M50 16C44 20 41 26 43 33L50 29 57 33C59 26 56 20 50 16z" fill={ESCURO} />
      <rect x="28" y="60" width="44" height="28" rx="14" fill={CLARO} />
      <path d="M33.50 40L46 46.50" stroke={TINTA} stroke-width="4" stroke-linecap="round" />
      <path d="M66.50 40L54 46.50" stroke={TINTA} stroke-width="4" stroke-linecap="round" />
      <circle cx="40" cy="49" r="3.80" fill={TINTA} />
      <circle cx="60" cy="49" r="3.80" fill={TINTA} />
      <ellipse cx="40" cy="71" rx="4" ry="3.20" fill={TINTA} />
      <ellipse cx="60" cy="71" rx="4" ry="3.20" fill={TINTA} />
      <path d="M43.50 78A6.80 6.80 0 1056.50 78" stroke={TINTA} stroke-width="3" fill="none" stroke-linecap="round" />
    </>
  ),
  tubarao: (
    <>
      <path d="M50 6C58 14 60 24 59 34H41C40 24 42 14 50 6z" fill={ESCURO} />
      <path d="M50 22C68 24 80 44 82 78H18C20 44 32 24 50 22z" fill={C} />
      <path d="M50 46C62 46 70 58 71 78H29C30 58 38 46 50 46z" fill={CREME} />
      <path d="M33 62Q50 52 67 62 65 78 50 78T33 62z" fill={TINTA} />
      <path d="M34.50 61.50L38.50 68 42.50 59 46.50 66 50 57.50 53.50 66 57.50 59 61.50 68 65.50 61.50Q50 52 34.50 61.50z" fill="#fff" />
      <Olho x={33} y={48} r={4} />
      <Olho x={67} y={48} r={4} />
      <path d="M28.50 41.50L38 45.50M71.50 41.50L62 45.50" stroke={ESCURO} stroke-width="3" stroke-linecap="round" />
      <path d="M-46 80Q-38 72-30 80T-14 80 2 80 18 80 34 80 50 80 66 80 82 80 98 80 114 80 130 80 146 80V150H-46z" fill="#2f6f8d" />
      <path d="M-46 88Q-38 81-30 88T-14 88 2 88 18 88 34 88 50 88 66 88 82 88 98 88 114 88 130 88 146 88" stroke="#8cc6da" stroke-width="3" fill="none" stroke-linecap="round" />
    </>
  ),
  camaleao: (
    <>
      <defs>
        <linearGradient id="pele" x1="0" x2="1">
          <stop offset="0.15" stop-color="var(--tight)" />
          <stop offset="0.50" stop-color="var(--passive)" />
          <stop offset="0.85" stop-color="var(--loose)" />
        </linearGradient>
      </defs>
      <path d="M4 80Q50 88 96 78" stroke="#8a6a50" stroke-width="7" stroke-linecap="round" fill="none" />
      <path d="M36 62L30 77M55 63L61 78" stroke="#4e98a0" stroke-width="7.50" stroke-linecap="round" />
      <path d="M27 58C10 58 7 38 20 35 31 33 33 47 24 48 20 48 19 44 21.50 42.50" stroke="#7aa7f7" stroke-width="6.50" stroke-linecap="round" fill="none" />
      <path d="M20 60C24 40 36 29 52 29 58 18 70 13 78 16 77 24 80 30 88 38 92 42 91 48 85 50 76 53 70 54 66 58 58 68 34 70 20 60z" fill="url(#pele)" />
      <path d="M40 38L44 60M50 34L54 60" stroke={CREME} stroke-opacity="0.45" stroke-width="4" stroke-linecap="round" />
      <circle cx="70" cy="36" r="9" fill={CREME} />
      <circle cx="70" cy="36" r="9" fill="none" stroke="#c9739b" stroke-width="2.50" />
      <Olho x={72} y={36} r={4} />
      <path d="M72 49Q81 48 87 44.50" stroke={TINTA} stroke-width="2.40" stroke-linecap="round" fill="none" />
    </>
  ),
}

export const Bicho = ({ quem }: { quem: Personagem }) => (
  <svg class="bicho" viewBox="0 0 100 100" aria-hidden="true">
    {DESENHOS[quem]}
  </svg>
)
