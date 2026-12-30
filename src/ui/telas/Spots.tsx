import { useEffect, useRef } from 'preact/hooks'
import type { Desafio, EstadoDoSpot } from '../../domain/jornada.ts'
import type { SessaoSalva } from '../../domain/progresso.ts'
import { perfilDaSerra } from '../../domain/serra.ts'
import type { SpotDeTreino } from '../../domain/spot-de-treino.ts'
import { DetalheDoSpot } from '../componentes/DetalheDoSpot.tsx'
import { FichaDoSpot, FichaEmAndamento } from '../componentes/FichaDoSpot.tsx'
import { Topo } from '../componentes/Topo.tsx'
import { noiteDo } from '../montanha.ts'
import { desenharSerra } from '../serra.ts'
import { useLargo } from '../useLargo.ts'
import { momentoDo } from './Jornada.tsx'

interface Props {
  sessoes: SessaoSalva[]
  estados: EstadoDoSpot[]
  /** O spot do endereço; ausente = só a lista. */
  aberto?: SpotDeTreino | undefined
  podeTreinar: (spot: SpotDeTreino) => boolean
  aoEstudar: (spot: SpotDeTreino) => void
  aoTreinarPasso: (spot: SpotDeTreino, passo: Desafio) => void
}

/** No celular, a lista e o spot são duas telas. No desktop ficam lado a lado, e a lista já abre no primeiro. */
export function Spots({ sessoes, estados, aberto, podeTreinar, aoEstudar, aoTreinarPasso }: Props) {
  const largo = useLargo()
  const spot = aberto ?? (largo ? estados[0]?.spot : undefined)
  const detalhe = spot && (
    <DetalheDoSpot
      key={spot.id}
      spot={spot}
      estado={estados.find((e) => e.spot.id === spot.id)}
      sessoes={sessoes}
      aoEstudar={podeTreinar(spot) ? () => aoEstudar(spot) : undefined}
      aoTreinarPasso={(passo) => aoTreinarPasso(spot, passo)}
    />
  )
  if (detalhe && !largo) {
    return (
      <main>
        <Topo titulo={spot.name} voltar="#/spots" />
        {detalhe}
      </main>
    )
  }
  return (
    <main class="spots">
      <Topo titulo="Spots" />
      <div class="lado-a-lado">
        <ol class="lista-spots">
          {estados.map((e) => (
            <Faixa key={e.spot.id} estado={e} aberto={e.spot.id === spot?.id} />
          ))}
        </ol>
        {detalhe}
      </div>
    </main>
  )
}

/** Conquistado é dia claro. */
const NOITE_DO_DOMINADO = -0.4
const SITUACAO = { nevoa: 'na névoa', aberto: 'em andamento', dominado: 'dominado' }

/** Uma faixa de paisagem por spot, sem legenda: o céu diz a que altura você está, e a névoa, o que falta abrir. */
function Faixa({ estado: { spot, ficha, estado, passos, feitos, atual, semTreinar, insane }, aberto }: { estado: EstadoDoSpot; aberto: boolean }) {
  const tela = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const desenhar = () => desenharSerra(tela.current!, [perfilDaSerra([spot])], 0, estado === 'dominado' ? NOITE_DO_DOMINADO : noiteDo(momentoDo(atual)))
    desenhar()
    const olheiro = new ResizeObserver(desenhar)
    olheiro.observe(tela.current!)
    return () => olheiro.disconnect()
  }, [spot, estado, atual])
  return (
    <li>
      <a class={`faixa ${estado} ${semTreinar ? 'fria' : ''}`} href={`#/spot/${spot.id}`} aria-current={aberto ? 'true' : undefined}>
        <canvas ref={tela} aria-hidden="true" />
        <span>
          <b>{spot.name}</b>
          {semTreinar && <small>{semTreinar} dias sem treino</small>}
          <span class="so-voz">, {insane ? 'dominado no Insane' : SITUACAO[estado]}</span>
        </span>
        <i>
          {estado === 'dominado' ? (
            <FichaDoSpot valor={ficha} tamanho={42} insane={insane} />
          ) : estado === 'aberto' ? (
            <FichaEmAndamento valor={ficha} tamanho={42} parte={feitos / passos.length} />
          ) : (
            <u />
          )}
        </i>
      </a>
    </li>
  )
}
