import type { Decisao } from './pontuacao.ts'
import type { Spot } from './spot.ts'
import { tendencia, type Taxa, type Tendencia } from './tendencia.ts'

/** Abaixo disto, em qualquer um dos lados, a mira não dá veredito. */
export const AMOSTRA_MINIMA = 8
/** Na vertical bastam menos mãos, porque a conta já nasce puxada para o centro. */
const AMOSTRA_MINIMA_VERTICAL = 5
/** Mãos certas somadas a cada taxa vertical: um desafio tem só 7 ou 8 de raise, e um erro sozinho não pode virar um lado. */
const PESO_DO_CENTRO = 8
const puxada = ({ erros, maos }: Taxa) => erros / (maos + PESO_DO_CENTRO)

/** Onde você está em relação ao range, que é o centro (seção 6 de docs/decisoes.md). */
export interface Mira {
  /** Taxa loose menos taxa tight, de -1 (só folda) a 1 (joga tudo). */
  x: number
  /** Taxa aggressive menos taxa passive, puxadas para o centro; 0 em spot sem call ou enquanto `faltaVertical`. */
  y: number
  /** Menos de 5 mãos de raise ou de call: de passive e aggressive, mostrar só o "x de y". */
  faltaVertical: boolean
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
  const { passive, aggressive } = t
  const faltaVertical = !!passive && !!aggressive && Math.min(passive.maos, aggressive.maos) < AMOSTRA_MINIMA_VERTICAL
  return {
    x: t.loose.parcela - t.tight.parcela,
    y: passive && aggressive && !faltaVertical ? puxada(aggressive) - puxada(passive) : 0,
    faltaVertical,
    soHorizontal: t.passive === undefined,
    erro: decisoes.filter((d) => d.nota === 'erro').length / decisoes.length,
    veredito: Math.min(t.tight.maos, t.loose.maos) < AMOSTRA_MINIMA ? null : t.lado,
    tendencia: t,
  }
}

/** Só tight e loose, para comparar com uma mira em que falta a vertical. */
export const semVertical = (m: Mira): Mira => ({ ...m, y: 0, faltaVertical: true })

const LIMITE_DO_DESENHO = 0.36

/** O desenho trava em ±36 pontos; o número mostrado continua o verdadeiro. */
export const travarNaMira = (v: number): number => Math.max(-LIMITE_DO_DESENHO, Math.min(LIMITE_DO_DESENHO, v))

/** Menos do que isto fora do centro ainda é estar perto do range. */
const PERTO_DO_CENTRO = 0.06
const ERRO_DOS_DOIS_LADOS = 0.15
/** Um ou dois erros são acaso, não um jeito de jogar. */
const ERROS_PARA_DAR_NOME = 3

type Lado = 'tight' | 'loose' | 'passive' | 'aggressive'
export type LadoDaMira = Lado | 'perto do range' | 'os dois lados' | 'nem tight nem loose' | 'poucas mãos'

/** A mira em uma palavra: o lado mais longe do centro. */
export function ladoDaMira(m: Mira): LadoDaMira {
  if (m.veredito === null) return 'poucas mãos'
  const lados: { peso: number; lado: Lado }[] = [
    { peso: -m.x, lado: 'tight' },
    { peso: m.x, lado: 'loose' },
    { peso: -m.y, lado: 'passive' },
    { peso: m.y, lado: 'aggressive' },
  ]
  const maior = lados.sort((a, b) => b.peso - a.peso).find((l) => (m.tendencia[l.lado]?.erros ?? 0) >= ERROS_PARA_DAR_NOME)
  if (maior && maior.peso >= PERTO_DO_CENTRO) return maior.lado

  // Faltando a vertical, os erros de passive e aggressive não entram na conta, mas também não viram elogio.
  const { tight, loose } = m.tendencia
  const erro = m.faltaVertical ? (tight.erros + loose.erros) / (tight.maos + loose.maos) : m.erro
  if (erro > ERRO_DOS_DOIS_LADOS) return 'os dois lados'
  return erro < m.erro ? 'nem tight nem loose' : 'perto do range'
}

const FRASES: Record<LadoDaMira, string> = {
  tight: 'Você folda mais do que o range pede.',
  loose: 'Você joga mãos que o range folda.',
  passive: 'Você paga onde o range aumenta.',
  aggressive: 'Você aumenta onde o range só paga.',
  'perto do range': 'Você está perto do range.',
  'os dois lados': 'Você erra para os dois lados.',
  'nem tight nem loose': 'Você não está tight nem loose.',
  'poucas mãos': 'Ainda são poucas mãos para dizer para que lado você erra.',
}

/** A mira em uma frase. */
export const leituraDaMira = (m: Mira): string => FRASES[ladoDaMira(m)]
