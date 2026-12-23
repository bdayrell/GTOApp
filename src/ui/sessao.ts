import type { Decisao } from '../domain/pontuacao.ts'
import { decidir } from '../domain/pontuacao.ts'
import { criarSorteador, sortearMao, type MaoSorteada, type ModoDeSorteio, type Sorteador } from '../domain/sorteio.ts'
import type { SpotDeTreino } from '../domain/spot-de-treino.ts'
import type { IdAcao } from '../domain/spot.ts'
import { config, spotPorId } from './dados.ts'

export interface Configuracao {
  spots: SpotDeTreino[]
  modo: ModoDeSorteio
  /** null = livre, até encerrar. */
  total: number | null
  /** Modo prova: sem nota a cada mão, sem range e sem voltar (decisões, T7). */
  prova: boolean
  /** Avança sozinho depois da resposta (T5). */
  avancar: boolean
}

export interface Sessao {
  id: string
  inicio: number
  configuracao: Configuracao
  aleatorio: Sorteador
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

export function comecar(configuracao: Configuracao): Sessao {
  const aleatorio = criarSorteador(novaSemente())
  return {
    id: crypto.randomUUID(),
    inicio: Date.now(),
    configuracao,
    aleatorio,
    atual: sortearMao(configuracao.spots, configuracao.modo, aleatorio),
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
  return { ...s, decisoes: [...s.decisoes, decisao], jogadas: [...s.jogadas, s.atual], respondida: true }
}

export const acabou = (s: Sessao) => s.configuracao.total !== null && s.decisoes.length >= s.configuracao.total

export function proxima(s: Sessao): Sessao {
  const { spots, modo } = s.configuracao
  return { ...s, atual: sortearMao(spots, modo, s.aleatorio), respondida: false }
}
