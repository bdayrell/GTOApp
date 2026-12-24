import type { Carta } from '../../domain/maos.ts'
import type { Decisao } from '../../domain/pontuacao.ts'
import type { SpotDeTreino } from '../../domain/spot-de-treino.ts'
import { nomeDaAcao } from '../../domain/spot.ts'
import { segundos } from '../formato.ts'
import { Cartas } from './Cartas.tsx'
import { Legenda, textoDasFrequencias } from './Frequencias.tsx'
import { Grade, fundoDaMao } from './Grade.tsx'

function titulo(d: Decisao): string {
  if (d.nota === 'melhor') return '✓✓ Melhor ação'
  if (d.nota === 'aceita') return '✓ Ação aceita'
  return d.gravidade === 'grosseiro' ? '✗ Erro grosseiro' : '✗ Erro marginal'
}

interface Props {
  spot: SpotDeTreino
  decisao: Decisao
  cartas: [Carta, Carta]
}

export function Feedback({ spot, decisao, cartas }: Props) {
  return (
    <section class="feedback">
      <div class="resultado" role="status">
        <Cartas cartas={cartas} pequenas />
        <div>
          <strong class={decisao.nota === 'erro' ? 'errou' : 'acertou'}>{titulo(decisao)}</strong>
          <span>
            Você: {nomeDaAcao(spot, decisao.acao)}
            {decisao.lento && ` · acerto lento (${segundos(decisao.ms)})`}
          </span>
          <span>
            {decisao.mao} no range: {textoDasFrequencias(spot, spot.simples[decisao.mao]!)}
          </span>
        </div>
      </div>
      <Grade
        rotulo={`Range: ${spot.name}, mão ${decisao.mao} em destaque`}
        destaque={decisao.mao}
        celula={(m) => ({ fundo: fundoDaMao(spot.simples[m]!) })}
      />
      <Legenda spot={spot} />
    </section>
  )
}
