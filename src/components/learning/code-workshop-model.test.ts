import { describe, expect, it } from 'vitest'
import { codeTokens, outputMatches, readDrafts } from './code-workshop-model'
describe('code workshop display', () => {
  it('preserves the exact source, and treats comment-like string text as a string', () => {
    const source = 'const url = "https://example.test"; // 12\nreturn 7\n'
    const tokens = codeTokens(source, 'javascript')
    expect(tokens.map(t => t.value).join('')).toBe(source)
    expect(tokens).toContainEqual({value:'"https://example.test"',kind:'string'})
    expect(tokens).toContainEqual({value:'// 12',kind:'comment'})
    expect(tokens).toContainEqual({value:'7',kind:'number'})
  })
  it('keeps Python floor division out of comment tokens', () => {
    const tokens = codeTokens('value = 5 // 2 # Whole part', 'python')
    expect(tokens.filter(t => t.kind === 'comment').map(t => t.value)).toEqual(['# Whole part'])
  })
  it('ignores invalid storage and only permits known drafts', () => {
    expect(readDrafts('not JSON')).toEqual({})
    expect(readDrafts('{"python/-1":{"code":"print(1)","stdin":""},"__proto__":{"code":"bad","stdin":""}}')).toEqual({'python/-1':{code:'print(1)',stdin:''}})
  })
  it('allows normal platform line-ending differences but not altered output', () => {
    expect(outputMatches('1\r\n2\n', '1\n2')).toBe(true)
    expect(outputMatches('right\nwrong', 'right')).toBe(false)
  })
})
