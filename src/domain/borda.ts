import { TAMANHO, TODAS_AS_MAOS, celulaDaMao, maoNaCelula, type Mao } from './maos.ts'
import { acaoDominante, ehMista } from './simplificacao.ts'
import type { Grade } from './spot.ts'

/** Nível de borda de cada mão (1 = na borda). `null` em todas quando o range não tem borda. */
export type Niveis = Record<Mao, number | null>

function vizinhas(mao: Mao): Mao[] {
  const { linha, coluna } = celulaDaMao(mao)
  const r: Mao[] = []
  for (let l = linha - 1; l <= linha + 1; l++) {
    for (let c = coluna - 1; c <= coluna + 1; c++) {
      const dentro = l >= 0 && c >= 0 && l < TAMANHO && c < TAMANHO
      if (dentro && (l !== linha || c !== coluna)) r.push(maoNaCelula(l, c))
    }
  }
  return r
}

/** Seção 5 de docs/decisoes.md. Recebe a grade já simplificada. */
export function niveisDeBorda(grade: Grade): Niveis {
  const perfil = (m: Mao) => `${acaoDominante(grade[m]!)}:${ehMista(grade[m]!)}`
  const niveis: Niveis = Object.fromEntries(TODAS_AS_MAOS.map((m) => [m, null]))

  let atual = TODAS_AS_MAOS.filter((m) => vizinhas(m).some((v) => perfil(v) !== perfil(m)))
  for (let nivel = 1; atual.length > 0; nivel++) {
    for (const m of atual) niveis[m] = nivel
    atual = [...new Set(atual.flatMap(vizinhas))].filter((m) => niveis[m] === null)
  }
  return niveis
}

export const temBorda = (niveis: Niveis): boolean => Object.values(niveis).includes(1)

/** Mãos com nível de borda menor ou igual a N, na ordem da grade. */
export function maosAteNivel(niveis: Niveis, n: number): Mao[] {
  return TODAS_AS_MAOS.filter((m) => niveis[m] !== null && niveis[m]! <= n)
}
