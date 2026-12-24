import { plural } from '../formato.ts'

/** Aviso de que o range mudou e parte das mãos ficou fora da conta (decisões, C7). */
export function OutraVersao({ maos }: { maos: number }) {
  if (maos === 0) return null
  return (
    <p class="sub">
      O range mudou: {plural(maos, 'mão de outra versão ficou', 'mãos de outras versões ficaram')} fora da conta.
    </p>
  )
}
