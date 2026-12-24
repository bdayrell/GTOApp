import { MAOS_DO_DESAFIO } from './desafio.ts'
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
  /** "Acerto por desafio": só os que chegaram às 30 mãos. */
  completos: ProgressoDoSpot['porSessao']
  mapa: MapaDeErros
  /** Todos os desafios do período; null sem mãos. */
  mira: Mira | null
  antes: Mira | null
  agora: Mira | null
}

/** Recebe todas as sessões do período (ver `porPeriodo`) e separa os desafios sozinha. */
export function evolucaoDoSpot(sessoes: SessaoSalva[], spot: SpotDeTreino): EvolucaoDoSpot {
  const desafios = soDesafios(sessoes)
  const progresso = progressoDoSpot(desafios, spot)
  // O tamanho é o do desafio inteiro: com vários spots, cada um fica só com uma parte das 30.
  const inteiros = new Set(desafios.filter((s) => s.decisoes.length >= MAOS_DO_DESAFIO).map((s) => s.id))

  const doSpot = desafios
    .map((s) => ({ ...s, decisoes: s.decisoes.filter((d) => d.spot === spot.id && d.versao === spot.version) }))
    .filter((s) => s.decisoes.length > 0)
  const { antes, agora } = antesEAgora(doSpot)
  const miraDe = (l: { decisoes: Decisao[] }[]) => mira(spot, l.flatMap((s) => s.decisoes))

  return {
    progresso,
    completos: progresso.porSessao.filter((s) => inteiros.has(s.id)),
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

/** "Acerto por desafio" na página de todos os spots: só os que chegaram às 30 mãos, do mais antigo ao mais novo. */
export function desafiosCompletos(
  sessoes: SessaoSalva[],
  spots: Pick<SpotDeTreino, 'id' | 'version'>[],
): (Placar & { id: string; inicio: number; spots: string[] })[] {
  const versoes = new Map(spots.map((s) => [s.id, s.version]))
  return soDesafios(sessoes)
    .filter((s) => s.decisoes.length >= MAOS_DO_DESAFIO)
    .map((s) => ({ ...s, decisoes: s.decisoes.filter((d) => versoes.get(d.spot) === d.versao) }))
    .filter((s) => s.decisoes.length > 0)
    .sort((a, b) => a.inicio - b.inicio)
    .map((s) => ({ id: s.id, inicio: s.inicio, spots: [...new Set(s.decisoes.map((d) => d.spot))], ...placar(s.decisoes) }))
}
