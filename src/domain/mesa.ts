import { POSICOES, type IdAcao, type Posicao, type Spot } from './spot.ts'

export interface Lugar {
  pos: Posicao
  situacao: 'heroi' | 'foldou' | 'aguarda' | 'raise' | 'call'
  apostaBB: number
}

type Contexto = Pick<Spot, 'hero' | 'history'>

/** Os lugares a partir do herói, na ordem de ação. Quem não aparece em `history` antes do herói foldou. */
export function lugaresDaMesa({ hero, history }: Contexto): Lugar[] {
  const apostas = new Map<Posicao, number>([['SB', 0.5], ['BB', 1]])
  const ultima = new Map<Posicao, 'foldou' | 'raise' | 'call'>()
  let maior = 1
  for (const h of history) {
    ultima.set(h.pos, h.action === 'fold' ? 'foldou' : h.action)
    if (h.action === 'fold') continue
    const valor = h.sizeBB ?? maior
    apostas.set(h.pos, valor)
    maior = Math.max(maior, valor)
  }

  const iHeroi = POSICOES.indexOf(hero)
  const heroiJaAgiu = ultima.has(hero)
  return POSICOES.map((_, k) => {
    const i = (iHeroi + k) % POSICOES.length
    const pos = POSICOES[i]!
    const semAcao = heroiJaAgiu || i < iHeroi ? 'foldou' : 'aguarda'
    return {
      pos,
      situacao: pos === hero ? 'heroi' : (ultima.get(pos) ?? semAcao),
      apostaBB: apostas.get(pos) ?? 0,
    }
  })
}

/** "UTG deu open de 2.5bb", "Você deu open de 2.5bb, BB deu 3bet para 11bb". */
export function acaoAnterior({ hero, history }: Contexto): string {
  if (history.length === 0) return hero === 'UTG' ? 'Você é o primeiro a agir' : 'Todos foldaram até você'
  let raises = 0
  return history
    .map((h) => {
      const quem = h.pos === hero ? 'Você' : h.pos
      if (h.action !== 'raise') return `${quem} deu ${h.action}`
      raises++
      const tamanho = h.sizeBB === undefined ? '' : `${raises === 1 ? ' de' : ' para'} ${h.sizeBB}bb`
      return `${quem} deu ${raises === 1 ? 'open' : `${raises + 1}bet`}${tamanho}`
    })
    .join(', ')
}

/** O que já está na mesa quando chega a sua vez: blinds e apostas. */
export const poteBB = (contexto: Contexto): number =>
  lugaresDaMesa(contexto).reduce((soma, l) => soma + l.apostaBB, 0)

/** As fichas na frente do herói depois de agir: pagar iguala a maior aposta, e o fold deixa o que já estava lá. */
export function apostaDoHeroi(spot: Pick<Spot, 'hero' | 'history' | 'actions' | 'stackBB'>, acao: IdAcao): number {
  const lugares = lugaresDaMesa(spot)
  if (acao === 'fold') return lugares[0]!.apostaBB
  if (acao === 'call') return Math.max(...lugares.map((l) => l.apostaBB))
  return spot.actions.find((a) => a.id === acao)?.sizeBB ?? spot.stackBB
}
