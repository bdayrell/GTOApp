import type { VNode } from 'preact'
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks'
import { dificuldadeDe } from '../domain/dificuldade.ts'
import { leaks as leaksDe, type Leak } from '../domain/leaks.ts'
import type { Decisao } from '../domain/pontuacao.ts'
import type { SessaoSalva } from '../domain/progresso.ts'
import { gruposDeLeaks, maosDoReforcoDe, reforcoGeral } from '../domain/reforco.ts'
import { maosDoReforco, maosParaRever } from '../domain/rever.ts'
import { criarSorteador, spotsSemBorda } from '../domain/sorteio.ts'
import type { Banco } from '../storage/banco.ts'
import type { Preferencias } from '../storage/preferencias.ts'
import { Menu, type Destino } from './componentes/Menu.tsx'
import { spotPorId, spots } from './dados.ts'
import { irPara, trocarPor, useRota } from './rota.ts'
import { acabou, comecar, estudoDe, guardarSessao, novaSemente, paraSalvar, proxima, recuperarSessao, responder, type Configuracao, type Sessao } from './sessao.ts'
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

/** O treino de uma sessão de outro dia. Sem os spots dela, ou sem a borda que ele pedia, não há como repetir. */
function treinoDe(salva: SessaoSalva, prefs: Preferencias): Configuracao | undefined {
  const jogados = spots.filter((s) => salva.decisoes.some((d) => d.spot === s.id))
  const comBorda = spotsSemBorda(jogados).length === 0
  if (jogados.length === 0) return undefined
  if (salva.modo === 'estudo') return estudoDe(jogados, comBorda ? prefs : { ...prefs, tipo: 'facil' })
  const n = dificuldadeDe(salva)
  return comBorda || n === 0 ? { modo: 'desafio', spots: jogados, total: salva.total ?? prefs.totalDesafio, n } : undefined
}

export function App({ banco }: { banco: Banco }) {
  const [tela, id] = useRota()
  const progresso = useProgresso(banco)
  const [prefs, mudarPrefs] = usePreferencias()
  const [sessao, setSessao] = useState<Sessao | null>(recuperarSessao)
  // Junto com a tela, e não um instante depois: recarregar logo após encerrar não pode trazer a sessão de volta.
  useLayoutEffect(() => guardarSessao(sessao), [sessao])
  // Se o app fechou antes de a última mão chegar ao banco, ela ainda está na sessão recuperada.
  useEffect(() => {
    if (sessao && sessao.decisoes.length > 0) progresso.acrescentar(paraSalvar(sessao))
  }, [])
  /** O treino de cada sessão jogada, para "Treinar de novo". Estudar os erros guarda o treino em que eles saíram. */
  const treinos = useRef(new Map<string, Configuracao>())

  const iniciar = (c: Configuracao, treino = c) => {
    const nova = comecar(c)
    treinos.current.set(nova.id, treino)
    setSessao(nova)
  }
  const treinar = (c: Configuracao) => {
    iniciar(c)
    irPara('treino')
    irPara('treino/jogo')
  }
  const reforcar = (ls: Leak[]) =>
    treinar({
      modo: 'estudo',
      tipo: 'reforco',
      spots: [spotPorId.get(ls[0]!.spot)!],
      sorteio: { tipo: 'maos', maos: ls.flatMap((l) => l.estudar) },
      total: maosDoReforcoDe(ls),
    })
  const reforcarTudo = () => {
    const maos = reforcoGeral(gruposDeLeaks(leaksDe(progresso.sessoes, spots).abertos), spots, criarSorteador(novaSemente()))
    treinar({ modo: 'estudo', tipo: 'reforco', spots, sorteio: { tipo: 'rever', maos }, total: null })
  }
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
    const rever = maosDoReforco(salva.decisoes).filter((m) => spotPorId.has(m.spot))
    const reforco = spots.filter((s) => rever.some((m) => m.spot === s.id))
    const treino = treinos.current.get(salva.id) ?? treinoDe(salva, prefs)
    const seguirCom = (c: Configuracao) => () => {
      iniciar(c, treino ?? c)
      trocarPor('treino')
      irPara('treino/jogo')
    }
    return (
      <Resultado
        key={salva.id}
        sessao={salva}
        sessoes={progresso.sessoes}
        aviso={progresso.aviso}
        comErros={maosParaRever(salva.decisoes).some((m) => spotPorId.has(m.spot))}
        aoRever={rever.length > 0 ? seguirCom({ modo: 'estudo', tipo: 'reforco', spots: reforco, sorteio: { tipo: 'rever', maos: rever }, total: null }) : undefined}
        aoTreinarDeNovo={treino && seguirCom(treino)}
      />
    )
  }
  if (tela === 'treino' && sessao) {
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
          progresso.acrescentar(paraSalvar(nova))
          if (prefs.vibrar) vibrar(nova.decisoes.at(-1)!)
          setSessao(nova)
        }}
        aoOlhar={() => setSessao({ ...sessao, olhou: true })}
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
    return comMenu('evolucao', <Evolucao sessoes={progresso.sessoes} spotAberto={id} aoReforcar={reforcar} />)
  }
  if (tela === 'ajustes') {
    return comMenu(
      'ajustes',
      <Ajustes
        prefs={prefs}
        aoMudar={mudarPrefs}
        progresso={progresso}
        aoApagarTudo={() => {
          setSessao(null)
          progresso.apagarTudo()
        }}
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
      aoReforcar={reforcar}
      aoReforcarTudo={reforcarTudo}
    />,
  )
}
