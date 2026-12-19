import clips from '../../../content/resources/study-video-lessons.json'
import examples from './examples.json'

export type WorkedExample = (typeof examples)[keyof typeof examples]

export function workedExampleFor(code: string, slug: string) {
  if (!Object.hasOwn(clips, code) || !Object.hasOwn(examples, slug)) return null
  const units = clips[code as keyof typeof clips]
  if (!Object.values(units).some(topics => topics.includes(slug))) return null
  return examples[slug as keyof typeof examples]
}
