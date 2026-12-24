import type { ComponentChildren } from 'preact'
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks'
import { MAOS_DO_DESAFIO } from '../../domain/desafio.ts'
import { maosDaSemana, resumoDosDesafios, saudacao } from '../../domain/inicio.ts'
import { MAOS_DO_ESTUDO_DE_LEAK, fraseDoLeak, leaks } from '../../domain/leaks.ts'
import { porPeriodo, type ModoDaSessao, type SessaoSalva } from '../../domain/progresso.ts'
import { paginaDaSelecao, paginasDeSpots } from '../../domain/selecao.ts'
import { perfilDaSerra } from '../../domain/serra.ts'
import { spotsSemBorda } from '../../domain/sorteio.ts'
import type { Preferencias } from '../../storage/preferencias.ts'
import { ChaveDeModo } from '../componentes/ChaveDeModo.tsx'
import { FolhaDeDificuldade, FolhaDeMaos, FolhaDeSpots, nomeDaDificuldade } from '../componentes/FolhasDoInicio.tsx'
import { IconeAnterior, IconeProximo, IconeTreinar } from '../componentes/Icones.tsx'
import { spotPorId, spots } from '../dados.ts'
import { plural } from '../formato.ts'
import { desenharSerra } from '../serra.ts'
import type { Configuracao, Sessao } from '../sessao.ts'

interface Props {
  emAndamento: Sessao | null
  sessoes: SessaoSalva[]
  aviso?: string | undefined
  prefs: Preferencias
  aoMudar: (mudanca: Partial<Preferencias>) => void
  aoComecar: (c: Configuracao) => void
}

const PERIODO_DOS_LEAKS = 30
/** Com esta quantidade a barrinha do dia fica cheia. */
const MAOS_DO_DIA_CHEIO = 33
const DURACAO_DO_CEU_MS = 480

const ceuDo = (modo: ModoDaSessao) => (modo === 'desafio' ? 1 : 0)
const semMovimento = () => matchMedia('(prefers-reduced-motion: reduce)').matches

