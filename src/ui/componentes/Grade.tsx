import { TAMANHO, TODAS_AS_MAOS, type Mao } from '../../domain/maos.ts'
import type { Frequencias, IdAcao } from '../../domain/spot.ts'

/** Da mais agressiva para a menos: ordem das faixas numa célula mista. */
const FAIXAS: IdAcao[] = ['raise', 'call', 'fold']

export function fundoDaMao(f: Frequencias): string {
  let acumulado = 0
  const faixas = FAIXAS.filter((a) => (f[a] ?? 0) > 0).map((a) => {
    const de = acumulado
    acumulado += f[a]! * 100
    return `var(--${a}) ${de}% ${acumulado}%`
  })
  return `linear-gradient(to right, ${faixas.join(', ')})`
}

interface Props {
  rotulo: string
  /** Aparência de cada célula: cor de fundo e, se quiser, classe extra. */
  celula: (mao: Mao) => { fundo: string; classe?: string; descricao?: string }
  destaque?: Mao | null
  aoTocar?: (mao: Mao) => void
}

const SETAS: Record<string, [linha: number, coluna: number]> = {
  ArrowUp: [-1, 0],
  ArrowDown: [1, 0],
  ArrowLeft: [0, -1],
  ArrowRight: [0, 1],
}

/** Tab entra na grade uma vez só; dentro dela, as setas andam de mão em mão. */
function andar(e: KeyboardEvent & { currentTarget: HTMLElement }) {
  const passo = SETAS[e.key]
  if (!passo) return
  e.preventDefault()
  const celulas = [...e.currentTarget.children] as HTMLElement[]
  const i = celulas.indexOf(e.target as HTMLElement)
  const [linha, coluna] = [Math.floor(i / TAMANHO) + passo[0], (i % TAMANHO) + passo[1]]
  if (linha < 0 || coluna < 0 || linha >= TAMANHO || coluna >= TAMANHO) return
  const nova = celulas[linha * TAMANHO + coluna]!
  nova.focus()
  nova.click()
}

/** Grade 13x13. Só desenha: quem usa decide a cor de cada célula. */
export function Grade({ rotulo, celula, destaque, aoTocar }: Props) {
  return (
    <div class={`grade ${destaque ? 'com-destaque' : ''}`} role="group" aria-label={rotulo} onKeyDown={aoTocar && andar}>
      {TODAS_AS_MAOS.map((mao) => {
        const { fundo, classe = '', descricao } = celula(mao)
        const aparencia = {
          'data-mao': mao,
          class: `celula ${classe} ${mao === destaque ? 'destaque' : ''}`,
          style: { background: fundo },
        }
        if (!aoTocar) return <span key={mao} {...aparencia}>{mao}</span>
        return (
          <button
            key={mao}
            type="button"
            tabIndex={mao === (destaque ?? TODAS_AS_MAOS[0]) ? 0 : -1}
            aria-pressed={mao === destaque}
            aria-label={descricao ? `${mao}: ${descricao}` : mao}
            onClick={() => aoTocar(mao)}
            {...aparencia}
          >
            {mao}
          </button>
        )
      })}
    </div>
  )
}
