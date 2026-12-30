import { CHAVE, carregar, deListas, emListas, exportar, importar, juntar, salvar, type Deposito, type Listas, type Progresso } from './progresso.ts'

/** Onde o progresso mora: o banco do navegador (IndexedDB), que grava só a mão nova e tem espaço de sobra. */
export interface Banco {
  progresso: Progresso
  aviso?: string | undefined
  /** Até quando dá para desfazer o "Apagar tudo"; null quando não há o que desfazer. */
  desfazerAte: number | null
  gravar: (novo: Progresso) => Promise<void>
  apagarPassos: () => Promise<void>
  /** Tira tudo da vista e guarda por 7 dias. */
  apagarTudo: (tudo: Progresso) => Promise<number>
  desfazer: () => Promise<Progresso>
}

const NOME = 'treino-preflop'
const LISTAS = ['sessoes', 'maos', 'passos'] as const
/** Uma linha só, com a chave "apagado": o que o "Apagar tudo" tirou da vista. */
const EXTRAS = 'extras'
const CHAVE_APAGADO = 'treino-preflop:apagado'
const DIAS_PARA_DESFAZER_MS = 7 * 86_400_000

interface Apagado { em: number; copia: string }

const pedido = <T>(r: IDBRequest<T>) =>
  new Promise<T>((certo, errado) => {
    r.onsuccess = () => certo(r.result)
    r.onerror = () => errado(r.error)
  })
const fimDe = (t: IDBTransaction) =>
  new Promise<void>((certo, errado) => {
    t.oncomplete = () => certo()
    t.onerror = t.onabort = () => errado(t.error)
    // Sem esperar o navegador decidir: fechar o app logo depois da resposta não pode perder a mão.
    t.commit()
  })

function abrir(): Promise<IDBDatabase> {
  const r = indexedDB.open(NOME, 1)
  r.onupgradeneeded = () => {
    for (const lista of LISTAS) r.result.createObjectStore(lista, { keyPath: 'id' })
    r.result.createObjectStore(EXTRAS)
  }
  return new Promise((certo, errado) => {
    r.onsuccess = () => certo(r.result)
    r.onerror = r.onblocked = () => errado(r.error)
  })
}

async function lerListas(db: IDBDatabase): Promise<Listas> {
  const t = db.transaction(LISTAS)
  const [sessoes, maos, passos] = await Promise.all(LISTAS.map((l) => pedido(t.objectStore(l).getAll())))
  return { sessoes, maos, passos } as Listas
}

function porNasListas(t: IDBTransaction, p: Progresso) {
  const listas = emListas(p)
  for (const nome of LISTAS) for (const linha of listas[nome]) t.objectStore(nome).put(linha)
}

