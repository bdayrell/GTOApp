import { MAOS_PARA_COMPARAR, diferencaDaMedia, nosSpots, queContam, queMedem, ultimaEMedia } from './contas.ts'
import { dificuldadeDe, type Dificuldade } from './dificuldade.ts'
import { mapaDeErros, type MapaDeErros } from './mapa-de-erros.ts'
import { mira, type Mira } from './mira.ts'
import type { Decisao } from './pontuacao.ts'
import { progressoDoSpot, type ProgressoDoSpot, type SessaoSalva } from './progresso.ts'
import { placar, type Placar } from './relatorio.ts'
import type { SpotDeTreino } from './spot-de-treino.ts'

export interface EvolucaoDoSpot {
  /** Todas as mãos que contam, com as de reforço: é a base do mapa. */
  progresso: ProgressoDoSpot
  /** Dos treinos na dificuldade do mais novo; null sem mãos. */
  acerto: number | null
  mapa: MapaDeErros
  /** Todos os treinos do período; null sem mãos. */
  mira: Mira | null
  /** Só na dificuldade do treino mais novo: mudar de Hard para Insane não é piorar. */
  media: Mira | null
  ultima: Mira | null
  /** Pontos de acerto da última contra a média; ver `diferencaDaMedia`. */
  diferenca: number | null
}

/** Recebe todas as sessões do período (ver `porPeriodo`) e separa o que conta sozinha. */
export function evolucaoDoSpot(sessoes: SessaoSalva[], spot: SpotDeTreino): EvolucaoDoSpot {
  const progresso = progressoDoSpot(queContam(sessoes), spot)
  const doSpot = nosSpots(queMedem(sessoes), [spot])
  const comparacao = ultimaEMedia(doSpot)
  const miraDe = (ds: Decisao[]) => mira(spot, ds)
  return {
    progresso,
    acerto: comparacao && placar([...comparacao.media, ...comparacao.ultima]).parcelaDeAcertos,
    mapa: mapaDeErros(progresso.porMao),
    mira: miraDe(doSpot.flatMap((s) => s.decisoes)),
    media: comparacao && miraDe(comparacao.media),
    ultima: comparacao && miraDe(comparacao.ultima),
    diferenca: comparacao && diferencaDaMedia(comparacao),
  }
}

/** O que a mira desenha: a última sessão e, se der para comparar, a sua média. Com poucas mãos, um ponto só, do período. */
export function pontosDaMira({ mira, media, ultima }: EvolucaoDoSpot): { ultima: Mira; media: Mira | null } | null {
  if (!mira) return null
  // Um dos lados só serve se diz tanto quanto o período inteiro.
  const serve = (m: Mira | null): m is Mira =>
    m !== null && m.veredito !== null && (!m.faltaVertical || mira.faltaVertical)
  if (!serve(ultima) || !serve(media)) return { ultima: mira, media: null }
  return { ultima, media }
}

export type TreinoMedido = Placar & { id: string; inicio: number; n: Dificuldade; spots: string[] }

/** "Acerto por treino": os que têm mãos bastantes para um número, do mais antigo ao mais novo. */
export function treinosMedidos(sessoes: SessaoSalva[], spots: Pick<SpotDeTreino, 'id' | 'version'>[]): TreinoMedido[] {
  // O tamanho é o do treino inteiro: com vários spots, cada um fica só com uma parte das mãos.
  const grandes = new Set(queMedem(sessoes).filter((s) => s.decisoes.length >= MAOS_PARA_COMPARAR).map((s) => s.id))
  return nosSpots(queMedem(sessoes), spots)
    .filter((s) => grandes.has(s.id))
    .sort((a, b) => a.inicio - b.inicio)
    .map((s) => ({ id: s.id, inicio: s.inicio, n: dificuldadeDe(s), spots: [...new Set(s.decisoes.map((d) => d.spot))], ...placar(s.decisoes) }))
}
