/* Сверка ответа ученика: общая для <SolveTask> и шагов лаборатории <LabStep>. */

export type AnswerMode = 'number' | 'sequence' | 'text'

export function matchesAnswer(actual: string, expected: string, mode: AnswerMode, tolerance: number): boolean {
  if (mode === 'number') {
    const a = parseNumber(actual)
    const e = parseNumber(expected)
    return Number.isFinite(a) && Number.isFinite(e) && Math.abs(a - e) <= tolerance
  }

  if (mode === 'sequence') {
    const a = parseSequence(actual)
    const e = parseSequence(expected)
    return a.length === e.length && a.every((n, i) => Math.abs(n - e[i]) <= tolerance)
  }

  return normalizeText(actual) === normalizeText(expected)
}

function parseNumber(value: string) {
  return Number(value.trim().replace(',', '.').replace('−', '-'))
}

function parseSequence(value: string) {
  return value
    .replace(/[()[\]{}]/g, ' ')
    .replace(/−/g, '-')
    .split(/[\s,;]+/)
    .filter(Boolean)
    .map(Number)
}

function normalizeText(value: string) {
  return value.trim().toLocaleLowerCase('ru-RU').replace(/\s+/g, ' ')
}
