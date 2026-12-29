import { sendPlanilha } from '../../state/sendPlanilha'
import { usePlanilhaStore } from '../../state/usePlanilhaStore'
import { formatCount, formatDateTime } from '../dashboard/format'
import { MissingDataNotice } from '../quality/MissingDataNotice'
import { FileDropZone } from './FileDropZone'
import { SavedFileNotice } from './SavedFileNotice'

/** Só o envio da planilha. O resultado da leitura fica em Corrigir → Conferência. */
export function UploadScreen() {
  const { planilha, isReading, error } = usePlanilhaStore()

  return (
    <div className="flex max-w-3xl flex-col gap-6">
      <section className="flex flex-col gap-4 rounded-lg border border-line bg-surface p-5">
        <div>
          <div className="flex flex-wrap items-baseline justify-between gap-x-4">
            <h3 className="text-lg font-semibold tracking-tight text-ink">Planilha de descontos</h3>
            <p role="status" className={`text-sm font-medium ${planilha && !isReading ? 'text-ok' : 'text-muted'}`}>
              {isReading ? 'Lendo...' : planilha ? '✓ Carregada' : 'Falta enviar'}
            </p>
          </div>
          <p className="mt-0.5 text-sm text-muted">Um arquivo só, com Fidelidade, Limite e lojas.</p>
        </div>

        {planilha && (
          <div className="text-sm">
            <p className="font-medium break-words text-ink-2">{planilha.file.name}</p>
            <p className="text-xs text-muted">
              Enviada em {formatDateTime(planilha.uploadedAt)}. {formatCount(planilha.data.tabelas.length)} tabelas de
              desconto e {formatCount(planilha.data.stores.length)} lojas.
            </p>
          </div>
        )}

        {error && (
          <p role="alert" className="rounded-md border border-danger-line bg-danger-soft px-4 py-3 text-sm text-danger">
            {error.message}
            {planilha && ' A planilha anterior continua em uso.'}
          </p>
        )}

        <MissingDataNotice />

        <FileDropZone label="Planilha de descontos" hasFile={planilha !== null} onFileSelected={sendPlanilha} />

        <details>
          <summary className="cursor-pointer text-sm font-medium text-ink">Como a planilha deve ser</summary>
          <p className="mt-2 text-sm text-ink-2">Um arquivo .xlsx com três abas:</p>
          <ul className="mt-2 flex list-disc flex-col gap-1.5 pl-5 text-sm text-ink-2">
            <li>
              <strong>FIDELIDADE</strong> e <strong>LIMITE</strong>: as tabelas lado a lado, cada uma com o código e o
              nome em cima, como "2225 - LOANDA".
            </li>
            <li>
              <strong>LOJAS</strong>: o código da loja, a tabela dela, o "Cód. Fidelidade" e o "Cód. Limite". Se tiver
              uma coluna "Nome", o painel usa o nome de lá.
            </li>
          </ul>
        </details>
      </section>

      <SavedFileNotice />
    </div>
  )
}
