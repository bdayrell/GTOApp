import type { Taxa, Tendencia as Dados } from '../../domain/tendencia.ts'
import { porcento } from '../formato.ts'

const LINHAS = [
  { chave: 'tight', nome: 'Tight', explica: 'das mãos que o range joga, você foldou' },
  { chave: 'loose', nome: 'Loose', explica: 'das mãos de fold, você jogou' },
  { chave: 'passive', nome: 'Passive', explica: 'das mãos de raise, você pagou' },
  { chave: 'aggressive', nome: 'Aggressive', explica: 'das mãos de call, você aumentou' },
] as const

function veredito(lado: Dados['lado']): string {
  if (lado === 'equilibrado') return 'Sem lado para corrigir: tight e loose empatados.'
  return `Você está ${lado}.`
}

/** Tendência de um spot em taxa, cada lado dividido pelas mãos daquele lado (decisões, seção 6). */
export function Tendencia({ dados }: { dados: Dados }) {
  if (dados.lado === null) return null
  return (
    <div class="tendencia">
      <p class="veredito">{veredito(dados.lado)}</p>
      <dl>
        {LINHAS.map(({ chave, nome, explica }) => {
          const t: Taxa | undefined = dados[chave]
          // Passive e aggressive sem nenhuma mão daquele tipo não dizem nada.
          if (!t || (t.maos === 0 && (chave === 'passive' || chave === 'aggressive'))) return null
          return (
            <div key={chave} class={`taxa ${chave}`}>
              <dt>{nome}</dt>
              <dd>
                <span class="medidor" aria-hidden="true">
                  <i style={{ width: `${t.parcela * 100}%` }} />
                </span>
                <b>{porcento(t.parcela)}</b>
                <small>
                  {t.erros} de {t.maos} {explica}
                </small>
              </dd>
            </div>
          )
        })}
      </dl>
    </div>
  )
}
