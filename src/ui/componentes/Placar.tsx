import type { Placar as Dados } from '../../domain/relatorio.ts'
import { porcento, segundos } from '../formato.ts'

export function Placar({ dados }: { dados: Dados }) {
  return (
    <dl class="placar">
      <div>
        <dt>acertos</dt>
        <dd>{porcento(dados.parcelaDeAcertos)}</dd>
      </div>
      <div class={dados.errosGrosseiros > 0 ? 'alerta' : ''}>
        <dt>{dados.errosGrosseiros === 1 ? 'erro grosseiro' : 'erros grosseiros'}</dt>
        <dd>{dados.errosGrosseiros}</dd>
      </div>
      <div>
        <dt>tempo médio</dt>
        <dd>{segundos(dados.tempoMedioMs)}</dd>
      </div>
    </dl>
  )
}
