import { sortearDesafio } from '../domain/desafio.ts'
import { combosDaMao } from '../domain/maos.ts'
import type { Decisao } from '../domain/pontuacao.ts'
import { decidir } from '../domain/pontuacao.ts'
import { dificuldadeDoPasso, ehBase, MAOS_DO_PASSO, maosDoPasso, type Desafio } from '../domain/jornada.ts'
import { repetirMaisTarde, type MaoParaRever } from '../domain/rever.ts'
import { criarSorteador, sortearMao, umDe, type MaoSorteada, type ModoDeSorteio, type Sorteador } from '../domain/sorteio.ts'
import type { SessaoSalva, TipoDaSessao } from '../domain/progresso.ts'
import type { SpotDeTreino } from '../domain/spot-de-treino.ts'
import type { IdAcao } from '../domain/spot.ts'
import type { Preferencias } from '../storage/preferencias.ts'
import { config, jornada, spotPorId } from './dados.ts'

interface Origem {
  /** Ausente = treino livre. */
  tipo?: TipoDaSessao
  /** O passo da jornada: as mãos já vêm escolhidas. Em `spots`, o primeiro é o do passo e os outros voltam na travessia. */
  passo?: { spot: string; passo: Desafio }
}

export type Configuracao = Origem &
  (
  /** Metade fold e metade jogo, com nota a cada mão e sem range (decisões, T7). `n` é a dificuldade. */
  | { modo: 'desafio'; spots: SpotDeTreino[]; total: number; n: number }
  | {
      modo: 'estudo'
      spots: SpotDeTreino[]
      /** `rever` é "Estudar os erros": cada mão uma vez, e a que errar de novo volta. */
      sorteio: ModoDeSorteio | { tipo: 'rever'; maos: MaoParaRever[] }
      /** null = livre, até encerrar (ou até acabar a fila). */
      total: number | null
    }
  )

/** Estudo com as suas preferências. */
export const estudoDe = (spots: SpotDeTreino[], prefs: Preferencias): Configuracao => ({
  modo: 'estudo',
  spots,
  sorteio: prefs.tipo === 'facil' ? { tipo: 'facil' } : { tipo: 'dificil', n: prefs.n },
  total: prefs.total === 0 ? null : prefs.total,
})

/** Desafio com as suas preferências. */
export const desafioDe = (spots: SpotDeTreino[], prefs: Preferencias): Configuracao => ({
  modo: 'desafio',
  spots,
  total: prefs.totalDesafio,
  n: prefs.nDesafio,
})

/** Um passo da jornada. A base tem o range à mão; os outros, não. */
export function treinoDoPasso(passo: Desafio, spot: SpotDeTreino, anteriores: SpotDeTreino[]): Configuracao {
  const n = dificuldadeDoPasso(passo, [spot])
  const comum = { tipo: 'jornada' as const, passo: { spot: spot.id, passo }, total: MAOS_DO_PASSO }
  if (ehBase(passo)) return { ...comum, modo: 'estudo', spots: [spot], sorteio: n === 0 ? { tipo: 'facil' } : { tipo: 'dificil', n } }
  return { ...comum, modo: 'desafio', spots: passo === 'travessia' ? [spot, ...anteriores] : [spot], n }
}

export interface Sessao {
  id: string
  inicio: number
  configuracao: Configuracao
  aleatorio: Sorteador
  /** As mãos já definidas no começo: as do desafio ou os erros a rever. Vazia no estudo com sorteio. */
  fila: MaoSorteada[]
  atual: MaoSorteada
  decisoes: Decisao[]
  /** A mão de cada decisão, com as cartas, para o botão voltar. */
  jogadas: MaoSorteada[]
  /** true depois de responder a mão atual, enquanto mostra o feedback. */
  respondida: boolean
  /** O range foi aberto nesta mão: ela não conta na evolução. */
  olhou: boolean
}

/** Como a sessão fica guardada. */
export function paraSalvar({ id, inicio, configuracao: c, decisoes }: Sessao): SessaoSalva {
  const n = c.modo === 'desafio' ? c.n : c.sorteio.tipo === 'facil' ? 0 : c.sorteio.tipo === 'dificil' ? c.sorteio.n : undefined
  return { id, inicio, modo: c.modo, tipo: c.tipo ?? 'livre', passo: c.passo, total: c.total ?? undefined, n, decisoes }
}

/** `?seed=42` no endereço fixa o sorteio, para testes e para reproduzir um problema. */
export function novaSemente(): number {
  const daUrl = new URLSearchParams(location.search).get('seed')
  return daUrl ? Number(daUrl) : crypto.getRandomValues(new Uint32Array(1))[0]!
}

/** crypto.randomUUID só existe em https; no celular, pela rede de casa, o app abre em http. */
const novoId = () => Array.from(crypto.getRandomValues(new Uint32Array(4)), (n) => n.toString(16).padStart(8, '0')).join('')

function filaDe(c: Configuracao, aleatorio: Sorteador): MaoSorteada[] {
  if (c.passo) {
    const [spot, ...anteriores] = c.spots
    const duasPartes = jornada.find((p) => p.spot === spot!.id)?.duasPartes ?? false
    return maosDoPasso(c.passo.passo, spot!, { duasPartes, anteriores }, aleatorio)
  }
  if (c.modo === 'desafio') return sortearDesafio(c.spots, aleatorio, c.total, c.n)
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
    olhou: false,
  }
}

export function responder(s: Sessao, acao: IdAcao, ms: number): Sessao {
  const decisao = decidir(spotPorId.get(s.atual.spot)!, s.atual.mao, acao, {
    ms: Math.round(ms),
    em: Date.now(),
    limiteLento: config.slowDecisionSeconds,
    rangeAberto: s.olhou ?? false,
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
  return { ...s, atual: s.fila[s.decisoes.length] ?? sortear(s.configuracao, s.aleatorio), respondida: false, olhou: false }
}

const CHAVE_DA_SESSAO = 'treino-preflop:em-andamento'

/** O navegador pode recarregar a página quando você sai do app e volta. A sessão fica guardada até a aba fechar. */
export function guardarSessao(s: Sessao | null): void {
  try {
    if (!s) return sessionStorage.removeItem(CHAVE_DA_SESSAO)
    const { aleatorio: _, configuracao, ...resto } = s
    sessionStorage.setItem(CHAVE_DA_SESSAO, JSON.stringify({ ...resto, configuracao: { ...configuracao, spots: configuracao.spots.map((x) => x.id) } }))
  } catch {
    // Sem espaço: só não volta depois de recarregar.
  }
}
export function recuperarSessao(): Sessao | null {
  try {
    const s = JSON.parse(sessionStorage.getItem(CHAVE_DA_SESSAO) ?? 'null')
    if (!s) return null
    const spots = s.configuracao.spots.map((id: string) => spotPorId.get(id))
    return spots.every(Boolean) ? { ...s, configuracao: { ...s.configuracao, spots }, aleatorio: criarSorteador(novaSemente()) } : null
  } catch {
    return null
  }
}
