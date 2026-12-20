interface Props<T extends string | number> {
  rotulo: string
  valor: T
  opcoes: { valor: T; texto: string }[]
  aoMudar: (v: T) => void
}

/** Escolha única em botões lado a lado. */
export function Opcoes<T extends string | number>({ rotulo, valor, opcoes, aoMudar }: Props<T>) {
  return (
    <div class="opcoes" role="group" aria-label={rotulo}>
      {opcoes.map((o) => (
        <button key={o.valor} type="button" aria-pressed={o.valor === valor} onClick={() => aoMudar(o.valor)}>
          {o.texto}
        </button>
      ))}
    </div>
  )
}
