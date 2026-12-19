const stop=new Set('a an and are can could do explain for from give how i in is it me my of on please tell that the their this to use was what when where which why will with would you your leo example about simple'.split(' '))
export function relevanceTerms(value:string,limit=10):string[] {
  return [...new Set(value.normalize('NFKC').toLowerCase().match(/[\p{L}\p{M}\p{N}][\p{L}\p{M}\p{N}\-]{2,}/gu)??[])]
    .filter(term=>term.length<=38&&!stop.has(term)).slice(0,limit)
}

export function rankEvidence<T extends {title:string;topic?:string;location:string;snippet:string}>(
  chunks:T[],question:string,keepWeak:boolean,
):T[] {
  const terms=relevanceTerms(question)
  if (!terms.length) return keepWeak?chunks:[]
  return chunks.map((chunk,index)=>{
    const subject=new Set(relevanceTerms(chunk.title+' '+(chunk.topic??'')+' '+chunk.location,50))
    const words=new Set(relevanceTerms(chunk.snippet,180))
    const score=terms.reduce((sum,term)=>sum+(subject.has(term)?3:0)+(words.has(term)?1:0),0)
    return {chunk,index,score}
  }).filter(item=>keepWeak||item.score>0).sort((a,b)=>b.score-a.score||a.index-b.index).map(item=>item.chunk)
}
