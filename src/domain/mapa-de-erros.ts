import { vizinhasDeFamilia } from './borda.ts'
import { TODAS_AS_MAOS, type Mao } from './maos.ts'
import type { ProgressoDoSpot } from './progresso.ts'
import type { Direcao } from './relatorio.ts'

export interface CelulaDoMapa {
  /** Para que lado pinta; ausente quando não há erro nem nela nem nas vizinhas. */
  direcao?: Direcao
  /** De 0 (sem cor) a quase 1. */
  forca: number
  /** true se você errou esta mão, e não só uma vizinha. */
  errada: boolean
}
export type MapaDeErros = Record<Mao, CelulaDoMapa>

/** Dois desafios no spot. Com menos, o mapa seriam pontos soltos: ele fica trancado. */
export const MAOS_PARA_O_MAPA = 60

const DIRECOES: Direcao[] = ['tight', 'loose', 'passive', 'aggressive']
const PESO_DA_VIZINHA = 0.5
/** Evita que um erro em uma mão só pinte com força total. */
const FREIO = 1.5

/** Cada mão soma os próprios erros e metade dos erros das vizinhas de família (seção 6 de docs/decisoes.md). */
export function mapaDeErros(porMao: ProgressoDoSpot['porMao']): MapaDeErros {
  const celula = (mao: Mao): CelulaDoMapa => {
    const fontes = [{ mao, peso: 1 }, ...vizinhasDeFamilia(mao).map((v) => ({ mao: v, peso: PESO_DA_VIZINHA }))]
    const somar = (valor: (m: Mao) => number | undefined) => fontes.reduce((s, f) => s + (valor(f.mao) ?? 0) * f.peso, 0)
    const proprios = (d: Direcao) => porMao[mao]?.porDirecao[d] ?? 0

    const [maior] = DIRECOES.map((direcao) => ({ direcao, soma: somar((m) => porMao[m]?.porDirecao[direcao]) })).sort(
      (a, b) => b.soma - a.soma || proprios(b.direcao) - proprios(a.direcao),
    )
    if (maior!.soma === 0) return { forca: 0, errada: false }
    return {
      direcao: maior!.direcao,
      forca: maior!.soma / (somar((m) => porMao[m]?.vezes) + FREIO),
      errada: (porMao[mao]?.erros ?? 0) > 0,
    }
  }
  return Object.fromEntries(TODAS_AS_MAOS.map((m) => [m, celula(m)]))
}
