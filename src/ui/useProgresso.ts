import { useRef, useState } from 'preact/hooks'
import type { PassoVencido, SessaoSalva } from '../domain/progresso.ts'
import type { Banco } from '../storage/banco.ts'
import { juntar, type Progresso } from '../storage/progresso.ts'

const SEM_ESPACO = 'Não consegui salvar o progresso neste aparelho. Exporte um backup em Ajustes.'

/** Progresso em memória, gravado no aparelho a cada mudança. */
export function useProgresso(banco: Banco) {
  const [progresso, setProgresso] = useState(banco.progresso)
  const [aviso, setAviso] = useState(banco.aviso)
  const [desfazerAte, setDesfazerAte] = useState(banco.desfazerAte)
  // Duas gravações na mesma volta da tela não podem partir do mesmo estado antigo.
  const atual = useRef(progresso)
  const mudar = (p: Progresso) => {
    atual.current = p
    setProgresso(p)
  }
  const tentar = (gravacao: Promise<unknown>) => gravacao.catch(() => setAviso(SEM_ESPACO))

  const juntarCom = (novo: Progresso) => {
    const junto = juntar(atual.current, novo)
    mudar(junto)
    // Só o que veio agora, na versão que ficou: a sessão com mais mãos.
    const ids = new Set(novo.sessoes.map((s) => s.id))
    void tentar(banco.gravar({ sessoes: junto.sessoes.filter((s) => ids.has(s.id)), passos: novo.passos }))
  }
  return {
    ...progresso,
    aviso,
    desfazerAte,
    importar: juntarCom,
    acrescentar: (sessao: SessaoSalva) => juntarCom({ sessoes: [sessao], passos: [] }),
    vencer: (passos: PassoVencido[]) => juntarCom({ sessoes: [], passos }),
    recomecarJornada: () => {
      mudar({ ...atual.current, passos: [] })
      void tentar(banco.apagarPassos())
    },
    apagarTudo: () => {
      const tudo = atual.current
      mudar({ sessoes: [], passos: [] })
      void tentar(banco.apagarTudo(tudo).then(setDesfazerAte))
    },
    desfazer: () => {
      void tentar(
        banco.desfazer().then((p) => {
          mudar(juntar(atual.current, p))
          setDesfazerAte(null)
        }),
      )
    },
  }
}
