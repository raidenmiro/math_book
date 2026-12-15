/* ---------------------------------------------------------------------------
 * Один Python на страницу для всех ячеек <LabCode>.
 *
 * Pyodide (~10 МБ) грузится только при первом «Запустить», а не при
 * открытии урока. Дальше все ячейки страницы делят этот worker; каждый
 * запуск идёт в чистом пространстве имён (см. exerciseRunner.py).
 * ------------------------------------------------------------------------- */

import { ref } from 'vue'
import { PythonWorkerClient } from '../python-exercises/workerClient'
import type { EnvironmentStatus, ExerciseRunResult } from '../python-exercises/types'

export const LAB_TIMEOUT_MS = 8_000

const status = ref<EnvironmentStatus>('idle')
const detail = ref('')
let client: PythonWorkerClient | undefined

function getClient(): PythonWorkerClient {
  client ??= new PythonWorkerClient({
    onStatusChange(next, text) {
      status.value = next
      if (text) detail.value = text
    },
  })
  return client
}

export function useLabRuntime() {
  return {
    status,
    detail,
    run(code: string, timeoutMs = LAB_TIMEOUT_MS): Promise<ExerciseRunResult> {
      return getClient().run(code, timeoutMs)
    },
  }
}
