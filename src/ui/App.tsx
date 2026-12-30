import type { VNode } from 'preact'
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks'
import { dificuldadeDe } from '../domain/dificuldade.ts'
import { anterioresDaTravessia, avaliarPasso, estadoDaJornada, focoDaJornada, nomeDoPasso, type Desafio, type Passo } from '../domain/jornada.ts'
import { leaks as leaksDe, type Leak } from '../domain/leaks.ts'
import type { Decisao } from '../domain/pontuacao.ts'
import type { SessaoSalva } from '../domain/progresso.ts'
import { gruposDeLeaks, maosDoReforcoDe, reforcoGeral } from '../domain/reforco.ts'
import { maosDoReforco, maosParaRever } from '../domain/rever.ts'
import { criarSorteador, spotsSemBorda } from '../domain/sorteio.ts'
import type { Banco } from '../storage/banco.ts'
import type { Preferencias } from '../storage/preferencias.ts'
import { Menu, type Destino } from './componentes/Menu.tsx'
import type { SpotDeTreino } from '../domain/spot-de-treino.ts'
import { jornada, spotPorId, spots } from './dados.ts'
import { irPara, trocarPor, useRota } from './rota.ts'
import { acabou, comecar, estudoDe, guardarSessao, novaSemente, paraSalvar, proxima, recuperarSessao, responder, totalDeMaos, treinoDoPasso, type Configuracao, type Sessao } from './sessao.ts'
import { Ajustes } from './telas/Ajustes.tsx'
import { Evolucao } from './telas/Evolucao.tsx'
import { Jornada } from './telas/Jornada.tsx'
import { Resultado, type PassoJogado } from './telas/Resultado.tsx'
import { Spots } from './telas/Spots.tsx'
import { Treino } from './telas/Treino.tsx'
import { TreinoLivre } from './telas/TreinoLivre.tsx'
import { usePreferencias } from './usePreferencias.ts'
import { useProgresso } from './useProgresso.ts'

/** Um toque curto no acerto, dois no erro. Onde o aparelho não vibra, não faz nada. */
const vibrar = (d: Decisao) => navigator.vibrate?.(d.nota === 'erro' ? [25, 60, 25] : 12)

/** Do passo vencido para o próximo, no mesmo spot. */
const CONVITE: Record<Passo, string> = {
  base: 'Voltar à base',
  'base-2': 'Próxima parte',
  subida: 'Começar a subida',
  cume: 'Rumo ao cume',
  travessia: 'Fazer a travessia',
}

/** O treino de uma sessão de outro dia. Sem os spots dela, ou sem a borda que ele pedia, não há como repetir. */
function treinoDe(salva: SessaoSalva, prefs: Preferencias): Configuracao | undefined {
  const doPasso = salva.passo && spotPorId.get(salva.passo.spot)
  if (doPasso) return passoDaJornada(doPasso, salva.passo!.passo as Desafio, [salva])
  const jogados = spots.filter((s) => salva.decisoes.some((d) => d.spot === s.id))
  const comBorda = spotsSemBorda(jogados).length === 0
  if (jogados.length === 0) return undefined
  if (salva.modo === 'estudo') return estudoDe(jogados, comBorda ? prefs : { ...prefs, tipo: 'facil' })
  const n = dificuldadeDe(salva)
  return comBorda || n === 0 ? { modo: 'desafio', spots: jogados, total: salva.total ?? prefs.totalDesafio, n } : undefined
}

const passoDaJornada = (spot: SpotDeTreino, passo: Desafio, sessoes: SessaoSalva[]) =>
  treinoDoPasso(passo, spot, anterioresDaTravessia(spot.id, jornada, spots, sessoes))

