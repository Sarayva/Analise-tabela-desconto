import { useMemo } from 'react'
import { FileDropZone } from '../upload/FileDropZone'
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

  const totalCities = useMemo(
    () => new Set(storeDirectory.entries.map((entry) => entry.city)).size,
    [storeDirectory.entries],
  )

  return (
    <div className="flex w-full flex-col gap-6 text-left">
      <div>
        <h2 className="text-lg font-semibold text-slate-900">Configurações</h2>
        <p className="mt-1 text-sm text-slate-500">
          Base de lojas usada para validar as atribuições dos arquivos de desconto.
        </p>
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
            )}
          </div>
        </div>

        {storeDirectory.status === 'erro' && storeDirectory.error && (
          <p className="mt-3 rounded-md bg-red-50 px-4 py-3 text-sm text-red-700">
            {storeDirectory.error.message}
          </p>
        )}
      </div>
    </div>
  )
}
