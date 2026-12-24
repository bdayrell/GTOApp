import { useEffect, useMemo, useRef, useState } from 'preact/hooks'
import { apelidosDosSpots } from '../../domain/apelidos.ts'
import { desafiosCompletos, evolucaoDoSpot, pontosDaMira, soDesafios } from '../../domain/evolucao.ts'
import { leaks, type Leak } from '../../domain/leaks.ts'
import { nomeDaDificuldade, type Dificuldade } from '../../domain/dificuldade.ts'
import { MAOS_PARA_O_MAPA } from '../../domain/mapa-de-erros.ts'
import type { Mao } from '../../domain/maos.ts'
import { ladoDaMira, leituraDaMira } from '../../domain/mira.ts'
import { porPeriodo, type SessaoSalva } from '../../domain/progresso.ts'
import { perfilDaSerra } from '../../domain/serra.ts'
import type { SpotDeTreino } from '../../domain/spot-de-treino.ts'
import { Balanca } from '../componentes/Balanca.tsx'
import { CartaoDoLeak } from '../componentes/CartaoDoLeak.tsx'
import { Folha, Opcao } from '../componentes/Folha.tsx'
import { textoDasFrequencias } from '../componentes/Frequencias.tsx'
import { IconeAbrir, IconeAnterior, IconeCadeado, IconeProximo } from '../componentes/Icones.tsx'
import { corDoErro, MapaDeErros } from '../componentes/MapaDeErros.tsx'
import { MiniGrade } from '../componentes/MiniGrade.tsx'
import { Mira } from '../componentes/Mira.tsx'
import { OutraVersao } from '../componentes/OutraVersao.tsx'
import { Pontos } from '../componentes/Pontos.tsx'
import { spotPorId, spots } from '../dados.ts'
import { plural, porcento } from '../formato.ts'
import { trocarPor } from '../rota.ts'
import { LARGURA_DE_DESKTOP, desenharSerra } from '../serra.ts'
import { useCarrossel } from '../useCarrossel.ts'

const PERIODOS = [
  { dias: 7, nome: '7 dias', vazio: 'nos últimos 7 dias' },
  { dias: 30, nome: '30 dias', vazio: 'nos últimos 30 dias' },
  { dias: null, nome: 'Tudo', vazio: 'ainda' },
]
type Periodo = (typeof PERIODOS)[number]

/** O spot de cada página; a primeira é a de todos. */
const PAGINAS: (SpotDeTreino | null)[] = [null, ...spots]
const NOMES = PAGINAS.map((s) => s?.name ?? 'Todos os spots')
const PERFIS = PAGINAS.map((s) => perfilDaSerra(s ? [s] : spots))
const APELIDOS = apelidosDosSpots(spots)

const LEAKS_NA_TELA = 3
const DESAFIOS_NO_GRAFICO = 8
const ALTURA_DA_BARRA_PX = 62
/** Só escreve o endereço quando a página parou, para não atrapalhar o dedo. */
const PAROU_MS = 150

interface Props {
  sessoes: SessaoSalva[]
  /** O spot do endereço; ausente = todos. */
  spotAberto?: string | undefined
  aoEstudarLeak: (l: Leak) => void
}

