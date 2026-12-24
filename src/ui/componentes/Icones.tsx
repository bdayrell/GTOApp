import type { ComponentChildren } from 'preact'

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
export const IconeAbrir = () => <Icone><path d="M6 9.5l6 6 6-6" /></Icone>
