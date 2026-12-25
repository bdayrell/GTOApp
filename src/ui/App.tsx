import type { VNode } from 'preact'
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks'
import { dificuldadeDe } from '../domain/dificuldade.ts'
import { MAOS_DO_ESTUDO_DE_LEAK, type Leak } from '../domain/leaks.ts'
import type { Decisao } from '../domain/pontuacao.ts'
import { maosParaRever } from '../domain/rever.ts'
import { spotsSemBorda } from '../domain/sorteio.ts'
import { Menu, type Destino } from './componentes/Menu.tsx'
import { spotPorId, spots } from './dados.ts'
import { irPara, trocarPor, useRota } from './rota.ts'
import { acabou, comecar, estudoDe, guardarSessao, proxima, recuperarSessao, responder, type Configuracao, type Sessao } from './sessao.ts'
import { Ajustes } from './telas/Ajustes.tsx'
import { Evolucao } from './telas/Evolucao.tsx'
import { Inicio } from './telas/Inicio.tsx'
import { Resultado } from './telas/Resultado.tsx'
import { Spots } from './telas/Spots.tsx'
import { Treino } from './telas/Treino.tsx'
import { usePreferencias } from './usePreferencias.ts'
import { useProgresso } from './useProgresso.ts'

/** Um toque curto no acerto, dois no erro. Onde o aparelho não vibra, não faz nada. */
const vibrar = (d: Decisao) => navigator.vibrate?.(d.nota === 'erro' ? [25, 60, 25] : 12)

export function App() {
  const [tela, id] = useRota()
  const progresso = useProgresso()
  const [prefs, mudarPrefs] = usePreferencias()
  const [sessao, setSessao] = useState<Sessao | null>(recuperarSessao)
  // Junto com a tela, e não um instante depois: recarregar logo após encerrar não pode trazer a sessão de volta.
  useLayoutEffect(() => guardarSessao(sessao), [sessao])
  /** Os spots escolhidos em cada sessão jogada, para "Novo desafio" repetir a escolha. */
  const escolhidos = useRef(new Map<string, Configuracao['spots']>())

  const iniciar = (c: Configuracao) => {
    const nova = comecar(c)
    escolhidos.current.set(nova.id, c.spots)
    setSessao(nova)
  }
  const treinar = (c: Configuracao) => {
    iniciar(c)
    irPara('treino')
    irPara('treino/jogo')
  }
  const estudarLeak = (l: Leak) =>
    treinar({
      modo: 'estudo',
      spots: [spotPorId.get(l.spot)!],
      sorteio: { tipo: 'maos', maos: l.estudar },
      total: MAOS_DO_ESTUDO_DE_LEAK,
    })
  const encerrar = (s: Sessao) => {
    setSessao(null)
    trocarPor(s.decisoes.length > 0 ? `relatorio/${s.id}` : '')
  }

  const spot = id ? spotPorId.get(id) : undefined
  const salva = tela === 'relatorio' ? progresso.sessoes.find((s) => s.id === id) : undefined

  // Endereço sem conteúdo (ex.: página recarregada no meio do treino) volta ao início; o antigo "progresso" é a evolução.
  const destino =
    tela === 'progresso'
      ? ['evolucao', id].filter(Boolean).join('/')
      : (tela === 'treino' && !sessao) || (tela === 'relatorio' && !salva)
        ? ''
        : tela === 'spot' && !spot
          ? 'spots'
          : null
  useEffect(() => {
    // Ao encerrar, o endereço já mudou para o relatório e só falta a tela acompanhar.
    const aindaAqui = location.hash.startsWith(`#/${tela}`)
    if (destino !== null && aindaAqui) trocarPor(destino)
  }, [destino, tela])

  // Sem menu: treino e resultado.
  if (salva) {
    const jogados = escolhidos.current.get(salva.id) ?? spots.filter((s) => salva.decisoes.some((d) => d.spot === s.id))
    const erros = maosParaRever(salva.decisoes).filter((m) => spotPorId.has(m.spot))
    // Outro igual, para dar para comparar; depois de um estudo, o que está escolhido no início.
    const desafio =
      salva.modo === 'desafio' ? { total: salva.total ?? prefs.totalDesafio, n: dificuldadeDe(salva) } : { total: prefs.totalDesafio, n: prefs.nDesafio }
    const seguirCom = (c: Configuracao) => () => {
      iniciar(c)
      trocarPor('treino')
      irPara('treino/jogo')
    }
    return (
      <Resultado
        key={salva.id}
        sessao={salva}
        sessoes={progresso.sessoes}
        aviso={progresso.aviso}
        aoEstudarErros={
          erros.length > 0
            ? seguirCom({ modo: 'estudo', spots: jogados, sorteio: { tipo: 'rever', maos: erros }, total: null })
            : undefined
        }
        aoDesafiar={
          jogados.length > 0 && (desafio.n === 0 || spotsSemBorda(jogados).length === 0) ? seguirCom({ modo: 'desafio', spots: jogados, ...desafio }) : undefined
        }
      />
    )
  }
  if (tela === 'treino' && sessao) {
    const c = sessao.configuracao
    const seguir = (s: Sessao) => (acabou(s) ? encerrar(s) : setSessao(proxima(s)))
    return (
      <Treino
        sessao={sessao}
        pausado={id !== 'jogo'}
        prefs={prefs}
        aoPausar={() => history.back()}
        aoContinuar={() => irPara('treino/jogo')}
        aoResponder={(acao, ms) => {
          const nova = responder(sessao, acao, ms)
          const condicoes = c.modo === 'desafio' ? { total: c.total, n: c.n } : {}
          progresso.acrescentar([{ id: nova.id, inicio: nova.inicio, modo: c.modo, ...condicoes, decisoes: nova.decisoes }])
          if (prefs.vibrar) vibrar(nova.decisoes.at(-1)!)
          setSessao(nova)
        }}
        aoAvancar={() => seguir(sessao)}
        aoEncerrar={() => encerrar(sessao)}
      />
    )
  }

  const comMenu = (atual: Destino, conteudo: VNode) => (
    <>
      {conteudo}
      <Menu atual={atual} />
    </>
  )
  if (tela === 'spot' || tela === 'spots') {
    return comMenu(
      'spots',
      <Spots
        sessoes={progresso.sessoes}
        aberto={tela === 'spot' ? spot : undefined}
        // Sem borda não há mão difícil para sortear (C4): estuda com qualquer mão.
        aoEstudar={(s) => treinar(estudoDe([s], spotsSemBorda([s]).length > 0 ? { ...prefs, tipo: 'facil' } : prefs))}
      />,
    )
  }
  if (tela === 'evolucao') {
    return comMenu('evolucao', <Evolucao sessoes={progresso.sessoes} spotAberto={id} aoEstudarLeak={estudarLeak} />)
  }
  if (tela === 'ajustes') {
    return comMenu(
      'ajustes',
      <Ajustes
        prefs={prefs}
        aoMudar={mudarPrefs}
        sessoes={progresso.sessoes}
        aviso={progresso.aviso}
        aoImportar={progresso.acrescentar}
      />,
    )
  }
  return comMenu(
    '',
    <Inicio
      emAndamento={sessao}
      sessoes={progresso.sessoes}
      aviso={progresso.aviso}
      prefs={prefs}
      aoMudar={mudarPrefs}
      aoComecar={treinar}
      aoContinuar={() => {
        irPara('treino')
        irPara('treino/jogo')
      }}
      aoEstudarLeak={estudarLeak}
    />,
  )
}
