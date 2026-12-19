'use client'

import { useEffect, useRef } from 'react'
import { SkipForward } from 'lucide-react'
import './observatory-film.css'

const ticks = Array.from({ length: 120 }, (_, n) => n)
const stars = Array.from({ length: 104 }, (_, n) => ({
  x: (n * 523 + 83) % 1200, y: (n * n * 17 + n * 79) % 700,
  radius: n % 17 ? .85 + n % 4 * .28 : 2.6,
}))

export function ObservatoryFilm({ compact, onFinish }: { compact: boolean; onFinish: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    dialog.showModal()
    const timeout = window.setTimeout(() => dialog.close(), compact ? 1700 : 4550)
    return () => {
      window.clearTimeout(timeout)
      dialog.close()
    }
  }, [compact])

  return (
    <dialog ref={ref} className="star-film" aria-label="Lernio opening" data-compact={compact}
      onClose={event => { if (!event.currentTarget.open) onFinish() }}>
      <div className="film-sky" aria-hidden="true">
        <svg viewBox="0 0 1200 700" preserveAspectRatio="xMidYMid slice" className="film-field">
          <g fill="#fff4d6">{stars.map(({x,y,radius},n) =>
            <circle key={n} cx={x} cy={y} r={radius} opacity={.35+n%6*.12}/>)}</g>
          <g fill="none" stroke="#92cbff" strokeWidth=".9" opacity=".65" className="film-connect">
            <path pathLength="1" d="M39 295 113 218 145 258 244 115 309 136 380 50M852 141 956 194 1021 118 1117 155 1084 300 956 194M61 564 140 489 239 564 202 640M919 614 995 503 1077 547 1154 458"/>
          </g>
          <g fill="#fff0bf">
            {[[39,295],[113,218],[145,258],[244,115],[309,136],[380,50],[852,141],[956,194],[1021,118],[1117,155],[1084,300],[61,564],[140,489],[239,564],[202,640],[919,614],[995,503],[1077,547],[1154,458]].map(([x,y])=>
              <path key={x} transform={`translate(${x} ${y})`} d="M0-7 1.7-1.7 7 0 1.7 1.7 0 7-1.7 1.7-7 0-1.7-1.7Z"/>)}
          </g>
        </svg>
        <svg className="film-instrument" viewBox="0 0 600 600">
          <defs>
            <linearGradient id="film-metal">
              <stop stopColor="#7b3522"/><stop offset=".2" stopColor="#e39145"/><stop offset=".4" stopColor="#ffe997"/><stop offset=".58" stopColor="#e9a150"/><stop offset=".82" stopColor="#9c432c"/><stop offset="1" stopColor="#ffca6b"/>
            </linearGradient>
            <linearGradient id="film-barrel" x2="0" y2="1">
              <stop stopColor="#ffda89"/><stop offset=".14" stopColor="#fff4bf"/><stop offset=".36" stopColor="#ef9c42"/><stop offset=".82" stopColor="#853127"/><stop offset="1" stopColor="#ffcb76"/>
            </linearGradient>
            <radialGradient id="film-dome" cx=".32" cy=".21" r=".8">
              <stop stopColor="#ffda81"/><stop offset=".29" stopColor="#df8748"/><stop offset=".7" stopColor="#85312c"/><stop offset="1" stopColor="#251731"/>
            </radialGradient>
            <radialGradient id="film-lens"><stop stopColor="white"/><stop offset=".27" stopColor="#ffde85"/><stop offset="1" stopColor="#ffb849" stopOpacity="0"/></radialGradient>
            <path id="film-star" d="M0-20Q1-1 15 0Q1 1 0 20Q-1 1-15 0Q-1-1 0-20" fill="#fff1ad"/>
          </defs>
          <g className="film-rings" fill="none" stroke="#ffc976">
            <circle cx="300" cy="300" r="259" opacity=".36"/>
            <circle cx="300" cy="300" r="241" strokeDasharray="2 5"/>
            <circle cx="300" cy="300" r="215" opacity=".5"/>
            {ticks.map(n => <path key={n} transform={`rotate(${n*3} 300 300)`} d={n%5?'M300 45v6':'M300 41v18'} strokeWidth={n%5?1:2}/>)}
            {[0,90,180,270].map(n=><path key={n} transform={`rotate(${n} 300 300)`} d="M300 16 308 41 300 70 292 41Z" fill="#ffc76a"/>)}
          </g>
          <g className="film-orbit">
            <ellipse cx="300" cy="300" rx="301" ry="124" transform="rotate(-32 300 300)" stroke="#ffe196" fill="none" opacity=".6"/>
            <circle cx="555" cy="140" r="10" fill="#ffe198"/>
            <circle cx="555" cy="140" r="16" fill="none" stroke="#f2b661"/>
          </g>
          <g className="film-building" stroke="#301e36" strokeWidth="3" strokeLinejoin="round">
            <path fill="#162b57" d="M165 346H435V421Q300 455 165 421Z"/>
            {Array.from({length:11},(_,i)=><g key={i} transform={`translate(${177+i*23} ${365+12*Math.sin(i*Math.PI/10)})`}>
              <path fill="#ffdc7b" className="film-window" style={{animationDelay: `${.9+i*.06}s`}} d="M0 40V8A8 8 0 0 1 16 8V40Z"/>
              <path d="M8 1V40M0 17H16" strokeWidth="2"/>
            </g>)}
            <path d="M153 416Q300 448 447 416V433Q300 469 153 433Z" fill="url(#film-metal)"/>
            <path d="M162 344A138 138 0 0 1 438 344Q300 373 162 344" fill="url(#film-dome)"/>
            {[-126,-88,-46,0,46,88,126].map(n=><path key={n} d={`M300 206 Q${300+n} 230 ${300+n} ${358-Math.abs(n)*.09}`} stroke="#ffc36a" strokeWidth="3" fill="none"/>)}
            <path d="M152 335Q300 365 448 335V354Q300 386 152 354Z" fill="url(#film-metal)"/>
            <path d="M275 213Q300 203 325 213L336 351H264Z" fill="#121a36" stroke="#f6ae53"/>
            <g className="film-scope">
              <path d="M228 273H424V310H228Z" fill="url(#film-barrel)"/>
              <path d="M338 264H477V319H338Z" fill="url(#film-barrel)"/>
              <path d="M217 267H235V317H217ZM330 260H350V323H330ZM455 252H482V331H455Z" fill="url(#film-metal)"/>
              <path d="M365 270H444" stroke="#fff1ae" strokeWidth="5"/>
              <ellipse cx="482" cy="291" rx="10" ry="39" fill="#346696" stroke="#ffd787"/>
              <g className="film-beam" stroke="none">
                <path fill="#fff0a7" opacity=".22" d="M482 262 1100 60V520L482 321Z"/>
                <circle cx="483" cy="291" r="78" fill="url(#film-lens)"/>
                <use href="#film-star" transform="translate(483 291) scale(2.8)"/>
              </g>
            </g>
            <circle cx="300" cy="291" r="31" fill="url(#film-metal)"/>
            <circle cx="300" cy="291" r="23" fill="#142447"/>
            <use href="#film-star" transform="translate(300 291)" stroke="none"/>
          </g>
          <g className="film-comet">
            <path d="M-130 27Q-50 3 0 0Q-48 10-130 27" fill="#ffd371"/>
            <use href="#film-star"/>
          </g>
          <circle className="film-flash" cx="444" cy="178" r="110" fill="url(#film-lens)"/>
        </svg>
        <div className="film-type">{Array.from('Lernio').map((letter,i)=><span key={i} style={{animationDelay:`${1.1+i*.08}s`}}>{letter}</span>)}</div>
      </div>
      <button type="button" onClick={() => ref.current?.close()}>Skip intro <SkipForward size={15}/></button>
    </dialog>
  )
}
