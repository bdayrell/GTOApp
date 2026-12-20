import { RANKS, type Mao, type Rank } from './maos.ts'

/** Erro de notação. `posicao` conta a partir de 1 no texto do range. */
export class ErroDeNotacao extends Error {
  readonly posicao: number
  constructor(posicao: number, mensagem: string) {
    super(`posição ${posicao}: ${mensagem}`)
    this.posicao = posicao
  }
}

const R = `[${RANKS.join('')}]`
const FORMA = new RegExp(`^(${R})(${R})([so]?)$`)

interface Forma {
  alta: number
  baixa: number
  tipo: 'par' | 's' | 'o' | 'ambos'
}

/**
 * Lê um range em notação padrão (ver docs/formato-de-ranges.md) e devolve a
 * frequência de cada mão citada.
 */
export function lerRange(texto: string): Map<Mao, number> {
  const resultado = new Map<Mao, number>()
  if (texto.trim() === '') return resultado

  let inicio = 0
  for (const pedaco of texto.split(',')) {
    const recuo = pedaco.length - pedaco.trimStart().length
    const posicao = inicio + recuo + 1
    inicio += pedaco.length + 1

    const { maos, frequencia } = lerItem(pedaco.replace(/\s/g, ''), posicao)
    for (const mao of maos) {
      if (resultado.has(mao)) throw new ErroDeNotacao(posicao, `${mao} aparece duas vezes`)
      resultado.set(mao, frequencia)
    }
  }
  return resultado
}

function lerItem(item: string, posicao: number): { maos: Mao[]; frequencia: number } {
  const falhar = (motivo: string): never => {
    throw new ErroDeNotacao(posicao, motivo)
  }
  if (item === '') falhar('falta uma mão (vírgula sobrando?)')

  const [parte = '', freq, ...resto] = item.split(':')
  if (resto.length > 0) falhar(`"${item}" inválido: só cabe um ":"`)

  let frequencia = 1
  if (freq !== undefined) {
    if (!/^\d+(\.\d+)?$|^\.\d+$/.test(freq)) falhar(`"${item}" inválido: frequência deve ser como 0.5`)
    frequencia = Number(freq)
    if (frequencia > 1) falhar(`"${item}" inválido: frequência vai de 0 a 1`)
  }

  const lerForma = (t: string): Forma => {
    const m = FORMA.exec(t)
    if (!m) {
      const dica = t.includes('10') ? '. Use T para o dez (ex.: ATs)' : ''
      return falhar(`"${item}" inválido${dica}`)
    }
    const alta = RANKS.indexOf(m[1] as Rank)
    const baixa = RANKS.indexOf(m[2] as Rank)
    if (alta === baixa) {
      if (m[3]) falhar(`"${item}" inválido: par não leva s nem o`)
      return { alta, baixa, tipo: 'par' }
    }
    if (alta > baixa) falhar(`"${item}" inválido: escreva a carta alta primeiro (${m[2]}${m[1]}${m[3]})`)
    return { alta, baixa, tipo: m[3] === '' ? 'ambos' : (m[3] as 's' | 'o') }
  }

  if (parte.includes('-')) {
    const pontas = parte.split('-')
    if (pontas.length !== 2 || pontas.includes('')) falhar(`"${item}" inválido`)
    const a = lerForma(pontas[0]!)
    const b = lerForma(pontas[1]!)
    const mesmaFamilia = a.tipo === b.tipo && a.tipo !== 'ambos' && (a.tipo === 'par' || a.alta === b.alta)
    if (!mesmaFamilia) {
      falhar(`"${item}" inválido: o intervalo precisa ser de pares (99-55) ou da mesma carta alta e tipo (AQs-A6s)`)
    }
    const de = Math.min(a.baixa, b.baixa)
    const ate = Math.max(a.baixa, b.baixa)
    return { maos: sequencia(a, de, ate), frequencia }
  }

  if (parte.endsWith('+')) {
    const base = parte.slice(0, -1)
    const f = lerForma(base)
    if (f.tipo === 'ambos') falhar(`"${item}" é ambíguo: escreva ${base}s+ ou ${base}o+ (ou os dois)`)
    return { maos: sequencia(f, f.tipo === 'par' ? 0 : f.alta + 1, f.baixa), frequencia }
  }

  const f = lerForma(parte)
  return { maos: sequencia(f, f.baixa, f.baixa), frequencia }
}

/** Mãos da mesma família, com a carta baixa indo do índice `de` até `ate`. */
function sequencia(f: Forma, de: number, ate: number): Mao[] {
  const maos: Mao[] = []
  for (let k = de; k <= ate; k++) {
    if (f.tipo === 'par') maos.push(RANKS[k]! + RANKS[k]!)
    else if (f.tipo === 'ambos') maos.push(`${RANKS[f.alta]}${RANKS[k]}s`, `${RANKS[f.alta]}${RANKS[k]}o`)
    else maos.push(`${RANKS[f.alta]}${RANKS[k]}${f.tipo}`)
  }
  return maos
}
