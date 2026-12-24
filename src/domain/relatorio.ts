import { TODAS_AS_MAOS, type Mao } from './maos.ts'
import type { Decisao } from './pontuacao.ts'
import type { IdAcao } from './spot.ts'

export type Direcao = 'tight' | 'loose' | 'passive' | 'aggressive'
export type Motivo = 'grosseiro' | 'marginal' | 'aceita' | 'lento'

export interface MaoParaEstudar {
  spot: string
  mao: Mao
  motivo: Motivo
  vezes: number
  erros: number
  acoesErradas: IdAcao[]
  /** Tempo do acerto mais lento. */
  ms: number
}

export interface Placar {
  maos: number
  acertos: number
  erros: number
  errosGrosseiros: number
  /** De 0 a 1. */
  parcelaDeAcertos: number
}

/** Para que lado foi o erro, comparando com a ação dominante do range (decisões, seção 6 e C3). */
export function direcaoDoErro(acao: IdAcao, esperada: IdAcao): Direcao {
  if (acao === 'fold') return 'tight'
  if (esperada === 'fold') return 'loose'
  return acao === 'call' ? 'passive' : 'aggressive'
}

const ehErro = (d: Decisao) => d.nota === 'erro'

export function placar(decisoes: Decisao[]): Placar {
  const maos = decisoes.length
  const erros = decisoes.filter(ehErro).length
  return {
    maos,
    acertos: maos - erros,
    erros,
    errosGrosseiros: decisoes.filter((d) => d.gravidade === 'grosseiro').length,
    parcelaDeAcertos: maos ? (maos - erros) / maos : 0,
  }
}

/** Agrupa mantendo a ordem em que cada chave apareceu. */
function agrupar<T>(itens: T[], chave: (t: T) => string): T[][] {
  const grupos = new Map<string, T[]>()
  for (const item of itens) {
    const grupo = grupos.get(chave(item))
    if (grupo) grupo.push(item)
    else grupos.set(chave(item), [item])
  }
  return [...grupos.values()]
}

const ORDEM: Motivo[] = ['grosseiro', 'marginal', 'aceita', 'lento']

/** Mãos erradas ou lentas da sessão: grosseiros, marginais e acertos lentos, nesta ordem. */
export function maosParaEstudar(decisoes: Decisao[]): MaoParaEstudar[] {
  return agrupar(decisoes, (d) => `${d.spot}/${d.mao}`)
    .filter((grupo) => grupo.some((d) => ehErro(d) || d.nota === 'aceita' || d.lento))
    .map((grupo): MaoParaEstudar => {
      const erros = grupo.filter(ehErro)
      const motivo = erros.some((d) => d.gravidade === 'grosseiro') ? 'grosseiro' : erros.length > 0 ? 'marginal' : grupo.some((d) => d.nota === 'aceita') ? 'aceita' : 'lento'
      return {
        spot: grupo[0]!.spot,
        mao: grupo[0]!.mao,
        motivo,
        vezes: grupo.length,
        erros: erros.length,
        acoesErradas: [...new Set((erros.length > 0 ? erros : grupo.filter((d) => d.nota === 'aceita')).map((d) => d.acao))],
        ms: Math.max(0, ...grupo.filter((d) => d.lento).map((d) => d.ms)),
      }
    })
    .sort(
      (a, b) =>
        ORDEM.indexOf(a.motivo) - ORDEM.indexOf(b.motivo) ||
        b.erros - a.erros ||
        TODAS_AS_MAOS.indexOf(a.mao) - TODAS_AS_MAOS.indexOf(b.mao),
    )
}