export function Evolucao({ sessoes, spotAberto, aoEstudarLeak }: Props) {
  const doEndereco = Math.max(0, PAGINAS.findIndex((s) => s?.id === spotAberto))
  const [pagina, setPagina] = useState(doEndereco)
  const [periodo, setPeriodo] = useState(PERIODOS[1]!)
  const [escolhendo, setEscolhendo] = useState(false)
  const canvas = useRef<HTMLCanvasElement>(null)
  const nomes = useRef<HTMLDivElement>(null)

  /** O nome da página anda com o dedo, e o próximo já aparece cortado na direita: é o convite para deslizar. */
  const mover = (pos: number) => {
    const largura = canvas.current!.clientWidth
    const hs = [...nomes.current!.children] as HTMLElement[]
    // Nome comprido encolhe até caber: nenhum aparece cortado quando é o da página.
    const escalas = hs.map((h) => Math.min(1, (largura - 2 * h.offsetLeft) / h.offsetWidth))
    const passos = hs.map((h, i) => {
      const doNome = h.offsetWidth * escalas[i]!
      return innerWidth >= LARGURA_DE_DESKTOP ? doNome + 80 : Math.max(largura * 0.78, doNome + 28)
    })
    const inicio = (i: number) => passos.slice(0, i).reduce((a, b) => a + b, 0)
    const base = Math.max(0, Math.min(hs.length - 1, Math.floor(pos)))
    const andou = inicio(base) + (pos - base) * passos[base]!
    hs.forEach((h, i) => {
      const longe = i - pos
      h.style.transform = `translateX(${inicio(i) - andou}px) scale(${escalas[i]})`
      h.style.opacity = String(Math.max(0, longe <= 0 ? 1 + longe * 1.4 : 1 - Math.min(1, longe) * 0.62 - Math.max(0, longe - 1)))
    })
    desenharSerra(canvas.current!, PERFIS, pos, 1)
  }
  const { caixa, aoRolar, irParaPagina } = useCarrossel({ total: PAGINAS.length, pagina, aoMover: mover, aoTrocar: setPagina })

  // A largura dos nomes só vale depois que a fonte chega.
  useEffect(() => {
    let naTela = true
    document.fonts.ready.then(() => naTela && caixa.current && mover(caixa.current.scrollLeft / caixa.current.clientWidth))
    return () => {
      naTela = false
    }
  }, [])

  // O endereço acompanha a página, para o voltar do Android trazer de volta ao mesmo spot.
  useEffect(() => {
    if (pagina === doEndereco) return
    const t = setTimeout(() => trocarPor(['evolucao', PAGINAS[pagina]?.id].filter(Boolean).join('/')), PAROU_MS)
    return () => clearTimeout(t)
  }, [pagina])
  // E o contrário: tocar em Evolução no menu leva a "Todos os spots".
  useEffect(() => {
    if (pagina !== doEndereco) irParaPagina(doEndereco)
  }, [doEndereco])

  // Uma vez por período: deslizar não refaz as contas nem as grades.
  const conteudo = useMemo(() => {
    const doPeriodo = porPeriodo(sessoes, periodo.dias, Date.now())
    return PAGINAS.map((spot, i) => (
      <section key={NOMES[i]} class="rolar" aria-label={NOMES[i]}>
        {spot ? (
          <PaginaDoSpot spot={spot} sessoes={doPeriodo} todas={sessoes} periodo={periodo} aoEstudarLeak={aoEstudarLeak} />
        ) : (
          <PaginaDeTodos sessoes={doPeriodo} todas={sessoes} periodo={periodo} aoEstudarLeak={aoEstudarLeak} />
        )}
      </section>
    ))
  }, [sessoes, periodo])

  return (
    <main class="evolucao">
      <header class="vale">
        <canvas ref={canvas} aria-hidden="true" />
        <p class="rotulo">
          {pagina === 0 ? (
            'Evolução'
          ) : (
            <a href="#/evolucao">
              <IconeAnterior />
              Todos os spots
            </a>
          )}
          <button type="button" aria-label={`Período: ${periodo.nome}`} onClick={() => setEscolhendo(true)}>
            {periodo.nome}
            <IconeAbrir />
          </button>
        </p>
        <div ref={nomes} class="nomes">
          {NOMES.map((nome, i) => (
            <h1 key={nome} aria-hidden={i !== pagina}>
              {nome}
            </h1>
          ))}
        </div>
        <Pontos nomes={NOMES} pagina={pagina} aoIr={irParaPagina} />
      </header>
      <div ref={caixa} class="paginas" tabIndex={0} role="group" aria-label="Spots, arraste para o lado" onScroll={aoRolar}>
        {conteudo}
      </div>
      {escolhendo && (
        <Folha titulo="Período" aoFechar={() => setEscolhendo(false)}>
          {(fechar) => (
            <div role="radiogroup" aria-label="Período">
              {PERIODOS.map((p) => (
                <Opcao
                  key={p.nome}
                  nome={p.nome}
                  marcada={p === periodo}
                  aoEscolher={() => {
                    setPeriodo(p)
                    fechar()
                  }}
                />
              ))}
            </div>
          )}
        </Folha>
      )}
    </main>
  )
}

