import type { Mao } from './maos.ts'
import type { Decisao } from './pontuacao.ts'

export interface MaoParaRever {
  /** id do spot */
  spot: string
  mao: Mao
}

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

/** Errou de novo: a última das `feitas` volta depois de mais duas mãos, ou no fim da fila. */
export const repetirMaisTarde = <T extends object>(fila: T[], feitas: number): T[] =>
  fila.toSpliced(feitas + MAOS_ATE_VOLTAR, 0, { ...fila[feitas - 1]! })