async function bancoDoNavegador(copiaAntiga: Deposito, agora: number): Promise<Banco> {
  const db = await abrir()
  let apagado = await pedido<Apagado | undefined>(db.transaction(EXTRAS).objectStore(EXTRAS).get('apagado'))
  const jaMudou = await pedido(db.transaction(EXTRAS).objectStore(EXTRAS).get('mudou'))
  let progresso = deListas(await lerListas(db))
  let aviso: string | undefined

  if (!jaMudou) {
    // Primeira vez neste banco: traz o que o app antigo salvou. A cópia de lá não é apagada.
    const antigo = carregar(copiaAntiga)
    aviso = antigo.aviso
    progresso = juntar(progresso, antigo)
    const t = db.transaction([...LISTAS, EXTRAS], 'readwrite')
    porNasListas(t, progresso)
    t.objectStore(EXTRAS).put(true, 'mudou')
    await fimDe(t)
  }
  if (apagado && agora - apagado.em > DIAS_PARA_DESFAZER_MS) {
    const t = db.transaction(EXTRAS, 'readwrite')
    t.objectStore(EXTRAS).delete('apagado')
    await fimDe(t)
    apagado = undefined
  }

  /** Mãos que já estão no banco, por sessão: a cada resposta só a nova é gravada. */
  const gravadas = new Map(progresso.sessoes.map((s) => [s.id, s.decisoes.length]))
  return {
    progresso,
    aviso,
    desfazerAte: apagado ? apagado.em + DIAS_PARA_DESFAZER_MS : null,
    async gravar(novo) {
      const t = db.transaction(LISTAS, 'readwrite')
      const { sessoes, maos, passos } = emListas(novo)
      for (const s of sessoes) t.objectStore('sessoes').put(s)
      for (const m of maos) if (m.ordem >= (gravadas.get(m.sessao) ?? 0)) t.objectStore('maos').put(m)
      for (const p of passos) t.objectStore('passos').put(p)
      await fimDe(t)
      for (const s of novo.sessoes) gravadas.set(s.id, Math.max(gravadas.get(s.id) ?? 0, s.decisoes.length))
    },
    async apagarPassos() {
      const t = db.transaction('passos', 'readwrite')
      t.objectStore('passos').clear()
      await fimDe(t)
    },
    async apagarTudo(tudo) {
      const em = Date.now()
      // Apagou de novo antes dos 7 dias: o que já estava guardado continua lá.
      const antes = await pedido<Apagado | undefined>(db.transaction(EXTRAS).objectStore(EXTRAS).get('apagado'))
      const copia = exportar(antes ? juntar(importar(antes.copia), tudo) : tudo)
      const t = db.transaction([...LISTAS, EXTRAS], 'readwrite')
      for (const l of LISTAS) t.objectStore(l).clear()
      t.objectStore(EXTRAS).put({ em, copia } satisfies Apagado, 'apagado')
      await fimDe(t)
      gravadas.clear()
      // A cópia do app antigo é o mesmo histórico: some junto.
      copiaAntiga.removeItem(CHAVE)
      return em + DIAS_PARA_DESFAZER_MS
    },
    async desfazer() {
      const guardado = await pedido<Apagado>(db.transaction(EXTRAS).objectStore(EXTRAS).get('apagado'))
      const p = importar(guardado.copia)
      const t = db.transaction([...LISTAS, EXTRAS], 'readwrite')
      porNasListas(t, p)
      t.objectStore(EXTRAS).delete('apagado')
      await fimDe(t)
      for (const s of p.sessoes) gravadas.set(s.id, s.decisoes.length)
      return p
    },
  }
}

const SEM_BANCO = 'Este navegador não deixou abrir o banco do app. O progresso está sendo salvo do jeito antigo.'

/** Sem IndexedDB o app continua como era: um texto só, no localStorage. */
function bancoDeTexto(deposito: Deposito, agora: number): Banco {
  const { aviso, ...progresso } = carregar(deposito)
  let tudo = progresso
  const lerApagado = (): Apagado | null => JSON.parse(deposito.getItem(CHAVE_APAGADO) ?? 'null')
  let apagado = lerApagado()
  if (apagado && agora - apagado.em > DIAS_PARA_DESFAZER_MS) {
    deposito.removeItem(CHAVE_APAGADO)
    apagado = null
  }
  const guardar = (p: Progresso) => {
    tudo = p
    salvar(deposito, p)
  }
  return {
    progresso,
    aviso: aviso ?? SEM_BANCO,
    desfazerAte: apagado && apagado.em + DIAS_PARA_DESFAZER_MS,
    gravar: async (novo) => guardar(juntar(tudo, novo)),
    apagarPassos: async () => guardar({ ...tudo, passos: [] }),
    async apagarTudo(p) {
      const antes = lerApagado()
      const em = Date.now()
      const copia = exportar(antes ? juntar(importar(antes.copia), p) : p)
      deposito.setItem(CHAVE_APAGADO, JSON.stringify({ em, copia } satisfies Apagado))
      guardar({ sessoes: [], passos: [] })
      return em + DIAS_PARA_DESFAZER_MS
    },
    async desfazer() {
      const volta = importar(lerApagado()!.copia)
      guardar(juntar(tudo, volta))
      deposito.removeItem(CHAVE_APAGADO)
      return volta
    },
  }
}

export async function abrirBanco(deposito: Deposito, agora: number): Promise<Banco> {
  try {
    return await bancoDoNavegador(deposito, agora)
  } catch {
    return bancoDeTexto(deposito, agora)
  }
}
