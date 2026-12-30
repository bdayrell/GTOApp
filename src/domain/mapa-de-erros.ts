import { vizinhasDeFamilia } from './borda.ts'
import { RANKS, TAMANHO, TODAS_AS_MAOS, celulaDaMao, maoNaCelula, type Mao } from './maos.ts'
import type { ProgressoDoSpot } from './progresso.ts'
import type { Direcao } from './relatorio.ts'
import { acaoDominante } from './simplificacao.ts'
import type { SpotDeTreino } from './spot-de-treino.ts'

export interface CelulaDoMapa {
  /** Para que lado pinta; ausente na mão que você nunca errou. */
  direcao?: Direcao
  /** De 0 (sem cor) a quase 1. Cai conforme você acerta a mão. */
  forca: number
}
export type MapaDeErros = Record<Mao, CelulaDoMapa>

/** Dois treinos no spot. Com menos, o mapa seriam pontos soltos: ele fica trancado. */
export const MAOS_PARA_O_MAPA = 60

const DIRECOES: Direcao[] = ['tight', 'loose', 'passive', 'aggressive']
/** Evita que um erro em uma mão só pinte com força total. */
const FREIO = 1.5

/** Só a mão errada ganha cor, a do lado em que ela mais errou (seção 6 de docs/decisoes.md). */
export function mapaDeErros(porMao: ProgressoDoSpot['porMao']): MapaDeErros {
  const celula = (mao: Mao): CelulaDoMapa => {
    const h = porMao[mao]
    if (!h || h.erros === 0) return { forca: 0 }
    const [maior] = DIRECOES.map((direcao) => ({ direcao, erros: h.porDirecao[direcao] ?? 0 })).sort((a, b) => b.erros - a.erros)
    return { direcao: maior!.direcao, forca: maior!.erros / (h.vezes + FREIO) }
  }
  return Object.fromEntries(TODAS_AS_MAOS.map((m) => [m, celula(m)]))
}

/** Pares de mãos vizinhas de família erradas para o mesmo lado: no mapa viram uma mancha só. */
export function ligacoes(mapa: MapaDeErros): [Mao, Mao][] {
  return TODAS_AS_MAOS.flatMap((m, i) =>
    vizinhasDeFamilia(m)
      .filter((v) => TODAS_AS_MAOS.indexOf(v) > i && mapa[m]!.direcao !== undefined && mapa[v]!.direcao === mapa[m]!.direcao)
      .map((v): [Mao, Mao] => [m, v]),
  )
}

/**
 * Da mão até onde o range muda de ação, para os dois lados, com a primeira mão de cada mudança.
 * Pares andam nos pares e Ax e Kx no kicker; as outras, na diagonal: J7s, T6s, 95s.
 */
export function caminhoAteATroca(spot: Pick<SpotDeTreino, 'simples'>, mao: Mao): Mao[] {
  const { linha, coluna } = celulaDaMao(mao)
  const noKicker = mao.length === 3 && RANKS.indexOf(mao[0] as (typeof RANKS)[number]) <= RANKS.indexOf('K')
  const passo: [number, number] = !noKicker ? [1, 1] : linha < coluna ? [0, 1] : [1, 0]
  const acao = (m: Mao) => acaoDominante(spot.simples[m]!)
  const andar = (sentido: 1 | -1): Mao[] => {
    const vistas: Mao[] = []
    for (let k = 1; ; k++) {
      const [l, c] = [linha + passo[0] * sentido * k, coluna + passo[1] * sentido * k]
      // Saiu da grade, ou chegou à diagonal dos pares: deste lado nada muda.
      if (Math.min(l, c) < 0 || Math.max(l, c) >= TAMANHO || (l === c && linha !== coluna)) return []
      const m = maoNaCelula(l, c)
      vistas.push(m)
      if (acao(m) !== acao(mao)) return vistas
    }
  }
  return [...andar(-1).reverse(), mao, ...andar(1)]
}
