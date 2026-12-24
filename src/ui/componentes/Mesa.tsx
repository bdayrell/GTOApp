import { acaoAnterior, lugaresDaMesa, poteBB, type Lugar } from '../../domain/mesa.ts'
import type { Decisao } from '../../domain/pontuacao.ts'
import type { Spot } from '../../domain/spot.ts'
import { segundos } from '../formato.ts'

const DESCRICAO: Record<Lugar['situacao'], string> = {
  heroi: 'você',
  foldou: 'fold',
  aguarda: 'depois',
  raise: 'raise',
  call: 'call',
}
const corDaFicha = (l: Lugar) => (l.situacao === 'raise' || l.situacao === 'call' ? l.situacao : 'fold')

function nota(d: Decisao): string {
  if (d.nota === 'melhor') return '✓✓ Melhor ação'
  if (d.nota === 'aceita') return '✓ Ação aceita'
  return d.gravidade === 'grosseiro' ? '✗ Erro grosseiro' : '✗ Erro marginal'
}

/** Mesa vista do lugar do herói, com as cartas perto do polegar. Depois da resposta, a nota entra no lugar da ação anterior. */
export function Mesa({ spot, decisao }: { spot: Spot; decisao: Decisao | undefined }) {
  return (
    <section class="mesa" aria-label={`Mesa: você está no ${spot.hero}`}>
      <div class="mesa-fundo">
        <div class="feltro" />
        {lugaresDaMesa(spot).map((l, i) => [
          i > 0 && (
            <div key={l.pos} class={`lugar lugar-${i} ${l.situacao}`}>
              <b>{l.pos}</b>
              <small>{DESCRICAO[l.situacao]}</small>
            </div>
          ),
          l.apostaBB > 0 && (
            <span key={`ficha ${l.pos}`} class={`ficha ficha-${i}`} style={{ '--cor': `var(--${corDaFicha(l)})` }}>
              {l.apostaBB}bb
            </span>
          ),
        ])}
        <p class={`meio ${decisao ? `nota ${decisao.nota}` : ''}`} role="status">
          {decisao ? nota(decisao) : acaoAnterior(spot)}
          {!decisao && <small>pote {poteBB(spot)}bb, você é {spot.hero}</small>}
          {decisao?.lento && <small>⏱ {segundos(decisao.ms)}</small>}
        </p>
      </div>
    </section>
  )
}
