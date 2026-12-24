import { useEffect, useState } from 'preact/hooks'
import { spotPorId } from './dados.ts'
import { irPara, trocarPor, useRota } from './rota.ts'
import { acabou, comecar, proxima, responder, type Configuracao, type Sessao } from './sessao.ts'
import { Inicio } from './telas/Inicio.tsx'
import { Progresso, ProgressoNoSpot } from './telas/Progresso.tsx'
import { Relatorio } from './telas/Relatorio.tsx'
import { Treino } from './telas/Treino.tsx'
import { VerSpot } from './telas/VerSpot.tsx'
import { usePreferencias } from './usePreferencias.ts'
import { useProgresso } from './useProgresso.ts'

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
  const encerrar = (s: Sessao) => {
    setSessao(null)
    trocarPor(s.decisoes.length > 0 ? `relatorio/${s.id}` : '')
  }

  const spot = id ? spotPorId.get(id) : undefined
  const salva = tela === 'relatorio' ? progresso.sessoes.find((s) => s.id === id) : undefined

  // Endereço sem conteúdo (ex.: página recarregada no meio do treino): volta ao início.
  const perdida = (tela === 'treino' && !sessao) || (tela === 'relatorio' && !salva)
  useEffect(() => {
    // Ao encerrar, o endereço já mudou para o relatório e só falta a tela acompanhar.
    const aindaAqui = location.hash.startsWith(`#/${tela}`)
    if (perdida && aindaAqui) trocarPor('')
  }, [perdida, tela])

  if (tela === 'spot' && spot) return <VerSpot key={spot.id} spot={spot} />
  if (tela === 'progresso' && spot) {
    const treinarMaos = (maos: string[]) => {
      iniciar({ spots: [spot], modo: { tipo: 'maos', maos }, total: 20, prova: false, avancar: prefs.avancar })
      irPara('treino')
    }
    return <ProgressoNoSpot key={spot.id} spot={spot} sessoes={progresso.sessoes} aoTreinarMaos={treinarMaos} />
  }
  if (tela === 'progresso') {
    return <Progresso sessoes={progresso.sessoes} aviso={progresso.aviso} aoImportar={progresso.acrescentar} />
  }
  if (salva) {
    const repetir = ultimaConfiguracao && (() => {
      iniciar(ultimaConfiguracao)
      trocarPor('treino')
    })
    return <Relatorio key={salva.id} sessao={salva} aviso={progresso.aviso} aoRepetir={repetir ?? undefined} />
  }
  if (tela === 'treino' && sessao) {
    const seguir = (s: Sessao) => (acabou(s) ? encerrar(s) : setSessao(proxima(s)))
    return (
      <Treino
        sessao={sessao}
        rangeAberto={prefs.rangeAberto}
        aoAlternarRange={() => mudarPrefs({ rangeAberto: !prefs.rangeAberto })}
        aoResponder={(acao, ms) => {
          const nova = responder(sessao, acao, ms)
          // O modo prova de hoje é o que vira Desafio na R3 (T7); o resto é estudo.
          const modo = nova.configuracao.prova ? 'desafio' : 'estudo'
          progresso.acrescentar([{ id: nova.id, inicio: nova.inicio, modo, decisoes: nova.decisoes }])
          // Modo prova: sem nota, vem logo a próxima mão.
          if (nova.configuracao.prova) seguir(nova)
          else setSessao(nova)
        }}
        aoAvancar={() => seguir(sessao)}
        aoEncerrar={() => encerrar(sessao)}
      />
    )
  }
  return (
    <Inicio
      emAndamento={sessao}
      aviso={progresso.aviso}
      prefs={prefs}
      aoMudar={mudarPrefs}
      aoComecar={(c) => {
        iniciar(c)
        irPara('treino')
      }}
    />
  )
}
