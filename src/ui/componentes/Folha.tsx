import type { ComponentChildren } from 'preact'
import { useEffect, useRef } from 'preact/hooks'
import { IconeFechar } from './Icones.tsx'

interface Props {
  titulo: string
  aoFechar: () => void
  /** Recebe a função que fecha, para escolher e sair em um toque. */
  children: (fechar: () => void) => ComponentChildren
}

/** Folha que sobe de baixo no celular e fica no centro no desktop. Esc e o voltar do Android fecham. */
export function Folha({ titulo, aoFechar, children }: Props) {
  const dialogo = useRef<HTMLDialogElement>(null)
  useEffect(() => dialogo.current!.showModal(), [])
  // Fecha pelo próprio <dialog>, que devolve o foco a quem abriu.
  const fechar = () => dialogo.current?.close()
  return (
    <dialog
      ref={dialogo}
      class="folha"
      aria-label={titulo}
      onClose={aoFechar}
      onClick={(e) => e.target === e.currentTarget && fechar()}
    >
      <div class="folha-corpo">
        <header>
          <h2>{titulo}</h2>
          <button type="button" class="redondo" aria-label="Fechar" onClick={fechar}>
            <IconeFechar />
          </button>
        </header>
        {children(fechar)}
      </div>
    </dialog>
  )
}

interface PropsDaOpcao {
  nome: string
  explica?: string
  marcada: boolean
  aoEscolher: () => void
}

/** Uma escolha dentro da folha. */
export const Opcao = ({ nome, explica, marcada, aoEscolher }: PropsDaOpcao) => (
  <button type="button" class="opcao" role="radio" aria-checked={marcada} onClick={aoEscolher}>
    <span>
      <b>{nome}</b>
      {explica && <small>{explica}</small>}
    </span>
  </button>
)
