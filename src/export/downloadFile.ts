const XLSX_TYPE = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'

/** Baixa um .xlsx já pronto em memória. */
export function downloadFile(content: ArrayBuffer, fileName: string): void {
  const url = URL.createObjectURL(new Blob([content], { type: XLSX_TYPE }))
  const link = document.createElement('a')
  link.href = url
  link.download = fileName
  link.click()
  // O navegador ainda está lendo o endereço quando `click` retorna.
  setTimeout(() => URL.revokeObjectURL(url), 60_000)
}
