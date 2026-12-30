import { useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks'
import { apelidosDosSpots } from '../../domain/apelidos.ts'
import { DIFICULDADES } from '../../domain/dificuldade.ts'
import { MAOS_DO_TREINO } from '../../domain/quantidade.ts'
import { spotsMarcados } from '../../domain/selecao.ts'
import { perfilDaSerra } from '../../domain/serra.ts'
import type { SpotDeTreino } from '../../domain/spot-de-treino.ts'
import type { Preferencias } from '../../storage/preferencias.ts'
import { FichaDoSpot } from '../componentes/FichaDoSpot.tsx'
import { IconeAnterior, IconeTreinar } from '../componentes/Icones.tsx'
import { jornada, spots as todosOsSpots } from '../dados.ts'
import { plural } from '../formato.ts'
import { coresDaBase, desenharMontanha, type Momento } from '../montanha.ts'
import { treinoLivre, type Configuracao } from '../sessao.ts'
import { AnelDoParado, type Parado } from './Jornada.tsx'

interface Props {
  /** Só os que já abriram na jornada. */
  spots: SpotDeTreino[]
  /** A montanha do Início, vista da base. */
  cenario: { spot: SpotDeTreino; momento: Momento }
  /** O treino livre que ficou no meio. */
  parado: Parado | null
  aviso?: string | undefined
  prefs: Preferencias
  aoMudar: (mudanca: Partial<Preferencias>) => void
  aoContinuar: () => void
  aoComecar: (c: Configuracao) => void
}

/** De todos, para o nome curto não mudar quando um spot novo abre. */
const APELIDOS = apelidosDosSpots(todosOsSpots)
const FICHAS = new Map(jornada.map((p) => [p.spot, p.ficha]))

/** Quantas fichas em cada fileira: a do meio é a mais larga, como a mesa. */
const FILEIRAS: Record<number, number[]> = { 5: [3, 2], 6: [3, 3], 7: [2, 3, 2], 8: [2, 4, 2], 9: [3, 4, 2], 10: [3, 4, 3] }
function emFileiras<T>(itens: T[]): T[][] {
  const tamanhos = itens.length <= 4 ? [itens.length] : (FILEIRAS[itens.length] ?? Array<number>(Math.ceil(itens.length / 4)).fill(4))
  let de = 0
  return tamanhos.map((n) => itens.slice(de, (de += n)))
}

/** A mesa da base da montanha: cada spot aberto é uma ficha em cima dela. Tocar põe ou tira a ficha do treino. */
export function TreinoLivre({ spots, cenario, parado, aviso, prefs, aoMudar, aoComecar, aoContinuar }: Props) {
  const [marcados, setMarcados] = useState(() => spotsMarcados(spots, prefs.spots))
  /** Mexeu em alguma coisa: o ▶ começa outro treino, em vez de continuar o que parou. */
  const [mudou, setMudou] = useState(false)
  const continua = mudou ? null : parado

  const tela = useRef<HTMLCanvasElement>(null)
  const perfil = useMemo(() => perfilDaSerra([cenario.spot]), [cenario.spot])
  useLayoutEffect(() => {
    const desenhar = () => desenharMontanha(tela.current!, { perfil, momento: cenario.momento, aqui: 0, alvo: null, paradas: [] })
    desenhar()
    const olheiro = new ResizeObserver(desenhar)
    olheiro.observe(tela.current!)
    return () => olheiro.disconnect()
  }, [perfil, cenario.momento])

  const alternar = (spot: SpotDeTreino) => {
    const novos = spots.filter((s) => (s === spot ? !marcados.includes(s) : marcados.includes(s)))
    setMarcados(novos)
    setMudou(true)
    // Mesa vazia não é uma escolha: na próxima vez vale a última que tinha ficha.
    if (novos.length > 0) aoMudar({ spots: novos.length === spots.length ? null : novos.map((s) => s.id) })
  }
  const ajustar = (mudanca: Partial<Preferencias>) => {
    aoMudar(mudanca)
    setMudou(true)
  }

  const { borda, lado, feltro, chao } = coresDaBase(cenario.momento)
  return (
    <main class="livre" style={{ '--borda': borda, '--lado': lado, '--feltro-daqui': feltro, '--chao': chao }}>
      <canvas ref={tela} aria-hidden="true" />
      <header>
        <a href="#/" aria-label="Voltar ao Início">
          <IconeAnterior />
        </a>
        <h1>{marcados.length === 1 ? marcados[0]!.name : marcados.length === 0 ? 'Escolha um spot' : plural(marcados.length, 'spot', 'spots')}</h1>
      </header>
      {aviso && <p class="recado" role="alert">{aviso}</p>}
      <div class="mesa-da-base">
        <i />
        <div class="monte" role="group" aria-label="Spots" data-fileiras={emFileiras(spots).length}>
          {emFileiras(spots).map((fileira) => (
            <div key={fileira[0]!.id}>
              {fileira.map((s) => (
                <button key={s.id} type="button" role="checkbox" aria-checked={marcados.includes(s)} aria-label={s.name} onClick={() => alternar(s)}>
                  <FichaDoSpot valor={FICHAS.get(s.id) ?? 0} tamanho={50} />
                  <span>{APELIDOS.get(s.id)}</span>
                </button>
              ))}
            </div>
          ))}
        </div>
      </div>
      <div class="ajustes-da-mesa">
        <button
          type="button"
          class="ir"
          aria-label={continua ? 'Continuar' : 'Iniciar'}
          disabled={marcados.length === 0}
          onClick={() => (continua ? aoContinuar() : aoComecar(treinoLivre(marcados, prefs)))}
        >
          {continua && <AnelDoParado parado={continua} />}
          <IconeTreinar />
        </button>
        <div class="fila" role="group" aria-label="Dificuldade">
          {DIFICULDADES.map(({ valor, nome }) => (
            <button key={valor} type="button" aria-pressed={valor === prefs.dificuldade} onClick={() => ajustar({ dificuldade: valor })}>
              {nome}
            </button>
          ))}
        </div>
        <div class="fila" role="group" aria-label="Mãos">
          <small aria-hidden="true">Mãos</small>
          {MAOS_DO_TREINO.map((n) => (
            <button key={n} type="button" aria-label={n ? `${n} mãos` : 'Até eu parar'} aria-pressed={n === prefs.total} onClick={() => ajustar({ total: n })}>
              {n || '∞'}
            </button>
          ))}
        </div>
      </div>
    </main>
  )
}
