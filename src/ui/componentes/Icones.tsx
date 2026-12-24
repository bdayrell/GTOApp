import type { ComponentChildren } from 'preact'
import type { Direcao } from '../../domain/relatorio.ts'

const Icone = ({ children }: { children: ComponentChildren }) => (
  <svg class="icone-traco" viewBox="0 0 24 24" aria-hidden="true">
    {children}
  </svg>
)

export const IconeTreinar = () => <Icone><path d="M8 5.5v13l10.5-6.5z" /></Icone>
export const IconeEvolucao = () => (
  <Icone>
    <circle cx="12" cy="12" r="8.5" />
    <circle cx="12" cy="12" r="3.2" />
    <path d="M12 1.8v4M12 18.2v4M1.8 12h4M18.2 12h4" />
  </Icone>
)
export const IconeSpots = () => (
  <Icone>
    <rect x="4" y="4" width="16" height="16" rx="3" />
    <path d="M4 9.3h16M4 14.7h16M9.3 4v16M14.7 4v16" />
  </Icone>
)
export const IconeAjustes = () => (
  <Icone>
    <path d="M4 7h9M17 7h3M4 17h3M11 17h9" />
    <circle cx="15" cy="7" r="2.2" />
    <circle cx="9" cy="17" r="2.2" />
  </Icone>
)
export const IconeFechar = () => <Icone><path d="M6 6l12 12M18 6L6 18" /></Icone>
export const IconeAnterior = () => <Icone><path d="M14.5 5.5L8 12l6.5 6.5" /></Icone>
export const IconeProximo = () => <Icone><path d="M9.5 5.5L16 12l-6.5 6.5" /></Icone>
export const IconeSubindo = () => <Icone><path d="M4 17l6-6 4 4 6-8M14.5 7H20v5.5" /></Icone>
export const IconeCaindo = () => <Icone><path d="M4 7l6 6 4-4 6 8M14.5 17H20v-5.5" /></Icone>
export const IconeEstavel = () => <Icone><path d="M4 12h16M15.5 7.5L20 12l-4.5 4.5" /></Icone>
export const IconeTempo = () => (
  <Icone>
    <circle cx="12" cy="13" r="7.5" />
    <path d="M12 8.8V13l2.8 1.8M9.5 2.8h5" />
  </Icone>
)
export const IconeCadeado = () => (
  <Icone>
    <rect x="5.5" y="10.5" width="13" height="9.5" rx="2.5" />
    <path d="M8.5 10.5V7.8a3.5 3.5 0 017 0v2.7" />
  </Icone>
)

/** Uma carta e para onde ela foi: a mesma direção de arrastar as cartas. Loose é uma carta a mais. */
const SETA_DO_ERRO: Record<Direcao, string> = {
  tight: 'M10.5 12H2.5M6 8.5L2.5 12 6 15.5',
  loose: 'M6 8.5v7M2.5 12h7',
  passive: 'M2.5 12h8M7 8.5l3.5 3.5L7 15.5',
  aggressive: 'M6.5 16V8M3 11.5L6.5 8l3.5 3.5',
}
export const IconeDoErro = ({ direcao }: { direcao: Direcao }) => (
  <Icone>
    <rect x="13" y="5" width="9" height="14" rx="2" />
    <path d={SETA_DO_ERRO[direcao]} />
  </Icone>
)
export const IconeAbrir = () => <Icone><path d="M6 9.5l6 6 6-6" /></Icone>
