import { useEffect, useMemo, useRef, useState } from 'preact/hooks'
import { apelidosDosSpots } from '../../domain/apelidos.ts'
import { nosSpots, queContam, ultimosSpots } from '../../domain/contas.ts'
import { album } from '../../domain/personagem.ts'
import { evolucaoDoSpot, pontosDaMira, treinosMedidos, type TreinoMedido } from '../../domain/evolucao.ts'
import { leaks, type Leak, type LeakFechado } from '../../domain/leaks.ts'
import { nomeDaDificuldade } from '../../domain/dificuldade.ts'
import { MAOS_PARA_O_MAPA } from '../../domain/mapa-de-erros.ts'
import type { Mao } from '../../domain/maos.ts'
import { ladoDaMira, leituraDaMira } from '../../domain/mira.ts'
import { porPeriodo, type SessaoSalva } from '../../domain/progresso.ts'
import { gruposDeLeaks } from '../../domain/reforco.ts'
import { perfilDaSerra } from '../../domain/serra.ts'
import type { SpotDeTreino } from '../../domain/spot-de-treino.ts'
import { Balanca } from '../componentes/Balanca.tsx'
import { CartaoDoLeak } from '../componentes/CartaoDoLeak.tsx'
import { Folha, Opcao } from '../componentes/Folha.tsx'
import { textoDasFrequencias } from '../componentes/Frequencias.tsx'
import { IconeAbrir, IconeAnterior, IconeCadeado, IconeProximo } from '../componentes/Icones.tsx'
import { corDoErro, MapaDeErros } from '../componentes/MapaDeErros.tsx'
import { MiniGrade } from '../componentes/MiniGrade.tsx'
import { daUltimaEDaMedia, Mira } from '../componentes/Mira.tsx'
import { OutraVersao } from '../componentes/OutraVersao.tsx'
import { Pontos } from '../componentes/Pontos.tsx'
import { Album } from '../componentes/Album.tsx'
import { FrequenciaDeRaise } from '../componentes/FrequenciaDeRaise.tsx'
import { Semana } from '../componentes/Semana.tsx'
import { Tendencia } from '../componentes/Tendencia.tsx'
import { spotPorId, spots as todosOsSpots } from '../dados.ts'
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

/** De todos, para o nome curto não mudar quando um spot novo abre. */
const APELIDOS = apelidosDosSpots(todosOsSpots)

const LEAKS_NA_TELA = 3
/** Nove pontos na mira viram um borrão: só os spots que você treinou por último. */
const SPOTS_NA_MIRA = 3
const TREINOS_NO_GRAFICO = 8
const DIAS_DOS_CORRIGIDOS = 30
const ALTURA_DA_BARRA_PX = 62
/** Só escreve o endereço quando a página parou, para não atrapalhar o dedo. */
const PAROU_MS = 150

interface Props {
  sessoes: SessaoSalva[]
  /** Os que a jornada abriu e os que já têm mãos jogadas. Os outros entram quando abrirem. */
  spots: SpotDeTreino[]
  /** O spot do endereço; ausente = todos. */
  spotAberto?: string | undefined
  aoReforcar: (l: Leak[]) => void
}

export function Evolucao({ sessoes, spots, spotAberto, aoReforcar }: Props) {
  /** O spot de cada página; a primeira é a de todos. */
  const [paginas, nomesDasPaginas, perfis] = useMemo(() => {
    const todas: (SpotDeTreino | null)[] = [null, ...spots]
    return [todas, todas.map((s) => s?.name ?? 'Todos os spots'), todas.map((s) => perfilDaSerra(s ? [s] : spots))] as const
  }, [spots])
  const doEndereco = Math.max(0, paginas.findIndex((s) => s?.id === spotAberto))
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
    desenharSerra(canvas.current!, perfis, pos, 1)
  }
  const { caixa, aoRolar, irParaPagina } = useCarrossel({ total: paginas.length, pagina, aoMover: mover, aoTrocar: setPagina })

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
    const t = setTimeout(() => trocarPor(['evolucao', paginas[pagina]?.id].filter(Boolean).join('/')), PAROU_MS)
    return () => clearTimeout(t)
  }, [pagina])
  // E o contrário: tocar em Evolução no menu leva a "Todos os spots".
  useEffect(() => {
    if (pagina !== doEndereco) irParaPagina(doEndereco)
  }, [doEndereco])

  // Uma vez por período: deslizar não refaz as contas nem as grades.
  const conteudo = useMemo(() => {
    const doPeriodo = porPeriodo(sessoes, periodo.dias, Date.now())
    return paginas.map((spot, i) => (
      <section key={nomesDasPaginas[i]} class="rolar" aria-label={nomesDasPaginas[i]}>
        {spot ? (
          <PaginaDoSpot spot={spot} sessoes={doPeriodo} todas={sessoes} periodo={periodo} aoReforcar={aoReforcar} />
        ) : (
          <PaginaDeTodos spots={spots} sessoes={doPeriodo} todas={sessoes} periodo={periodo} aoReforcar={aoReforcar} />
        )}
      </section>
    ))
  }, [sessoes, periodo, spots])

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
          {nomesDasPaginas.map((nome, i) => (
            <h1 key={nome} aria-hidden={i !== pagina}>
              {nome}
            </h1>
          ))}
        </div>
        <Pontos nomes={nomesDasPaginas} pagina={pagina} aoIr={irParaPagina} />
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
  aoReforcar: (l: Leak[]) => void
}

