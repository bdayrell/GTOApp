import { TAMANHO, TODAS_AS_MAOS, type Mao } from '../../domain/maos.ts'
import { chegadaDe, type SpotDeTreino } from '../../domain/spot-de-treino.ts'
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

/** A mão no range do spot. A que nunca chega até aqui fica apagada, sem cor de ação. */
export function pintura(spot: SpotDeTreino, mao: Mao): { fundo: string; classe: string } {
  if (chegadaDe(spot, mao) === 0) return { fundo: 'var(--fora)', classe: 'fora' }
  const f = spot.simples[mao]!
  return { fundo: fundoDaMao(f), classe: f.fold === 1 ? 'quieta' : '' }
}

interface Props {
  rotulo: string
  /** Aparência de cada célula: cor de fundo e, se quiser, classe extra. */
  celula: (mao: Mao) => { fundo: string; classe?: string; descricao?: string }
  destaque?: Mao | null
  aoTocar?: (mao: Mao) => void
  /** Ler sem tocar: o mouse passando por cima ou o dedo deslizando de lado. */
  aoPassar?: (mao: Mao) => void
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

/** O toque fica preso à célula onde começou, então a mão de agora é a que está embaixo do ponto. */
function maoNoPonto(e: PointerEvent): Mao | undefined {
  if (e.pointerType !== 'mouse' && !e.buttons) return
  const celula = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>('.celula')
  return celula?.parentElement === e.currentTarget ? celula?.dataset.mao : undefined
}

/** Grade 13x13. Só desenha: quem usa decide a cor de cada célula. */
export function Grade({ rotulo, celula, destaque, aoTocar, aoPassar }: Props) {
  const passar = (e: PointerEvent) => {
    const mao = maoNoPonto(e)
    if (mao && mao !== destaque) aoPassar!(mao)
  }
  return (
    <div
      class={`grade ${aoPassar ? 'de-ler' : ''}`}
      role="group"
      aria-label={rotulo}
      onKeyDown={aoTocar && andar}
      onPointerMove={aoPassar && passar}
    >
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
