import { MAOS_DO_DESAFIO, sortearDesafio } from '../domain/desafio.ts'
import type { Decisao } from '../domain/pontuacao.ts'
import { decidir } from '../domain/pontuacao.ts'
import { criarSorteador, sortearMao, type MaoSorteada, type ModoDeSorteio, type Sorteador } from '../domain/sorteio.ts'
import type { SpotDeTreino } from '../domain/spot-de-treino.ts'
import type { IdAcao } from '../domain/spot.ts'
import { config, spotPorId } from './dados.ts'

export type Configuracao =
  /** Condições fixas: 30 mãos, sem nota a cada mão, sem range e sem voltar (decisões, T7). */
  | { modo: 'desafio'; spots: SpotDeTreino[] }
  | {
      modo: 'estudo'
      spots: SpotDeTreino[]
      sorteio: ModoDeSorteio
      /** null = livre, até encerrar. */
      total: number | null
      /** Avança sozinho depois da resposta (T5). */
      avancar: boolean
    }

export const totalDeMaos = (c: Configuracao) => (c.modo === 'desafio' ? MAOS_DO_DESAFIO : c.total)

export interface Sessao {
  id: string
  inicio: number
  configuracao: Configuracao
  aleatorio: Sorteador
  /** As 30 mãos do desafio, sorteadas no começo; vazia no estudo. */
  desafio: MaoSorteada[]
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

export function comecar(configuracao: Configuracao): Sessao {
  const aleatorio = criarSorteador(novaSemente())
  const desafio = configuracao.modo === 'desafio' ? sortearDesafio(configuracao.spots, aleatorio) : []
  return {
    id: novoId(),
    inicio: Date.now(),
    configuracao,
    aleatorio,
    desafio,
    atual: configuracao.modo === 'desafio' ? desafio[0]! : sortearMao(configuracao.spots, configuracao.sorteio, aleatorio),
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

export function acabou(s: Sessao): boolean {
  const total = totalDeMaos(s.configuracao)
  return total !== null && s.decisoes.length >= total
}

export function proxima(s: Sessao): Sessao {
  const c = s.configuracao
  const atual = c.modo === 'desafio' ? s.desafio[s.decisoes.length]! : sortearMao(c.spots, c.sorteio, s.aleatorio)
  return { ...s, atual, respondida: false }
}
