import { dificuldadeDe, type Dificuldade } from './dificuldade.ts'
import type { Decisao } from './pontuacao.ts'
import type { SessaoSalva } from './progresso.ts'
import { placar } from './relatorio.ts'

/**
 * O que entra em cada conta (seção 6 de docs/decisoes.md). Vale tudo o que foi respondido sem o range aberto, em qualquer
 * modo. Os estudos antigos não guardavam se o range estava aberto, e ficam de fora.
 */
const semAjuda = (s: SessaoSalva) => (d: Decisao) => (s.modo === 'desafio' ? d.rangeAberto !== true : d.rangeAberto === false)

/** Para os leaks e o mapa de erros, que olham mão a mão. */
export const queContam = (sessoes: SessaoSalva[]): SessaoSalva[] =>
  sessoes.map((s) => ({ ...s, decisoes: s.decisoes.filter(semAjuda(s)) })).filter((s) => s.decisoes.length > 0)

/** Para o acerto e a mira. O reforço fica de fora: ele só traz as mãos em que você erra. */
export const queMedem = (sessoes: SessaoSalva[]): SessaoSalva[] => queContam(sessoes).filter((s) => s.tipo !== 'reforco')

/** Só as mãos destes spots, na versão atual do range (C7). */
export function nosSpots(sessoes: SessaoSalva[], spots: { id: string; version: number }[]): SessaoSalva[] {
  const versoes = new Map(spots.map((s) => [s.id, s.version]))
  return sessoes
    .map((s) => ({ ...s, decisoes: s.decisoes.filter((d) => versoes.get(d.spot) === d.versao) }))
    .filter((s) => s.decisoes.length > 0)
}

/** Menos que isto não dá para comparar. */
export const MAOS_PARA_COMPARAR = 20
/** Até aqui a diferença é oscilação: "na sua média". */
const MARGEM = 10

export interface Comparacao {
  n: Dificuldade
  /** A última sessão. Se ela tem poucas mãos, as mais recentes até somar 20. */
  ultima: Decisao[]
  /** Tudo o que veio antes, na mesma dificuldade. */
  media: Decisao[]
}

/** A única comparação do app: a última sessão contra a sua média, na mesma dificuldade. null sem mãos. */
export function ultimaEMedia(sessoes: SessaoSalva[]): Comparacao | null {
  const emOrdem = [...sessoes].sort((a, b) => a.inicio - b.inicio || (a.id < b.id ? -1 : 1))
  if (emOrdem.length === 0) return null
  const n = dificuldadeDe(emOrdem.at(-1)!)
  const comparaveis = emOrdem.filter((s) => dificuldadeDe(s) === n)
  let corte = comparaveis.length
  let maos = 0
  while (corte > 0 && maos < MAOS_PARA_COMPARAR) maos += comparaveis[--corte]!.decisoes.length
  const juntar = (l: SessaoSalva[]) => l.flatMap((s) => s.decisoes)
  return { n, ultima: juntar(comparaveis.slice(corte)), media: juntar(comparaveis.slice(0, corte)) }
}

/** Pontos de acerto da última acima (ou abaixo, negativo) da média: 0 = na média; null = faltam mãos de um dos lados. */
export function diferencaDaMedia({ ultima, media }: Pick<Comparacao, 'ultima' | 'media'>): number | null {
  if (Math.min(ultima.length, media.length) < MAOS_PARA_COMPARAR) return null
  const pontos = Math.round((placar(ultima).parcelaDeAcertos - placar(media).parcelaDeAcertos) * 100)
  return Math.abs(pontos) <= MARGEM ? 0 : pontos
}

/** Os spots treinados por último, do mais recente para trás. */
export function ultimosSpots<T extends { id: string; version: number }>(sessoes: SessaoSalva[], spots: T[], quantos: number): T[] {
  const ultimaVez = new Map<string, number>()
  for (const s of nosSpots(queMedem(sessoes), spots)) for (const d of s.decisoes) ultimaVez.set(d.spot, Math.max(d.em, ultimaVez.get(d.spot) ?? 0))
  return spots
    .filter((s) => ultimaVez.has(s.id))
    .sort((a, b) => ultimaVez.get(b.id)! - ultimaVez.get(a.id)!)
    .slice(0, quantos)
}

/** Os spots da Evolução: os que a jornada já abriu e os que têm alguma mão jogada, mesmo que hoje estejam fechados. */
export function spotsNaEvolucao<T extends { id: string }>(spots: T[], abertos: T[], sessoes: SessaoSalva[]): T[] {
  const jogados = new Set(sessoes.flatMap((s) => s.decisoes.map((d) => d.spot)))
  return spots.filter((s) => abertos.includes(s) || jogados.has(s.id))
}
