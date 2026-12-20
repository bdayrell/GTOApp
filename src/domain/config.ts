import { z } from 'zod'
import { esquemaLimiares } from './spot.ts'

const esquemaConfig = z.strictObject({
  simplify: esquemaLimiares,
  hardMode: z.strictObject({ defaultN: z.number().int().min(1).max(3) }),
  slowDecisionSeconds: z.number().positive(),
})

export type Config = z.infer<typeof esquemaConfig>

export function lerConfig(conteudo: unknown): Config {
  const r = esquemaConfig.safeParse(conteudo)
  if (r.success) return r.data
  throw new Error(r.error.issues.map((i) => `config.yaml: ${i.path.join('.')}: ${i.message}`).join('\n'))
}