function PaginaDeTodos({ spots, sessoes, todas, periodo, aoReforcar }: PropsDaPagina & { spots: SpotDeTreino[] }) {
  const jogados = ultimosSpots(sessoes, spots, SPOTS_NA_MIRA).flatMap((spot) => {
    const { mira } = evolucaoDoSpot(sessoes, spot)
    return mira ? [{ mira, nome: APELIDOS.get(spot.id)! }] : []
  })
  if (jogados.length === 0) {
    return <Vazia>{queContam(todas).length === 0 ? 'Nenhum treino ainda. São eles que mostram para que lado você erra.' : `Nenhum treino ${periodo.vazio}.`}</Vazia>
  }
  const naMira = jogados.filter((j) => j.mira.veredito !== null)
  const { abertos, fechados } = leaks(todas, spots)
  return (
    <div class="colunas">
      <section class="secao">
        {naMira.length > 0 && <Mira dados={naMira} />}
        <h2>Sua mira</h2>
        <p class="sub">{naMira.length === 0 ? leituraDaMira(jogados[0]!.mira) : jogados.map((j) => `${j.nome}: ${ladoDaMira(j.mira)}.`).join(' ')}</p>
      </section>
      <MapasPorSpot spots={spots} sessoes={sessoes} />
      <div>
        <Leaks abertos={abertos} aoReforcar={aoReforcar} />
        <Corrigidos lista={fechados} />
        <Acertos
          treinos={treinosMedidos(sessoes, spots).map((d) => ({
            ...d,
            embaixo: d.spots.length === 1 ? APELIDOS.get(d.spots[0]!)! : d.spots.length === spots.length ? 'todos' : 'vários',
          }))}
        />
        <Semana sessoes={todas} />
        <Album vezes={album(todas, spots)} />
      </div>
    </div>
  )
}

function PaginaDoSpot({ spot, sessoes, todas, periodo, aoReforcar }: PropsDaPagina & { spot: SpotDeTreino }) {
  const e = evolucaoDoSpot(sessoes, spot)
  const sempre = evolucaoDoSpot(todas, spot).progresso
  const outraVersao = <OutraVersao maos={sempre.maosDeOutraVersao} />
  const pontos = pontosDaMira(e)
  if (!e.mira || !pontos) {
    const quando = sempre.placar.maos === 0 ? 'ainda' : periodo.vazio
    return <Vazia nota={outraVersao}>{`Nenhum treino neste spot ${quando}.`}</Vazia>
  }

  const { ultima, media } = pontos
  const bastam = ultima.veredito !== null
  const { abertos, fechados } = leaks(todas, [spot])
  const descrever = (m: Mao) => {
    const h = e.progresso.porMao[m]
    return `${textoDasFrequencias(spot, spot.simples[m]!)}. ${h ? `Errou ${h.erros} de ${h.vezes}` : 'Ainda não caiu'}`
  }
  return (
    <div class="colunas">
      <section class="secao">
        {bastam && <Mira dados={daUltimaEDaMedia(ultima, media)} />}
        <h2>Sua mira</h2>
        <p class="sub">{leituraDaMira(ultima)}</p>
        <Balanca dados={e.mira.tendencia} />
      </section>
      <MapaDeErros spot={spot} mapa={e.mapa} descrever={descrever} maos={e.progresso.placar.maos} />
      <div>
        <Leaks abertos={abertos} aoReforcar={aoReforcar} umSpot />
        <Corrigidos lista={fechados} />
        <Acertos treinos={treinosMedidos(sessoes, [spot])} diferenca={e.diferenca} />
        <FrequenciaDeRaise spot={spot} decisoes={nosSpots(queContam(sessoes), [spot]).flatMap((s) => s.decisoes)} />
        {outraVersao}
      </div>
    </div>
  )
}

