import { useEffect, useState } from 'preact/hooks'
import { spotPorId } from './dados.ts'
import { irPara, trocarPor, useRota } from './rota.ts'
import { acabou, comecar, proxima, responder, type Configuracao, type Sessao } from './sessao.ts'
import { Inicio } from './telas/Inicio.tsx'
import { Progresso, ProgressoNoSpot } from './telas/Progresso.tsx'
import { Relatorio } from './telas/Relatorio.tsx'
import { Treino } from './telas/Treino.tsx'
import { VerSpot } from './telas/VerSpot.tsx'
import { useProgresso } from './useProgresso.ts'

export function App() {
  const [tela, id] = useRota()
  const progresso = useProgresso()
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
  if (tela === 'progresso' && spot) return <ProgressoNoSpot key={spot.id} spot={spot} sessoes={progresso.sessoes} />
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
    return (
      <Treino
        sessao={sessao}
        aoResponder={(acao, ms) => {
          const nova = responder(sessao, acao, ms)
          setSessao(nova)
          progresso.acrescentar([{ id: nova.id, inicio: nova.inicio, decisoes: nova.decisoes }])
        }}
        aoAvancar={() => (acabou(sessao) ? encerrar(sessao) : setSessao(proxima(sessao)))}
        aoEncerrar={() => encerrar(sessao)}
      />
    )
  }
  return (
    <Inicio
      emAndamento={sessao}
      aviso={progresso.aviso}
      aoComecar={(c) => {
        iniciar(c)
        irPara('treino')
      }}
    />
  )
}
