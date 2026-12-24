import { useState } from 'preact/hooks'
import { gravarPreferencias, lerPreferencias, type Preferencias } from '../storage/preferencias.ts'
import { config } from './dados.ts'

const PADRAO: Preferencias = {
  spots: null,
  tipo: 'facil',
  n: config.hardMode.defaultN,
  total: 25,
  correcao: 'mao',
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
  const mudar = (mudanca: Partial<Preferencias>) => {
    const novas = { ...prefs, ...mudanca }
    setPrefs(novas)
    try {
      gravarPreferencias(localStorage, novas)
    } catch {
      // Sem espaço: a escolha vale só até fechar o app.
    }
  }
  return [prefs, mudar]
}
