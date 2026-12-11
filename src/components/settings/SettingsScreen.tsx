import { useMemo, useState } from 'react'
import { STORE_DIRECTORY_STALE_AFTER_DAYS } from '../../config/storeDirectory'
import { assessStoreDirectoryAge } from '../../domain/assessStoreDirectoryAge'
import { formatDateTime } from '../../domain/formatDateTime'
import { FileDropZone } from '../upload/FileDropZone'
import { useAuthorStore } from '../../state/useAuthorStore'
import { useStoreDirectoryStore } from '../../state/useStoreDirectoryStore'

/**
 * Base de lojas (código, nome, cidade) usada para validar a atribuição de
 * lojas nos arquivos de desconto. É persistida no navegador — sobe uma vez,
 * fica salva entre sessões, e só se atualiza subindo um novo arquivo aqui
 * (ex.: ao abrir uma loja nova). Subir um arquivo novo substitui a base
 * inteira, não mescla com a anterior.
 */
export function SettingsScreen() {
  const storeDirectory = useStoreDirectoryStore()
  const authorName = useAuthorStore((state) => state.authorName)
  const setAuthorName = useAuthorStore((state) => state.setAuthorName)

  const totalCities = useMemo(
    () => new Set(storeDirectory.entries.map((entry) => entry.city)).size,
    [storeDirectory.entries],
  )

  // Fixado na montagem da tela: a idade é contada em dias, não precisa acompanhar o relógio.
  const [now] = useState(() => new Date())
  const age = assessStoreDirectoryAge(storeDirectory.uploadedAt, now, STORE_DIRECTORY_STALE_AFTER_DAYS)

  return (
    <div className="flex w-full flex-col gap-6 text-left">
      <div>
        <h2 className="text-lg font-semibold text-slate-900">Configurações</h2>
        <p className="mt-1 text-sm text-slate-500">
          Identificação de quem faz os ajustes e base de lojas usada para validar os arquivos de desconto.
        </p>
      </div>

      <div className="rounded-lg border border-slate-200 bg-white p-5">
        <h3 className="text-sm font-semibold text-slate-700">Identificação</h3>
        <p className="mt-1 text-xs text-slate-500">
          Seu nome fica registrado em cada ajuste manual (individual ou em massa), junto com a data e a hora. Sem
          ele, os ajustes ficam bloqueados. O nome é salvo só neste navegador e não é verificado.
        </p>
        <label className="mt-3 flex max-w-sm flex-col gap-1 text-sm font-medium text-slate-700">
          Seu nome
          <input
            type="text"
            value={authorName}
            onChange={(event) => setAuthorName(event.target.value)}
            placeholder="ex.: Maria Silva"
            maxLength={80}
            autoComplete="name"
            className="rounded-md border border-slate-300 px-3 py-1.5 text-sm font-normal text-slate-700"
          />
        </label>
        {authorName.trim() === '' && (
          <p className="mt-2 flex gap-2 text-xs text-amber-800">
            <span aria-hidden="true">⚠</span>
            <span>Nome não informado — os ajustes estão bloqueados.</span>
          </p>
        )}
      </div>

      <div className="rounded-lg border border-slate-200 bg-white p-5">
        <h3 className="text-sm font-semibold text-slate-700">Lista de lojas</h3>
        <p className="mt-1 text-xs text-slate-500">
          Arquivo .txt com código, nome e cidade de cada loja, uma por linha. Suba um arquivo novo
          para substituir a base atual (ex.: ao abrir uma loja nova) — a lista sobe uma vez e fica
          salva neste navegador, não precisa subir de novo a cada análise.
        </p>

        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <FileDropZone
            label="Atualizar base de lojas"
            description='Aceita "código - nome - cidade" numa linha (ex.: "055 - LOANDA - Loanda") ou uma linha só com o nome da cidade seguida das lojas em "código - nome" (ex.: "Maringá" / "002 - CERRO AZUL").'
            status={storeDirectory.status}
            fileNames={storeDirectory.fileName ? [storeDirectory.fileName] : []}
            acceptedExtensions={['.txt']}
            onFilesSelected={(files) => storeDirectory.loadFile(files[0])}
          />

          <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
            <h4 className="text-xs font-medium text-slate-600">Base atual</h4>
            {storeDirectory.entries.length === 0 ? (
              <p className="mt-2 text-sm text-slate-500">Nenhuma lista de lojas configurada ainda.</p>
            ) : (
              <>
                <dl className="mt-2 grid grid-cols-2 gap-3">
                  <div>
                    <dt className="text-xs text-slate-500">Lojas</dt>
                    <dd className="text-lg font-semibold text-slate-800">{storeDirectory.entries.length}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-slate-500">Cidades</dt>
                    <dd className="text-lg font-semibold text-slate-800">{totalCities}</dd>
                  </div>
                </dl>
                <p className="mt-3 text-xs text-slate-600">
                  {storeDirectory.uploadedAt && age ? (
                    <>
                      Último upload: {formatDateTime(storeDirectory.uploadedAt)} ({formatAge(age.daysSinceUpload)})
                    </>
                  ) : (
                    'Data do upload não registrada (base salva antes desta versão).'
                  )}
                </p>
                {age?.isStale && (
                  <p className="mt-2 flex gap-2 rounded-md border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-800">
                    <span aria-hidden="true">⚠</span>
                    <span>
                      Base possivelmente desatualizada — suba a lista atual se houve abertura,
                      fechamento ou mudança de lojas.
                    </span>
                  </p>
                )}
              </>
            )}
          </div>
        </div>

        {storeDirectory.status === 'erro' && storeDirectory.error && (
          <p className="mt-3 rounded-md bg-red-50 px-4 py-3 text-sm text-red-700">
            {storeDirectory.error.message}
            {storeDirectory.entries.length > 0 && ' A base anterior foi mantida.'}
          </p>
        )}
      </div>
    </div>
  )
}

function formatAge(daysSinceUpload: number): string {
  if (daysSinceUpload === 0) return 'hoje'
  return daysSinceUpload === 1 ? 'há 1 dia' : `há ${daysSinceUpload} dias`
}
