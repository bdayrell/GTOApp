import type { SessaoSalva } from '../../domain/progresso.ts'
import type { Preferencias } from '../../storage/preferencias.ts'
import { Backup } from '../componentes/Backup.tsx'
import { Topo } from '../componentes/Topo.tsx'

interface Props {
  prefs: Preferencias
  aoMudar: (mudanca: Partial<Preferencias>) => void
  sessoes: SessaoSalva[]
  aviso?: string | undefined
  aoImportar: (s: SessaoSalva[]) => void
}

export function Ajustes({ prefs, aoMudar, sessoes, aviso, aoImportar }: Props) {
  return (
    <main class="estreito">
      <Topo titulo="Ajustes" />
      {aviso && <p class="aviso" role="alert">{aviso}</p>}
      <Chave
        nome="Avançar sozinho"
        explica="Acerto segue em 1 s. Erro espera 3 s e dá para pausar"
        ligada={prefs.avancar}
        aoMudar={(avancar) => aoMudar({ avancar })}
      />
      <Chave
        nome="Arrastar as cartas"
        explica="Responder por gesto, além dos botões"
        ligada={prefs.gestos}
        aoMudar={(gestos) => aoMudar({ gestos })}
      />
      <Chave
        nome="Vibrar"
        explica="Um toque curto no acerto, dois no erro"
        ligada={prefs.vibrar}
        aoMudar={(vibrar) => aoMudar({ vibrar })}
      />
      <label class="campo">
        <span>
          <b>Seu nome</b>
          <small>Opcional. Aparece na saudação e fica só neste aparelho</small>
        </span>
        <input
          type="text"
          value={prefs.nome}
          maxLength={20}
          autocomplete="given-name"
          enterkeyhint="done"
          onInput={(e) => aoMudar({ nome: e.currentTarget.value })}
          onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
        />
      </label>
      <Backup sessoes={sessoes} aoImportar={aoImportar} />
    </main>
  )
}

interface PropsDaChave {
  nome: string
  explica: string
  ligada: boolean
  aoMudar: (ligada: boolean) => void
}
const Chave = ({ nome, explica, ligada, aoMudar }: PropsDaChave) => (
  <button type="button" class="chave" role="switch" aria-checked={ligada} onClick={() => aoMudar(!ligada)}>
    <span>
      <b>{nome}</b>
      <small>{explica}</small>
    </span>
    <i />
  </button>
)