/** Cada spot tem o seu range, então o mapa é por spot: aqui estão todos, na ordem de aprender, como nas outras telas. */
function MapasPorSpot({ spots, sessoes }: { spots: SpotDeTreino[]; sessoes: SessaoSalva[] }) {
  const linhas = spots.map((spot) => ({ spot, e: evolucaoDoSpot(sessoes, spot) }))
  return (
    <section class="secao">
      <h2>Mapa de erros</h2>
      <p class="sub">Escolha um spot para analisar.</p>
      <ul class="mapas">
        {linhas.map(({ spot, e }) => {
          const { maos } = e.progresso.placar
          const trancado = maos < MAOS_PARA_O_MAPA
          const lado = e.mira && ladoDaMira(e.mira)
          return (
            <li key={spot.id}>
              <a href={`#/evolucao/${spot.id}`}>
                <span class={`mapinha ${trancado ? 'trancado' : ''}`}>
                  <MiniGrade cor={(m) => corDoErro(spot, e.mapa, m)} />
                  {trancado && <IconeCadeado />}
                </span>
                <span>
                  <b>{spot.name}</b>
                  <small class={lado ?? ''}>{lado ?? 'sem treino'}</small>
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
    <p class="sub">Mão respondida com o range aberto não conta aqui.</p>
    {nota}
  </div>
)

const Leaks = ({ abertos, aoReforcar, umSpot = false }: { abertos: Leak[]; aoReforcar: (l: Leak[]) => void; umSpot?: boolean }) => (
  <section class="secao">
    <h2>O que corrigir primeiro</h2>
    {abertos.length === 0 ? (
      <p class="sub">Nenhum leak.</p>
    ) : (
      <ul class="leaks">
        {gruposDeLeaks(abertos)
          .slice(0, LEAKS_NA_TELA)
          .map((g) => (
            <CartaoDoLeak key={g.spot + g.direcao} grupo={g} comSpot={!umSpot} aoReforcar={aoReforcar} />
          ))}
      </ul>
    )}
  </section>
)

const Corrigidos = ({ lista }: { lista: LeakFechado[] }) => {
  const recentes = lista.filter((l) => l.em > Date.now() - DIAS_DOS_CORRIGIDOS * 86_400_000)
  if (recentes.length === 0) return null
  return (
    <section class="secao corrigidos">
      <h2>Corrigidos</h2>
      {recentes.map((l) => (
        <p key={`${l.spot}/${l.familia}/${l.direcao}`}>
          {spotPorId.get(l.spot)!.name}: {l.familia} <small>{dia(l.em)}</small>
        </p>
      ))}
    </section>
  )
}

const dia = (ms: number) => new Date(ms).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })

function Acertos({ treinos, diferenca = null }: { treinos: (TreinoMedido & { embaixo?: string })[]; diferenca?: number | null }) {
  const naTela = treinos.slice(-TREINOS_NO_GRAFICO)
  const variam = new Set(naTela.map((d) => d.n)).size > 1
  return (
    <section class="secao">
      <h2>Acerto por treino {diferenca !== null && <Tendencia diferenca={diferenca} />}</h2>
      {naTela.length === 0 ? (
        <p class="sub">Só entra treino com 20 mãos ou mais.</p>
      ) : (
        <>
          {variam && <p class="sub">A letra na barra é a dificuldade.</p>}
          <ol class="acertos">
            {naTela.map((d) => (
              <li key={d.id} title={`${dia(d.inicio)}, ${plural(d.maos, 'mão', 'mãos')}, ${nomeDaDificuldade(d.n)}`}>
                <span>
                  {porcento(d.parcelaDeAcertos)}
                  <i style={{ height: `${d.parcelaDeAcertos * ALTURA_DA_BARRA_PX}px` }}>{variam && nomeDaDificuldade(d.n)[0]}</i>
                </span>
                {d.embaixo}
              </li>
            ))}
          </ol>
        </>
      )}
    </section>
  )
}
