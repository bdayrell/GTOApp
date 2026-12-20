import { useState } from 'preact/hooks'
import type { Mao } from '../../domain/maos.ts'
import { progressoDoSpot, type ProgressoDoSpot, type SessaoSalva } from '../../domain/progresso.ts'
import type { SpotDeTreino } from '../../domain/spot-de-treino.ts'
import { exportar, importar } from '../../storage/progresso.ts'
import { textoDasFrequencias } from '../componentes/Frequencias.tsx'
import { Grade } from '../componentes/Grade.tsx'
import { Placar } from '../componentes/Placar.tsx'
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
          return (
            <li key={spot.id}>
              <a class="linha" href={`#/progresso/${spot.id}`}>
                <span>
                  <strong>{spot.name}</strong>
                  <small>
                    {p.placar.maos === 0
                      ? 'ainda não treinado'
                      : `${plural(p.placar.maos, 'mão', 'mãos')} em ${plural(p.porSessao.length, 'sessão', 'sessões')}`}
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

const CALOR = [
  { cor: 'var(--calor-0)', texto: 'sem erro' },
  { cor: 'var(--calor-1)', texto: '1 erro' },
  { cor: 'var(--calor-2)', texto: '2 erros' },
  { cor: 'var(--calor-3)', texto: '3 ou mais' },
]

export function ProgressoNoSpot({ spot, sessoes }: { spot: SpotDeTreino; sessoes: SessaoSalva[] }) {
  const [mao, setMao] = useState<Mao | null>(null)
  const p = progressoDoSpot(sessoes, spot)
  const historico = (m: Mao) => {
    const h = p.porMao[m]
    return h ? `${plural(h.erros, 'erro', 'erros')} em ${plural(h.vezes, 'vez', 'vezes')}` : 'ainda não jogada'
  }
  return (
    <main>
      <Topo titulo={spot.name} voltar="#/progresso" />
      {p.maosDeOutraVersao > 0 && (
        <p class="ajuda">
          O range mudou: {plural(p.maosDeOutraVersao, 'mão de outra versão ficou', 'mãos de outras versões ficaram')} fora
          da conta.
        </p>
      )}
      {p.placar.maos === 0 ? (
        <p>Você ainda não treinou este spot.</p>
      ) : (
        <>
          <Placar dados={p.placar} />
          <h2>Acertos por sessão</h2>
          <Evolucao sessoes={p.porSessao} />
          <h2>Mapa de calor de erros</h2>
          <ul class="legenda">
            {CALOR.map((c) => (
              <li key={c.texto}>
                <i style={{ background: c.cor }} />
                {c.texto}
              </li>
            ))}
            <li>
              <i class="nunca" />
              não jogada
            </li>
          </ul>
          <Grade
            rotulo={`Mapa de calor de erros: ${spot.name}`}
            destaque={mao}
            aoTocar={setMao}
            celula={(m) => {
              const h = p.porMao[m]
              if (!h) return { fundo: 'none', classe: 'nunca', descricao: historico(m) }
              return { fundo: CALOR[Math.min(h.erros, 3)]!.cor, descricao: historico(m) }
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
