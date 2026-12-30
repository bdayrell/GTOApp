import { MAOS_PARA_A_FREQUENCIA, frequenciaNaMesa, lerFrequencia } from '../../domain/frequencia.ts'
import type { Decisao } from '../../domain/pontuacao.ts'
import type { SpotDeTreino } from '../../domain/spot-de-treino.ts'
import { nomeDaAcao } from '../../domain/spot.ts'
import { porcento } from '../formato.ts'

/** Só em spot com call e raise. Sem nota: escolher sempre a melhor ação é certo, e isto é o passo seguinte. */
export function FrequenciaDeRaise({ spot, decisoes }: { spot: SpotDeTreino; decisoes: Decisao[] }) {
  if (!spot.actions.some((a) => a.id === 'call')) return null
  const f = frequenciaNaMesa(decisoes)
  const raise = nomeDaAcao(spot, spot.actions.find((a) => a.id !== 'fold' && a.id !== 'call')!.id).split(' ')[0]!
  if (f.maos < MAOS_PARA_A_FREQUENCIA) {
    return (
      <section class="secao">
        <h2>Frequência de {raise}</h2>
        <p class="sub">
          Aparece com {MAOS_PARA_A_FREQUENCIA} mãos em que você entrou no pote. Já são {f.maos}.
        </p>
      </section>
    )
  }
  const leitura = lerFrequencia(f)
  const texto = {
    menos: `Você dá menos ${raise} que o range. Nas mãos que misturam, arrisque mais.`,
    mais: `Você dá mais ${raise} que o range. Nas mãos que misturam, pague mais.`,
    'na medida': `Você dá ${raise} na medida do range.`,
  }
  return (
    <section class="secao">
      <h2>Frequência de {raise}</h2>
      <p class="sub">{leitura ? texto[leitura] : `Das mãos que você joga, quanto é ${raise} e quanto é call.`}</p>
      <div class="duas-barras">
        <Barra nome="Você" parte={f.voce} />
        <Barra nome="Range" parte={f.range} />
      </div>
    </section>
  )
}

/** O número some da ponta estreita demais para ele. */
const CABE = 0.14
const Barra = ({ nome, parte }: { nome: string; parte: number }) => (
  <div>
    <small>{nome}</small>
    <p role="img" aria-label={`${porcento(parte)} raise, ${porcento(1 - parte)} call`}>
      {parte > 0 && (
        <span class="raise" style={{ width: `${parte * 100}%`, padding: parte < CABE ? '0' : '0 0 0 12px' }}>
          {parte >= CABE && porcento(parte)}
        </span>
      )}
      {parte < 1 && <span class="call">{1 - parte >= CABE && porcento(1 - parte)}</span>}
    </p>
  </div>
)
