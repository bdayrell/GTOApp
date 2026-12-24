import { IconeAjustes, IconeEvolucao, IconeSpots, IconeTreinar } from './Icones.tsx'

const DESTINOS = [
  { rota: '', nome: 'Treinar', Icone: IconeTreinar },
  { rota: 'evolucao', nome: 'Evolução', Icone: IconeEvolucao },
  { rota: 'spots', nome: 'Spots', Icone: IconeSpots },
  { rota: 'ajustes', nome: 'Ajustes', Icone: IconeAjustes },
] as const
export type Destino = (typeof DESTINOS)[number]['rota']

/** Embaixo no celular, no topo a partir de 860px. Some no treino e no resultado. */
export function Menu({ atual }: { atual: Destino }) {
  return (
    <nav class="menu" aria-label="Principal">
      {DESTINOS.map(({ rota, nome, Icone }) => (
        <a key={rota} href={`#/${rota}`} aria-current={rota === atual ? 'page' : undefined}>
          <Icone />
          {nome}
        </a>
      ))}
    </nav>
  )
}
