import { z } from 'zod'
import { TODAS_AS_MAOS } from '../domain/maos.ts'
import { MODOS_DA_SESSAO, type SessaoSalva } from '../domain/progresso.ts'
import { ACOES } from '../domain/spot.ts'

/**
 * Mudou o formato salvo? Some 1 aqui, escreva em MIGRACOES a função que leva da
 * versão anterior para a nova e adicione um teste.
 */
export const VERSAO_DO_ESQUEMA = 4

type Dado = Record<string, unknown>
/** A chave é a versão de origem: MIGRACOES[1] leva da versão 1 para a 2. */
type Migracoes = Record<number, (d: Dado) => Dado>
const GRAVIDADE_V1: Record<string, string> = { borda: 'marginal', grave: 'grosseiro' }
const MIGRACOES: Migracoes = {
  // 22/12/2026: "erro de borda" virou erro marginal e "erro grave" virou erro grosseiro (D12, C9).
  1: (d) => ({
    ...d,
    sessoes: (d.sessoes as Dado[]).map((s) => ({
      ...s,
      decisoes: (s.decisoes as Dado[]).map((x) =>
        x.gravidade === undefined ? x : { ...x, gravidade: GRAVIDADE_V1[x.gravidade as string] ?? x.gravidade },
      ),
    })),
  }),
  // 24/12/2026: a sessão ganhou o modo. As antigas entram como desafio (C10).
  2: (d) => ({ ...d, sessoes: (d.sessoes as Dado[]).map((s) => ({ ...s, modo: 'desafio' })) }),
  // 24/12/2026: o desafio ganhou número de mãos e dificuldade. Antes eram sempre 30 mãos com N = 2.
  3: (d) => ({ ...d, sessoes: (d.sessoes as Dado[]).map((s) => (s.modo === 'desafio' ? { ...s, total: 30, n: 2 } : s)) }),
}

export const CHAVE = 'treino-preflop'
export const CHAVE_ILEGIVEL = 'treino-preflop:ilegivel'

export type Deposito = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>

const maos = new Set(TODAS_AS_MAOS)
const acao = z.enum(ACOES)
const esquema = z.object({
  schemaVersion: z.literal(VERSAO_DO_ESQUEMA),
  sessoes: z.array(
    z.object({
      id: z.string().min(1),
      inicio: z.number(),
      modo: z.enum(MODOS_DA_SESSAO),
      total: z.number().int().positive().optional(),
      n: z.number().int().min(0).max(3).optional(),
      decisoes: z.array(
        z.object({
          spot: z.string(),
          versao: z.number(),
          mao: z.string().refine((m) => maos.has(m)),
          acao,
          esperada: acao,
          nota: z.enum(['melhor', 'aceita', 'erro']),
          gravidade: z.enum(['marginal', 'grosseiro']).optional(),
          lento: z.boolean(),
          ms: z.number().min(0),
          em: z.number(),
        }),
      ),
    }),
  ),
})

export function migrar(dado: Dado, migracoes: Migracoes = MIGRACOES, ate = VERSAO_DO_ESQUEMA): Dado {
  let atual = dado
  for (let v = Number(dado.schemaVersion); v < ate; v++) {
    const passo = migracoes[v]
    if (!passo) throw new Error(`falta a migração da versão ${v}`)
    atual = { ...passo(atual), schemaVersion: v + 1 }
  }
  return atual
}

export const exportar = (sessoes: SessaoSalva[]): string =>
  JSON.stringify({ schemaVersion: VERSAO_DO_ESQUEMA, sessoes })

/** Lê um JSON exportado (de qualquer versão antiga) ou dá um erro que o usuário entende. */
export function importar(texto: string): SessaoSalva[] {
  const recusa = new Error('Este não é um arquivo de progresso deste app.')
  let dado: Dado
  try {
    dado = JSON.parse(texto)
  } catch {
    throw recusa
  }
  if (!Number.isInteger(dado?.schemaVersion)) throw recusa
  if ((dado.schemaVersion as number) > VERSAO_DO_ESQUEMA) {
    throw new Error('Este progresso foi salvo por uma versão mais nova do app. Recarregue a página e tente de novo.')
  }
  let migrado: Dado
  try {
    migrado = migrar(dado)
  } catch {
    throw recusa
  }
  const lido = esquema.safeParse(migrado)
  if (!lido.success) throw recusa
  return lido.data.sessoes as SessaoSalva[]
}

export function carregar(deposito: Deposito): { sessoes: SessaoSalva[]; aviso?: string } {
  const texto = deposito.getItem(CHAVE)
  if (texto === null) return { sessoes: [] }
  try {
    return { sessoes: importar(texto) }
  } catch {
    // Tira do caminho sem apagar: o próximo salvamento não destrói o que havia.
    deposito.removeItem(CHAVE)
    deposito.setItem(CHAVE_ILEGIVEL, texto)
    return { sessoes: [], aviso: 'Não consegui ler o progresso salvo. Guardei uma cópia e comecei do zero.' }
  }
}

export const salvar = (deposito: Deposito, sessoes: SessaoSalva[]): void => deposito.setItem(CHAVE, exportar(sessoes))

/** Une por id de sessão; se a mesma sessão está dos dois lados, fica a que tem mais mãos. */
export function juntar(a: SessaoSalva[], b: SessaoSalva[]): SessaoSalva[] {
  const porId = new Map(a.map((s) => [s.id, s]))
  for (const s of b) {
    const existente = porId.get(s.id)
    if (!existente || s.decisoes.length > existente.decisoes.length) porId.set(s.id, s)
  }
  return [...porId.values()].sort((x, y) => x.inicio - y.inicio)
}
