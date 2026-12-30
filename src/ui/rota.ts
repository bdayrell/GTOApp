import { useLayoutEffect, useState } from 'preact/hooks'

const ler = () => location.hash.replace(/^#\/?/, '').split('/').filter(Boolean).map(decodeURIComponent)

/** Rota no endereço (#/spot/<id>), para o botão voltar do Android funcionar. */
export function useRota(): string[] {
  const [rota, setRota] = useState(ler)
  // Junto com a primeira tela, e não um instante depois: uma troca de endereço nesse meio-tempo se perderia.
  useLayoutEffect(() => {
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

/** Sai do treino para o Início, tirando do caminho as telas dele: o voltar do Android não cai de novo no treino. */
export function sairParaOInicio(telasDoTreino: number) {
  const chegar = () => {
    clearTimeout(espera)
    removeEventListener('popstate', chegar)
    if (ler().length > 0) trocarPor('')
  }
  addEventListener('popstate', chegar)
  // Página recarregada direto no treino: não há para onde voltar.
  const espera = setTimeout(chegar, 200)
  history.go(-telasDoTreino)
}
