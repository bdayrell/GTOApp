import type { Decisao } from '../../domain/pontuacao.ts'

/** Livre começa com 20 casas; com mais de 60 mãos aparecem as últimas 60. */
const CASAS_DO_LIVRE = 20
const MAXIMO_DE_CASAS = 60

interface Props {
  decisoes: Decisao[]
  total: number | null
  /** Índice da mão na tela enquanto ela espera uma ação ou está sendo revista; null = nenhuma. */
  agora: number | null
  /** No desafio a trilha conta as mãos, mas não diz se acertou. */
  semNota: boolean
}

export function Trilha({ decisoes, total, agora, semNota }: Props) {
  const casas = Math.max(total ?? CASAS_DO_LIVRE, decisoes.length, (agora ?? 0) + 1)
  const primeira = Math.max(0, Math.min(casas - MAXIMO_DE_CASAS, agora ?? casas))
  return (
    <div class="trilha" aria-hidden="true">
      {Array.from({ length: Math.min(casas, MAXIMO_DE_CASAS) }, (_, k) => {
        const i = primeira + k
        const d = decisoes[i]
        return <i key={i} class={`${d ? (semNota ? 'feita' : d.nota) : ''} ${i === agora ? 'agora' : ''}`} />
      })}
    </div>
  )
}
