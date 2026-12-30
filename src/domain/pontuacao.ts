import type { Mao } from './maos.ts'
import { acaoDominante } from './simplificacao.ts'
import type { SpotDeTreino } from './spot-de-treino.ts'
import { FOLGA, type Frequencias, type IdAcao } from './spot.ts'

export type Nota = 'melhor' | 'aceita' | 'erro'
/** Seção 4, D12: marginal = nível 1; grosseiro = nível 2 ou mais, ou mão sem borda. */
export type Gravidade = 'marginal' | 'grosseiro'

export interface Avaliacao {
  nota: Nota
  /** Só nos erros. */
  gravidade?: Gravidade
  /** Acerto acima do limite de tempo. */
  lento: boolean
  /** Ação dominante do range nessa mão. */
  esperada: IdAcao
}

/** Uma decisão jogada. Guarda tudo o que o relatório precisa, mesmo que o range mude depois. */
export interface Decisao extends Avaliacao {
  /** id e versão do spot */
  spot: string
  versao: number
  mao: Mao
  acao: IdAcao
  ms: number
  /** Quando foi jogada (milissegundos desde 1970). */
  em: number
  /** O range foi aberto nesta mão antes da resposta. Ausente nas mãos antigas de estudo, em que o app não guardava. */
  rangeAberto?: boolean | undefined
  /** O que o range pedia nesta mão, já simplificado. Ausente nas mãos antigas. */
  frequencias?: Frequencias | undefined
}

export const pontos = (nota: Nota): 0 | 1 => (nota === 'erro' ? 0 : 1)

/** Seção 4 de docs/decisoes.md, sobre o range simplificado. */
export function avaliar(spot: SpotDeTreino, mao: Mao, acao: IdAcao, ms: number, limiteLento: number): Avaliacao {
  const f = spot.simples[mao]!
  const esperada = acaoDominante(f)
  const escolhida = f[acao] ?? 0

  if (escolhida <= 0) {
    const nivel = spot.niveis[mao] ?? Infinity
    return { nota: 'erro', gravidade: nivel === 1 ? 'marginal' : 'grosseiro', lento: false, esperada }
  }
  return {
    nota: escolhida >= f[esperada]! - FOLGA ? 'melhor' : 'aceita',
    lento: ms > limiteLento * 1000,
    esperada,
  }
}

export function decidir(
  spot: SpotDeTreino,
  mao: Mao,
  acao: IdAcao,
  { ms, em, limiteLento, rangeAberto = false }: { ms: number; em: number; limiteLento: number; rangeAberto?: boolean },
): Decisao {
  const frequencias = spot.simples[mao]!
  return { spot: spot.id, versao: spot.version, mao, acao, ms, em, rangeAberto, frequencias, ...avaliar(spot, mao, acao, ms, limiteLento) }
}

/** Nota que cada ação do spot teria nessa mão: é o que cada botão mostra depois de responder. */
export function notasDasAcoes(spot: SpotDeTreino, mao: Mao): Partial<Record<IdAcao, Nota>> {
  return Object.fromEntries(spot.actions.map((a) => [a.id, avaliar(spot, mao, a.id, 0, Infinity).nota]))
}
