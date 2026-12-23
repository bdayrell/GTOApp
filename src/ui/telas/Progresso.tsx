import { useState } from 'preact/hooks'
import type { Mao } from '../../domain/maos.ts'
import {
  maosParaTreinar,
  porPeriodo,
  progressoDoSpot,
  type HistoricoDaMao,
  type ProgressoDoSpot,
  type SessaoSalva,
} from '../../domain/progresso.ts'
import type { Direcao } from '../../domain/relatorio.ts'
import type { SpotDeTreino } from '../../domain/spot-de-treino.ts'
import { exportar, importar } from '../../storage/progresso.ts'
import { textoDasFrequencias } from '../componentes/Frequencias.tsx'
import { Grade } from '../componentes/Grade.tsx'
import { Opcoes } from '../componentes/Opcoes.tsx'
import { Placar } from '../componentes/Placar.tsx'
import { Tendencia } from '../componentes/Tendencia.tsx'
import { Topo } from '../componentes/Topo.tsx'
import { spots } from '../dados.ts'
import { plural, porcento } from '../formato.ts'

const SESSOES_NO_GRAFICO = 20
const data = (ms: number) => new Date(ms).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })

const descrever = (s: ProgressoDoSpot['porSessao'][number]) =>
  `${data(s.inicio)}, ${porcento(s.parcelaDeAcertos)} em ${plural(s.maos, 'mão', 'mãos')}`

function Evolucao({ sessoes }: { sessoes: ProgressoDoSpot['porSessao'] }) {
  const ultimas = sessoes.slice(-SESSOES_NO_GRAFICO)
  return (
    <>
      <div class="evolucao">
        <div class="escala" aria-hidden="true">
          <span>100%</span>
          <span>50%</span>
          <span>0%</span>
        </div>
        <ol aria-label="Acertos por sessão">
          {ultimas.map((s) => (
            <li key={s.id} title={descrever(s)} aria-label={descrever(s)}>
              <i style={{ height: `${Math.max(2, s.parcelaDeAcertos * 100)}%` }} />
            </li>
          ))}
        </ol>
      </div>
      <p class="ajuda">Última sessão: {descrever(ultimas.at(-1)!)}</p>
    </>
  )
}

function Backup({ sessoes, aoImportar }: { sessoes: SessaoSalva[]; aoImportar: (s: SessaoSalva[]) => void }) {
  const [recado, setRecado] = useState<{ texto: string; erro: boolean } | null>(null)

  const baixar = () => {
    const url = URL.createObjectURL(new Blob([exportar(sessoes)], { type: 'application/json' }))
    const link = document.createElement('a')
    link.href = url
    link.download = `treino-preflop-${new Date().toLocaleDateString('sv')}.json`
    link.click()
    setTimeout(() => URL.revokeObjectURL(url), 10_000)
  }
  const ler = async (campo: HTMLInputElement) => {
    const arquivo = campo.files?.[0]
    if (!arquivo) return
    try {
      const novas = importar(await arquivo.text())
      aoImportar(novas)
      setRecado({ texto: `Importado: ${plural(novas.length, 'sessão', 'sessões')}.`, erro: false })
    } catch (e) {
      setRecado({ texto: (e as Error).message, erro: true })
    }
    campo.value = ''
  }

  return (
    <>
      <h2>Backup</h2>
      <p class="ajuda">
        O progresso fica só neste navegador. Exporte para guardar uma cópia ou levar para outro aparelho. Importar junta
        com o que já existe aqui.
      </p>
      <div class="dupla">
        <button type="button" class="secundario" disabled={sessoes.length === 0} onClick={baixar}>
          Exportar
        </button>
        <label class="secundario">
          Importar
          <input
            type="file"
            class="so-leitor"
            accept="application/json,.json"
            onChange={(e) => void ler(e.currentTarget)}
          />
        </label>
      </div>
      {recado && (
        <p role="status" class={recado.erro ? 'errou' : 'acertou'}>
          {recado.texto}
        </p>
      )}
    </>
  )
}

interface Props {
  sessoes: SessaoSalva[]
  aviso?: string | undefined
  aoImportar: (s: SessaoSalva[]) => void
}

export function Progresso({ sessoes, aviso, aoImportar }: Props) {
  return (
    <main>
      <Topo titulo="Progresso" />
      {aviso && <p class="aviso" role="alert">{aviso}</p>}
      <ul class="lista">
        {spots.map((spot) => {
          const p = progressoDoSpot(sessoes, spot)
          const recente = progressoDoSpot(porPeriodo(sessoes, PERIODO_PADRAO, Date.now()), spot)
          return (
            <li key={spot.id}>
              <a class="linha" href={`#/progresso/${spot.id}`}>
                <span>
                  <strong>{spot.name}</strong>
                  <small>
                    {p.placar.maos === 0
                      ? 'ainda não treinado'
                      : `${plural(p.placar.maos, 'mão', 'mãos')} em ${plural(p.porSessao.length, 'sessão', 'sessões')}` +
                        (recente.tendencia.lado && recente.tendencia.lado !== 'equilibrado'
                          ? ` · 30 dias: ${recente.tendencia.lado}`
                          : '')}
                  </small>
                </span>
                {p.placar.maos > 0 && <b class="parcela">{porcento(p.placar.parcelaDeAcertos)}</b>}
              </a>
            </li>
          )
        })}
      </ul>
      <Backup sessoes={sessoes} aoImportar={aoImportar} />
    </main>
  )
}

