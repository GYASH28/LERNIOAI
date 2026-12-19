export const codingLanguages = ['c', 'cpp', 'python', 'java', 'javascript'] as const
export type CodingLanguage = (typeof codingLanguages)[number]

const keywords = new Set('if else for while do return break continue switch case default const class new try catch finally void import function public private static final throw throws true false null int float double char bool boolean long short unsigned namespace using struct enum def elif lambda None True False print pass in not and or from let var async await typeof instanceof extends implements package'.split(' '))

export type CodeToken = { value: string; kind: 'text' | 'comment' | 'string' | 'number' | 'keyword' | 'directive' }
export function codeTokens(source: string, language: CodingLanguage): CodeToken[] {
  const comment = language === 'python' ? '#[^\\n]*' : '\\/\\*[\\s\\S]*?(?:\\*\\/|$)|\\/\\/[^\\n]*'
  const re = new RegExp('(' + comment + ')|("(?:(?:\\\\[\\s\\S])|[^"\\\\])*"?|\'(?:(?:\\\\[\\s\\S])|[^\'\\\\])*\'?|`(?:(?:\\\\[\\s\\S])|[^`\\\\])*`?)|(#[A-Za-z][A-Za-z_]*|\\b(?:0[xX][0-9a-fA-F]+|\\d+(?:\\.\\d+)?)\\b|[A-Za-z_$][\\w$]*)', 'g')
  const output: CodeToken[] = []
  let end = 0
  for (const match of source.matchAll(re)) {
    const at = match.index!
    if (at > end) output.push({ value: source.slice(end, at), kind: 'text' })
    const value = match[0]
    const kind = match[1] ? 'comment' : match[2] ? 'string' : value.startsWith('#') ? 'directive' : /^\d/.test(value) ? 'number' : keywords.has(value) ? 'keyword' : 'text'
    output.push({ value, kind })
    end = at + value.length
  }
  if (end < source.length) output.push({ value: source.slice(end), kind: 'text' })
  return output
}

export type Draft = { code: string; stdin: string }
export type DraftIndex = Record<string, Draft>
export function readDrafts(raw: string | null): DraftIndex {
  if (!raw) return {}
  try {
    const parsed: unknown = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {}
    return Object.fromEntries(Object.entries(parsed).filter(([key, v]) =>
      /^(c|cpp|python|java|javascript)\/-?\d{1,2}$/.test(key) &&
      v && typeof v.code === 'string' && v.code.length <= 64000 &&
      typeof v.stdin === 'string' && v.stdin.length <= 8000,
    ))
  } catch { return {} }
}

export function outputMatches(actual: string, expected: string) {
  const normal = (v: string) => v.replace(/\r\n/g, '\n').split('\n').map(line => line.trimEnd()).join('\n').trimEnd()
  return normal(actual) === normal(expected)
}
