import { useEffect, useState } from 'preact/hooks'
import { LARGURA_DE_DESKTOP } from './serra.ts'

const tela = matchMedia(`(min-width: ${LARGURA_DE_DESKTOP}px)`)

/** true no desktop, para as telas que mudam de estrutura e não só de tamanho. */
export function useLargo(): boolean {
  const [largo, setLargo] = useState(tela.matches)
  useEffect(() => {
    const mudou = () => setLargo(tela.matches)
    tela.addEventListener('change', mudou)
    return () => tela.removeEventListener('change', mudou)
  }, [])
  return largo
}