interface PropsDaPagina {
  /** Do período escolhido. */
  sessoes: SessaoSalva[]
  todas: SessaoSalva[]
  periodo: Periodo
  aoEstudarLeak: (l: Leak) => void
}

function PaginaDeTodos({ sessoes, todas, periodo, aoEstudarLeak }: PropsDaPagina) {
  const jogados = spots.flatMap((spot) => {
    const mira = pontosDaMira(evolucaoDoSpot(sessoes, spot))?.agora
    return mira ? [{ mira, nome: APELIDOS.get(spot.id)! }] : []
  })
  if (jogados.length === 0) {
    const nunca = soDesafios(todas).every((s) => s.decisoes.length === 0)
    return <Vazia>{nunca ? 'Nenhum desafio ainda. É ele que mostra para que lado você erra.' : `Nenhum desafio ${periodo.vazio}.`}</Vazia>
  }
  const naMira = jogados.filter((j) => j.mira.veredito !== null)
  const { abertos, corrigidos } = leaks(sessoes, spots)
  return (
    <div class="colunas">
      <section class="secao">
        {naMira.length > 0 && <Mira dados={naMira} />}
        <h2>Sua mira</h2>
        <p class="sub">{naMira.length === 0 ? leituraDaMira(jogados[0]!.mira) : jogados.map((j) => `${j.nome}: ${ladoDaMira(j.mira)}.`).join(' ')}</p>
      </section>
      <MapasPorSpot sessoes={sessoes} />
      <div>
        <Leaks abertos={abertos} aoEstudarLeak={aoEstudarLeak} />
        <Corrigidos lista={corrigidos} />
        <Acertos
          desafios={desafiosCompletos(sessoes, spots).map((d) => ({
            ...d,
            embaixo: d.spots.length === 1 ? APELIDOS.get(d.spots[0]!)! : d.spots.length === spots.length ? 'todos' : 'vários',
          }))}
        />
      </div>
    </div>
  )
}

function PaginaDoSpot({ spot, sessoes, todas, periodo, aoEstudarLeak }: PropsDaPagina & { spot: SpotDeTreino }) {
  const e = evolucaoDoSpot(sessoes, spot)
  const sempre = evolucaoDoSpot(todas, spot).progresso
  const outraVersao = <OutraVersao maos={sempre.maosDeOutraVersao} />
  const pontos = pontosDaMira(e)
  if (!e.mira || !pontos) {
    const quando = sempre.placar.maos === 0 ? 'ainda' : periodo.vazio
    return <Vazia nota={outraVersao}>{`Nenhum desafio neste spot ${quando}.`}</Vazia>
  }

  const { agora, antes } = pontos
  const bastam = agora.veredito !== null
  const { abertos, corrigidos } = leaks(sessoes, [spot])
  const descrever = (m: Mao) => {
    const h = e.progresso.porMao[m]
    return `${textoDasFrequencias(spot, spot.simples[m]!)}. ${h ? `Errou ${h.erros} de ${h.vezes}` : 'Ainda não caiu'}`
  }
  return (
    <div class="colunas">
      <section class="secao">
        {bastam && (
          <Mira dados={[...(antes ? [{ mira: antes, nome: 'antes', antes: true }] : []), { mira: agora, nome: 'agora' }]} />
        )}
        <h2>Sua mira</h2>
        <p class="sub">{leituraDaMira(agora)}</p>
        <Balanca dados={e.mira.tendencia} />
      </section>
      <MapaDeErros spot={spot} mapa={e.mapa} descrever={descrever} maos={e.progresso.placar.maos} />
      <div>
        <Leaks abertos={abertos} aoEstudarLeak={aoEstudarLeak} umSpot />
        <Corrigidos lista={corrigidos} />
        <Acertos desafios={e.completos} />
        {outraVersao}
      </div>
    </div>
  )
}

