import type { Mao } from './maos.ts'
import type { Decisao } from './pontuacao.ts'

export interface MaoParaRever {
  /** id do spot */
  spot: string
  mao: Mao
}

/** Um estudo menor que isto acaba antes de ensinar: completa com o que você acertou sem firmeza. */
const MINIMO_DE_MAOS = 8
/** Ação aceita que o range usa até aqui é quase um erro. */
const POUCO_USADA = 0.35

const ACERTOS_PARA_SAIR = 2
const MAOS_ATE_VOLTAR = 2

/** "Estudar os erros": as mãos erradas, a mais errada primeiro. Quem já acertou 2 seguidas depois do erro sai. */
export function maosParaRever(decisoes: Decisao[]): MaoParaRever[] {
  const maos = new Map<string, MaoParaRever & { erros: number; seguidos: number }>()
  for (const { spot, mao, nota } of decisoes) {
    const chave = `${spot}/${mao}`
    const m = maos.get(chave) ?? { spot, mao, erros: 0, seguidos: 0 }
    maos.set(chave, nota === 'erro' ? { ...m, erros: m.erros + 1, seguidos: 0 } : { ...m, seguidos: m.seguidos + 1 })
  }
  return [...maos.values()]
    .filter((m) => m.erros > 0 && m.seguidos < ACERTOS_PARA_SAIR)
    .sort((a, b) => b.erros - a.erros)
    .map(({ spot, mao }) => ({ spot, mao }))
}

/** Os erros e, se são poucos, as ações aceitas que o range quase não usa e depois os acertos lentos. */
export function maosDoReforco(decisoes: Decisao[]): MaoParaRever[] {
  const lista = maosParaRever(decisoes)
  const acertos = decisoes.filter((d) => d.nota !== 'erro')
  const poucoUsadas = acertos
    .filter((d) => d.nota === 'aceita' && (d.frequencias?.[d.acao] ?? 1) <= POUCO_USADA)
    .sort((a, b) => a.frequencias![a.acao]! - b.frequencias![b.acao]!)
  const lentos = acertos.filter((d) => d.lento).sort((a, b) => b.ms - a.ms)
  for (const { spot, mao } of [...poucoUsadas, ...lentos]) {
    if (lista.length >= MINIMO_DE_MAOS) break
    if (!lista.some((m) => m.spot === spot && m.mao === mao)) lista.push({ spot, mao })
  }
  return lista
}

/** Errou de novo: a última das `feitas` volta depois de mais duas mãos, ou no fim da fila. */
export const repetirMaisTarde = <T extends object>(fila: T[], feitas: number): T[] =>
  fila.toSpliced(feitas + MAOS_ATE_VOLTAR, 0, { ...fila[feitas - 1]! })
