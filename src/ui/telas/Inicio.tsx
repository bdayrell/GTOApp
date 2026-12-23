import { spotsSemBorda } from '../../domain/sorteio.ts'
import type { Preferencias } from '../../storage/preferencias.ts'
import { Opcoes } from '../componentes/Opcoes.tsx'
import { spots } from '../dados.ts'
import type { Configuracao, Sessao } from '../sessao.ts'

interface Props {
  emAndamento: Sessao | null
  aviso?: string | undefined
  prefs: Preferencias
  aoMudar: (mudanca: Partial<Preferencias>) => void
  aoComecar: (c: Configuracao) => void
}

export function Inicio({ emAndamento, aviso, prefs, aoMudar, aoComecar }: Props) {
  const { tipo, n, total, correcao, avancar } = prefs
  const escolhidos = new Set(prefs.spots ?? spots.map((s) => s.id))
  const setEscolhidos = (ids: Set<string>) =>
    aoMudar({ spots: ids.size === spots.length && spots.every((s) => ids.has(s.id)) ? null : [...ids] })
  const setTipo = (v: Preferencias['tipo']) => aoMudar({ tipo: v })
  const setN = (v: number) => aoMudar({ n: v })
  const setTotal = (v: number) => aoMudar({ total: v })

  const selecionados = spots.filter((s) => escolhidos.has(s.id))
  const todos = selecionados.length === spots.length
  const semBorda = tipo === 'dificil' ? spotsSemBorda(selecionados) : []
  const impedimento =
    selecionados.length === 0
      ? 'Escolha pelo menos um spot.'
      : semBorda.length > 0
        ? `O modo difícil não funciona em ${semBorda.map((s) => s.name).join(', ')}: o range não tem borda.`
        : null

  const alternar = (id: string) => {
    const novo = new Set(escolhidos)
    if (!novo.delete(id)) novo.add(id)
    setEscolhidos(novo)
  }

  return (
    <main class="com-rodape">
      <div class="titulo-com-acao">
        <h1>Treino pré-flop</h1>
        <a class="botao-leve" href="#/progresso">
          Progresso
        </a>
      </div>
      {aviso && <p class="aviso" role="alert">{aviso}</p>}

      {emAndamento && (
        <a class="aviso" href="#/treino">
          Você tem uma sessão aberta com {emAndamento.decisoes.length}{' '}
          {emAndamento.decisoes.length === 1 ? 'mão jogada' : 'mãos jogadas'}. <b>Continuar</b>
        </a>
      )}

      <div class="titulo-com-acao">
        <h2>Spots</h2>
        <button type="button" class="texto" onClick={() => setEscolhidos(new Set(todos ? [] : spots.map((s) => s.id)))}>
          {todos ? 'Limpar' : 'Marcar todos'}
        </button>
      </div>
      <ul class="lista">
        {spots.map((s) => (
          <li key={s.id} class="linha">
            <label>
              <input type="checkbox" checked={escolhidos.has(s.id)} onChange={() => alternar(s.id)} />
              <span>
                <strong>{s.name}</strong>
                <small>
                  {s.stackBB}bb{s.tags.includes('exemplo') && ' · range de exemplo'}
                </small>
              </span>
            </label>
            <a class="botao-leve" href={`#/spot/${s.id}`} aria-label={`Ver range: ${s.name}`}>
              Ver range
            </a>
          </li>
        ))}
      </ul>

      <h2>Modo</h2>
      <Opcoes
        rotulo="Modo"
        valor={tipo}
        aoMudar={setTipo}
        opcoes={[
          { valor: 'facil', texto: 'Fácil' },
          { valor: 'dificil', texto: 'Difícil' },
        ]}
      />
      {tipo === 'facil' ? (
        <p class="ajuda">Qualquer mão do baralho, como na mesa.</p>
      ) : (
        <>
          <p class="ajuda">Só mãos perto da borda do range. Até que distância?</p>
          <Opcoes
            rotulo="Distância da borda"
            valor={n}
            aoMudar={setN}
            opcoes={[1, 2, 3].map((v) => ({ valor: v, texto: `N = ${v}` }))}
          />
        </>
      )}

      <h2>Mãos</h2>
      <Opcoes
        rotulo="Número de mãos"
        valor={total}
        aoMudar={setTotal}
        opcoes={[10, 25, 50, 0].map((v) => ({ valor: v, texto: v === 0 ? 'Livre' : String(v) }))}
      />

      <h2>Correção</h2>
      <Opcoes
        rotulo="Correção"
        valor={correcao}
        aoMudar={(v) => aoMudar({ correcao: v })}
        opcoes={[
          { valor: 'mao', texto: 'A cada mão' },
          { valor: 'fim', texto: 'No fim (prova)' },
        ]}
      />
      {correcao === 'mao' ? (
        <label class="linha chave">
          <input type="checkbox" checked={avancar} onChange={() => aoMudar({ avancar: !avancar })} />
          <span>
            <strong>Avançar sozinho</strong>
            <small>Acerto segue em 1 s. Erro espera 3 s, e dá para pausar.</small>
          </span>
        </label>
      ) : (
        <p class="ajuda">Sem nota a cada mão e sem range à vista. Tudo aparece no relatório do fim.</p>
      )}

      <div class="rodape">
        {impedimento && <p role="alert">{impedimento}</p>}
        <button
          type="button"
          class="principal"
          disabled={impedimento !== null}
          onClick={() =>
            aoComecar({
              spots: selecionados,
              modo: tipo === 'facil' ? { tipo } : { tipo, n },
              total: total === 0 ? null : total,
              prova: correcao === 'fim',
              avancar,
            })
          }
        >
          Treinar
        </button>
      </div>
    </main>
  )
}
