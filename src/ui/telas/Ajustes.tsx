import type { Preferencias } from '../../storage/preferencias.ts'
import { ApagarTudo } from '../componentes/ApagarTudo.tsx'
import { Backup } from '../componentes/Backup.tsx'
import { Regua, ReguaDeOpcoes } from '../componentes/Regua.tsx'
import { Topo } from '../componentes/Topo.tsx'
import { segundos } from '../formato.ts'
import type { useProgresso } from '../useProgresso.ts'

interface Props {
  prefs: Preferencias
  aoMudar: (mudanca: Partial<Preferencias>) => void
  progresso: ReturnType<typeof useProgresso>
  aoApagarTudo: () => void
}

const LINHAS: { valor: Preferencias['linha']; nome: string }[] = [
  { valor: 'nunca', nome: 'Nunca' },
  { valor: 'erro', nome: 'No erro' },
  { valor: 'sempre', nome: 'Sempre' },
]
const ESPERA_MINIMA_MS = 500
const PASSO_MS = 100

export function Ajustes({ prefs, aoMudar, progresso, aoApagarTudo }: Props) {
  return (
    <main class="estreito">
      <Topo titulo="Ajustes" />
      {progresso.aviso && <p class="aviso" role="alert">{progresso.aviso}</p>}
      <Chave
        nome="Avançar sozinho"
        explica="A próxima mão vem sem você tocar"
        ligada={prefs.avancar}
        aoMudar={(avancar) => aoMudar({ avancar })}
      />
      {prefs.avancar && (
        <div class="esperas">
          <Espera nome="Depois do acerto" valor={prefs.esperaAcerto} ate={3000} aoMudar={(esperaAcerto) => aoMudar({ esperaAcerto })} />
          <Espera nome="Depois do erro" valor={prefs.esperaErro} ate={5000} aoMudar={(esperaErro) => aoMudar({ esperaErro })} />
        </div>
      )}
      <div class="esperas">
        <b>Linha da mão no estudo</b>
        <small>As mãos vizinhas, depois da resposta</small>
        <ReguaDeOpcoes rotulo="Linha da mão no estudo" opcoes={LINHAS} valor={prefs.linha} aoMudar={(linha) => aoMudar({ linha })} />
      </div>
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
      <Backup progresso={progresso} aoImportar={progresso.importar} />
      <ApagarTudo progresso={progresso} desfazerAte={progresso.desfazerAte} aoApagar={aoApagarTudo} aoDesfazer={progresso.desfazer} />
    </main>
  )
}

function Espera({ nome, valor, ate, aoMudar }: { nome: string; valor: number; ate: number; aoMudar: (ms: number) => void }) {
  const casas = Array.from({ length: (ate - ESPERA_MINIMA_MS) / PASSO_MS + 1 }, (_, i) => ESPERA_MINIMA_MS + i * PASSO_MS)
  return (
    <div class="espera">
      <span>{nome}</span>
      <b>{segundos(valor)}</b>
      <Regua rotulo={nome} casas={casas.map(segundos)} casa={casas.indexOf(valor)} aoMudar={(i) => aoMudar(casas[i]!)} />
    </div>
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
