import { relatorioDaSessao } from '../../domain/relatorio.ts'
import { Topo } from '../componentes/Topo.tsx'
import { porcento, segundos } from '../formato.ts'
import type { Sessao } from '../sessao.ts'

export function FimDeSessao({ sessao }: { sessao: Sessao }) {
  const r = relatorioDaSessao(sessao.decisoes, sessao.configuracao.spots)
  return (
    <main>
      <Topo titulo="Fim da sessão" />
      <dl class="placar">
        <div>
          <dt>acertos</dt>
          <dd>{porcento(r.parcelaDeAcertos)}</dd>
        </div>
        <div class={r.errosGraves > 0 ? 'alerta' : ''}>
          <dt>{r.errosGraves === 1 ? 'erro grave' : 'erros graves'}</dt>
          <dd>{r.errosGraves}</dd>
        </div>
        <div>
          <dt>tempo médio</dt>
          <dd>{segundos(r.tempoMedioMs)}</dd>
        </div>
      </dl>
    </main>
  )
}
