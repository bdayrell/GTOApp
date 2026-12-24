import { useRef, useState } from 'preact/hooks'
import { gravarPreferencias, lerPreferencias, type Preferencias } from '../storage/preferencias.ts'
import { config } from './dados.ts'

const PADRAO: Preferencias = {
  modo: 'estudo',
  spots: null,
  escolhidos: [],
  tipo: 'facil',
  n: config.hardMode.defaultN,
  total: 25,
  avancar: true,
  rangeAberto: false,
  gestos: true,
  vibrar: true,
  nome: '',
}

function ler(): Preferencias {
  try {
    return lerPreferencias(localStorage, PADRAO)
  } catch {
    return PADRAO
  }
}

/** Última configuração, gravada no aparelho a cada mudança. */
export function usePreferencias(): [Preferencias, (mudanca: Partial<Preferencias>) => void] {
  const [prefs, setPrefs] = useState(ler)
  // Duas mudanças antes de redesenhar (deslizar e trocar o modo) não podem se apagar.
  const atuais = useRef(prefs)
  const mudar = (mudanca: Partial<Preferencias>) => {
    atuais.current = { ...atuais.current, ...mudanca }
    setPrefs(atuais.current)
    try {
      gravarPreferencias(localStorage, atuais.current)
    } catch {
      // Sem espaço: a escolha vale só até fechar o app.
    }
  }
  return [prefs, mudar]
}
