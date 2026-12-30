import { useState } from 'preact/hooks'
import { exportar, importar, type Progresso } from '../../storage/progresso.ts'
import { plural } from '../formato.ts'

export function baixarBackup(progresso: Progresso) {
  const url = URL.createObjectURL(new Blob([exportar(progresso)], { type: 'application/json' }))
  const link = document.createElement('a')
  link.href = url
  link.download = `treino-preflop-${new Date().toLocaleDateString('sv')}.json`
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
}

export function Backup({ progresso, aoImportar }: { progresso: Progresso; aoImportar: (p: Progresso) => void }) {
  const [recado, setRecado] = useState<{ texto: string; erro: boolean } | null>(null)

  const ler = async (campo: HTMLInputElement) => {
    const arquivo = campo.files?.[0]
    if (!arquivo) return
    try {
      const novas = importar(await arquivo.text())
      aoImportar(novas)
      setRecado({ texto: `Importado: ${plural(novas.sessoes.length, 'sessão', 'sessões')}.`, erro: false })
    } catch (e) {
      setRecado({ texto: (e as Error).message, erro: true })
    }
    campo.value = ''
  }

  return (
    <>
      <h2>Backup</h2>
      <p class="ajuda">
        O progresso fica só neste navegador. Exporte para guardar uma cópia ou levar para outro aparelho. Importar junta
        com o que já existe.
      </p>
      <div class="dupla">
        <button type="button" class="secundario" disabled={progresso.sessoes.length === 0} onClick={() => baixarBackup(progresso)}>
          Exportar
        </button>
        <label class="secundario">
          Importar
          <input
            type="file"
            class="so-leitor"
            accept="application/json,.json"
            onChange={(e) => void ler(e.currentTarget)}
          />
        </label>
      </div>
      {recado && (
        <p role="status" class={recado.erro ? 'errou' : 'acertou'}>
          {recado.texto}
        </p>
      )}
    </>
  )
}
