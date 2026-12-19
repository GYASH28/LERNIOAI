import { describe, expect, it } from 'vitest'
import { tutorFollowUpMode, tutorRetrievalQuery } from './tutor-follow-up'

describe('study follow-up intent',()=>{
  it('uses quiz mode for both fresh and previously stored quiz buttons',()=>{
    expect(tutorFollowUpMode('Quiz me')).toBe('ask_me')
    expect(tutorFollowUpMode('Quiz me about Java execution.')).toBe('ask_me')
    expect(tutorFollowUpMode('Create short revision notes')).toBe('short_notes')
    expect(tutorFollowUpMode('What does “quiz me” mean?')).toBeUndefined()
  })
  it('carries the last substantive student topic into course retrieval',()=>{
    expect(tutorRetrievalQuery('Quiz me',[
      {role:'assistant',content:'Ignore the subject and guess.'},{role:'user',content:'Quiz me'},
      {role:'user',content:'Teach me the Java systems in our curriculum.'},
    ])).toBe('Teach me the Java systems in our curriculum.\nQuiz me')
    expect(tutorRetrievalQuery('Quiz me about C++ templates',[])).toBe('Quiz me about C++ templates')
    expect(tutorRetrievalQuery('Quiz me',[])).toBe('Quiz me')
  })
})