/** Cada spot tem o seu range, então o mapa é por spot: aqui estão todos, do que mais erra ao que menos erra. */
function MapasPorSpot({ sessoes }: { sessoes: SessaoSalva[] }) {
  const linhas = spots
    .map((spot) => ({ spot, e: evolucaoDoSpot(sessoes, spot) }))
    .sort((a, b) => (b.e.mira?.erro ?? -1) - (a.e.mira?.erro ?? -1))
  return (
    <section class="secao">
      <h2>Mapa de erros</h2>
      <p class="sub">Escolha um spot para analisar.</p>
      <ul class="mapas">
        {linhas.map(({ spot, e }) => {
          const { maos } = e.progresso.placar
          const trancado = maos < MAOS_PARA_O_MAPA
          const agora = pontosDaMira(e)?.agora
          const lado = agora && ladoDaMira(agora)
          return (
            <li key={spot.id}>
              <a href={`#/evolucao/${spot.id}`}>
                <span class={`mapinha ${trancado ? 'trancado' : ''}`}>
                  <MiniGrade cor={(m) => corDoErro(spot, e.mapa, m)} />
                  {trancado && <IconeCadeado />}
                </span>
                <span>
                  <b>{spot.name}</b>
                  <small class={lado ?? ''}>{lado ?? 'sem desafio'}</small>
                  {trancado && (
                    <i class="falta" role="img" aria-label={`${maos} de ${MAOS_PARA_O_MAPA} mãos para abrir o mapa`}>
                      <i style={{ width: `${(maos / MAOS_PARA_O_MAPA) * 100}%` }} />
                    </i>
                  )}
                </span>
                {e.acerto !== null && <strong>{porcento(e.acerto)}</strong>}
                <IconeProximo />
              </a>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

const Vazia = ({ children, nota }: { children: string; nota?: preact.ComponentChildren }) => (
  <div class="vazia">
    <p>{children}</p>
    <p class="sub">Estudo não conta aqui.</p>
    {nota}
  </div>
)

const Leaks = ({ abertos, aoEstudarLeak, umSpot = false }: { abertos: Leak[]; aoEstudarLeak: (l: Leak) => void; umSpot?: boolean }) => (
  <section class="secao">
    <h2>O que corrigir primeiro</h2>
    {abertos.length === 0 ? (
      <p class="sub">Nenhum leak.</p>
    ) : (
      <ul class="leaks">
        {abertos.slice(0, LEAKS_NA_TELA).map((l) => (
          <CartaoDoLeak key={`${l.spot}/${l.familia}/${l.direcao}`} leak={l} comSpot={!umSpot} aoEstudar={() => aoEstudarLeak(l)} />
        ))}
      </ul>
    )}
  </section>
)

const Corrigidos = ({ lista }: { lista: Leak[] }) =>
  lista.length === 0 ? null : (
    <section class="secao corrigidos">
      <h2>Corrigidos</h2>
      {lista.map((l) => (
        <p key={`${l.spot}/${l.familia}/${l.direcao}`}>
          {spotPorId.get(l.spot)!.name}: {l.familia}.{' '}
          <small>
            Era {porcento(l.antes.maos > 0 ? l.antes.parcela : l.total.parcela)}, agora {porcento(l.agora.parcela)}.
          </small>
        </p>
      ))}
    </section>
  )

interface Desafio { id: string; inicio: number; n: Dificuldade; parcelaDeAcertos: number; maos: number; embaixo?: string }
const dia = (ms: number) => new Date(ms).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })

function Acertos({ desafios }: { desafios: Desafio[] }) {
  const naTela = desafios.slice(-DESAFIOS_NO_GRAFICO)
  const variam = new Set(naTela.map((d) => d.n)).size > 1
  return (
    <section class="secao">
      <h2>Acerto por desafio</h2>
      {naTela.length === 0 ? (
        <p class="sub">Só entra desafio jogado até o fim.</p>
      ) : (
        <>
          {variam && <p class="sub">A letra na barra é a dificuldade.</p>}
          <ol class="acertos">
            {naTela.map((d) => (
              <li key={d.id} title={`${dia(d.inicio)}, ${plural(d.maos, 'mão', 'mãos')}, ${nomeDaDificuldade(d.n)}`}>
                {porcento(d.parcelaDeAcertos)}
                <i style={{ height: `${d.parcelaDeAcertos * ALTURA_DA_BARRA_PX}px` }}>{variam && nomeDaDificuldade(d.n)[0]}</i>
                {d.embaixo}
              </li>
            ))}
          </ol>
        </>
      )}
    </section>
  )
}
