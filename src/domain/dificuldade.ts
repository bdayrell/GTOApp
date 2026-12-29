import { maosAteNivel, type Niveis } from './borda.ts'
import { TODAS_AS_MAOS, type Mao } from './maos.ts'

/** 0 = qualquer mão; 1 a 3 = só mãos até esse nível de borda (seção 5 de docs/decisoes.md). */
export type Dificuldade = number

/** A dos desafios antigos, que não guardavam a dificuldade, e a que vem marcada. */
export const DIFICULDADE_PADRAO: Dificuldade = 2

/** Da mais fácil para a mais difícil. */
export const DIFICULDADES: { valor: Dificuldade; nome: string; explica: string }[] = [
  { valor: 0, nome: 'Easy', explica: 'Qualquer mão do baralho' },
  { valor: 3, nome: 'Medium', explica: 'Mãos perto de onde o range muda' },
  { valor: 2, nome: 'Hard', explica: 'Mais perto ainda da mudança' },
  { valor: 1, nome: 'Insane', explica: 'Só as mãos coladas na mudança' },
]

export const nomeDaDificuldade = (n: Dificuldade): string => DIFICULDADES.find((d) => d.valor === n)!.nome

export const maosDaDificuldade = (niveis: Niveis, n: Dificuldade, chegada?: Record<Mao, number>): readonly Mao[] => {
  if (n !== 0) return maosAteNivel(niveis, n)
  return chegada ? TODAS_AS_MAOS.filter((m) => chegada[m]! > 0) : TODAS_AS_MAOS
}

interface ComDificuldade { inicio: number; n?: Dificuldade | undefined }
export const dificuldadeDe = (s: Pick<ComDificuldade, 'n'>): Dificuldade => s.n ?? DIFICULDADE_PADRAO

/** 90% no Easy e 90% no Insane não são o mesmo número: só se compara com a dificuldade do desafio mais novo. */
export function daMesmaDificuldadeDoUltimo<T extends ComDificuldade>(desafios: T[]): T[] {
  const ultimo = desafios.reduce<T | null>((a, b) => (a && a.inicio > b.inicio ? a : b), null)
  return ultimo ? desafios.filter((s) => dificuldadeDe(s) === dificuldadeDe(ultimo)) : []
}
