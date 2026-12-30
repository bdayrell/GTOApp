/** Os spots marcados na mesa do treino livre. Sem escolha, ou se nenhum dos escolhidos está aberto, valem todos. */
export function spotsMarcados<T extends { id: string }>(abertos: T[], selecao: string[] | null): T[] {
  const marcados = abertos.filter((s) => selecao?.includes(s.id))
  return marcados.length > 0 ? marcados : abertos
}
