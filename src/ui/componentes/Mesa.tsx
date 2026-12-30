import type { Carta, Naipe } from '../../domain/maos.ts'
import { acaoAnterior, apostaDoHeroi, lugaresDaMesa, poteBB, type Lugar } from '../../domain/mesa.ts'
import type { Decisao } from '../../domain/pontuacao.ts'
import type { SpotDeTreino } from '../../domain/spot-de-treino.ts'
import { segundos } from '../formato.ts'
import { SIMBOLO } from './Cartas.tsx'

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

interface Props {
  spot: SpotDeTreino
  decisao: Decisao | undefined
  /** As cartas que o fold levou embora: ficam pequenas ao lado da nota. */
  foldadas: readonly [Carta, Carta] | null
}

/** Mesa vista do lugar do herói, com as cartas perto do polegar. Depois da resposta, a nota entra no lugar da ação anterior. */
export function Mesa({ spot, decisao, foldadas }: Props) {
  const acao = decisao && decisao.acao !== 'fold' ? decisao.acao : null
  return (
    <section class="mesa" aria-label={`Mesa: você está no ${spot.hero}`}>
      <div class="mesa-fundo">
        <div class="feltro" />
        {lugaresDaMesa(spot).map((l, i) => {
          const minha = i === 0 ? acao : null
          const aposta = minha ? apostaDoHeroi(spot, minha) : l.apostaBB
          return [
            <div key={l.pos} class={`lugar lugar-${i} ${l.situacao}`}>
              <b>{l.pos}</b>
              <small>{DESCRICAO[l.situacao]}</small>
              {l.pos === 'BTN' && <i class="dealer" aria-label="dealer">D</i>}
            </div>,
            aposta > 0 && (
              <span
                key={`ficha ${l.pos} ${minha}`}
                class={`ficha ficha-${i} ${minha ? `posta ${minha}` : ''}`}
                style={{ '--cor': `var(--${minha ?? corDaFicha(l)})` }}
              >
                {aposta}bb
              </span>
            ),
          ]
        })}
        <div class={`meio ${decisao ? `nota ${decisao.nota}` : ''}`} role="status">
          {decisao ? nota(decisao) : acaoAnterior(spot)}
          {foldadas && (
            <span class="foldadas" aria-hidden="true">
              {foldadas.map((c) => (
                <b key={c} class={`naipe-${c[1]}`}>
                  {c[0]}
                  {SIMBOLO[c[1] as Naipe]}
                </b>
              ))}
            </span>
          )}
          {!decisao && <small>pote {poteBB(spot)}bb</small>}
          {decisao?.lento && <small>⏱ {segundos(decisao.ms)}</small>}
        </div>
      </div>
    </section>
  )
}
