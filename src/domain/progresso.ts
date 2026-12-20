import type { Mao } from './maos.ts'
import type { Decisao } from './pontuacao.ts'
import { placar, type Placar } from './relatorio.ts'
import type { SpotDeTreino } from './spot-de-treino.ts'

export interface SessaoSalva {
  id: string
  /** Milissegundos desde 1970. */
  inicio: number
  decisoes: Decisao[]
}

export interface ProgressoDoSpot {
  placar: Placar
  /** Uma linha por sessão em que o spot apareceu, da mais antiga para a mais nova. */
  porSessao: (Placar & { id: string; inicio: number })[]
  /** Só as mãos já jogadas. É a base do mapa de calor de erros. */
  porMao: Partial<Record<Mao, { vezes: number; erros: number }>>
  /** Mãos jogadas em outra `version` do range, que ficam fora da conta. */
  maosDeOutraVersao: number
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
    const m = (porMao[d.mao] ??= { vezes: 0, erros: 0 })
    m.vezes++
    if (d.nota === 'erro') m.erros++
  }
  return { placar: placar(todas), porSessao, porMao, maosDeOutraVersao }
}
