import { useState } from 'preact/hooks'
import { maosAteNivel } from '../../domain/borda.ts'
import { acertoNosDesafios } from '../../domain/inicio.ts'
import { TODAS_AS_MAOS } from '../../domain/maos.ts'
import type { SessaoSalva } from '../../domain/progresso.ts'
import type { SpotDeTreino } from '../../domain/spot-de-treino.ts'
import type { Preferencias } from '../../storage/preferencias.ts'
import { spots } from '../dados.ts'
import { plural, porcento } from '../formato.ts'
import { Folha } from './Folha.tsx'
import { IconeDoSpot, MiniGrade } from './MiniGrade.tsx'

type Mudar = (mudanca: Partial<Preferencias>) => void

const DIFICULDADES: { nome: string; explica: string; valor: Pick<Preferencias, 'tipo'> & { n?: number } }[] = [
  { nome: 'Fácil', explica: 'Qualquer mão do baralho, como na mesa', valor: { tipo: 'facil' } },
  { nome: 'Borda larga', explica: 'Até 3 passos da mudança', valor: { tipo: 'dificil', n: 3 } },
  { nome: 'Borda', explica: 'Até 2 passos da mudança', valor: { tipo: 'dificil', n: 2 } },
  { nome: 'Só a troca', explica: 'As mãos coladas na mudança de ação', valor: { tipo: 'dificil', n: 1 } },
]
const ehEsta = (d: (typeof DIFICULDADES)[number], p: Preferencias) =>
  d.valor.tipo === p.tipo && (p.tipo === 'facil' || d.valor.n === p.n)
export const nomeDaDificuldade = (p: Preferencias) => DIFICULDADES.find((d) => ehEsta(d, p))!.nome

interface PropsDaOpcao {
  nome: string
  explica: string
  marcada: boolean
  aoEscolher: () => void
}
const Opcao = ({ nome, explica, marcada, aoEscolher }: PropsDaOpcao) => (
  <button type="button" class="opcao" role="radio" aria-checked={marcada} onClick={aoEscolher}>
    <span>
      <b>{nome}</b>
      <small>{explica}</small>
    </span>
  </button>
)

export function FolhaDeDificuldade({ prefs, exemplo, aoFechar, aoMudar }: { prefs: Preferencias; exemplo: SpotDeTreino; aoFechar: () => void; aoMudar: Mudar }) {
  const acesas = new Set(prefs.tipo === 'facil' ? TODAS_AS_MAOS : maosAteNivel(exemplo.niveis, prefs.n))
  return (
    <Folha titulo="Dificuldade" aoFechar={aoFechar}>
      {() => (
        <>
          <div class="previa">
            <MiniGrade cor={(m) => (acesas.has(m) ? 'var(--sol)' : 'var(--painel-2)')} />
            <p>
              <b>{acesas.size} das 169 mãos</b>
              <small>podem cair em {exemplo.name}</small>
            </p>
          </div>
          <div role="radiogroup" aria-label="Dificuldade">
            {DIFICULDADES.map((d) => (
              <Opcao key={d.nome} nome={d.nome} explica={d.explica} marcada={ehEsta(d, prefs)} aoEscolher={() => aoMudar(d.valor)} />
            ))}
          </div>
        </>
      )}
    </Folha>
  )
}

const SEGUNDOS_POR_MAO = 4.4
const TOTAIS = [10, 25, 50, 0]

export function FolhaDeMaos({ total, aoFechar, aoMudar }: { total: number; aoFechar: () => void; aoMudar: Mudar }) {
  return (
    <Folha titulo="Quantas mãos" aoFechar={aoFechar}>
      {(fechar) => (
        <div role="radiogroup" aria-label="Quantas mãos">
          {TOTAIS.map((n) => (
            <Opcao
              key={n}
              nome={n ? `${n} mãos` : 'Livre'}
              explica={n ? `Cerca de ${Math.max(1, Math.round((n * SEGUNDOS_POR_MAO) / 60))} min` : 'Até você encerrar'}
              marcada={n === total}
              aoEscolher={() => {
                aoMudar({ total: n })
                fechar()
              }}
            />
          ))}
        </div>
      )}
    </Folha>
  )
}

interface PropsDosSpots {
  sessoes: SessaoSalva[]
  marcadosAntes: string[]
  aoFechar: () => void
  aoMudar: Mudar
}

export function FolhaDeSpots({ sessoes, marcadosAntes, aoFechar, aoMudar }: PropsDosSpots) {
  const [marcados, setMarcados] = useState(marcadosAntes)
  const alternar = (id: string) => setMarcados(marcados.includes(id) ? marcados.filter((x) => x !== id) : [...marcados, id])
  return (
    <Folha titulo="Escolher spots" aoFechar={aoFechar}>
      {(fechar) => (
        <>
          <div role="group" aria-label="Spots" class="opcoes-de-spot">
            {spots.map((s) => {
              const acerto = acertoNosDesafios(sessoes, [s], Date.now())
              return (
                <button key={s.id} type="button" class="opcao" role="checkbox" aria-checked={marcados.includes(s.id)} onClick={() => alternar(s.id)}>
                  <IconeDoSpot spot={s} />
                  <span>
                    <b>{s.name}</b>
                    <small>{acerto === null ? 'Sem desafio em 30 dias' : `${porcento(acerto)} em 30 dias`}</small>
                  </span>
                </button>
              )
            })}
          </div>
          <button
            type="button"
            class="principal"
            disabled={marcados.length === 0}
            onClick={() => {
              aoMudar({ escolhidos: marcados, spots: marcados.length === spots.length ? null : marcados })
              fechar()
            }}
          >
            {marcados.length === 0 ? 'Marque um spot' : `Usar ${plural(marcados.length, 'spot', 'spots')}`}
          </button>
        </>
      )}
    </Folha>
  )
}
