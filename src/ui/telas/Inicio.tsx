import type { ComponentChildren } from 'preact'
import { useEffect, useMemo, useRef, useState } from 'preact/hooks'
import { nomeDaDificuldade } from '../../domain/dificuldade.ts'
import { maosDaSemana, resumoDosDesafios, saudacao } from '../../domain/inicio.ts'
import { fraseDoLeak, leaks, type Leak } from '../../domain/leaks.ts'
import { porPeriodo, type ModoDaSessao, type SessaoSalva } from '../../domain/progresso.ts'
import { MAOS_DO_DESAFIO_A_ESCOLHER, MAOS_DO_ESTUDO } from '../../domain/quantidade.ts'
import { paginaDaSelecao, paginasDeSpots } from '../../domain/selecao.ts'
import { perfilDaSerra } from '../../domain/serra.ts'
import { spotsSemBorda } from '../../domain/sorteio.ts'
import type { Preferencias } from '../../storage/preferencias.ts'
import { ChaveDeModo } from '../componentes/ChaveDeModo.tsx'
import { FolhaDeDificuldade, FolhaDeMaos, FolhaDeSpots } from '../componentes/FolhasDoInicio.tsx'
import { IconeProximo, IconeTreinar } from '../componentes/Icones.tsx'
import { Pontos } from '../componentes/Pontos.tsx'
import { spotPorId, spots } from '../dados.ts'
import { plural } from '../formato.ts'
import { desenharSerra } from '../serra.ts'
import { desafioDe, estudoDe, type Configuracao, type Sessao } from '../sessao.ts'
import { semMovimento, useCarrossel } from '../useCarrossel.ts'

interface Props {
  emAndamento: Sessao | null
  sessoes: SessaoSalva[]
  aviso?: string | undefined
  prefs: Preferencias
  aoMudar: (mudanca: Partial<Preferencias>) => void
  /** Volta para a mão em que o treino parou. */
  aoContinuar: () => void
  aoComecar: (c: Configuracao) => void
  aoEstudarLeak: (l: Leak) => void
}

const PERIODO_DOS_LEAKS = 30
/** Com esta quantidade a barrinha do dia fica cheia. */
const MAOS_DO_DIA_CHEIO = 33
const DURACAO_DO_CEU_MS = 480

const ceuDo = (modo: ModoDaSessao) => (modo === 'desafio' ? 1 : 0)

export function Inicio({ emAndamento, sessoes, aviso, prefs, aoMudar, aoComecar, aoContinuar, aoEstudarLeak }: Props) {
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
  const chave = useRef<HTMLDivElement>(null)
  const perfis = useMemo(() => paginas.map((p) => perfilDaSerra(p.spots)), [paginas])
  const paisagem = useRef({ perfis, pos: pagina, ceu: ceuDo(modo), voo: 0 })
  paisagem.current.perfis = perfis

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

  const { caixa, aoRolar, irParaPagina } = useCarrossel({
    total: paginas.length,
    pagina,
    aoMover: (pos) => {
      paisagem.current.pos = pos
      pintar()
    },
    aoTrocar: (nova) => aoMudar({ spots: nova === 0 ? null : paginas[nova]!.spots.map((s) => s.id) }),
  })
  useEffect(() => () => cancelAnimationFrame(paisagem.current.voo), [])

  const dificuldade = desafio ? prefs.nDesafio : prefs.tipo === 'facil' ? 0 : prefs.n
  const semBorda = dificuldade === 0 ? [] : spotsSemBorda(selecionados)
  const impedimento =
    semBorda.length > 0 && !emAndamento
      ? `${semBorda.map((s) => s.name).join(', ')} não tem borda. Use a dificuldade Easy.`
      : null

  const iniciar = () => aoComecar((desafio ? desafioDe : estudoDe)(selecionados, prefs))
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
        <div ref={caixa} class="carrossel" tabIndex={0} role="group" aria-label="Spots, arraste para o lado" onScroll={aoRolar}>
          {paginas.map((p, i) => (
            <div key={p.id} class="slide" aria-hidden={i !== pagina}>
              <h1>{p.nome}</h1>
              <p>{resumos[i]}</p>
            </div>
          ))}
        </div>
        <Pontos nomes={paginas.map((p) => p.nome)} pagina={pagina} aoIr={irParaPagina}>
          {escolherSpots('so-largo')}
        </Pontos>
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
          <button type="button" class="principal" onClick={aoContinuar}>
            <IconeTreinar />
            Continuar
          </button>
        ) : (
          <button type="button" class="principal" disabled={impedimento !== null} onClick={iniciar}>
            <IconeTreinar />
            Iniciar
          </button>
        )}
        {maiorLeak && !emAndamento && (
          <button type="button" class="secundario maior-leak" onClick={() => aoEstudarLeak(maiorLeak)}>
            <span>
              <small>Seu maior leak, {spotPorId.get(maiorLeak.spot)!.name}</small>
              {fraseDoLeak(maiorLeak)}
            </span>
            <IconeProximo />
          </button>
        )}
        <div class="ajustes-treino">
          <Ajuste nome="Dificuldade" aoTocar={() => setFolha('dificuldade')}>
            {nomeDaDificuldade(dificuldade)}
          </Ajuste>
          <Ajuste nome="Mãos" aoTocar={() => setFolha('maos')}>
            {desafio ? prefs.totalDesafio : prefs.total || 'Livre'}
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
        <FolhaDeDificuldade
          valor={dificuldade}
          exemplo={selecionados[0]!}
          nota={desafio ? 'O acerto só se compara com desafios desta dificuldade.' : undefined}
          aoFechar={() => setFolha(null)}
          aoMudar={(n) => aoMudar(desafio ? { nDesafio: n } : n === 0 ? { tipo: 'facil' } : { tipo: 'dificil', n })}
        />
      )}
      {folha === 'maos' && (
        <FolhaDeMaos
          curva={desafio ? MAOS_DO_DESAFIO_A_ESCOLHER : MAOS_DO_ESTUDO}
          total={desafio ? prefs.totalDesafio : prefs.total}
          aoFechar={() => setFolha(null)}
          aoMudar={(n) => aoMudar(desafio ? { totalDesafio: n } : { total: n })}
        />
      )}
    </main>
  )
}

const Ajuste = ({ nome, aoTocar, children }: { nome: string; aoTocar: () => void; children: ComponentChildren }) => (
  <button type="button" class="ajuste" onClick={aoTocar}>
    <small>{nome}</small>
    <b>{children}</b>
  </button>
)
