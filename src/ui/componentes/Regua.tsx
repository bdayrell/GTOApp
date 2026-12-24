interface Props {
  rotulo: string
  /** O que cada casa diz para o leitor de tela. */
  casas: string[]
  casa: number
  aoMudar: (casa: number) => void
}

/** Barra de arrastar: cada casa é um valor, e a distância entre os valores pode crescer. */
export const Regua = ({ rotulo, casas, casa, aoMudar }: Props) => (
  <input
    type="range"
    class="regua-de-escolha"
    aria-label={rotulo}
    aria-valuetext={casas[casa]}
    min={0}
    max={casas.length - 1}
    step={1}
    value={casa}
    style={{ '--em': casa / (casas.length - 1) }}
    onInput={(e) => aoMudar(Number(e.currentTarget.value))}
  />
)

interface PropsDasOpcoes<T> {
  rotulo: string
  opcoes: readonly { valor: T; nome: string }[]
  valor: T
  aoMudar: (valor: T) => void
}

/** Poucas posições, cada uma com o nome embaixo: a barra encaixa numa delas, e tocar no nome também leva. */
export function ReguaDeOpcoes<T>({ rotulo, opcoes, valor, aoMudar }: PropsDasOpcoes<T>) {
  const casa = opcoes.findIndex((o) => o.valor === valor)
  return (
    <div class="regua-de-opcoes" style={{ '--casas': opcoes.length }}>
      <Regua rotulo={rotulo} casas={opcoes.map((o) => o.nome)} casa={casa} aoMudar={(i) => aoMudar(opcoes[i]!.valor)} />
      <div>
        {opcoes.map((o, i) => (
          <button key={o.nome} type="button" aria-pressed={i === casa} onClick={() => aoMudar(o.valor)}>
            {o.nome}
          </button>
        ))}
      </div>
    </div>
  )
}
