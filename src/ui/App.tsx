import type { VNode } from 'preact'
import { useEffect, useState } from 'preact/hooks'
import type { Mao } from '../domain/maos.ts'
import type { Decisao } from '../domain/pontuacao.ts'
import { Menu, type Destino } from './componentes/Menu.tsx'
import { spotPorId } from './dados.ts'
import { irPara, trocarPor, useRota } from './rota.ts'
import { acabou, comecar, proxima, responder, type Configuracao, type Sessao } from './sessao.ts'
import { Ajustes } from './telas/Ajustes.tsx'
import { Inicio } from './telas/Inicio.tsx'
import { Progresso, ProgressoNoSpot } from './telas/Progresso.tsx'
import { Relatorio } from './telas/Relatorio.tsx'
import { Spots } from './telas/Spots.tsx'
import { Treino } from './telas/Treino.tsx'
import { VerSpot } from './telas/VerSpot.tsx'
import { usePreferencias } from './usePreferencias.ts'
import { useProgresso } from './useProgresso.ts'

/** Um toque curto no acerto, dois no erro. Onde o aparelho não vibra, não faz nada. */
const vibrar = (d: Decisao) => navigator.vibrate?.(d.nota === 'erro' ? [25, 60, 25] : 12)

export function App() {
  const [tela, id] = useRota()
  const progresso = useProgresso()
  const [prefs, mudarPrefs] = usePreferencias()
  const [sessao, setSessao] = useState<Sessao | null>(null)
  const [ultimaConfiguracao, setUltimaConfiguracao] = useState<Configuracao | null>(null)

  const iniciar = (c: Configuracao) => {
    setUltimaConfiguracao(c)
    setSessao(comecar(c))
  }
  const treinar = (c: Configuracao) => {
    iniciar(c)
    irPara('treino')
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
        : null
  useEffect(() => {
    // Ao encerrar, o endereço já mudou para o relatório e só falta a tela acompanhar.
    const aindaAqui = location.hash.startsWith(`#/${tela}`)
    if (destino !== null && aindaAqui) trocarPor(destino)
  }, [destino, tela])

  // Sem menu: treino e resultado.
  if (salva) {
    const repetir = ultimaConfiguracao && (() => {
      iniciar(ultimaConfiguracao)
      trocarPor('treino')
    })
    return <Relatorio key={salva.id} sessao={salva} aviso={progresso.aviso} aoRepetir={repetir ?? undefined} />
  }
  if (tela === 'treino' && sessao) {
    const { modo } = sessao.configuracao
    const seguir = (s: Sessao) => (acabou(s) ? encerrar(s) : setSessao(proxima(s)))
    return (
      <Treino
        sessao={sessao}
        rangeAberto={prefs.rangeAberto}
        aoAlternarRange={() => mudarPrefs({ rangeAberto: !prefs.rangeAberto })}
        aoResponder={(acao, ms) => {
          const nova = responder(sessao, acao, ms)
          progresso.acrescentar([{ id: nova.id, inicio: nova.inicio, modo, decisoes: nova.decisoes }])
          // Desafio: sem nota, nem na vibração; vem logo a próxima mão.
          if (modo === 'desafio') return seguir(nova)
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
  if (tela === 'spot' && spot) return comMenu('spots', <VerSpot key={spot.id} spot={spot} />)
  if (tela === 'spots') return comMenu('spots', <Spots />)
  if (tela === 'evolucao' && spot) {
    const treinarMaos = (maos: Mao[]) =>
      treinar({ modo: 'estudo', spots: [spot], sorteio: { tipo: 'maos', maos }, total: 20, avancar: prefs.avancar })
    return comMenu(
      'evolucao',
      <ProgressoNoSpot key={spot.id} spot={spot} sessoes={progresso.sessoes} aoTreinarMaos={treinarMaos} />,
    )
  }
  if (tela === 'evolucao') return comMenu('evolucao', <Progresso sessoes={progresso.sessoes} />)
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
    />,
  )
}
