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
  /** Só os passos vencidos: as mãos ficam. */
  aoRecomecar: () => void
}

export function ApagarTudo({ progresso, desfazerAte, aoApagar, aoDesfazer, aoRecomecar }: Props) {
  const [aberto, setAberto] = useState<'tudo' | 'jornada' | null>(null)
  const vazio = progresso.sessoes.length === 0 && progresso.passos.length === 0
  return (
    <div class="apagar">
      {progresso.passos.length > 0 && (
        <button type="button" class="secundario" onClick={() => setAberto('jornada')}>
          Recomeçar a jornada
        </button>
      )}
      {!vazio && (
        <button type="button" class="secundario perigo" onClick={() => setAberto('tudo')}>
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
      {aberto === 'jornada' && (
        <Folha titulo="Recomeçar a jornada" aoFechar={() => setAberto(null)}>
          {(fechar) => (
            <div class="confirmar">
              <p>A ficha volta para a base do primeiro spot, e os outros voltam para a névoa. Suas mãos e a Evolução ficam como estão.</p>
              <button
                type="button"
                class="principal perigo"
                onClick={() => {
                  aoRecomecar()
                  fechar()
                }}
              >
                Recomeçar
              </button>
            </div>
          )}
        </Folha>
      )}
      {aberto === 'tudo' && (
        <Folha titulo="Apagar tudo" aoFechar={() => setAberto(null)}>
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
