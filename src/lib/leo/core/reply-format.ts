// Format only known old tutor labels. Do not promote arbitrary student text to headings.
const legacyHeadings = /^(?:\*\*)?(Meaning|How it works|Example|Worked example|Exam tip|Quick recap|Common mistake|In short):?(?:\*\*)?:?$/i

const plainFlow = /(?:^\*\*Concept flow\*\*[ \t]*\r?\n(?:[ \t]*\r?\n)*)?^```[ \t]*\r?\n[ \t]*leo-flow[ \t]*\r?\n([\s\S]*?)^```[ \t]*$/gmi
const numberedCheck = /^(?:#{2,4}[ \t]+|\*\*)?Quick check(?:\*\*)?[.:]?[ \t]*\r?\n(?:[ \t]*\r?\n)*([^\r\n]{2,190})[ \t]*\r?\n[ \t]*1[.)][ \t]+([^\r\n]{2,120})\r?\n[ \t]*2[.)][ \t]+([^\r\n]{2,120})\r?\n[ \t]*3[.)][ \t]+([^\r\n]{2,120})\r?\n(?:[ \t]*\r?\n)*[ \t]*(?:Correct answer|Answer):[ \t]*([1-3])[ \t]*[|:–—-][ \t]*([^\r\n]{2,240})$/gmi
const fencedBlock = /(^ {0,3}(`{3,}|~{3,})[^\r\n]*\r?\n[\s\S]*?(?:^ {0,3}\2[\x60~]*[ \t]*$|$(?![\s\S])))/gm
const pendingCheck = /^(?:#{2,4}[ \t]+|\*\*)?Quick check(?:\*\*)?[.:]?[ \t]*$/mi

export function formatTutorMarkdown(text:string,streaming=false) {
  // Accept the alternate shapes seen in real provider output. Validate the
  // whole row set and answer key before turning prose into controls.
  text=text.replace(plainFlow,(source,body:string)=>parseTutorFlow(body)?'```leo-flow\n'+body.trim()+'\n```':source)
  let paused=false
  text=text.split(fencedBlock).flatMap((part,index)=>{
    // split() inserts the full fenced block followed by its marker. Leave code
    // and existing cards intact, including an unfinished streamed fence.
    if (paused||index%3===2) return []
    if (index%3===1) return [part]
    let prose=part.replace(numberedCheck,(source,question:string,a:string,b:string,c:string,i:string,why:string)=>{
      const body=[question,a,b,c,i+' | '+why].map(v=>v.trim()).join('\n')
      return parseTutorCheck(body)?'```leo-check\n'+body+'\n```':source
    })
    if (streaming) {
      const heading=pendingCheck.exec(prose)
      if (heading) {
        paused=true
        prose=prose.slice(0,heading.index)+'\n\n_Preparing a study card…_'
      }
    }
    return [prose]
  }).join('')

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
