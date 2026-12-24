import { useState } from 'preact/hooks'
import type { SessaoSalva } from '../../domain/progresso.ts'
import { relatorioDaSessao, type MaoParaEstudar } from '../../domain/relatorio.ts'
import { nomeDaAcao } from '../../domain/spot.ts'
import { Legenda, textoDasFrequencias } from '../componentes/Frequencias.tsx'
import { Grade, fundoDaMao } from '../componentes/Grade.tsx'
import { Placar } from '../componentes/Placar.tsx'
import { Tendencia } from '../componentes/Tendencia.tsx'
import { Topo } from '../componentes/Topo.tsx'
import { spotPorId, spots } from '../dados.ts'
import { plural, segundos } from '../formato.ts'

const MOTIVO = { grosseiro: 'erro grosseiro', marginal: 'erro marginal', lento: 'acerto lento' }

function LinhaDeEstudo({ item }: { item: MaoParaEstudar }) {
  const [aberta, setAberta] = useState(false)
  const spot = spotPorId.get(item.spot)
  if (!spot) return null
  const resumo =
    item.motivo === 'lento'
      ? `levou ${segundos(item.ms)}`
      : `você: ${item.acoesErradas.map((a) => nomeDaAcao(spot, a)).join(', ')}` +
        (item.vezes > 1 ? ` · errou ${item.erros} de ${item.vezes}` : '')
  return (
    <li>
      <button type="button" class="estudo" aria-expanded={aberta} onClick={() => setAberta(!aberta)}>
        <b class="mao">{item.mao}</b>
        <span>
          <span class={item.motivo === 'lento' ? '' : 'errou'}>{MOTIVO[item.motivo]}</span> · {resumo}
          <small class="bloco">
            {spot.name}: {textoDasFrequencias(spot, spot.simples[item.mao]!)}
          </small>
        </span>
        <span aria-hidden="true">{aberta ? '−' : '+'}</span>
      </button>
      {aberta && (
        <div class="estudo-grade">
          <Legenda spot={spot} />
          <Grade
            rotulo={`Range: ${spot.name}, mão ${item.mao} em destaque`}
            destaque={item.mao}
            celula={(m) => ({ fundo: fundoDaMao(spot.simples[m]!) })}
          />
        </div>
      )}
    </li>
  )
}

interface Props {
  sessao: SessaoSalva
  aviso?: string | undefined
  /** Ausente quando a página foi recarregada e a configuração se perdeu. */
  aoRepetir?: (() => void) | undefined
}

export function Relatorio({ sessao, aviso, aoRepetir }: Props) {
  const r = relatorioDaSessao(sessao.decisoes, spots)
  return (
    <main class="com-rodape">
      <Topo titulo={`Fim da sessão: ${plural(r.maos, 'mão', 'mãos')}`} voltar="#/" />
      {aviso && <p class="aviso" role="alert">{aviso}</p>}
      <Placar dados={r} />

      <h2>Para que lado você erra</h2>
      <ul class="frases">
        {r.porSpot.map((s) => {
          const maior = s.direcoes[0]?.quantidade
          const outras = s.direcoes.filter((d) => d.quantidade !== maior)
          return (
            <li key={s.spot}>
              {s.frase}
              <small class="bloco">
                {s.acertos} de {plural(s.maos, 'mão certa', 'mãos certas')}
                {outras.length > 0 &&
                  ` · outros erros: ${outras.map((d) => `${d.quantidade} ${d.direcao}`).join(', ')}`}
              </small>
              <Tendencia dados={s.tendencia} />
            </li>
          )
        })}
      </ul>

      <h2>Mãos para estudar</h2>
      {r.estudar.length === 0 ? (
        <p class="ajuda">Nenhum erro e nenhum acerto lento nesta sessão.</p>
      ) : (
        <ul class="lista">
          {r.estudar.map((e) => (
            <LinhaDeEstudo key={`${e.spot}/${e.mao}`} item={e} />
          ))}
        </ul>
      )}

      <div class="rodape">
        {aoRepetir ? (
          <button type="button" class="principal" onClick={aoRepetir}>
            Treinar de novo
          </button>
        ) : (
          <a class="principal" href="#/">
            Novo treino
          </a>
        )}
      </div>
    </main>
  )
}
