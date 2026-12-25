import { useEffect } from 'preact/hooks'
import type { FichaDoJogador } from '../../domain/personagem.ts'
import type { Placar } from '../../domain/relatorio.ts'
import { Bicho } from './Personagens.tsx'
import { Tendencia } from './Tendencia.tsx'

interface Props {
  ficha: FichaDoJogador
  placar: Placar
  diferenca: number | null
  /** Faz a conta na frente de você: só na primeira vez que o resultado aparece. */
  revelar: boolean
  aoRevelar: () => void
}

const VOLTA = 2 * Math.PI * 94
const LASCAS = Array.from({ length: 8 }, (_, i) => i * 45)

/** Sua ficha na mesa: o anel conta os acertos, ela gira e para com o bicho para cima. Depois vem a explicação. */
export function Ficha({ ficha, placar, diferenca, revelar, aoRevelar }: Props) {
  useEffect(aoRevelar, [])
  return (
    <div class={`ficha-do-jogador ${ficha.quem} ${revelar ? 'revelar' : ''}`}>
      <div class="moeda">
        <svg class="anel-do-acerto" viewBox="0 0 200 200" aria-hidden="true">
          <circle cx="100" cy="100" r="94" />
          <circle class="feito" cx="100" cy="100" r="94" stroke-dasharray={`${placar.parcelaDeAcertos * VOLTA} ${VOLTA}`} />
        </svg>
        <div class="disco">
          <svg viewBox="0 0 100 100" aria-hidden="true">
            <circle cx="50" cy="50" r="50" class="borda" />
            {LASCAS.map((g) => (
              <rect key={g} x="44" y="0" width="12" height="10" rx="1.5" class="lasca" transform={`rotate(${g} 50 50)`} />
            ))}
            <circle cx="50" cy="50" r="40" class="fundo" />
          </svg>
          <Bicho quem={ficha.quem} />
        </div>
        <p class="placar" role="group" aria-label={`${placar.acertos} de ${placar.maos} acertos`}>
          <b style={{ '--ate': placar.acertos }}>
            <span class="so-voz">{placar.acertos}</span>
          </b>
          <span>/{placar.maos}</span>
          {diferenca !== null && <Tendencia diferenca={diferenca} />}
        </p>
      </div>
      <div class="leitura-do-jogador">
        <small>Hoje, na mesa: {ficha.nome}</small>
        <h2>{ficha.titulo}</h2>
        <p>{ficha.explica}</p>
      </div>
    </div>
  )
}
