// Сторож формул: каждая формула во всех уроках должна собираться общим
// движком (docs/.vitepress/math.ts) без ошибок. Голая кириллица в формуле
// тоже ошибка — русские слова пишутся через \text{...} или \word{...}.
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'
import katex from 'katex'
import { describe, expect, it } from 'vitest'
import { katexOptions } from '../docs/.vitepress/math'

const docsRoot = join(__dirname, '..', 'docs')

function markdownFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    if (name === 'node_modules' || name === 'dist' || name === 'cache') return []
    const path = join(dir, name)
    if (statSync(path).isDirectory()) return markdownFiles(path)
    return name.endsWith('.md') ? [path] : []
  })
}

/** Достаёт формулы так же, как плагин: $$...$$ — выключные, $...$ — строчные. */
export function extractFormulas(source: string): { tex: string; display: boolean }[] {
  const text = source
    .replace(/```[\s\S]*?```/g, '')
    .replace(/`[^`\n]*`/g, '')
  const formulas: { tex: string; display: boolean }[] = []
  const withoutDisplay = text.replace(/\$\$([\s\S]+?)\$\$/g, (_, tex: string) => {
    formulas.push({ tex, display: true })
    return ''
  })
  for (const match of withoutDisplay.matchAll(/(?<!\\)\$([^$\n]+?)\$/g)) {
    formulas.push({ tex: match[1], display: false })
  }
  return formulas
}

describe('формулы учебника', () => {
  const files = markdownFiles(docsRoot)

  it('находит уроки', () => {
    expect(files.length).toBeGreaterThan(10)
  })

  it.each(files.map((file) => [relative(docsRoot, file), file]))('%s: все формулы собираются', (_, file) => {
    const problems: string[] = []
    for (const { tex, display } of extractFormulas(readFileSync(file, 'utf8'))) {
      try {
        katex.renderToString(tex, { ...katexOptions, displayMode: display })
      } catch (error) {
        problems.push(`${tex.trim().slice(0, 80)} → ${(error as Error).message.split('\n')[0]}`)
      }
    }
    expect(problems).toEqual([])
  })

  it('макрос \\word рисует слово обычным жирным текстом', () => {
    const html = katex.renderToString('\\word{король}', katexOptions)
    expect(html).toContain('textbf')
    expect(html).toContain('король')
  })

  it('голая кириллица в формуле — ошибка', () => {
    expect(() => katex.renderToString('\\mathbf{король}', katexOptions)).toThrow()
  })
})
