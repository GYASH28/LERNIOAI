import examples from './examples.json'

export type WorkedExample = (typeof examples)[keyof typeof examples]

export function workedExampleFor(code: string, slug: string) {
  if (!Object.hasOwn(examples, slug)) return null
  const source = code === 'R23CI2602' ? 'R23CP2402' : code
  const example = examples[slug as keyof typeof examples]
  return example.subject === source ? example : null
}