export function App({ banco }: { banco: Banco }) {
  const [tela, id] = useRota()
  const progresso = useProgresso(banco)
  const [prefs, mudarPrefs] = usePreferencias()
  const [sessao, setSessao] = useState<Sessao | null>(recuperarSessao)
  // Junto com a tela, e não um instante depois: recarregar logo após encerrar não pode trazer a sessão de volta.
  useLayoutEffect(() => guardarSessao(sessao), [sessao])
  /** O passo é vencido na última resposta, e não ao abrir o resultado: fechar o app ali não o perde. */
  const guardar = (s: Sessao) => {
    progresso.acrescentar(paraSalvar(s))
    const { passo } = s.configuracao
    if (passo && acabou(s) && avaliarPasso(passo.passo, passo.spot, s.decisoes)?.venceu) {
      progresso.vencer([{ id: `${passo.spot}/${passo.passo}`, ...passo, em: s.decisoes.at(-1)!.em, sessao: s.id }])
    }
  }
  // Se o app fechou antes de a última mão chegar ao banco, ela ainda está na sessão recuperada.
  useEffect(() => {
    if (sessao && sessao.decisoes.length > 0) guardar(sessao)
  }, [])
  /** O treino de cada sessão jogada, para "Treinar de novo". Estudar os erros guarda o treino em que eles saíram. */
  const treinos = useRef(new Map<string, Configuracao>())

  const iniciar = (c: Configuracao, treino = c) => {
    const nova = comecar(c)
    treinos.current.set(nova.id, treino)
    setSessao(nova)
  }
  const estados = useMemo(() => estadoDaJornada(jornada, spots, progresso.passos, progresso.sessoes, Date.now()), [progresso.passos, progresso.sessoes])
  const foco = focoDaJornada(estados)
  /** Os que a jornada já abriu; com a chave de Ajustes, todos. Spot de fora da jornada nunca fecha. */
  const abertos = useMemo(
    () => spots.filter((s) => prefs.todosAbertos || estados.find((e) => e.spot === s)?.estado !== 'nevoa'),
    [estados, prefs.todosAbertos],
  )
  const grupos = useMemo(() => gruposDeLeaks(leaksDe(progresso.sessoes, abertos).abertos), [progresso.sessoes, abertos])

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
    const maos = reforcoGeral(grupos, abertos, criarSorteador(novaSemente()))
    treinar({ modo: 'estudo', tipo: 'reforco', spots: abertos, sorteio: { tipo: 'rever', maos }, total: null })
  }
  const treinarPasso = (spot: SpotDeTreino, passo: Desafio) => treinar(passoDaJornada(spot, passo, progresso.sessoes))
  const continuar = () => {
    irPara('treino')
    irPara('treino/jogo')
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
    // O reforço dos erros guarda o treino em que eles saíram; um passo novo é ele mesmo.
    const seguirCom = (c: Configuracao, novo = false) => () => {
      iniciar(c, novo ? c : (treino ?? c))
      trocarPor('treino')
      irPara('treino/jogo')
    }
    const passoJogado = ((): PassoJogado | undefined => {
      const doSpot = estados.find((e) => e.spot.id === salva.passo?.spot)
      const passo = salva.passo?.passo as Desafio
      const avaliacao = doSpot && avaliarPasso(passo, doSpot.spot.id, salva.decisoes)
      if (!avaliacao) return undefined
      const jogado = { nome: nomeDoPasso(passo), avaliacao }
      const { atual, spot } = doSpot
      if (!avaliacao.venceu || passo === 'insane') return jogado
      if (atual) return { ...jogado, proximo: { texto: CONVITE[atual], aoIr: seguirCom(passoDaJornada(spot, atual, progresso.sessoes), true) } }
      return { ...jogado, dominou: passo === doSpot.passos.at(-1) ? spot.name : undefined, proximo: { texto: foco.spot === spot ? 'Ver do alto' : 'Próxima montanha', aoIr: () => irPara('') } }
    })()
    return (
      <Resultado
        passo={passoJogado}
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
          guardar(nova)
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
        estados={estados}
        aberto={tela === 'spot' ? spot : undefined}
        podeTreinar={(s) => abertos.includes(s)}
        aoTreinarPasso={treinarPasso}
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
  if (tela === 'livre') {
    return comMenu(
      '',
      <TreinoLivre
        spots={abertos}
        emAndamento={(sessao?.configuracao.tipo ?? 'livre') === 'livre' ? sessao : null}
        sessoes={progresso.sessoes}
        aviso={progresso.aviso}
        prefs={prefs}
        aoMudar={mudarPrefs}
        aoComecar={treinar}
        aoContinuar={continuar}
      />,
    )
  }
  const passoParado = sessao?.configuracao.passo
  const doFoco = passoParado?.spot === foco.spot.id && passoParado.passo === foco.atual
  return comMenu(
    '',
    <Jornada
      estados={estados}
      foco={foco}
      grupos={grupos}
      aviso={progresso.aviso}
      parado={
        sessao && {
          tipo: doFoco ? 'passo' : sessao.configuracao.tipo === 'reforco' ? 'reforco' : 'livre',
          feitas: sessao.decisoes.length,
          total: totalDeMaos(sessao),
        }
      }
      aoTreinar={(passo) => treinarPasso(foco.spot, passo)}
      aoContinuar={continuar}
      aoReforcar={reforcar}
      aoReforcarTudo={reforcarTudo}
      aoTreinarLivre={() => irPara('livre')}
    />,
  )
}
