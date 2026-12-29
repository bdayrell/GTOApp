import { TAMANHO, TODAS_AS_MAOS, celulaDaMao, maoNaCelula, type Mao } from './maos.ts'
import { acaoDominante, ehMista } from './simplificacao.ts'
import type { Grade } from './spot.ts'

/** Nível de borda de cada mão (1 = na borda). `null` em todas quando o range não tem borda. */
export type Niveis = Record<Mao, number | null>

/**
 * Vizinhas de família (seção 5 de docs/decisoes.md): mesma carta alta com kicker vizinho,
 * mesmo espaço entre as cartas um degrau acima ou abaixo, ou par vizinho.
 * Suited só é vizinha de suited, offsuit de offsuit e par de par.
 */
export function vizinhasDeFamilia(mao: Mao): Mao[] {
  const { linha, coluna } = celulaDaMao(mao)
  // Na grade, a carta alta da suited é a linha e a da offsuit é a coluna.
  const candidatas: [number, number][] =
    linha === coluna
      ? [[linha - 1, coluna - 1], [linha + 1, coluna + 1]]
      : linha < coluna
        ? [[linha, coluna - 1], [linha, coluna + 1], [linha - 1, coluna - 1], [linha + 1, coluna + 1]]
        : [[linha - 1, coluna], [linha + 1, coluna], [linha - 1, coluna - 1], [linha + 1, coluna + 1]]
  const tipo = (l: number, c: number) => Math.sign(c - l)
  return candidatas
    .filter(([l, c]) => l >= 0 && c >= 0 && l < TAMANHO && c < TAMANHO && tipo(l, c) === tipo(linha, coluna))
    .map(([l, c]) => maoNaCelula(l, c))
}

/** Seção 5 de docs/decisoes.md. Recebe a grade já simplificada. */
export function niveisDeBorda(grade: Grade, chega: (mao: Mao) => boolean = () => true): Niveis {
  /** Mão que nunca chega ao spot não é vizinha de ninguém. */
  const vizinhas = (m: Mao) => vizinhasDeFamilia(m).filter(chega)
  const perfil = (m: Mao) => `${acaoDominante(grade[m]!)}:${ehMista(grade[m]!)}`
  const niveis: Niveis = Object.fromEntries(TODAS_AS_MAOS.map((m) => [m, null]))

  let atual = TODAS_AS_MAOS.filter((m) => chega(m) && vizinhas(m).some((v) => perfil(v) !== perfil(m)))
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
