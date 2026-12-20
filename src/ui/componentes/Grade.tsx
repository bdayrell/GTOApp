import { TODAS_AS_MAOS, type Mao } from '../../domain/maos.ts'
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

/** Grade 13x13. Só desenha: quem usa decide a cor de cada célula. */
export function Grade({ rotulo, celula, destaque, aoTocar }: Props) {
  return (
    <div class={`grade ${destaque ? 'com-destaque' : ''}`} role="group" aria-label={rotulo}>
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
