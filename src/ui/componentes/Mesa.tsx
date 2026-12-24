import { acaoAnterior, lugaresDaMesa, poteBB, type Lugar } from '../../domain/mesa.ts'
import type { Decisao } from '../../domain/pontuacao.ts'
import { segundos } from '../formato.ts'
import { LinhaDaMao } from './LinhaDaMao.tsx'
import type { SpotDeTreino } from '../../domain/spot-de-treino.ts'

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
export function Mesa({ spot, decisao, comLinha }: { spot: SpotDeTreino; decisao: Decisao | undefined; comLinha: boolean }) {
  return (
    <section class="mesa" aria-label={`Mesa: você está no ${spot.hero}`}>
      <div class="mesa-fundo">
        <div class="feltro" />
        {lugaresDaMesa(spot).map((l, i) => [
          <div key={l.pos} class={`lugar lugar-${i} ${l.situacao}`}>
            <b>{l.pos}</b>
            <small>{DESCRICAO[l.situacao]}</small>
            {l.pos === 'BTN' && <i class="dealer" aria-label="dealer">D</i>}
          </div>,
          l.apostaBB > 0 && (
            <span key={`ficha ${l.pos}`} class={`ficha ficha-${i}`} style={{ '--cor': `var(--${corDaFicha(l)})` }}>
              {l.apostaBB}bb
            </span>
          ),
        ])}
        <div class={`meio ${decisao ? `nota ${decisao.nota}` : ''}`} role="status">
          {decisao ? nota(decisao) : acaoAnterior(spot)}
          {!decisao && <small>pote {poteBB(spot)}bb</small>}
          {decisao?.lento && <small>⏱ {segundos(decisao.ms)}</small>}
          {decisao && comLinha && <LinhaDaMao spot={spot} mao={decisao.mao} />}
        </div>
      </div>
    </section>
  )
}