export function Inicio({ emAndamento, sessoes, aviso, prefs, aoMudar, aoComecar }: Props) {
  const [folha, setFolha] = useState<'spots' | 'dificuldade' | 'maos' | null>(null)
  const paginas = useMemo(() => paginasDeSpots(spots, prefs.escolhidos), [prefs.escolhidos])
  const pagina = paginaDaSelecao(paginas, prefs.spots)
  const selecionados = paginas[pagina]!.spots
  const modo = emAndamento?.configuracao.modo ?? prefs.modo
  const desafio = modo === 'desafio'

  const agora = Date.now()
  const { semana, maiorLeak, resumos } = useMemo(
    () => ({
      semana: maosDaSemana(sessoes, agora),
      maiorLeak: leaks(porPeriodo(sessoes, PERIODO_DOS_LEAKS, agora), spots).abertos[0],
      resumos: paginas.map((p) => resumoDosDesafios(sessoes, p.spots, agora)),
    }),
    [sessoes, paginas],
  )

  // A paisagem acompanha o dedo, então posição e céu ficam fora do estado: desenham sem redesenhar a tela.
  const canvas = useRef<HTMLCanvasElement>(null)
  const carrossel = useRef<HTMLDivElement>(null)
  const chave = useRef<HTMLDivElement>(null)
  const perfis = useMemo(() => paginas.map((p) => perfilDaSerra(p.spots)), [paginas])
  const paisagem = useRef({ perfis, pagina, pos: pagina, ceu: ceuDo(modo), voo: 0 })
  Object.assign(paisagem.current, { perfis, pagina })

  const pintar = () => {
    const p = paisagem.current
    chave.current?.style.setProperty('--p', String(p.ceu))
    if (canvas.current) desenharSerra(canvas.current, p.perfis, p.pos, p.ceu)
  }
  const pintarCeu = (ceu: number) => {
    paisagem.current.ceu = ceu
    pintar()
  }
  const levarCeuAte = (alvo: number) => {
    const p = paisagem.current
    cancelAnimationFrame(p.voo)
    const de = p.ceu
    const duracao = semMovimento() ? 1 : DURACAO_DO_CEU_MS * Math.abs(alvo - de) + 1
    let inicio: number | null = null
    const quadro = (t: number) => {
      inicio ??= t
      const feito = Math.min(1, (t - inicio) / duracao)
      pintarCeu(de + (alvo - de) * (1 - (1 - feito) ** 3))
      if (feito < 1) p.voo = requestAnimationFrame(quadro)
    }
    p.voo = requestAnimationFrame(quadro)
  }

  const alinhar = () => {
    const c = carrossel.current
    // O navegador ainda avisa uma mudança de tamanho quando a tela já saiu.
    if (!c) return
    c.scrollLeft = paisagem.current.pagina * c.clientWidth
    paisagem.current.pos = paisagem.current.pagina
    pintar()
  }
  useLayoutEffect(alinhar, [paginas])
  useEffect(() => {
    const olho = new ResizeObserver(alinhar)
    olho.observe(canvas.current!)
    return () => {
      olho.disconnect()
      cancelAnimationFrame(paisagem.current.voo)
    }
  }, [])

  const pedido = useRef(0)
  const deslizou = () => {
    if (pedido.current) return
    pedido.current = requestAnimationFrame(() => {
      pedido.current = 0
      const c = carrossel.current
      if (!c) return
      paisagem.current.pos = c.scrollLeft / c.clientWidth
      pintar()
      const nova = Math.round(paisagem.current.pos)
      if (nova === paisagem.current.pagina || !paginas[nova]) return
      aoMudar({ spots: nova === 0 ? null : paginas[nova]!.spots.map((s) => s.id) })
    })
  }
  const irParaPagina = (i: number) => {
    const c = carrossel.current!
    c.scrollTo({ left: i * c.clientWidth, behavior: semMovimento() ? 'instant' : 'smooth' })
  }

  const semBorda = desafio || prefs.tipo === 'dificil' ? spotsSemBorda(selecionados) : []
  const impedimento =
    semBorda.length > 0 && !emAndamento
      ? `${semBorda.map((s) => s.name).join(', ')} não tem borda. ${desafio ? 'Escolha outro spot.' : 'Use a dificuldade Fácil.'}`
      : null

  const iniciar = () =>
    aoComecar(
      desafio
        ? { modo: 'desafio', spots: selecionados }
        : {
            modo: 'estudo',
            spots: selecionados,
            sorteio: prefs.tipo === 'facil' ? { tipo: 'facil' } : { tipo: 'dificil', n: prefs.n },
            total: prefs.total === 0 ? null : prefs.total,
            avancar: prefs.avancar,
          },
    )
  const estudarLeak = () =>
    aoComecar({
      modo: 'estudo',
      spots: [spotPorId.get(maiorLeak!.spot)!],
      sorteio: { tipo: 'maos', maos: maiorLeak!.estudar },
      total: MAOS_DO_ESTUDO_DE_LEAK,
      avancar: prefs.avancar,
    })

  const escolherSpots = (classe: string) => (
    <button type="button" class={`escolher ${classe}`} onClick={() => setFolha('spots')}>
      Escolher spots
    </button>
  )

  return (
    <main class="inicio">
      <div class="cena">
        <canvas ref={canvas} aria-hidden="true" />
        <div class="marca">
          <span>{saudacao(new Date(agora).getHours(), prefs.nome)}</span>
          {escolherSpots('so-celular')}
        </div>
        <div ref={carrossel} class="carrossel" tabIndex={0} role="group" aria-label="Spots, arraste para o lado" onScroll={deslizou}>
          {paginas.map((p, i) => (
            <div key={p.id} class="slide" aria-hidden={i !== pagina}>
              <h1>{p.nome}</h1>
              <p>{resumos[i]}</p>
            </div>
          ))}
        </div>
        <div class="pontos">
          <button type="button" class="redondo so-largo" aria-label="Spot anterior" disabled={pagina === 0} onClick={() => irParaPagina(pagina - 1)}>
            <IconeAnterior />
          </button>
          {paginas.map((p, i) => (
            <button key={p.id} type="button" class="ponto" aria-label={p.nome} aria-current={i === pagina} onClick={() => irParaPagina(i)}>
              <i />
            </button>
          ))}
          <button type="button" class="redondo so-largo" aria-label="Próximo spot" disabled={pagina === paginas.length - 1} onClick={() => irParaPagina(pagina + 1)}>
            <IconeProximo />
          </button>
          {escolherSpots('so-largo')}
        </div>
      </div>

      <div class="lancar">
        {(aviso || impedimento) && <p class="recado" role="alert">{impedimento ?? aviso}</p>}
        {!emAndamento && (
          <ChaveDeModo
            modo={prefs.modo}
            caixa={chave}
            posicao={() => paisagem.current.ceu}
            aoArrastar={(p) => {
              cancelAnimationFrame(paisagem.current.voo)
              pintarCeu(p)
            }}
            aoEscolher={(m) => {
              aoMudar({ modo: m })
              levarCeuAte(ceuDo(m))
            }}
          />
        )}
        {emAndamento ? (
          <a class="principal" href="#/treino">
            <IconeTreinar />
            Continuar
          </a>
        ) : (
          <button type="button" class="principal" disabled={impedimento !== null} onClick={iniciar}>
            <IconeTreinar />
            Iniciar
          </button>
        )}
        {maiorLeak && !emAndamento && (
          <button type="button" class="secundario maior-leak" onClick={estudarLeak}>
            <span>
              <small>Seu maior leak</small>
              {fraseDoLeak(maiorLeak)}
            </span>
            <IconeProximo />
          </button>
        )}
        <div class="ajustes-treino">
          <Ajuste nome="Dificuldade" aoTocar={desafio ? null : () => setFolha('dificuldade')}>
            {desafio ? 'Borda, fixa' : nomeDaDificuldade(prefs)}
          </Ajuste>
          <Ajuste nome="Mãos" aoTocar={desafio ? null : () => setFolha('maos')}>
            {desafio ? `${MAOS_DO_DESAFIO}, fixas` : prefs.total || 'Livre'}
          </Ajuste>
        </div>
        <div class="semana">
          <small>
            {semana.maos === 0
              ? 'Nenhuma mão nesta semana'
              : `${plural(semana.maos, 'mão', 'mãos')} em ${plural(semana.diasJogados, 'dia', 'dias')} nesta semana`}
          </small>
          <ol aria-hidden="true">
            {semana.dias.map((d, i) => (
              <li key={i}>
                <i style={{ '--h': `${Math.min(100, (d.maos / MAOS_DO_DIA_CHEIO) * 100)}%` }} />
                {d.letra}
              </li>
            ))}
          </ol>
        </div>
      </div>

      {folha === 'spots' && (
        <FolhaDeSpots sessoes={sessoes} marcadosAntes={selecionados.map((s) => s.id)} aoFechar={() => setFolha(null)} aoMudar={aoMudar} />
      )}
      {folha === 'dificuldade' && (
        <FolhaDeDificuldade prefs={prefs} exemplo={selecionados[0]!} aoFechar={() => setFolha(null)} aoMudar={aoMudar} />
      )}
      {folha === 'maos' && <FolhaDeMaos total={prefs.total} aoFechar={() => setFolha(null)} aoMudar={aoMudar} />}
    </main>
  )
}

/** Com ação é botão; fixo (no desafio) é só texto com contorno. */
function Ajuste({ nome, aoTocar, children }: { nome: string; aoTocar: (() => void) | null; children: ComponentChildren }) {
  const conteudo = (
    <>
      <small>{nome}</small>
      <b>{children}</b>
    </>
  )
  if (!aoTocar) return <p class="ajuste fixo">{conteudo}</p>
  return (
    <button type="button" class="ajuste" onClick={aoTocar}>
      {conteudo}
    </button>
  )
}
