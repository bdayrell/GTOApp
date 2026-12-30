import { maosAteNivel } from './borda.ts'
import { embaralhar } from './desafio.ts'
import { DIFICULDADE_PADRAO } from './dificuldade.ts'
import { ACERTOS_PARA_FECHAR, type Leak } from './leaks.ts'
import { TODAS_AS_MAOS, type Mao } from './maos.ts'
import type { Direcao } from './relatorio.ts'
import type { MaoParaRever } from './rever.ts'
import { umDe, type Sorteador } from './sorteio.ts'
import { chegadaDe, type SpotDeTreino } from './spot-de-treino.ts'

/** Leaks do mesmo spot para o mesmo lado são um problema só: "Open do BTN: fold demais". */
export interface GrupoDeLeaks {
  spot: string
  direcao: Direcao
  /** O maior primeiro. */
  leaks: Leak[]
  errosPor100: number
  /** De 0 a 1: quanto falta para fechar todos. */
  cheia: number
  estudar: Mao[]
}

export function gruposDeLeaks(abertos: Leak[]): GrupoDeLeaks[] {
  const grupos = new Map<string, Leak[]>()
  for (const l of abertos) {
    const chave = `${l.spot}/${l.direcao}`
    grupos.set(chave, [...(grupos.get(chave) ?? []), l])
  }
  return [...grupos.values()]
    .map((leaks) => ({
      spot: leaks[0]!.spot,
      direcao: leaks[0]!.direcao,
      leaks,
      errosPor100: leaks.reduce((s, l) => s + l.errosPor100, 0),
      cheia: leaks.reduce((s, l) => s + l.acertos, 0) / (leaks.length * ACERTOS_PARA_FECHAR),
      estudar: leaks.flatMap((l) => l.estudar),
    }))
    .sort((a, b) => b.errosPor100 - a.errosPor100)
}

const NOMES: Record<Direcao, string> = {
  tight: 'fold demais',
  loose: 'mãos demais',
  passive: 'falta raise',
  aggressive: 'raise demais',
}
/** O lado do erro, em poucas palavras. */
export const nomeDoLado = (direcao: Direcao): string => NOMES[direcao]

/** Com várias famílias, mais mãos: cada uma precisa aparecer. */
export const maosDoReforcoDe = (leaks: Leak[]): number => (leaks.length > 1 ? 20 : 15)

export const MAOS_DO_REFORCO_GERAL = 20

/**
 * "Um pouco de tudo": metade das mãos vem dos leaks, um de cada vez, e metade da borda de cada spot.
 * Uma mão só se repete depois que acabarem as outras.
 */
export function reforcoGeral(grupos: GrupoDeLeaks[], spots: SpotDeTreino[], aleatorio: Sorteador): MaoParaRever[] {
  const borda = spots.map((s) => {
    const perto = maosAteNivel(s.niveis, DIFICULDADE_PADRAO)
    return { spot: s.id, maos: perto.length > 0 ? perto : TODAS_AS_MAOS.filter((m) => chegadaDe(s, m) > 0) }
  })
  const deLeaks = grupos.filter((g) => spots.some((s) => s.id === g.spot)).map((g) => ({ spot: g.spot, maos: g.estudar }))
  const fila: MaoParaRever[] = []
  const tirar = (fontes: { spot: string; maos: Mao[] }[], ate: number) => {
    const restam = embaralhar(fontes, aleatorio)
    const novasDe = ({ spot, maos }: (typeof fontes)[number]) => maos.filter((m) => !fila.some((f) => f.spot === spot && f.mao === m))
    while (fila.length < ate) {
      const fonte = restam.shift()!
      const novas = novasDe(fonte)
      const acabaram = novas.length === 0 && restam.some((f) => novasDe(f).length > 0)
      if (acabaram) continue
      fila.push({ spot: fonte.spot, mao: umDe(novas.length > 0 ? novas : fonte.maos, aleatorio) })
      restam.push(fonte)
    }
  }
  if (deLeaks.length > 0) tirar(deLeaks, MAOS_DO_REFORCO_GERAL / 2)
  tirar(borda, MAOS_DO_REFORCO_GERAL)
  return embaralhar(fila, aleatorio)
}
