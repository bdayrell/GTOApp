import { foiAteOFim } from './desafio.ts'
import { daMesmaDificuldadeDoUltimo, dificuldadeDe, type Dificuldade } from './dificuldade.ts'
import { mapaDeErros, type MapaDeErros } from './mapa-de-erros.ts'
import { mira, type Mira } from './mira.ts'
import type { Decisao } from './pontuacao.ts'
import { progressoDoSpot, type ProgressoDoSpot, type SessaoSalva } from './progresso.ts'
import { placar, type Placar } from './relatorio.ts'
import type { SpotDeTreino } from './spot-de-treino.ts'

/** Só o desafio conta na evolução (D5). Todo cálculo da evolução começa por aqui. */
export const soDesafios = (sessoes: SessaoSalva[]): SessaoSalva[] => sessoes.filter((s) => s.modo === 'desafio')

/** Primeira e segunda metade, em ordem de data. Com número ímpar, a do meio é "agora"; com uma só, não há antes. */
export function antesEAgora<T extends { id: string; inicio: number }>(sessoes: T[]): { antes: T[]; agora: T[] } {
  const emOrdem = [...sessoes].sort((a, b) => a.inicio - b.inicio || (a.id < b.id ? -1 : 1))
  const corte = Math.floor(emOrdem.length / 2)
  return { antes: emOrdem.slice(0, corte), agora: emOrdem.slice(corte) }
}

export interface EvolucaoDoSpot {
  progresso: ProgressoDoSpot
  /** "Acerto por desafio": só os que foram até o fim. */
  completos: (ProgressoDoSpot['porSessao'][number] & { n: Dificuldade })[]
  /** Dos desafios na dificuldade do mais novo; null sem mãos. */
  acerto: number | null
  mapa: MapaDeErros
  /** Todos os desafios do período; null sem mãos. */
  mira: Mira | null
  /** Só na dificuldade do desafio mais novo: mudar de Hard para Insane não é piorar. */
  antes: Mira | null
  agora: Mira | null
}

/** Recebe todas as sessões do período (ver `porPeriodo`) e separa os desafios sozinha. */
export function evolucaoDoSpot(sessoes: SessaoSalva[], spot: SpotDeTreino): EvolucaoDoSpot {
  const desafios = soDesafios(sessoes)
  const progresso = progressoDoSpot(desafios, spot)
  // O tamanho é o do desafio inteiro: com vários spots, cada um fica só com uma parte das mãos.
  const inteiros = new Map(desafios.filter(foiAteOFim).map((s) => [s.id, dificuldadeDe(s)]))

  const doSpot = desafios
    .map((s) => ({ ...s, decisoes: s.decisoes.filter((d) => d.spot === spot.id && d.versao === spot.version) }))
    .filter((s) => s.decisoes.length > 0)
  const comparaveis = daMesmaDificuldadeDoUltimo(doSpot)
  const { antes, agora } = antesEAgora(comparaveis)
  const miraDe = (l: { decisoes: Decisao[] }[]) => mira(spot, l.flatMap((s) => s.decisoes))

  return {
    progresso,
    completos: progresso.porSessao.flatMap((s) => (inteiros.has(s.id) ? [{ ...s, n: inteiros.get(s.id)! }] : [])),
    acerto: comparaveis.length > 0 ? placar(comparaveis.flatMap((s) => s.decisoes)).parcelaDeAcertos : null,
    mapa: mapaDeErros(progresso.porMao),
    mira: miraDe(doSpot),
    antes: miraDe(antes),
    agora: miraDe(agora),
  }
}

/** O que a mira desenha: onde você está agora e, se der para comparar, onde estava antes. */
export function pontosDaMira({ mira, antes, agora }: EvolucaoDoSpot): { agora: Mira; antes: Mira | null } | null {
  if (!mira) return null
  // Uma metade só serve se diz tanto quanto o período inteiro.
  const serve = (m: Mira | null): m is Mira =>
    m !== null && m.veredito !== null && (!m.faltaVertical || mira.faltaVertical)
  if (!serve(agora)) return { agora: mira, antes: null }
  return { agora, antes: serve(antes) ? antes : null }
}

/** "Acerto por desafio" na página de todos os spots: só os que foram até o fim, do mais antigo ao mais novo. */
export function desafiosCompletos(
  sessoes: SessaoSalva[],
  spots: Pick<SpotDeTreino, 'id' | 'version'>[],
): (Placar & { id: string; inicio: number; n: Dificuldade; spots: string[] })[] {
  const versoes = new Map(spots.map((s) => [s.id, s.version]))
  return soDesafios(sessoes)
    .filter(foiAteOFim)
    .map((s) => ({ ...s, decisoes: s.decisoes.filter((d) => versoes.get(d.spot) === d.versao) }))
    .filter((s) => s.decisoes.length > 0)
    .sort((a, b) => a.inicio - b.inicio)
    .map((s) => ({ id: s.id, inicio: s.inicio, n: dificuldadeDe(s), spots: [...new Set(s.decisoes.map((d) => d.spot))], ...placar(s.decisoes) }))
}
