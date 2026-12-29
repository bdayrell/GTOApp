import { useState } from 'preact/hooks'
import { DIFICULDADES, maosDaDificuldade, type Dificuldade } from '../../domain/dificuldade.ts'
import { desafiosRecentes } from '../../domain/inicio.ts'
import { casaDe } from '../../domain/quantidade.ts'
import type { SessaoSalva } from '../../domain/progresso.ts'
import type { SpotDeTreino } from '../../domain/spot-de-treino.ts'
import type { Preferencias } from '../../storage/preferencias.ts'
import { spots } from '../dados.ts'
import { plural, porcento } from '../formato.ts'
import { Folha } from './Folha.tsx'
import { Regua, ReguaDeOpcoes } from './Regua.tsx'
import { IconeDoSpot, MiniGrade } from './MiniGrade.tsx'

type Mudar = (mudanca: Partial<Preferencias>) => void

interface PropsDaDificuldade {
  valor: Dificuldade
  exemplo: SpotDeTreino
  nota?: string | undefined
  aoFechar: () => void
  aoMudar: (n: Dificuldade) => void
}
export function FolhaDeDificuldade({ valor, exemplo, nota, aoFechar, aoMudar }: PropsDaDificuldade) {
  const acesas = new Set(maosDaDificuldade(exemplo.niveis, valor, exemplo.chegada))
  const { nome, explica } = DIFICULDADES.find((d) => d.valor === valor)!
  return (
    <Folha titulo="Dificuldade" aoFechar={aoFechar}>
      {() => (
        <>
          <div class="escolha">
            <MiniGrade cor={(m) => (acesas.has(m) ? 'var(--sol)' : 'var(--painel-2)')} />
            <p>
              <b>{nome}</b>
              <small>{explica}</small>
            </p>
          </div>
          <ReguaDeOpcoes rotulo="Dificuldade" opcoes={DIFICULDADES} valor={valor} aoMudar={aoMudar} />
          {nota && <p class="ajuda">{nota}</p>}
        </>
      )}
    </Folha>
  )
}

const SEGUNDOS_POR_MAO = 4.4
const duracao = (maos: number) => {
  const min = Math.max(1, Math.round((maos * SEGUNDOS_POR_MAO) / 60))
  return min < 60 ? `cerca de ${min} min` : `cerca de ${(min / 60).toFixed(1).replace('.', ',').replace(',0', '')} h`
}

interface PropsDasMaos {
  curva: number[]
  total: number
  aoFechar: () => void
  aoMudar: (total: number) => void
}
export function FolhaDeMaos({ curva, total, aoFechar, aoMudar }: PropsDasMaos) {
  const casa = casaDe(curva, total)
  const n = curva[casa]!
  const nomeDe = (x: number) => (x ? String(x) : 'Livre')
  const marcos = [0, 1, 2, 3, 4].map((k) => Math.round((k * (curva.length - 1)) / 4))
  return (
    <Folha titulo="Quantas mãos" aoFechar={aoFechar}>
      {() => (
        <>
          <p class="numero">
            <b>{nomeDe(n)}</b>
            <small>{n ? duracao(n) : 'até você encerrar'}</small>
          </p>
          <Regua rotulo="Quantas mãos" casas={curva.map(nomeDe)} casa={casa} aoMudar={(i) => aoMudar(curva[i]!)} />
          <div class="marcos">
            {marcos.map((i) => (
              <button key={i} type="button" aria-pressed={i === casa} style={{ '--em': i / (curva.length - 1) }} onClick={() => aoMudar(curva[i]!)}>
                {nomeDe(curva[i]!)}
              </button>
            ))}
          </div>
        </>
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
              const acerto = desafiosRecentes(sessoes, s, Date.now())?.acerto
              return (
                <button key={s.id} type="button" class="opcao" role="checkbox" aria-checked={marcados.includes(s.id)} onClick={() => alternar(s.id)}>
                  <IconeDoSpot spot={s} />
                  <span>
                    <b>{s.name}</b>
                    <small>{acerto === undefined ? 'Sem desafio em 30 dias' : `${porcento(acerto)} em 30 dias`}</small>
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
