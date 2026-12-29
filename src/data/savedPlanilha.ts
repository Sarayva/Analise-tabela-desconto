/** A planilha guardada no navegador, como foi enviada. */
export interface SavedPlanilha {
  file: File
  /** Data/hora (ISO) em que o usuário enviou a planilha. */
  uploadedAt: string
}

interface StoredPlanilha {
  name: string
  content: ArrayBuffer
  uploadedAt: string
}

const DATABASE_NAME = 'discount-analyzer'
const STORE_NAME = 'uploads'
const PLANILHA_KEY = 'planilha'

/**
 * Guarda o arquivo original, não o resultado do processamento: ao reabrir, ele
 * passa de novo pela leitura e validação atuais, então uma mudança nessas
 * regras nunca deixa dados salvos num formato antigo. Fica no IndexedDB porque
 * o localStorage (~5 MB, só texto) não comporta planilhas.
 */
export async function savePlanilha(file: File, uploadedAt: string): Promise<void> {
  const stored: StoredPlanilha = { name: file.name, content: await file.arrayBuffer(), uploadedAt }
  await runTransaction('readwrite', (store) => store.put(stored, PLANILHA_KEY))
}

export async function loadSavedPlanilha(): Promise<SavedPlanilha | null> {
  const stored = await runTransaction<StoredPlanilha | undefined>('readonly', (store) => store.get(PLANILHA_KEY))
  return stored ? { file: new File([stored.content], stored.name), uploadedAt: stored.uploadedAt } : null
}

/** Apaga tudo o que estiver guardado, não só a planilha atual. */
export async function deleteSavedPlanilha(): Promise<void> {
  await runTransaction('readwrite', (store) => store.clear())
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
