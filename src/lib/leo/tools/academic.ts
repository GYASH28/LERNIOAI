import 'server-only'
import { z } from 'zod'
import { db } from '@/lib/db'
import { hasResolvedLearningScope, scopedTopicWhere, type StudentLearningScope } from '@/features/learning/server/get-student-learning-scope'

const requestSchema=z.discriminatedUnion('name',[
  z.object({name:z.literal('practicals'),query:z.string().max(120)}).strict(),
  z.object({name:z.literal('syllabus'),query:z.string().max(120)}).strict(),
  z.object({name:z.literal('progress')}).strict(),
])
type Request=z.infer<typeof requestSchema>
const resultSchema=z.object({reply:z.string().min(1).max(6000)}).strict()
type Context={userId:string;scope:StudentLearningScope|null;subjectId?:string|null;topicId?:string|null}
const escaped=(text:string)=>text.replace(/[\x00-\x1f\x7f]/g,' ').slice(0,140).replace(/[\\`*_{}\[\]()<>#|!]/g,'\\$&')
const splitWords=(text:string)=>text.toLowerCase().match(/[\p{L}\p{N}]+/gu)?.filter(x=>x.length>1)??[]
const match=(haystack:string,query:string)=>splitWords(query).every(word=>splitWords(haystack).some(token=>token.startsWith(word)))
function subjectHref(scope:NonNullable<Context['scope']>,code:string) {
  return `/learn/${encodeURIComponent(scope.programme!.code)}/semester/${scope.semester!.number}/subject/${encodeURIComponent(code)}`
}

export function academicToolRequest(message:string):Request|null {
  const text=message.trim().replace(/[?.!]+$/,'')
  const p=/^(?:(?:show|list|find) (?:me )?(?:the )?|what (?:are|is) (?:the )?)?(official |verified )?practicals?(?:\s+(?:for|on|about|named|no\.?|number))?(?:\s+(.{1,100}))?$/i.exec(text)
  const alt=/^is (.{1,100}) (?:an official|a verified) practical$/i.exec(text)
  const exact=/\b(?:official|verified) practicals?\b/i.test(text)
  if (p||alt||exact) {
    const query=p?.[2]??alt?.[1]
    // Unknown formulations must not broaden into a query for all official experiments.
    if (!p&&!alt) return {name:'practicals',query:text.length<=120?text:'unmatched long request'}
    return {name:'practicals',query:query||''}
  }
  const s=/^(?:show(?: me)?|list|find|what is) (?:the |my )?(?:official )?syllabus(?: (?:for|of) (.{1,100}))?$/i.exec(text)
  if(s) return {name:'syllabus',query:s[1]||''}
  if(/^(?:show(?: me)?|how is) my (?:topic |study |learning )?progress$/i.test(text)) return {name:'progress'}
  return null
}

export async function runAcademicRead(request:Request, context:Context):Promise<string> {
  const input=requestSchema.parse(request)
  const scope=context.scope
  if (scope?.userId!==context.userId||!hasResolvedLearningScope(scope)) {
    return 'I can’t verify this against your Lernio curriculum yet. Check your programme and semester in your profile.'
  }
  let result:string
  if (input.name==='practicals') {
    const subjects=context.subjectId?scope.subjects.filter(s=>s.id===context.subjectId):scope.subjects
    const rows=subjects.length? await db.practicalExperiment.findMany({
      where:{subjectId:{in:subjects.map(s=>s.id)},status:'verified',AND:[{sourceEvidence:{not:null}},{sourceEvidence:{not:''}}]},
      orderBy:[{subjectId:'asc'},{order:'asc'},{id:'asc'}],take:200,
      select:{title:true,order:true,sourceEvidence:true,subject:{select:{name:true,code:true}}},
    }):[]
    const matched=rows.filter(row=>!!row.sourceEvidence?.trim() && (!input.query ||
      match(row.title+' '+row.subject.name+' '+row.subject.code,input.query) ||
      (/^\d{1,3}$/.test(input.query)&&context.subjectId&&row.order===Number(input.query))))
    const selected=matched.slice(0,5)
    result=selected.length ? 'These reviewed practical records have a source recorded in Lernio:\n\n'+selected.map(row=>
      `- ${escaped(row.title)} · [${escaped(row.subject.name)}](${subjectHref(scope,row.subject.code)})`).join('\n')
      :'I couldn’t verify a matching practical in Lernio’s reviewed records. That doesn’t prove it isn’t in the college syllabus. Try a subject code or check the original college document.'
    if (matched.length>5) result+='\n\nShowing the first five matches. Use a subject code to narrow it down.'
  } else if (input.name==='syllabus') {
    const subjects=scope.subjects.filter(s=>input.query?match(s.code+' '+s.name,input.query):(!context.subjectId||s.id===context.subjectId)).slice(0,6)
    result=subjects.length?`Here’s what Lernio lists for semester ${scope.semester.number}. Use the original college document for official requirements.\n\n`+
      subjects.map(s=>`- [${escaped(s.code)} · ${escaped(s.name)}](${subjectHref(scope,s.code)})`+
        (s.units.length?': '+s.units.slice(0,6).map(u=>escaped(u.title)).join('; '):'')).join('\n') :
      'No subject in your selected Lernio semester matches that name or code.'
  } else {
    const rows=await db.userTopicMastery.findMany({
      where:{userId:context.userId,topic:{AND:[scopedTopicWhere(scope),...(context.topicId?[{id:context.topicId}]:[])]},evidenceCount:{gte:2}},
      orderBy:[{lastPractised:{sort:'desc',nulls:'last'}},{topicId:'asc'}],take:5,
      select:{state:true,evidenceCount:true,topic:{select:{title:true}}},
    })
    const states:Record<string,string>={new:'new',learning:'learning',weak:'needs practice',revising:'revising',proficient:'proficient',mastered:'mastered'}
    result=rows.length?'Here’s your latest recorded practice. These are Lernio estimates, not official grades.\n\n'+
      rows.map(row=>`- ${escaped(row.topic.title)}: ${states[row.state]??'no estimate'} · ${row.evidenceCount} evidence records`).join('\n') :
      'I don’t see enough recorded practice for a topic estimate yet. This isn’t a grade or a judgment about what you know.'
  }
  return resultSchema.parse({reply:result}).reply
}
