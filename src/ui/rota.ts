import { useEffect, useState } from 'preact/hooks'

const ler = () => location.hash.replace(/^#\/?/, '').split('/').filter(Boolean).map(decodeURIComponent)

/** Rota no endereço (#/spot/<id>), para o botão voltar do Android funcionar. */
export function useRota(): string[] {
  const [rota, setRota] = useState(ler)
  useEffect(() => {
    const mudou = () => {
      setRota(ler())
      scrollTo(0, 0)
    }
    addEventListener('hashchange', mudou)
    return () => removeEventListener('hashchange', mudou)
  }, [])
  return rota
}

export const irPara = (caminho: string) => {
  location.hash = `#/${caminho}`
}

/** Troca a tela sem criar um passo novo no botão voltar. */
export const trocarPor = (caminho: string) => location.replace(`#/${caminho}`)
