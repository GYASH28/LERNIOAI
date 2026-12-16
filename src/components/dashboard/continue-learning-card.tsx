'use client'
import {useEffect,useState} from 'react'
import Link from 'next/link'
import {BookOpen,ArrowRight,Clock,PlayCircle} from 'lucide-react'
type Recent={id:string;title:string;href:string;viewedAt:string}
export function ContinueLearningCard(){
 const [items,setItems]=useState<Recent[]>([]),[state,setState]=useState<'loading'|'ready'|'error'>('loading')
 useEffect(()=>{const controller=new AbortController();fetch('/api/recently-viewed',{signal:controller.signal}).then(async r=>{if(!r.ok)throw Error('Unavailable');return r.json()}).then(d=>{const data=d?.data??d;setItems(Array.isArray(data)?data.filter((x:Recent)=>typeof x?.href==='string'&&x.href.startsWith('/')&&!x.href.startsWith('//')):[]);setState('ready')}).catch(()=>{if(!controller.signal.aborted)setState('error')});return()=>controller.abort()},[])
 const latest=items[0]
 return <div className="spread-resume-card"><div className="spread-resume-icon"><BookOpen size={31} strokeWidth={1.8}/><span aria-hidden="true">✦</span></div><div className="spread-resume-copy"><span className="quest-eyebrow">{latest?'PICK UP WHERE YOU LEFT OFF':'YOUR NEXT STUDY SESSION'}</span><h3>{state==='loading'?'Finding your last lesson…':latest?latest.title:'Make a little progress.'}</h3><p>{state==='error'?'Recent activity is unavailable. You can still open your subjects.':latest?'Last opened '+new Date(latest.viewedAt).toLocaleDateString('en-IN',{day:'numeric',month:'short'}):'Choose a chapter and start learning at your own pace.'}</p></div><Link href={latest?.href??'/learn'} className="spread-resume-action">{latest?'Continue':'Browse subjects'} <ArrowRight size={17}/></Link></div>
}