const PERIODOS = [
  { valor: 7, texto: '7 dias' },
  { valor: 30, texto: '30 dias' },
  { valor: 0, texto: 'Tudo' },
]
const PERIODO_PADRAO = 30

/** Cor do mapa de erros: a direção mais comum; tom forte com 2 erros ou mais. */
const DIRECOES: { direcao: Direcao; texto: string }[] = [
  { direcao: 'tight', texto: 'tight' },
  { direcao: 'loose', texto: 'loose' },
  { direcao: 'passive', texto: 'passive' },
  { direcao: 'aggressive', texto: 'aggressive' },
]
const corDoErro = (h: HistoricoDaMao) => `var(--${h.direcao}-${h.erros >= 2 ? 2 : 1})`

interface PropsDoSpot {
  spot: SpotDeTreino
  sessoes: SessaoSalva[]
  aoTreinarMaos: (maos: Mao[]) => void
}

export function ProgressoNoSpot({ spot, sessoes, aoTreinarMaos }: PropsDoSpot) {
  const [mao, setMao] = useState<Mao | null>(null)
  const [periodo, setPeriodo] = useState(PERIODO_PADRAO)
  const p = progressoDoSpot(porPeriodo(sessoes, periodo || null, Date.now()), spot)
  const tudo = progressoDoSpot(sessoes, spot)
  const treinar = maosParaTreinar(p)
  const temCallERaise = spot.actions.some((a) => a.id === 'call') && spot.actions.some((a) => a.id === 'raise')
  const historico = (m: Mao) => {
    const h = p.porMao[m]
    if (!h) return 'não jogada no período'
    const direcoes = DIRECOES.filter((d) => h.porDirecao[d.direcao])
      .map((d) => `${h.porDirecao[d.direcao]} ${d.texto}`)
      .join(', ')
    return `${plural(h.erros, 'erro', 'erros')} em ${plural(h.vezes, 'vez', 'vezes')}${direcoes ? ` (${direcoes})` : ''}`
  }
  return (
    <main>
      <Topo titulo={spot.name} voltar="#/progresso" />
      {tudo.maosDeOutraVersao > 0 && (
        <p class="ajuda">
          O range mudou: {plural(tudo.maosDeOutraVersao, 'mão de outra versão ficou', 'mãos de outras versões ficaram')}{' '}
          fora da conta.
        </p>
      )}
      <Opcoes rotulo="Período" valor={periodo} aoMudar={setPeriodo} opcoes={PERIODOS} />
      {p.placar.maos === 0 ? (
        <p>{tudo.placar.maos === 0 ? 'Você ainda não treinou este spot.' : 'Nenhuma mão neste período.'}</p>
      ) : (
        <>
          <Placar dados={p.placar} />
          <h2>Para que lado você erra</h2>
          <Tendencia dados={p.tendencia} />

          <h2>Treinar estas mãos</h2>
          {treinar.length === 0 ? (
            <p class="ajuda">Nenhum erro e nenhum acerto lento no período.</p>
          ) : (
            <>
              <p class="maos-para-treinar">{treinar.join(' · ')}</p>
              <button type="button" class="secundario" onClick={() => aoTreinarMaos(treinar)}>
                {treinar.length === 1 ? 'Treinar esta mão' : `Treinar estas ${treinar.length} mãos`}
              </button>
            </>
          )}

          <h2>Acertos por sessão</h2>
          <Evolucao sessoes={p.porSessao} />

          <h2>Mapa de erros</h2>
          <ul class="legenda">
            {DIRECOES.filter((d) => temCallERaise || d.direcao === 'tight' || d.direcao === 'loose').map((d) => (
              <li key={d.direcao}>
                <i style={{ background: `var(--${d.direcao}-2)` }} />
                {d.texto}
              </li>
            ))}
            <li>
              <i style={{ background: 'var(--sem-erro)' }} />
              sem erro
            </li>
            <li>
              <i class="nunca" />
              não jogada
            </li>
          </ul>
          <p class="ajuda">Tom mais forte: 2 erros ou mais.</p>
          <Grade
            rotulo={`Mapa de erros por direção: ${spot.name}`}
            destaque={mao}
            aoTocar={setMao}
            celula={(m) => {
              const h = p.porMao[m]
              if (!h) return { fundo: 'none', classe: 'nunca', descricao: historico(m) }
              return { fundo: h.direcao ? corDoErro(h) : 'var(--sem-erro)', descricao: historico(m) }
            }}
          />
          <div class="detalhe" aria-live="polite">
            {mao ? (
              <>
                <strong>{mao}</strong> {historico(mao)}
                <small class="bloco">No range: {textoDasFrequencias(spot, spot.simples[mao]!)}</small>
              </>
            ) : (
              'Toque numa mão para ver o histórico.'
            )}
          </div>
        </>
      )}
    </main>
  )
}
