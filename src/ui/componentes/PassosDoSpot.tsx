import {
  ACERTOS_NO_NOVO,
  ACERTOS_PARA_VENCER,
  MAOS_DO_PASSO,
  dificuldadeDoPasso,
  ehBase,
  nomeDoPasso,
  type Desafio,
  type EstadoDoSpot,
  type Passo,
} from '../../domain/jornada.ts'
import { nomeDaDificuldade } from '../../domain/dificuldade.ts'
import { IconeTreinar } from './Icones.tsx'

/** "Base 2 de 2" quando a base tem duas partes; nos outros passos, só o nome. */
export function tituloDoPasso(passo: Desafio, passos: Passo[]): string {
  if (!ehBase(passo) || !passos.includes('base-2')) return nomeDoPasso(passo)
  return `Base, ${passo === 'base' ? 'offsuit' : 'suited e pares'}`
}

const regra = (passo: Desafio, { spot }: EstadoDoSpot) => {
  const comeco = `${MAOS_DO_PASSO} mãos, ${nomeDaDificuldade(dificuldadeDoPasso(passo, [spot]))}`
  if (ehBase(passo)) return `${comeco}, com o range à mão`
  if (passo === 'travessia') return `${comeco}, com spots anteriores. Passa com ${ACERTOS_PARA_VENCER}, ${ACERTOS_NO_NOVO} delas aqui`
  return `${comeco}. Passa com ${ACERTOS_PARA_VENCER}`
}

/** Os passos do spot, da base ao fim. Dá para repetir os vencidos e pular a base; os outros esperam a vez. */
export function PassosDoSpot({ estado, aoTreinar }: { estado: EstadoDoSpot; aoTreinar: (passo: Desafio) => void }) {
  const { passos, feitos, estado: situacao, insane } = estado
  const subida = passos.indexOf('subida')
  const itens: { passo: Desafio; feito: boolean; pode: boolean }[] = passos.map((passo, i) => ({
    passo,
    feito: i < feitos,
    pode: situacao !== 'nevoa' && (i <= feitos || i === subida),
  }))
  if (situacao === 'dominado') itens.push({ passo: 'insane', feito: insane, pode: true })
  return (
    <ol class="passos">
      {itens.map(({ passo, feito, pode }) => (
        <li key={passo}>
          <button type="button" class={`${feito ? 'feito' : ''} ${passo === estado.atual ? 'atual' : ''}`} disabled={!pode} onClick={() => aoTreinar(passo)}>
            <i aria-hidden="true" />
            <span>
              <b>
                {tituloDoPasso(passo, passos)}
                {feito && <span class="so-voz">, vencido</span>}
              </b>
              <small>{regra(passo, estado)}</small>
            </span>
            {pode && <IconeTreinar />}
          </button>
        </li>
      ))}
    </ol>
  )
}
