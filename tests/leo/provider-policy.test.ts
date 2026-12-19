import { expect,it } from 'vitest'
import { campusModels,prepareCampusPrompt } from '@/lib/leo/inference/provider-policy'
import type { Prompt } from '@/lib/leo/inference/gateway'

const example=[
  {provider:'gemini',id:'deep-eval-model'},
  {provider:'groq',id:'fast-reviewed-model'},
] as const
it('does not allow either provider until its intended use is reviewed',()=>{
  expect(campusModels([...example],{groq:false,geminiAdultAudience:false})).toEqual([])
})
it('enables Gemini for a reviewed adult-audience deployment only',()=>{
  expect(campusModels([...example],{groq:true,geminiAdultAudience:false})).toEqual([example[1]])
  expect(campusModels([...example],{groq:true,geminiAdultAudience:true})).toEqual(example)
})
const input:Prompt={systemPrompt:'Private Student Notes + progress',
  messages:[{role:'user',content:'My name is Test Person'},{role:'user',content:'Give me a worked explanation of recursion in Marathi'}],
  mode:'explain_deep'}
it('rebuilds the public prompt and does not send the private prompt or history',()=>{
  const lane=prepareCampusPrompt('gemini',input)
  expect(lane?.messages).toEqual([{role:'user',content:'Explain the concept in depth and provide one worked example: recursion and base cases. Answer in marathi.'}])
  expect(JSON.stringify(lane)).not.toMatch(/Private|Test Person/)
  expect(prepareCampusPrompt('groq',input)).toBe(input)
})
it.each([
  'my personal notes about recursion','Explain recursion to my brother Rahul', 'Explain recursion. My name is X',
  'What did I study last time?', 'Explain this code: const name = "A"', 'Explain XJH723',
])('does not send open-ended or private free-tier Gemini text (%s)',content=>{
  expect(prepareCampusPrompt('gemini',{...input,messages:[{role:'user',content}]})).toBeNull()
})
it('does not send an image, document payload, grading response or private structured input',()=>{
  expect(prepareCampusPrompt('gemini',{...input,image:{mimeType:'image/png',base64:'YQ=='}})).toBeNull()
  expect(prepareCampusPrompt('gemini',{...input,json:true})).toBeNull()
  expect(prepareCampusPrompt('gemini',{...input,mode:'check_answer'})).toBeNull()
})
