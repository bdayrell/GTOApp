import { z } from 'zod'
import { opcaoMaisPerto } from '../domain/quantidade.ts'

/**
 * Última configuração do treino livre e do treino (decisões, T8).
 * Fica numa chave separada do progresso: perder isto só volta ao padrão.
 */
export interface Preferencias {
  /** ids dos spots marcados no treino livre; null = todos os abertos. */
  spots: string[] | null
  /** 0 = qualquer mão, 1 a 3 = nível de borda. */
  dificuldade: number
  /** Mãos do treino livre; 0 = até parar. */
  total: number
  avancar: boolean
  /** Quanto a resposta fica na tela, em ms. */
  esperaAcerto: number
  esperaErro: number
  /** Quando a linha da mão aparece, nos treinos com o range à mão. */
  linha: 'nunca' | 'erro' | 'sempre'
  /** Arrastar as cartas para responder. */
  gestos: boolean
  vibrar: boolean
  /** Treina qualquer spot, sem esperar a jornada abrir. */
  todosAbertos: boolean
}

export const CHAVE_PREFERENCIAS = 'treino-preflop:preferencias'

type Deposito = Pick<Storage, 'getItem' | 'setItem'>

const campos = {
  spots: z.array(z.string()).min(1).nullable(),
  dificuldade: z.number().int().min(0).max(3),
  total: z.number().int().min(0).transform(opcaoMaisPerto),
  avancar: z.boolean(),
  esperaAcerto: z.number().min(500).max(3000),
  esperaErro: z.number().min(500).max(5000),
  linha: z.enum(['nunca', 'erro', 'sempre']),
  gestos: z.boolean(),
  vibrar: z.boolean(),
  todosAbertos: z.boolean(),
} satisfies Record<keyof Preferencias, z.ZodType>

/** Até 30/12 o estudo e o desafio guardavam cada um a sua dificuldade e as suas mãos: vale o último modo usado. */
function daVersaoAntiga(salvo: Record<string, unknown>): Record<string, unknown> {
  if (salvo.dificuldade !== undefined) return salvo
  if (salvo.modo === 'desafio') return { ...salvo, dificuldade: salvo.nDesafio, total: salvo.totalDesafio }
  return { ...salvo, dificuldade: { facil: 0, dificil: salvo.n }[String(salvo.tipo)] }
}

/** Lê campo por campo: o que estiver estragado volta ao padrão, o resto fica. */
export function lerPreferencias(deposito: Deposito, padrao: Preferencias): Preferencias {
  let salvo: Record<string, unknown> = {}
  try {
    const lido: unknown = JSON.parse(deposito.getItem(CHAVE_PREFERENCIAS) ?? '{}')
    if (lido && typeof lido === 'object') salvo = lido as Record<string, unknown>
  } catch {
    return padrao
  }
  salvo = daVersaoAntiga(salvo)
  const r: Record<string, unknown> = { ...padrao }
  for (const [nome, esquema] of Object.entries(campos)) {
    const v = esquema.safeParse(salvo[nome])
    if (v.success) r[nome] = v.data
  }
  return r as unknown as Preferencias
}

export const gravarPreferencias = (deposito: Deposito, p: Preferencias): void =>
  deposito.setItem(CHAVE_PREFERENCIAS, JSON.stringify(p))
