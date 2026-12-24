import type { Decisao } from './pontuacao.ts'
import type { Spot } from './spot.ts'
import { tendencia, type Tendencia } from './tendencia.ts'

/** Abaixo disto, em qualquer um dos lados, a mira não dá veredito. */
export const AMOSTRA_MINIMA = 8

/** Onde você está em relação ao range, que é o centro (seção 6 de docs/decisoes.md). */
export interface Mira {
  /** Taxa loose menos taxa tight, de -1 (só folda) a 1 (joga tudo). */
  x: number
  /** Taxa aggressive menos taxa passive; 0 em spot sem call. */
  y: number
  /** Spot sem call: a mira é uma linha. */
  soHorizontal: boolean
  /** Taxa total de erro, de 0 a 1: o tamanho da mancha. */
  erro: number
  /** null = menos de 8 mãos de fold ou de jogo: mostrar só o "x de y" da tendência. */
  veredito: Tendencia['lado']
  tendencia: Tendencia
}

/** null quando não há mãos. */
export function mira(spot: Pick<Spot, 'actions'>, decisoes: Decisao[]): Mira | null {
  if (decisoes.length === 0) return null
  const t = tendencia(spot, decisoes)
  return {
    x: t.loose.parcela - t.tight.parcela,
    y: t.passive && t.aggressive ? t.aggressive.parcela - t.passive.parcela : 0,
    soHorizontal: t.passive === undefined,
    erro: decisoes.filter((d) => d.nota === 'erro').length / decisoes.length,
    veredito: Math.min(t.tight.maos, t.loose.maos) < AMOSTRA_MINIMA ? null : t.lado,
    tendencia: t,
  }
}

const LIMITE_DO_DESENHO = 0.36

/** O desenho trava em ±36 pontos; o número mostrado continua o verdadeiro. */
export const travarNaMira = (v: number): number => Math.max(-LIMITE_DO_DESENHO, Math.min(LIMITE_DO_DESENHO, v))

/** Menos do que isto fora do centro ainda é estar perto do range. */
const PERTO_DO_CENTRO = 0.06
const ERRO_DOS_DOIS_LADOS = 0.15

/** A mira em uma frase. */
export function leituraDaMira(m: Mira): string {
  if (m.veredito === null) return 'Ainda são poucas mãos para dizer para que lado você erra.'
  const lados = [
    { peso: -m.x, frase: 'Você folda mais do que o range pede.' },
    { peso: m.x, frase: 'Você joga mãos que o range folda.' },
    { peso: -m.y, frase: 'Você paga onde o range aumenta.' },
    { peso: m.y, frase: 'Você aumenta onde o range só paga.' },
  ].sort((a, b) => b.peso - a.peso)
  if (lados[0]!.peso >= PERTO_DO_CENTRO) return lados[0]!.frase
  return m.erro > ERRO_DOS_DOIS_LADOS ? 'Você erra para os dois lados.' : 'Você está perto do range.'
}
