import { sortearDesafio } from '../domain/desafio.ts'
import { combosDaMao } from '../domain/maos.ts'
import type { Decisao } from '../domain/pontuacao.ts'
import { decidir } from '../domain/pontuacao.ts'
import { dificuldadeDoPasso, ehBase, MAOS_DO_PASSO, maosDoPasso, type Desafio } from '../domain/jornada.ts'
import { repetirMaisTarde, type MaoParaRever } from '../domain/rever.ts'
import { criarSorteador, sortearMao, spotsSemBorda, umDe, type MaoSorteada, type ModoDeSorteio, type Sorteador } from '../domain/sorteio.ts'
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
  /** Sem o range: os passos da jornada depois da base. `n` é a dificuldade. */
  | { modo: 'desafio'; spots: SpotDeTreino[]; total: number; n: number }
  | {
      modo: 'estudo'
      spots: SpotDeTreino[]
      /** `rever` é "Estudar os erros": cada mão uma vez, e a que errar de novo volta. */
      sorteio: ModoDeSorteio | { tipo: 'rever'; maos: MaoParaRever[] }
      /** null = até você parar (ou até acabar a fila). */
      total: number | null
    }
  )

/** Treino livre: com o range à mão no puxador. Spot em que o range não muda nunca não tem mão difícil, e joga com qualquer uma. */
export function treinoLivre(spots: SpotDeTreino[], { dificuldade, total }: Pick<Preferencias, 'dificuldade' | 'total'>): Configuracao {
  const n = spotsSemBorda(spots).length > 0 ? 0 : dificuldade
  return { modo: 'estudo', spots, sorteio: n === 0 ? { tipo: 'facil' } : { tipo: 'dificil', n }, total: total === 0 ? null : total }
}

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
  /** As mãos já definidas no começo. Vazia quando cada uma é sorteada na hora. */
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
  // Com um número de mãos, metade é de fold e metade de jogo; até parar, cada mão é sorteada na hora.
  if (c.sorteio.tipo === 'facil' || c.sorteio.tipo === 'dificil') {
    return c.tipo || c.total === null ? [] : sortearDesafio(c.spots, aleatorio, c.total, c.sorteio.tipo === 'facil' ? 0 : c.sorteio.n)
  }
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

/** Um passo da jornada parado no meio espera por você, mesmo que um treino livre comece depois. */
export interface EmAndamento {
  passo: Sessao | null
  outro: Sessao | null
  /** Qual dos dois está na tela do treino. */
  naTela: 'passo' | 'outro'
}
export type Lugar = EmAndamento['naTela']
export const lugarDe = (c: Configuracao): Lugar => (c.passo ? 'passo' : 'outro')
const NADA: EmAndamento = { passo: null, outro: null, naTela: 'outro' }

const CHAVE = 'treino-preflop:em-andamento'

/** Fica no aparelho: dá para fechar o app no meio e continuar no outro dia. */
export function guardarEmAndamento({ passo, outro, naTela }: EmAndamento): void {
  const paraTexto = (s: Sessao | null) => {
    if (!s) return null
    const { aleatorio: _, configuracao, ...resto } = s
    return { ...resto, configuracao: { ...configuracao, spots: configuracao.spots.map((x) => x.id) } }
  }
  try {
    if (!passo && !outro) return localStorage.removeItem(CHAVE)
    localStorage.setItem(CHAVE, JSON.stringify({ passo: paraTexto(passo), outro: paraTexto(outro), naTela }))
  } catch {
    // Sem espaço: só não volta depois de fechar.
  }
}
export function recuperarEmAndamento(): EmAndamento {
  try {
    const salvo = JSON.parse(localStorage.getItem(CHAVE) ?? 'null')
    if (!salvo) return NADA
    const ler = (s: any): Sessao | null => {
      const spots = s?.configuracao.spots.map((id: string) => spotPorId.get(id))
      return spots?.every(Boolean) ? { ...s, configuracao: { ...s.configuracao, spots }, aleatorio: criarSorteador(novaSemente()) } : null
    }
    return { passo: ler(salvo.passo), outro: ler(salvo.outro), naTela: salvo.naTela === 'passo' ? 'passo' : 'outro' }
  } catch {
    return NADA
  }
}
