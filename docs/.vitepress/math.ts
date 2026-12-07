// Единый движок формул учебника.
//
// Формулы рендерятся KaTeX в HTML при сборке. Текст внутри формул (\text,
// \textbf, \word) рисуется настоящим шрифтом браузера, поэтому русские слова
// в формулах выглядят так же, как в обычном тексте.
//
// Правило для авторов: русские слова в формуле — только через \text{...}
// (обычный текст) или \word{...} (слово как вектор, жирным). Голая кириллица
// в формуле — ошибка: её ловят сборка и тест tests/math.test.ts.
import type { KatexOptions } from 'katex'

/** Общие макросы. Добавляй новые сюда, а не в отдельные уроки. */
export const mathMacros: Record<string, string> = {
  // Слово как вектор, например эмбеддинг: \word{король} − \word{мужчина}
  '\\word': '\\textbf{#1}',
}

/** Коды KaTeX, которые считаем ошибкой, а не предупреждением. */
const strictErrors = new Set(['unicodeTextInMathMode', 'unknownSymbol'])

export const isStrictError = (code: string): boolean => strictErrors.has(code)

export const katexOptions: KatexOptions = {
  macros: mathMacros,
  throwOnError: true,
  output: 'html',
  strict: (code: string) => (isStrictError(code) ? 'error' : 'ignore'),
}
