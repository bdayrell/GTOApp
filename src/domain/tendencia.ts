import type { Decisao } from './pontuacao.ts'
import type { Spot } from './spot.ts'

/** Erros de uma direção divididos pelas mãos em que esse erro era possível. */
export interface Taxa {
  erros: number
  maos: number
  /** De 0 a 1; 0 quando não há mãos. */
  parcela: number
}

export interface Tendencia {
  /** Das mãos que o range joga, quantas você foldou. */
  tight: Taxa
  /** Das mãos que o range folda, quantas você jogou. */
  loose: Taxa
  /** Só em spot com call e raise: das mãos de raise, quantas você pagou. */
  passive?: Taxa
  /** Só em spot com call e raise: das mãos de call, quantas você aumentou. */
  aggressive?: Taxa
  /** Lado com a taxa maior; null quando não há mãos. */
  lado: 'tight' | 'loose' | 'equilibrado' | null
}

function taxa(decisoes: Decisao[], doLado: (d: Decisao) => boolean, errou: (d: Decisao) => boolean): Taxa {
  const maos = decisoes.filter(doLado)
  const erros = maos.filter((d) => d.nota === 'erro' && errou(d)).length
  return { erros, maos: maos.length, parcela: maos.length ? erros / maos.length : 0 }
}

/** Seção 6 de docs/decisoes.md, "Tendência". Usa a ação dominante guardada em cada decisão. */
export function tendencia(spot: Pick<Spot, 'actions'>, decisoes: Decisao[]): Tendencia {
  const tight = taxa(decisoes, (d) => d.esperada !== 'fold', (d) => d.acao === 'fold')
  const loose = taxa(decisoes, (d) => d.esperada === 'fold', (d) => d.acao !== 'fold')
  const lado =
    decisoes.length === 0
      ? null
      : tight.parcela > loose.parcela
        ? 'tight'
        : loose.parcela > tight.parcela
          ? 'loose'
          : 'equilibrado'
  const t: Tendencia = { tight, loose, lado }

  const ids = spot.actions.map((a) => a.id)
  if (ids.includes('call') && ids.includes('raise')) {
    t.passive = taxa(decisoes, (d) => d.esperada === 'raise', (d) => d.acao === 'call')
    t.aggressive = taxa(decisoes, (d) => d.esperada === 'call', (d) => d.acao === 'raise')
  }
  return t
}
