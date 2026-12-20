import { z } from 'zod'

const esquemaResumo = z.object({ id: z.string().min(1), name: z.string().min(1) })

export type ResumoSpot = z.infer<typeof esquemaResumo>

/** Confere o mínimo de um spot: id, nome e id igual ao nome do arquivo. */
export function lerResumo(arquivo: string, conteudo: unknown): ResumoSpot {
  const r = esquemaResumo.safeParse(conteudo)
  if (!r.success) throw new Error(`${arquivo}: precisa de "id" e "name"`)
  const esperado = arquivo.replace(/\.ya?ml$/, '')
  if (r.data.id !== esperado) {
    throw new Error(`${arquivo}: o id "${r.data.id}" não bate com o nome do arquivo`)
  }
  return r.data
}
