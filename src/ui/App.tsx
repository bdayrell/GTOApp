import { useEffect, useState } from 'preact/hooks'
import { spotPorId } from './dados.ts'
import { irPara, trocarPor, useRota } from './rota.ts'
import { acabou, comecar, proxima, responder, type Sessao } from './sessao.ts'
import { FimDeSessao } from './telas/FimDeSessao.tsx'
import { Inicio } from './telas/Inicio.tsx'
import { Treino } from './telas/Treino.tsx'
import { VerSpot } from './telas/VerSpot.tsx'

export function App() {
  const [tela, id] = useRota()
  const [sessao, setSessao] = useState<Sessao | null>(null)
  const [encerrada, setEncerrada] = useState<Sessao | null>(null)

  const encerrar = (s: Sessao) => {
    setSessao(null)
    if (s.decisoes.length === 0) return trocarPor('')
    setEncerrada(s)
    trocarPor('relatorio')
  }

  // Endereço de treino ou relatório sem sessão (ex.: página recarregada): volta ao início.
  const perdida = (tela === 'treino' && !sessao && !encerrada) || (tela === 'relatorio' && !encerrada)
  useEffect(() => {
    if (perdida) trocarPor('')
  }, [perdida])

  const spot = id ? spotPorId.get(id) : undefined
  if (tela === 'spot' && spot) return <VerSpot key={spot.id} spot={spot} />
  if (tela === 'relatorio' && encerrada) return <FimDeSessao sessao={encerrada} />
  if (tela === 'treino' && sessao) {
    return (
      <Treino
        sessao={sessao}
        aoResponder={(acao, ms) => setSessao(responder(sessao, acao, ms))}
        aoAvancar={() => (acabou(sessao) ? encerrar(sessao) : setSessao(proxima(sessao)))}
        aoEncerrar={() => encerrar(sessao)}
      />
    )
  }
  return (
    <Inicio
      emAndamento={sessao}
      aoComecar={(c) => {
        setSessao(comecar(c))
        irPara('treino')
      }}
    />
  )
}
