import type { Mao } from './maos.ts'
import type { Decisao } from './pontuacao.ts'
import { direcaoDoErro, placar, type Direcao, type Placar } from './relatorio.ts'
import type { SpotDeTreino } from './spot-de-treino.ts'

/** Estudo é para aprender, com o range à mão; desafio é para medir, sem ele. */
export const MODOS_DA_SESSAO = ['estudo', 'desafio'] as const
export type ModoDaSessao = (typeof MODOS_DA_SESSAO)[number]

/** De onde veio o treino: escolhido no treino livre, um passo da jornada, ou um reforço de erros e leaks. */
export const TIPOS_DA_SESSAO = ['livre', 'jornada', 'reforco'] as const
export type TipoDaSessao = (typeof TIPOS_DA_SESSAO)[number]

/** Um passo da jornada vencido (ver jornada.ts). Fica guardado à parte das mãos: recomeçar a jornada não apaga o histórico. */
export interface PassoVencido {
  id: string
  spot: string
  passo: string
  em: number
  /** A sessão em que venceu. */
  sessao: string
}

export interface SessaoSalva {
  id: string
  modo: ModoDaSessao
  /** Milissegundos desde 1970. */
  inicio: number
  decisoes: Decisao[]
  tipo?: TipoDaSessao | undefined
  /** O passo da jornada que esta sessão tenta vencer. */
  passo?: { spot: string; passo: string } | undefined
  /** Quantas mãos foram pedidas e a dificuldade (0 = qualquer mão). */
  total?: number | undefined
  n?: number | undefined
}

export interface ProgressoDoSpot {
  placar: Placar
  /** Uma linha por sessão em que o spot apareceu, da mais antiga para a mais nova. */
  porSessao: (Placar & { id: string; inicio: number })[]
  /** Só as mãos já jogadas. É a base do mapa de erros. */
  porMao: Partial<Record<Mao, HistoricoDaMao>>
  /** Mãos jogadas em outra `version` do range, que ficam fora da conta. */
  maosDeOutraVersao: number
}

export interface HistoricoDaMao {
  vezes: number
  erros: number
  /** Erros por direção. */
  porDirecao: Partial<Record<Direcao, number>>
}

export function progressoDoSpot(sessoes: SessaoSalva[], spot: Pick<SpotDeTreino, 'id' | 'version'>): ProgressoDoSpot {
  let maosDeOutraVersao = 0
  const porMao: ProgressoDoSpot['porMao'] = {}
  const todas: Decisao[] = []
  const porSessao: ProgressoDoSpot['porSessao'] = []

  for (const s of [...sessoes].sort((a, b) => a.inicio - b.inicio)) {
    const doSpot = s.decisoes.filter((d) => d.spot === spot.id)
    const atuais = doSpot.filter((d) => d.versao === spot.version)
    maosDeOutraVersao += doSpot.length - atuais.length
    if (atuais.length === 0) continue
    todas.push(...atuais)
    porSessao.push({ id: s.id, inicio: s.inicio, ...placar(atuais) })
  }
  for (const d of todas) {
    const m = (porMao[d.mao] ??= { vezes: 0, erros: 0, porDirecao: {} })
    m.vezes++
    if (d.nota !== 'erro') continue
    m.erros++
    const direcao = direcaoDoErro(d.acao, d.esperada)
    m.porDirecao[direcao] = (m.porDirecao[direcao] ?? 0) + 1
  }
  return { placar: placar(todas), porSessao, porMao, maosDeOutraVersao }
}

const DIA_MS = 86_400_000

/** Sessões dos últimos `dias` dias; null = todas. `agora` vem de fora para o teste ser reproduzível. */
export function porPeriodo(sessoes: SessaoSalva[], dias: number | null, agora: number): SessaoSalva[] {
  if (dias === null) return sessoes
  return sessoes.filter((s) => s.inicio >= agora - dias * DIA_MS)
}
