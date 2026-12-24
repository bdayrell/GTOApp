import { AMOSTRA_MINIMA } from '../../domain/mira.ts'
import type { Taxa, Tendencia } from '../../domain/tendencia.ts'
import { porcento } from '../formato.ts'

/** A barra enche com 50% de erro: acima disso já é "sempre". */
const CHEIA = 0.5

/** Os números de cada lado: a taxa e "x de y". Com poucas mãos, só "x de y". */
export function Balanca({ dados: t }: { dados: Tendencia }) {
  return (
    <div class="balanca">
      <Eixo a={['tight', 'Tight', t.tight]} b={['loose', 'Loose', t.loose]} />
      {t.passive && t.aggressive && (
        <Eixo a={['passive', 'Passive', t.passive]} b={['aggressive', 'Aggressive', t.aggressive]} />
      )}
    </div>
  )
}

type Lado = [cor: string, nome: string, taxa: Taxa]
const Numero = ({ lado: [, nome, t] }: { lado: Lado }) => (
  <span>
    <b>{nome}</b> {t.maos >= AMOSTRA_MINIMA && porcento(t.parcela)}
    <small>
      {t.erros} de {t.maos}
    </small>
  </span>
)
const Barra = ({ lado: [cor, , t] }: { lado: Lado }) => (
  <div class="metade" aria-hidden="true">
    <i style={{ width: `${Math.min(1, t.parcela / CHEIA) * 100}%`, background: `var(--${cor})` }} />
  </div>
)
const Eixo = ({ a, b }: { a: Lado; b: Lado }) => (
  <div class="eixo">
    <Numero lado={a} />
    <Numero lado={b} />
    <Barra lado={a} />
    <Barra lado={b} />
  </div>
)
