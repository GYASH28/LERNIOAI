import { z } from 'zod'

export const tutorPreferenceSchema = z.object({
  language: z.enum(['default','english','hinglish','marathi']),
  depth: z.enum(['default','short','worked']),
  example: z.enum(['default','engineering','everyday']),
  useProgress: z.boolean(),
}).strict()

export type TutorPreference = z.infer<typeof tutorPreferenceSchema>
export const emptyTutorPreference: TutorPreference = {
  language: 'default', depth: 'default', example: 'default', useProgress: false,
}
