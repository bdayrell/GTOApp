import type { ComponentChildren } from 'preact'
import { useState } from 'preact/hooks'
import { caminhoAteATroca, ligacoes, MAOS_PARA_O_MAPA, type MapaDeErros as Dados } from '../../domain/mapa-de-erros.ts'
import { celulaDaMao, TAMANHO, type Mao } from '../../domain/maos.ts'
import type { SpotDeTreino } from '../../domain/spot-de-treino.ts'
import { Grade, pintura } from './Grade.tsx'
import { IconeCadeado } from './Icones.tsx'

const LADOS = [
  { lado: 'tight', texto: 'tight (folda)' },
  { lado: 'loose', texto: 'loose (joga)' },
  { lado: 'passive', texto: 'passive (paga)' },
  { lado: 'aggressive', texto: 'aggressive (aumenta)' },
] as const

/** Daqui para cima o fundo é claro e o nome da mão fica escuro. */
const FORCA_CLARA = 0.34

export function corDoErro(spot: SpotDeTreino, mapa: Dados, mao: Mao): string {
  const { direcao, forca } = mapa[mao]!
  const fundo = silhueta(spot, mao)
  return direcao ? `color-mix(in oklab, var(--${direcao}) ${Math.min(92, 32 + forca * 130)}%, ${fundo})` : fundo
}
/** Ao fundo do mapa, onde o range joga e onde folda. */
const silhueta = (spot: SpotDeTreino, mao: Mao) => ((spot.simples[mao]!.fold ?? 0) < 1 ? '#29474e' : '#162a30')

interface Props {
  spot: SpotDeTreino
  mapa: Dados
  /** O que dizer da mão tocada. */
  descrever: (mao: Mao) => ComponentChildren
  /** Mãos que contam neste spot, no período. */
  maos: number
}

export function MapaDeErros({ spot, mapa, descrever, maos }: Props) {
  const [mao, setMao] = useState<Mao | null>(null)
  const erradas = (Object.keys(mapa) as Mao[]).filter((m) => mapa[m]!.direcao)
  const temErro = erradas.length > 0
  const caminho = new Set(mao ? caminhoAteATroca(spot, mao) : [])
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
      <div class={`manchas ${mao ? 'com-caminho' : ''}`}>
        <Ligacoes spot={spot} mapa={mapa} erradas={erradas} />
        <Grade
          rotulo={`Mapa de erros: ${spot.name}`}
          destaque={mao}
          // Tocar de novo solta a mão e devolve o mapa.
          aoTocar={(m) => setMao(m === mao ? null : m)}
          celula={(m) => {
            // Da mão tocada até onde o range muda: as cores do range, para ver a troca.
            if (caminho.has(m)) return { fundo: pintura(spot, m).fundo, classe: 'caminho' }
            if (!mapa[m]!.direcao) return { fundo: silhueta(spot, m), classe: 'quieta' }
            return { fundo: corDoErro(spot, mapa, m), classe: `errada ${mapa[m]!.forca > FORCA_CLARA ? 'clara' : ''}` }
          }}
        />
      </div>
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

/** Une as mãos vizinhas erradas para o mesmo lado. Fica entre o fundo da grade e as mãos erradas. */
function Ligacoes({ spot, mapa, erradas }: { spot: SpotDeTreino; mapa: Dados; erradas: Mao[] }) {
  const meio = (m: Mao) => {
    const { linha, coluna } = celulaDaMao(m)
    return { x: coluna + 0.5, y: linha + 0.5 }
  }
  return (
    <svg viewBox={`0 0 ${TAMANHO} ${TAMANHO}`} aria-hidden="true">
      {erradas.map((m) => (
        <rect key={m} x={meio(m).x - 0.5} y={meio(m).y - 0.5} width="1.01" height="1.01" fill={silhueta(spot, m)} />
      ))}
      {ligacoes(mapa).map(([a, b]) => (
        <line
          key={a + b}
          x1={meio(a).x}
          y1={meio(a).y}
          x2={meio(b).x}
          y2={meio(b).y}
          stroke={corDoErro(spot, mapa, mapa[a]!.forca < mapa[b]!.forca ? a : b)}
        />
      ))}
    </svg>
  )
}

/** O seu mapa, fora de foco, até haver mãos para ele dizer algo. O anel enche a cada treino. */
const Trancado = ({ spot, mapa, maos }: Omit<Props, 'descrever'>) => (
  <section class="secao mapa trancado">
    <h2>Mapa de erros</h2>
    <div class="cofre" role="img" aria-label={`Trancado: ${maos} de ${MAOS_PARA_O_MAPA} mãos neste spot`}>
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
