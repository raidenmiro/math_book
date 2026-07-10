export const DEFAULT_EXECUTION_TIMEOUT_MS = 5_000
export const PYODIDE_INITIALIZATION_TIMEOUT_MS = 120_000
export const MAX_CODE_LENGTH = 50_000
export const MAX_OUTPUT_LENGTH = 10_000
export const MAX_ERROR_LENGTH = 10_000
export const MAX_TESTS = 50
export const DRAFT_SAVE_DEBOUNCE_MS = 400

export const PYODIDE_VERSION = '0.27.7'
export const PYODIDE_INDEX_URL = `https://cdn.jsdelivr.net/pyodide/v${PYODIDE_VERSION}/full/`
export const PYODIDE_MODULE_URL = `${PYODIDE_INDEX_URL}pyodide.mjs`

export const OUTPUT_TRUNCATED_MARKER = '\n… вывод обрезан из-за ограничения размера.'
export const ERROR_TRUNCATED_MARKER = '\n… сообщение об ошибке обрезано.'

export const CODE_TOO_LONG_MESSAGE = `Код длиннее допустимых ${MAX_CODE_LENGTH.toLocaleString('ru-RU')} символов.`
export const TOO_MANY_TESTS_MESSAGE = `В одном задании допускается не более ${MAX_TESTS} тестов.`

export const ENVIRONMENT_DETAIL = {
  loadingPython: 'Загружаем Python…',
  loadingNumpy: 'Загружаем NumPy…',
  ready: 'Python и NumPy готовы',
} as const

export const DIFFICULTY_LABEL = {
  easy: 'Легко',
  medium: 'Средне',
  hard: 'Сложно',
} as const
