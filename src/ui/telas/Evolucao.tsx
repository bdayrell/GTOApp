import { useEffect, useMemo, useRef, useState } from 'preact/hooks'
import { apelidosDosSpots } from '../../domain/apelidos.ts'
import { desafiosCompletos, evolucaoDoSpot, soDesafios } from '../../domain/evolucao.ts'
import { leaks, type Leak } from '../../domain/leaks.ts'
import type { Mao } from '../../domain/maos.ts'
import { ladoDaMira, leituraDaMira, type Mira as DadosDaMira } from '../../domain/mira.ts'
import { porPeriodo, type SessaoSalva } from '../../domain/progresso.ts'
import { perfilDaSerra } from '../../domain/serra.ts'
import type { SpotDeTreino } from '../../domain/spot-de-treino.ts'
import { Balanca } from '../componentes/Balanca.tsx'
import { CartaoDoLeak } from '../componentes/CartaoDoLeak.tsx'
import { Folha, Opcao } from '../componentes/Folha.tsx'
import { textoDasFrequencias } from '../componentes/Frequencias.tsx'
import { IconeAbrir } from '../componentes/Icones.tsx'
import { MapaDeErros } from '../componentes/MapaDeErros.tsx'
import { Mira } from '../componentes/Mira.tsx'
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
const O_CENTRO = 'O centro é o range; quanto maior a mancha, mais erros.'
/** Só escreve o endereço quando a página parou, para não atrapalhar o dedo. */
const PAROU_MS = 150

const listar = (nomes: string[]) => new Intl.ListFormat('pt-BR').format(nomes)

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
          Evolução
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
    const { mira } = evolucaoDoSpot(sessoes, spot)
    return mira ? [{ mira, nome: APELIDOS.get(spot.id)! }] : []
  })
  if (jogados.length === 0) {
    const nunca = soDesafios(todas).every((s) => s.decisoes.length === 0)
    return <Vazia>{nunca ? 'Nenhum desafio ainda. É ele que mostra para que lado você erra.' : `Nenhum desafio ${periodo.vazio}.`}</Vazia>
  }
  const naMira = jogados.filter((j) => j.mira.veredito !== null)
  const semCall = naMira.filter((j) => j.mira.soHorizontal).map((j) => j.nome)
  const { abertos, corrigidos } = leaks(sessoes, spots)
  return (
    <div class="colunas">
      <section class="secao">
        <h2>Sua mira</h2>
        {naMira.length === 0 ? (
          <p class="sub">{leituraDaMira(jogados[0]!.mira)}</p>
        ) : (
          <>
            <p class="sub">
              {jogados.map((j) => `${j.nome}: ${ladoDaMira(j.mira)}.`).join(' ')} {O_CENTRO}
            </p>
            <Mira dados={naMira} />
            {semCall.length > 0 && semCall.length < naMira.length && (
              <p class="nota-da-mira">
                {listar(semCall)} {semCall.length === 1 ? 'fica' : 'ficam'} na linha do meio: ali não existe call, só raise ou
                fold.
              </p>
            )}
          </>
        )}
      </section>
      <Leaks abertos={abertos} aoEstudarLeak={aoEstudarLeak} />
      <div>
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
  const outraVersao = sempre.maosDeOutraVersao > 0 && (
    <p class="sub">
      O range mudou: {plural(sempre.maosDeOutraVersao, 'mão de outra versão ficou', 'mãos de outras versões ficaram')} fora da
      conta.
    </p>
  )
  if (!e.mira) {
    const quando = sempre.placar.maos === 0 ? 'ainda' : periodo.vazio
    return <Vazia nota={outraVersao}>{`Nenhum desafio neste spot ${quando}.`}</Vazia>
  }

  const basta = (m: DadosDaMira | null): m is DadosDaMira => m !== null && m.veredito !== null
  // Com poucas mãos em cada metade, vale o período inteiro, sem comparar.
  const agora = basta(e.agora) ? e.agora : e.mira
  const antes = basta(e.agora) && basta(e.antes) ? e.antes : null
  const { abertos, corrigidos } = leaks(sessoes, [spot])
  const descrever = (m: Mao) => {
    const h = e.progresso.porMao[m]
    return `${textoDasFrequencias(spot, spot.simples[m]!)}. ${h ? `Errou ${h.erros} de ${h.vezes}` : 'Ainda não caiu'}`
  }
  return (
    <div class="colunas">
      <section class="secao">
        <h2>Sua mira</h2>
        <p class="sub">
          {leituraDaMira(agora)} {basta(agora) && O_CENTRO}
        </p>
        {basta(agora) && (
          <Mira dados={[...(antes ? [{ mira: antes, nome: 'antes', antes: true }] : []), { mira: agora, nome: 'agora' }]} />
        )}
        <Balanca dados={e.mira.tendencia} />
      </section>
      <MapaDeErros spot={spot} mapa={e.mapa} descrever={descrever} />
      <div>
        <Leaks abertos={abertos} aoEstudarLeak={aoEstudarLeak} />
        <Corrigidos lista={corrigidos} />
        <Acertos desafios={e.completos} />
        {outraVersao}
      </div>
    </div>
  )
}

const Vazia = ({ children, nota }: { children: string; nota?: preact.ComponentChildren }) => (
  <div class="vazia">
    <p>{children}</p>
    <p class="sub">Estudo não conta aqui.</p>
    {nota}
  </div>
)

const Leaks = ({ abertos, aoEstudarLeak }: { abertos: Leak[]; aoEstudarLeak: (l: Leak) => void }) => (
  <section class="secao">
    <h2>O que corrigir primeiro</h2>
    {abertos.length === 0 ? (
      <p class="sub">Nenhum leak. Um leak aparece com 3 erros ou mais na mesma família de mãos.</p>
    ) : (
      <ul class="leaks">
        {abertos.slice(0, LEAKS_NA_TELA).map((l) => (
          <CartaoDoLeak key={`${l.spot}/${l.familia}/${l.direcao}`} leak={l} aoEstudar={() => aoEstudarLeak(l)} />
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

interface Desafio { id: string; inicio: number; parcelaDeAcertos: number; maos: number; embaixo?: string }
const dia = (ms: number) => new Date(ms).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })

const Acertos = ({ desafios }: { desafios: Desafio[] }) => (
  <section class="secao">
    <h2>Acerto por desafio</h2>
    {desafios.length === 0 ? (
      <p class="sub">Só entra desafio com as 30 mãos.</p>
    ) : (
      <ol class="acertos">
        {desafios.slice(-DESAFIOS_NO_GRAFICO).map((d) => (
          <li key={d.id} title={`${dia(d.inicio)}, ${plural(d.maos, 'mão', 'mãos')}`}>
            {porcento(d.parcelaDeAcertos)}
            <i style={{ height: `${d.parcelaDeAcertos * ALTURA_DA_BARRA_PX}px` }} />
            {d.embaixo}
          </li>
        ))}
      </ol>
    )}
  </section>
)
