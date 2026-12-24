import { sortearDesafio } from '../domain/desafio.ts'
import { combosDaMao } from '../domain/maos.ts'
import type { Decisao } from '../domain/pontuacao.ts'
import { decidir } from '../domain/pontuacao.ts'
import { repetirMaisTarde, type MaoParaRever } from '../domain/rever.ts'
import { criarSorteador, sortearMao, umDe, type MaoSorteada, type ModoDeSorteio, type Sorteador } from '../domain/sorteio.ts'
import type { SpotDeTreino } from '../domain/spot-de-treino.ts'
import type { IdAcao } from '../domain/spot.ts'
import type { Preferencias } from '../storage/preferencias.ts'
import { config, spotPorId } from './dados.ts'

export type Configuracao =
  /** Condições fixas: 30 mãos na borda, com nota a cada mão e sem range (decisões, T7). */
  | { modo: 'desafio'; spots: SpotDeTreino[]; avancar: boolean }
  | {
      modo: 'estudo'
      spots: SpotDeTreino[]
      /** `rever` é "Estudar os erros": cada mão uma vez, e a que errar de novo volta. */
      sorteio: ModoDeSorteio | { tipo: 'rever'; maos: MaoParaRever[] }
      /** null = livre, até encerrar (ou até acabar a fila). */
      total: number | null
      /** Avança sozinho depois da resposta (T5). */
      avancar: boolean
    }

/** Estudo com as suas preferências. */
export const estudoDe = (spots: SpotDeTreino[], prefs: Preferencias): Configuracao => ({
  modo: 'estudo',
  spots,
  sorteio: prefs.tipo === 'facil' ? { tipo: 'facil' } : { tipo: 'dificil', n: prefs.n },
  total: prefs.total === 0 ? null : prefs.total,
  avancar: prefs.avancar,
})

export interface Sessao {
  id: string
  inicio: number
  configuracao: Configuracao
  aleatorio: Sorteador
  /** As mãos já definidas no começo: as 30 do desafio ou os erros a rever. Vazia no estudo com sorteio. */
  fila: MaoSorteada[]
  atual: MaoSorteada
  decisoes: Decisao[]
  /** A mão de cada decisão, com as cartas, para o botão voltar. */
  jogadas: MaoSorteada[]
  /** true depois de responder a mão atual, enquanto mostra o feedback. */
  respondida: boolean
}

/** `?seed=42` no endereço fixa o sorteio, para testes e para reproduzir um problema. */
function novaSemente(): number {
  const daUrl = new URLSearchParams(location.search).get('seed')
  return daUrl ? Number(daUrl) : crypto.getRandomValues(new Uint32Array(1))[0]!
}

/** crypto.randomUUID só existe em https; no celular, pela rede de casa, o app abre em http. */
const novoId = () => Array.from(crypto.getRandomValues(new Uint32Array(4)), (n) => n.toString(16).padStart(8, '0')).join('')

function filaDe(c: Configuracao, aleatorio: Sorteador): MaoSorteada[] {
  if (c.modo === 'desafio') return sortearDesafio(c.spots, aleatorio)
  if (c.sorteio.tipo !== 'rever') return []
  return c.sorteio.maos.map((m) => ({ ...m, cartas: umDe(combosDaMao(m.mao), aleatorio) }))
}
function sortear(c: Configuracao, aleatorio: Sorteador): MaoSorteada {
  if (c.modo === 'desafio' || c.sorteio.tipo === 'rever') throw new Error('estas mãos vêm da fila')
  return sortearMao(c.spots, c.sorteio, aleatorio)
}

/** null = livre, até encerrar. */
export function totalDeMaos({ fila, configuracao: c }: Sessao): number | null {
  if (fila.length > 0) return fila.length
  return c.modo === 'estudo' ? c.total : null
}

export function comecar(configuracao: Configuracao): Sessao {
  const aleatorio = criarSorteador(novaSemente())
  const fila = filaDe(configuracao, aleatorio)
  return {
    id: novoId(),
    inicio: Date.now(),
    configuracao,
    aleatorio,
    fila,
    atual: fila[0] ?? sortear(configuracao, aleatorio),
    decisoes: [],
    jogadas: [],
    respondida: false,
  }
}

export function responder(s: Sessao, acao: IdAcao, ms: number): Sessao {
  const decisao = decidir(spotPorId.get(s.atual.spot)!, s.atual.mao, acao, {
    ms: Math.round(ms),
    em: Date.now(),
    limiteLento: config.slowDecisionSeconds,
  })
  const decisoes = [...s.decisoes, decisao]
  const c = s.configuracao
  const volta = c.modo === 'estudo' && c.sorteio.tipo === 'rever' && decisao.nota === 'erro'
  return {
    ...s,
    decisoes,
    fila: volta ? repetirMaisTarde(s.fila, decisoes.length) : s.fila,
    jogadas: [...s.jogadas, s.atual],
    respondida: true,
  }
}

export function acabou(s: Sessao): boolean {
  const total = totalDeMaos(s)
  return total !== null && s.decisoes.length >= total
}

export function proxima(s: Sessao): Sessao {
  return { ...s, atual: s.fila[s.decisoes.length] ?? sortear(s.configuracao, s.aleatorio), respondida: false }
}
