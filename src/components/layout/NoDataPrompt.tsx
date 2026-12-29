/** Aviso das telas de análise enquanto faltam planilhas. Só informa: o envio acontece apenas na tela Dados. */
export function NoDataPrompt() {
  return (
    <div className="rounded-lg border border-line bg-surface p-10 text-center">
      <p className="text-base font-semibold text-ink">Ainda não há dados para mostrar</p>
      <p className="mt-1 text-sm text-muted">
        Esta tela aparece quando as planilhas de Fidelidade e Limite estiverem na tela Dados.
      </p>
    </div>
  )
}
