import type { SourceFile } from '../domain/types'

/** Planilhas de um campo (Fidelidade ou Limite) guardadas no navegador, como foram enviadas. */
export interface SavedUpload {
  files: File[]
  /** Data/hora (ISO) em que o usuário enviou as planilhas. */
  uploadedAt: string
}

interface StoredUpload {
  files: { name: string; content: ArrayBuffer }[]
  uploadedAt: string
}

const DATABASE_NAME = 'discount-analyzer'
const STORE_NAME = 'uploads'

/**
 * Guarda os arquivos originais, não o resultado do processamento: ao reabrir,
 * eles passam de novo pela leitura e validação atuais, então uma mudança
 * nessas regras nunca deixa dados salvos num formato antigo. Fica no
 * IndexedDB porque o localStorage (~5 MB, só texto) não comporta planilhas.
 */
export async function saveUpload(source: SourceFile, files: File[], uploadedAt: string): Promise<void> {
  const stored: StoredUpload = {
    files: await Promise.all(files.map(async (file) => ({ name: file.name, content: await file.arrayBuffer() }))),
    uploadedAt,
  }
  await runTransaction('readwrite', (store) => store.put(stored, source))
}

export async function loadSavedUpload(source: SourceFile): Promise<SavedUpload | null> {
  const stored = await runTransaction<StoredUpload | undefined>('readonly', (store) => store.get(source))
  if (!stored) return null
  return {
    files: stored.files.map(({ name, content }) => new File([content], name)),
    uploadedAt: stored.uploadedAt,
  }
}

export async function deleteSavedUpload(source: SourceFile): Promise<void> {
  await runTransaction('readwrite', (store) => store.delete(source))
}

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DATABASE_NAME, 1)
    request.onupgradeneeded = () => request.result.createObjectStore(STORE_NAME)
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}

/** Só resolve quando a transação termina: antes disso, a gravação ainda pode falhar (ex.: disco cheio). */
async function runTransaction<T>(
  mode: IDBTransactionMode,
  operation: (store: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
  const database = await openDatabase()
  try {
    return await new Promise<T>((resolve, reject) => {
      const transaction = database.transaction(STORE_NAME, mode)
      const request = operation(transaction.objectStore(STORE_NAME))
      transaction.oncomplete = () => resolve(request.result)
      transaction.onerror = () => reject(transaction.error)
      transaction.onabort = () => reject(transaction.error)
    })
  } finally {
    database.close()
  }
}
