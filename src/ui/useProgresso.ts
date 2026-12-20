import { useState } from 'preact/hooks'
import type { SessaoSalva } from '../domain/progresso.ts'
import { carregar, juntar, salvar } from '../storage/progresso.ts'

const SEM_ESPACO = 'Não consegui salvar o progresso neste aparelho. Exporte um backup na tela Progresso.'

/** Progresso em memória, sempre gravado no aparelho a cada mudança. */
export function useProgresso() {
  const [estado, setEstado] = useState(() => {
    try {
      return carregar(localStorage)
    } catch {
      return { sessoes: [], aviso: SEM_ESPACO }
    }
  })

  const acrescentar = (novas: SessaoSalva[]) => {
    let sessoes = juntar(estado.sessoes, novas)
    try {
      // Relê antes de gravar: outra aba pode ter salvado algo.
      sessoes = juntar(carregar(localStorage).sessoes, sessoes)
      salvar(localStorage, sessoes)
      setEstado({ sessoes })
    } catch {
      setEstado({ sessoes, aviso: SEM_ESPACO })
    }
  }
  return { sessoes: estado.sessoes, aviso: estado.aviso, acrescentar }
}
