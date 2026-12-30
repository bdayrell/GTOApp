import { useState } from 'preact/hooks'
import type { Progresso } from '../../storage/progresso.ts'
import { plural } from '../formato.ts'
import { baixarBackup } from './Backup.tsx'
import { Folha } from './Folha.tsx'

const PALAVRA = 'delete'

interface Props {
  progresso: Progresso
  desfazerAte: number | null
  aoApagar: () => void
  aoDesfazer: () => void
}

export function ApagarTudo({ progresso, desfazerAte, aoApagar, aoDesfazer }: Props) {
  const [aberto, setAberto] = useState(false)
  const vazio = progresso.sessoes.length === 0 && progresso.passos.length === 0
  return (
    <div class="apagar">
      {!vazio && (
        <button type="button" class="secundario perigo" onClick={() => setAberto(true)}>
          Apagar tudo
        </button>
      )}
      {desfazerAte !== null && (
        <div class="desfazer" role="status">
          <span>
            <b>Histórico apagado</b>
            <small>Dá para trazer de volta até {new Date(desfazerAte).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })}</small>
          </span>
          <button type="button" class="secundario" onClick={aoDesfazer}>
            Desfazer
          </button>
        </div>
      )}
      {aberto && (
        <Folha titulo="Apagar tudo" aoFechar={() => setAberto(false)}>
          {(fechar) => (
            <Confirmar
              progresso={progresso}
              aoApagar={() => {
                aoApagar()
                fechar()
              }}
            />
          )}
        </Folha>
      )}
    </div>
  )
}

function Confirmar({ progresso, aoApagar }: { progresso: Progresso; aoApagar: () => void }) {
  const [texto, setTexto] = useState('')
  const maos = progresso.sessoes.reduce((s, x) => s + x.decisoes.length, 0)
  const passos = progresso.passos.length
  const certo = texto.trim().toLowerCase() === PALAVRA
  return (
    <form
      class="confirmar"
      onSubmit={(e) => {
        e.preventDefault()
        if (certo) aoApagar()
      }}
    >
      <p>
        <b>
          {maos.toLocaleString('pt-BR')} {maos === 1 ? 'mão' : 'mãos'}
          {passos > 0 && ` e ${plural(passos, 'passo', 'passos')} da jornada`}
        </b>{' '}
        saem deste aparelho. Você tem 7 dias para desfazer.
      </p>
      <button type="button" class="secundario" onClick={() => baixarBackup(progresso)}>
        Baixar um backup antes
      </button>
      <label>
        <span>
          Para confirmar, digite <b>{PALAVRA}</b>
        </span>
        <input
          type="text"
          value={texto}
          autocomplete="off"
          autocapitalize="none"
          spellcheck={false}
          onInput={(e) => setTexto(e.currentTarget.value)}
        />
      </label>
      <button type="submit" class="principal perigo" disabled={!certo}>
        Apagar
      </button>
    </form>
  )
}
