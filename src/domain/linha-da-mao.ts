import { familiaDaMao, maosDaFamilia } from './familias.ts'
import { RANKS, type Mao, type Rank } from './maos.ts'

const TAMANHO_DA_LINHA = 7

/** Até 7 mãos em volta de `mao`. Perto da ponta a janela encosta, em vez de encolher. */
function janela(maos: Mao[], mao: Mao): Mao[] {
  const inicio = Math.max(0, Math.min(maos.indexOf(mao) - 3, maos.length - TAMANHO_DA_LINHA))
  return maos.slice(inicio, inicio + TAMANHO_DA_LINHA)
}

/** Linha da mão (T4): mesma carta alta e tipo, kickers vizinhos. Em pares, os pares vizinhos. */
export function linhaDaMao(mao: Mao): Mao[] {
  const alta = RANKS.indexOf(mao[0] as Rank)
  const maos = mao.length === 2 ? RANKS.map((r) => r + r) : RANKS.slice(alta + 1).map((r) => `${mao[0]}${r}${mao[2]}`)
  return janela(maos, mao)
}

const buraco = (m: Mao) => RANKS.indexOf(m[1] as Rank) - RANKS.indexOf(m[0] as Rank)

/** A linha que um leak mostra. Conectores e broadways não são vizinhos de kicker: mostra a própria família. */
export function linhaDaFamilia(mao: Mao): Mao[] {
  const familia = familiaDaMao(mao)
  if (familia === 'conectores suited') return janela(maosDaFamilia(familia).filter((m) => buraco(m) === buraco(mao)), mao)
  if (familia.startsWith('broadways')) return janela(maosDaFamilia(familia), mao)
  return linhaDaMao(mao)
}
