import { numeroDeCombos, type Mao } from './maos.ts'
import type { Decisao } from './pontuacao.ts'

/** Raise contra call, nas mãos em que você entrou no pote e o range também entra. */
export interface Frequencia {
  maos: number
  /** Quantos raises você deu. */
  dados: number
  /** Quantos o range daria nestas mesmas mãos, em média. */
  esperados: number
}

const ehRaise = (acao: string) => acao !== 'fold' && acao !== 'call'
const noPote = (decisoes: Decisao[]) => decisoes.filter((d) => d.acao !== 'fold' && d.esperada !== 'fold')

/** Mão antiga não guardou as frequências, e nela vale a ação que o range mais joga. */
function oQueORangeFaz({ esperada, frequencias }: Decisao): { raise: number; entra: number } {
  let raise = 0
  let entra = 0
  for (const [acao, parte] of Object.entries(frequencias ?? { [esperada]: 1 })) {
    if (acao !== 'fold') entra += parte
    if (ehRaise(acao)) raise += parte
  }
  return { raise, entra }
}

/** Uma sessão: conta as mãos como elas vieram. */
export function frequenciaDeRaise(decisoes: Decisao[]): Frequencia {
  const jogadas = noPote(decisoes)
  return {
    maos: jogadas.length,
    dados: jogadas.filter((d) => ehRaise(d.acao)).length,
    esperados: jogadas.reduce((s, d) => {
      const { raise, entra } = oQueORangeFaz(d)
      return s + raise / entra
    }, 0),
  }
}

/** A partir daqui a parcela já diz algo; antes disso ela balança demais. */
export const MAOS_PARA_A_FREQUENCIA = 60
/** E só daqui em diante o app afirma que você dá raise de mais ou de menos. */
const MAOS_PARA_AFIRMAR = 120
const PONTOS_PARA_AFIRMAR = 0.1

/** De 0 a 1: das mãos em que entra no pote, quanto é raise. */
export interface FrequenciaNaMesa {
  maos: number
  voce: number
  range: number
}

/**
 * Como seria numa mesa de verdade. O treino mostra tantas mãos de raise quanto de call, de propósito, e na conta
 * direta quem sempre joga a melhor ação parece estar na medida. Aqui cada mão pesa o quanto ela aparece no baralho.
 */
export function frequenciaNaMesa(decisoes: Decisao[]): FrequenciaNaMesa {
  const porMao = new Map<Mao, { vezes: number; raises: number; raise: number; entra: number }>()
  const jogadas = noPote(decisoes)
  for (const d of jogadas) {
    const h = porMao.get(d.mao) ?? { vezes: 0, raises: 0, ...oQueORangeFaz(d) }
    h.vezes++
    if (ehRaise(d.acao)) h.raises++
    porMao.set(d.mao, h)
  }
  const total = { peso: 0, voce: 0, range: 0 }
  for (const [mao, h] of porMao) {
    const combos = numeroDeCombos(mao)
    total.peso += combos * h.entra
    total.voce += combos * h.entra * (h.raises / h.vezes)
    total.range += combos * h.raise
  }
  const parte = (n: number) => (total.peso === 0 ? 0 : n / total.peso)
  return { maos: jogadas.length, voce: parte(total.voce), range: parte(total.range) }
}

/** null = ainda não dá para afirmar nada. */
export function lerFrequencia({ maos, voce, range }: FrequenciaNaMesa): 'menos' | 'mais' | 'na medida' | null {
  if (maos < MAOS_PARA_AFIRMAR) return null
  const diferenca = voce - range
  return Math.abs(diferenca) < PONTOS_PARA_AFIRMAR ? 'na medida' : diferenca < 0 ? 'menos' : 'mais'
}
