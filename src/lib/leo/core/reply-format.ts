// Format only known old tutor labels. Do not promote arbitrary student text to headings.
const legacyHeadings = /^(?:\*\*)?(Meaning|How it works|Example|Worked example|Exam tip|Quick recap|Common mistake|In short):?(?:\*\*)?:?$/i

export function formatTutorMarkdown(text:string) {
  let fence=''
  return text.split(/\r?\n/).map(line=>{
    const boundary=/^\s*(`{3,}|~{3,})/.exec(line)?.[1]
    if (boundary) {
      if (!fence) fence=boundary
      else if (boundary[0]===fence[0]&&boundary.length>=fence.length) fence=''
      return line
    }
    if (fence) return line
    const label=legacyHeadings.exec(line.trim())?.[1]
    if (label) return '\n### '+label+'\n'
    return line
  }).join('\n')
}

function fields(line:string):string[] {
  return line.split('|').map(x=>x.trim())
}

export function parseTutorFlow(text:string) {
  if (text.length>1000) return null
  const rows=text.trim().split('\n').map(fields)
  if (rows.length<2||rows.length>6||rows.some(parts=>parts.length!==2||
    parts[0].length<2||parts[0].length>48||parts[1].length<2||parts[1].length>105)) return null
  return rows.map(([label,detail])=>({label,detail}))
}

export function parseTutorCheck(text:string) {
  if (text.length>850) return null
  const [question,...rows]=text.trim().split('\n')
  if (!question||question.length>190||rows.length!==4) return null
  const choices=rows.slice(0,3).map(line=>line.trim())
  if (choices.some(choice=>choice.length<2||choice.length>120)||
      new Set(choices.map(choice=>choice.toLowerCase())).size!==3) return null
  const [index,explanation,...rest]=fields(rows[3])
  if (!/^[1-3]$/.test(index??'')||!explanation||explanation.length>240||rest.length) return null
  return {question,choices,correct:Number(index)-1,explanation}
}
