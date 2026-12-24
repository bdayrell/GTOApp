import type { ComponentChildren } from 'preact'
import { useState } from 'preact/hooks'
import { MAOS_PARA_O_MAPA, type MapaDeErros as Dados } from '../../domain/mapa-de-erros.ts'
import type { Mao } from '../../domain/maos.ts'
import type { SpotDeTreino } from '../../domain/spot-de-treino.ts'
import { Grade } from './Grade.tsx'
import { IconeCadeado } from './Icones.tsx'

const LADOS = [
  { lado: 'tight', texto: 'tight (folda)' },
  { lado: 'loose', texto: 'loose (joga)' },
  { lado: 'passive', texto: 'passive (paga)' },
  { lado: 'aggressive', texto: 'aggressive (aumenta)' },
] as const

/** Abaixo disto a cor não se distingue do fundo. */
const FORCA_VISIVEL = 0.04
/** Daqui para cima o fundo é claro e o nome da mão fica escuro. */
const FORCA_CLARA = 0.34

export function corDoErro(spot: SpotDeTreino, mapa: Dados, mao: Mao): string {
  const { direcao, forca } = mapa[mao]!
  // Ao fundo, a silhueta do range.
  const fundo = (spot.simples[mao]!.fold ?? 0) < 1 ? '#29474e' : '#162a30'
  if (!direcao || forca <= FORCA_VISIVEL) return fundo
  return `color-mix(in oklab, var(--${direcao}) ${Math.min(92, 14 + forca * 150)}%, ${fundo})`
}

interface Props {
  spot: SpotDeTreino
  mapa: Dados
  /** O que dizer da mão tocada. */
  descrever: (mao: Mao) => ComponentChildren
  /** Mãos de desafio neste spot, no período. */
  maos: number
}

export function MapaDeErros({ spot, mapa, descrever, maos }: Props) {
  const [mao, setMao] = useState<Mao | null>(null)
  const temErro = Object.values(mapa).some((c) => c.errada)
  const temCall = spot.actions.some((a) => a.id === 'call')
  if (maos < MAOS_PARA_O_MAPA) return <Trancado spot={spot} mapa={mapa} maos={maos} />
  return (
    <section class="secao mapa">
      <h2>Mapa de erros</h2>
      <p class="sub" aria-live="polite">
        {mao ? (
          <>
            <b>{mao}</b> {descrever(mao)}
          </>
        ) : (
          `${temErro ? '' : 'Nenhum erro. '}Toque numa mão.`
        )}
      </p>
      <Grade
        rotulo={`Mapa de erros: ${spot.name}`}
        destaque={mao}
        aoTocar={setMao}
        celula={(m) => ({
          fundo: corDoErro(spot, mapa, m),
          classe: `${mapa[m]!.errada ? '' : 'quieta'} ${mapa[m]!.forca > FORCA_CLARA ? 'clara' : ''}`,
        })}
      />
      {temErro && (
        <ul class="rampa">
          {LADOS.slice(0, temCall ? 4 : 2).map(({ lado, texto }) => (
            <li key={lado}>
              <i style={{ '--c': `var(--${lado})` }} />
              {texto}
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

const VOLTA = 2 * Math.PI * 45

/** O seu mapa, fora de foco, até haver mãos para ele dizer algo. O anel enche a cada desafio. */
const Trancado = ({ spot, mapa, maos }: Omit<Props, 'descrever'>) => (
  <section class="secao mapa trancado">
    <h2>Mapa de erros</h2>
    <div class="cofre" role="img" aria-label={`Trancado: ${maos} de ${MAOS_PARA_O_MAPA} mãos de desafio neste spot`}>
      <div class="ofuscado" aria-hidden="true" inert>
        <Grade rotulo="" celula={(m) => ({ fundo: corDoErro(spot, mapa, m), classe: 'quieta' })} />
      </div>
      <div class="cadeado">
        <svg viewBox="0 0 100 100" aria-hidden="true">
          <circle cx="50" cy="50" r="45" />
          <circle class="cheio" cx="50" cy="50" r="45" stroke-dasharray={`${(maos / MAOS_PARA_O_MAPA) * VOLTA} ${VOLTA}`} />
        </svg>
        <IconeCadeado />
        <b>
          {maos}
          <small>/{MAOS_PARA_O_MAPA}</small>
        </b>
      </div>
    </div>
  </section>
)
