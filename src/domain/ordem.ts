import { z } from 'zod'

const esquema = z.strictObject({ ordem: z.array(z.string()).min(1) })

/** Lê data/jornada.yaml: a ordem em que os spots se aprendem. */
export function lerOrdem(conteudo: unknown): string[] {
  const r = esquema.safeParse(conteudo)
  if (!r.success) throw new Error(r.error.issues.map((i) => `jornada.yaml: ${i.path.join('.')}: ${i.message}`).join('\n'))
  const { ordem } = r.data
  const repetido = ordem.find((id, i) => ordem.indexOf(id) !== i)
  if (repetido) throw new Error(`jornada.yaml: ${repetido} aparece duas vezes`)
  return ordem
}

/** Os spots na ordem de aprender. Quem não está nela vai para o fim, como estava. */
export function naOrdem<T extends { id: string }>(spots: T[], ordem: string[]): T[] {
  const lugar = (s: T) => {
    const i = ordem.indexOf(s.id)
    return i < 0 ? ordem.length : i
  }
  return [...spots].sort((a, b) => lugar(a) - lugar(b))
}
