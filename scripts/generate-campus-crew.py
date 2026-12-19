"""Rebuild the original Lernio campus mascot SVGs and optional motion preview."""
import pathlib, json, html, re
roster = {
    'leo': ('LEO', 'Learning companion', '#e3d1ff', '#9b73dc', '#542a93',
        'M20 59C20 36 36 25 60 25S100 37 100 60v11c0 23-17 32-40 32S20 94 20 72Z',
        '''
        <g class="antenna" stroke="#382557" stroke-linecap="round"><path d="M60 28V14q0-5 6-7" fill="none" stroke-width="4"/><circle cx="70" cy="8" r="5" fill="url(#metal)" stroke-width="1.8"/><circle cx="69" cy="6.5" r="1.3" fill="#fff5d7" stroke="none"/></g>
        <path d="M28 92 43 91l7 9q0 7-14 7-13 0-12-5Zm64 0-15-1-7 9q0 7 14 7 13 0 12-5Z" fill="url(#screen)" stroke="#382557" stroke-width="1.6"/>
        <path d="M23 48c-7-1-11 2-13 6-2 6-1 16 6 20l8 1m73-27c7-1 11 2 13 6 2 6 1 16-6 20l-8 1" fill="url(#coat)" stroke="#382557" stroke-width="2"/>
        <path d="M14 57v7m92-7v7" fill="none" stroke="#f5dfaf" stroke-width="2.1" stroke-linecap="round"/>
        ''',
        '''
        <path d="M21 70c9 16 23 20 40 20s30-4 38-20v7c-1 17-15 26-39 26-23 0-37-8-39-26Z" fill="#442266" opacity=".35"/>
        <path d="M27 50c3-11 13-17 24-19m29 0 6 4" fill="none" stroke="#fff0ff" opacity=".65" stroke-width="2.2" stroke-linecap="round"/>
        <path d="M30 53c0-11 12-17 30-17 17 0 30 7 30 18v17c0 11-13 17-30 17-18 0-30-7-30-18Z" fill="url(#screen)" stroke="#ead3ff" stroke-width="1.5"/>
        <path d="M37 53q8-10 22-10m16 1 7 4" fill="none" stroke="#d4bbff" opacity=".42" stroke-width="1.8" stroke-linecap="round"/>
        <path d="M48 95q5-3 11 0 6-3 12 0v5q-7-2-12 1-4-3-11-1Z" fill="url(#metal)"/><path d="M59 95v5" stroke="#ab7440" stroke-width="1"/>
        <circle cx="38" cy="94" r="1.3" fill="#ffe0f8"/><circle cx="82" cy="94" r="1.3" fill="#ffe0f8"/>
        ''', 'light', 60, 61),
    'byte': ('Byte', 'Data Structures guide', '#abfcf1', '#39a9b2', '#125771',
        'M60 22q4 0 8 2l29 17q5 3 5 9v31q0 6-5 9l-29 16q-8 5-16 0L23 90q-5-3-5-9V50q0-6 5-9l29-17q4-2 8-2Z',
        '''
        <path d="m22 53-10-5m86 23 10-7M40 97l-8 8m48-8 8 8" stroke="#184559" stroke-width="4" stroke-linecap="round"/>
        <g class="orbit" fill="url(#metal)" stroke="#174d60" stroke-width="1.7"><circle cx="9" cy="46" r="6"/><circle cx="111" cy="63" r="6"/><circle cx="28" cy="109" r="5"/><circle cx="92" cy="109" r="5"/></g>
        <path d="M60 24V10M48 12h24" fill="none" stroke="#174d60" stroke-width="2.5" stroke-linecap="round"/><circle cx="60" cy="9" r="5" fill="#e5fff4" stroke="#174d60" stroke-width="1.7"/>
        ''',
        '''
        <path d="M24 48 60 28l36 20-36 21Z" fill="#cbfff1" opacity=".56"/>
        <path d="M96 51v31L60 102V69Z" fill="#10465e" opacity=".62"/>
        <path d="M24 52v29l36 21V69Z" fill="#5ed9d2" opacity=".36"/>
        <path d="M34 56 60 41l26 15v24L60 95 34 80Z" fill="url(#screen)" stroke="#cffef2" stroke-width="1.45"/>
        <path d="m39 56 21-12 12 7m-34 27 9 5m35-5-9 5" fill="none" stroke="#69ced4" stroke-width="1.5" opacity=".64" stroke-linecap="round"/>
        <path d="m23 67 4 2v6l-4-2m74-6-4 2v6l4-2" fill="none" stroke="#efffdc" stroke-width="1.6" stroke-linejoin="round"/>
        ''', 'light', 60, 66),
    'coda': ('Coda', 'C++ & coding companion', '#ffd29c', '#e38452', '#9f3f34',
        'M34 67q8-20 26-21 18 0 25 20 7 14-1 27-8 11-27 11-17 0-25-12-7-13 2-25Z',
        '''
        <g class="tail"><path d="M70 100c14 10 36 4 43-12 8-19-4-40-7-42-1 12-14 19-20 28-6 7-8 16-16 26Z" fill="url(#coat)" stroke="#613632" stroke-width="2.1"/><path d="M106 47c-2 11-12 17-17 26l7-3 3 5 6-2 4 3 6-2c-1-11-7-25-9-27Z" fill="#fff0ce"/><path d="M83 97q16-2 24-15" fill="none" stroke="#f9ae70" stroke-width="2.7" stroke-linecap="round"/></g>
        <path d="M38 91q-12 6-13 12 0 5 19 4 7 0 10-8m15-5q14 0 18 9 1 6-18 4-6-1-9-8" fill="#723c37" stroke="#613632" stroke-width="1.9"/>
        ''',
        '''
        <path d="M23 46 20 13q15-2 32 16 10-2 19 0 13-15 29-17l-4 35c5 6 5 13 2 20l3 3-7 2 1 3-7 1c-7 8-17 12-29 13-18-3-30-8-36-17l-7-2 4-5-4-3c-1-6 2-12 7-16Z" fill="url(#coat)" stroke="#613632" stroke-width="2.4" stroke-linejoin="round"/>
        <path d="M25 18q10 2 20 15l-15 8Zm70 0q-11 4-18 16l14 7Z" fill="#a54c63"/><path d="M27 21q7 3 11 8m54-7-9 9" fill="none" stroke="#ffd3a5" opacity=".66" stroke-width="2" stroke-linecap="round"/>
        <path d="M20 58c16-12 23 10 38 10 16 0 24-21 40-12-2 13-16 21-23 25l-16 7-20-7C27 75 21 68 20 58Z" fill="#fff0d2"/>
        <path d="M47 67q6 7 13 6 9 0 15-6-1 11-15 16-13-3-13-16Z" fill="#fff8e8"/>
        <path d="M53 66q6-4 13 0c-1 4-4 6-7 6-2 0-5-2-6-6Z" fill="#4c2c32"/><path d="M55 66h4" stroke="#fff4dc" stroke-width="1.1" stroke-linecap="round"/>
        <path d="M36 43q5-4 9-3m30 0q5 0 10 4" fill="none" stroke="#7f453b" stroke-width="1.8" stroke-linecap="round"/>
        <path d="M22 66l11-1m-9 6 10-2m61-3-10-1m8 6-10-2" fill="none" stroke="#ad674c" opacity=".75" stroke-width="1.3" stroke-linecap="round"/>
        <path d="M40 85q18 8 40-2l-4 11q-18 8-32 1Z" fill="#126d69" stroke="#305354" stroke-width="1.4"/><path d="M51 88l5 4-4 3m8-2h8" fill="none" stroke="#ddffe2" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"/>
        ''', 'dark', 59, 52),
    'pico': ('Pico', 'Microprocessors mentor', '#ffc6d7', '#c873a4', '#7c346c',
        'M34 28h52q11 0 11 11v50q0 11-11 11H34q-11 0-11-11V39q0-11 11-11Z',
        '''
        <path d="M31 94h17l-3 13H27Zm41 0h17l4 13H76Z" fill="url(#screen)" stroke="#643357" stroke-width="1.8"/>
        <path d="m23 42-12-5m12 17H8m15 12-12 2m12 12-10 4m84-42 12-5M97 54h15M97 66l12 2M97 80l10 4" fill="none" stroke="#67384f" stroke-width="6.4" stroke-linecap="round"/>
        <path d="m23 42-12-5m12 17H8m15 12-12 2m12 12-10 4m84-42 12-5M97 54h15M97 66l12 2M97 80l10 4" fill="none" stroke="url(#metal)" stroke-width="3.2" stroke-linecap="round"/>
        <g class="antenna"><path d="M59 27V17m-10-5h21l-4 10H54Z" fill="url(#metal)" stroke="#643357" stroke-width="1.8"/><path d="M53 14h13" fill="none" stroke="#fff4d3" stroke-width="1.4"/></g>
        ''',
        '''
        <path d="M25 39q0-9 11-9h47m10 4v49c0 10-4 14-13 14H42" fill="none" stroke="#ffdcf0" opacity=".64" stroke-width="2.25" stroke-linecap="round"/>
        <rect x="33" y="40" width="54" height="42" rx="10" fill="url(#screen)" stroke="#f2cade" stroke-width="1.4"/>
        <path d="M37 57v-5l6-6h12m25 16v10l-5 4H65" fill="none" stroke="#cfa2cf" opacity=".65" stroke-width="1.35" stroke-linecap="round"/>
        <path d="M43 90h35" fill="none" stroke="#581e54" stroke-width="5.3" opacity=".65" stroke-linecap="round"/>
        <circle cx="32" cy="35" r="1.85" fill="#fff1c8"/><circle cx="88" cy="92" r="1.85" fill="#fff1c8"/>
        ''', 'light', 60, 59),
    'nova': ('Nova', 'Data Communication guide', '#bff6d6', '#6fc4a8', '#26716f',
        'M23 67c0-22 16-41 37-41 23 0 38 19 38 41 0 24-15 34-38 34-22 0-37-10-37-34Z',
        '''
        <g class="orbit" fill="none" stroke-linecap="round"><path d="M16 47C8 52 4 61 5 69m14-13q-8 6-8 14m93-23q11 8 12 22m-16-13q8 6 9 14" stroke="#458e82" stroke-width="2.2"/><circle cx="9" cy="78" r="3.6" fill="#d7fcc2" stroke="#2c625f" stroke-width="1.6"/><circle cx="111" cy="78" r="3.6" fill="#d7fcc2" stroke="#2c625f" stroke-width="1.6"/></g>
        <g class="antenna"><path d="M62 29l3-10M50 8q9 14 27 10l-1 7q-16 4-26-11Z" fill="url(#coat)" stroke="#285c59" stroke-width="1.9"/><path d="M56 9q6 7 16 6" fill="none" stroke="#dbffcd" stroke-width="1.6" stroke-linecap="round"/><circle cx="64" cy="8" r="4" fill="url(#metal)" stroke="#285c59" stroke-width="1.65"/></g>
        <path d="M39 91q-13 5-14 12 0 8 15 3l11-9m27-6q13 5 14 12 0 8-15 3l-10-9" fill="url(#coat)" stroke="#285c59" stroke-width="2.1"/>
        ''',
        '''
        <path d="M25 74q14 14 35 14 26 0 36-17l-1 10q-7 19-35 19-25 0-34-16Z" fill="#23565b" opacity=".4"/>
        <path d="M30 56q8-18 22-21 14-4 28 4" fill="none" stroke="#edffe5" stroke-width="2.3" opacity=".72" stroke-linecap="round"/>
        <path d="M31 63c10-12 23-14 33-9s17 6 25 3v11c0 14-10 20-29 20s-29-8-29-20Z" fill="#deffdc" stroke="#529785" stroke-width="1.45"/>
        <path d="M38 64q6-5 12-7m26 4 5 1" fill="none" stroke="#fff9db" stroke-width="1.9" stroke-linecap="round"/>
        <path d="M43 93h7l3-3 4 5 5-7 4 5h11" fill="none" stroke="#ddfdaa" stroke-width="1.55" stroke-linejoin="round" stroke-linecap="round"/>
        ''', 'dark', 60, 68),
}
poses={'idle':('neutral','breathe'),'greeting':('joy','wave'),'thinking':('think','ponder'),'explaining':('talk','talk'),'hinting':('wink','tip'),'correct':('joy','hop'),'try-again':('concern','nod'),'achievement':('joy','win'),'warning':('concern','shake'),'offline':('sleep','none'),'error':('surprise','flinch'),'rest':('sleep','rest'),'exam-hidden':('sleep','none')}
def face(x,y,color,expr,coda):
    a,b=x-10,x+10
    def path(d,w=2.4):return f'<path d="{d}" fill="none" stroke="{color}" stroke-width="{w}" stroke-linecap="round" stroke-linejoin="round"/>'
    if expr=='joy': eyes=path(f'M{a-3} {y+1}q3-5 6 0m14 0q3-5 6 0')
    elif expr=='sleep': eyes=path(f'M{a-3} {y}q3 3 6 0m14 0q3 3 6 0',1.9)
    elif expr=='wink': eyes=path(f'M{a-3} {y}q3-4 6 0')+f'<ellipse cx="{b}" cy="{y}" rx="2.5" ry="3.3" fill="{color}"/>'
    else:
        dy=-2 if expr=='think' else 0
        sclera = "#fff9df" if coda else color
        pos = [a+(2 if expr=="think" else 0), b+(2 if expr=="think" else 0)]
        eyes = ''.join(f'<ellipse cx="{ex}" cy="{y+dy}" rx="{3.4 if coda else 3.15}" ry="4.45" fill="{sclera}"/><ellipse cx="{ex+.32}" cy="{y+dy+.2}" rx="{2.35 if coda else 1.32}" ry="{3.65 if coda else 1.8}" fill="{color if coda else "#282638"}"/><circle cx="{ex-.62}" cy="{y+dy-1.45}" r=".85" fill="#fffbea"/>' for ex in pos)
    my=y+(21 if coda else 11)
    if expr in ('talk','surprise'): mouth=f'<ellipse class="mouth" cx="{x}" cy="{my}" rx="3" ry="2.5" fill="{color}"/>'
    elif expr=='think': mouth=path(f'M{x-1} {my}h4',1.8)
    elif expr=='concern': mouth=path(f'M{x-4} {my+1}q4-3 8 0',1.7)
    elif expr=='sleep': mouth=path(f'M{x-2} {my}q2 2 4 0',1.5)
    else: mouth=path(f'M{x-5} {my-1}q5 5 10 0')
    return f'<g class="eyes">{eyes}</g>{mouth}'
style='\n.crew{transform-origin:60px 90px}.tail{transform-origin:81px 93px}.antenna{transform-origin:60px 33px}.eyes,.mouth,.spark,.pulse,.chip{transform-box:fill-box;transform-origin:center}\n.motion-breathe .crew{animation:breathe 3.8s ease-in-out 2}.motion-breathe .eyes{animation:blink 4.2s ease 2}.motion-rest .crew{animation:breathe 4.5s ease-in-out 2}\n.motion-wave .crew{animation:welcome .98s both}.motion-ponder .crew{animation:focus 1.7s ease-in-out 6}.motion-ponder .chip{animation:signal 1.7s ease-in-out 6}.motion-ponder .chip:nth-child(2){animation-delay:.13s}.motion-ponder .chip:nth-child(3){animation-delay:.26s}\n.motion-talk .mouth{animation:speech 1.04s ease-in-out 9}.motion-talk .crew{animation:explaining 2.7s ease-in-out 3}\n.motion-tip .crew{animation:tip .78s both}.motion-hop .crew{animation:hop .68s both}.motion-win .crew{animation:win 1.12s both}.motion-nod .crew{animation:reassure .82s both}.motion-shake .crew{animation:caution .52s both}.motion-flinch .crew{animation:flinch .72s both}\n.motion-wave .spark,.motion-tip .spark,.motion-hop .spark,.motion-win .spark{animation:flare 1.02s both}.motion-win .spark.secondary{animation-delay:.13s}\n.leo.motion-wave .antenna,.leo.motion-ponder .antenna{animation:aerial 1.25s ease-in-out 5}\n.byte.motion-ponder .orbit,.byte.motion-talk .orbit,.byte.motion-wave .orbit{animation:signal 1.7s ease-in-out 4}\n.coda.motion-wave .tail,.coda.motion-win .tail{animation:wag .56s ease-in-out 2}.coda.motion-breathe .tail,.coda.motion-ponder .tail{animation:wag 2.4s ease-in-out 3}\n.pico.motion-ponder .pulse,.pico.motion-talk .pulse,.pico.motion-hop .pulse,.pico.motion-win .pulse{animation:signal .92s ease-in-out 5}\n.nova.motion-ponder .orbit,.nova.motion-wave .orbit,.nova.motion-talk .orbit,.nova.motion-win .orbit{transform-origin:60px 65px;animation:wave 1.68s ease-out 4}\n@keyframes breathe{50%{transform:translateY(-2px) scale(1.023,.991)}}\n@keyframes blink{0%,73%,80%,100%{transform:scaleY(1)}76%{transform:scaleY(.12)}}\n@keyframes welcome{0%,100%{transform:none}20%{transform:rotate(-7deg) translateY(-4px)}45%{transform:rotate(5deg) translateY(-2px)}72%{transform:rotate(-2deg)}}\n@keyframes focus{30%,68%{transform:rotate(-4deg) translateY(-2px)}}\n@keyframes explaining{24%{transform:rotate(-2deg)}62%{transform:rotate(2.5deg) translateY(-1px)}}\n@keyframes speech{0%,72%,100%{transform:scale(1,.56)}15%,46%{transform:scale(.88,1.29)}28%,61%{transform:scale(1.12,.78)}}\n@keyframes tip{28%{transform:rotate(-6deg) translateY(-3px)}65%{transform:rotate(2deg)}}\n@keyframes hop{13%{transform:scale(1.07,.92)}38%{transform:translateY(-8px) scale(.98,1.04)}68%{transform:scale(1.05,.95)}}\n@keyframes win{12%{transform:scale(1.09,.9)}36%{transform:translateY(-11px) rotate(-5deg) scale(.98,1.04)}58%{transform:scale(1.06,.95)}77%{transform:translateY(-4px) rotate(3deg)}}\n@keyframes reassure{32%{transform:translateY(2px) rotate(3deg)}64%{transform:translateY(-2px) rotate(-2deg)}}\n@keyframes caution{26%{transform:translateX(2px) rotate(3deg)}61%{transform:translateX(-2px) rotate(-3deg)}}\n@keyframes flinch{24%{transform:translateY(-3px) scale(.95,1.04)}58%{transform:scale(1.03,.97)}}\n@keyframes flare{0%{transform:scale(.6);opacity:.38}40%{transform:scale(1.24);opacity:1}100%{transform:scale(1);opacity:1}}\n@keyframes signal{0%,100%{opacity:.72}40%{opacity:1;transform:scale(1.10)}63%{opacity:.35}}\n@keyframes wave{0%,100%{opacity:.8}52%{transform:scale(1.07,1.18);opacity:.36}}\n@keyframes wag{28%{transform:rotate(-10deg)}70%{transform:rotate(8deg)}}\n@keyframes aerial{27%{transform:rotate(-6deg)}74%{transform:rotate(7deg)}}\n@media(prefers-reduced-motion:reduce){*{animation:none!important}}\n'
def motion_style(key, motion):
    if motion == 'none':
        return ''
    rules, frames = style.split('@keyframes', 1)
    keep = []
    names = set()
    for selectors, declaration in re.findall(r'([^{}]+)\{([^{}]+)\}', rules):
        visible = [
            selector.strip() for selector in selectors.split(',')
            if all(match == motion for match in re.findall(r'\.motion-([a-z]+)', selector))
            and all(other == key for other in re.findall(r'\.(leo|byte|coda|pico|nova)\b', selector))
        ]
        if visible:
            keep.append(','.join(visible) + '{' + declaration + '}')
            animation = re.search(r'animation:([a-z]+)', declaration)
            if animation:
                names.add(animation.group(1))
    for frame in ('@keyframes' + frames.split('@media')[0]).split('@keyframes')[1:]:
        if frame.split('{', 1)[0].strip() in names:
            keep.append('@keyframes ' + frame.strip())
    return '<style>' + ''.join(keep) + '@media(prefers-reduced-motion:reduce){*{animation:none!important}}</style>'
def make(key,pose,animated):
    name,role,hi,mid,low,body,behind,detail,tone,x,y=roster[key]
    expr,motion=poses[pose]
    dark='#20343d' if key in ('byte','nova') else '#453142'
    glint='#eafff4' if key in ('byte','nova') else '#fff2d0'
    color=glint if tone=='light' else dark
    accent='#ffd387' if key in ('leo','coda','pico') else '#d5f5b0'
    extras=''
    if pose in ('greeting','correct','achievement','hinting'):
        extras=f'<path class="spark" d="M105 21l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" fill="{accent}" stroke="{dark}" stroke-width="1.2"/>' + (f'<path class="spark secondary" d="M14 27v9m-4-4h8" stroke="{mid}" stroke-width="2.6" stroke-linecap="round"/>' if pose=='achievement' else '')
    elif pose=='thinking':
        extras=f'<g fill="{hi}" stroke="{dark}" stroke-width="1.15"><circle class="chip" cx="106" cy="21" r="4"/><circle class="chip" cx="100" cy="28" r="2.8"/><circle class="chip" cx="95" cy="34" r="1.6"/></g>'
    elif pose in ('error','warning'):
        extras=f'<g fill="none" stroke="#df8054" stroke-width="2.7" stroke-linecap="round"><path d="M107 20v9"/><circle cx="107" cy="34" r=".7"/></g>'
    elif pose in ('rest','offline'):
        extras=f'<path d="M99 25h10l-9 9h10m0-21h7l-6 6h7" fill="none" stroke="{mid}" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"/>'
    if key=='pico':
        detail += '<g fill="#ffe3a7"><circle class="pulse" cx="48" cy="85" r="2.3"/><circle class="pulse" cx="63" cy="85" r="2.3" style="animation-delay:.14s"/><circle class="pulse" cx="75" cy="85" r="2.3" style="animation-delay:.28s"/></g>'
    if key=='leo':
        detail += '<path d="M48 79q12 4 24 0" fill="none" stroke="#a283ed" opacity=".4" stroke-width="1.25" stroke-linecap="round"/>'
    names=html.escape(f'{name} · {role} · {pose}')
    return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" role="img"><title>{names}</title>
<defs><linearGradient id="coat" x1=".15" x2=".82" y1="0" y2="1" gradientUnits="objectBoundingBox"><stop stop-color="{hi}"/><stop offset=".5" stop-color="{mid}"/><stop offset="1" stop-color="{low}"/></linearGradient><linearGradient id="screen" x2=".78" y2="1"><stop stop-color="#35314b"/><stop offset=".52" stop-color="#211d34"/><stop offset="1" stop-color="#352545"/></linearGradient><linearGradient id="metal" x2=".62" y2="1"><stop stop-color="#fff1bc"/><stop offset=".48" stop-color="#e4ad66"/><stop offset="1" stop-color="#b87866"/></linearGradient><radialGradient id="shade"><stop stop-color="#20273b" stop-opacity=".27"/><stop offset="1" stop-color="#20273b" stop-opacity="0"/></radialGradient></defs>
{motion_style(key, motion) if animated else ''}
<ellipse cx="61" cy="107" rx="46" ry="9" fill="url(#shade)"/>
<g class="{key} motion-{motion if animated else 'none'}"><g class="crew">
{behind}<path d="{body}" fill="url(#coat)" stroke="{dark}" stroke-width="1.85" stroke-linejoin="round"/>
{detail}{face(x,y,color,expr,key=='coda')}</g></g>{extras}</svg>'''

def main():
    import argparse
    parser = argparse.ArgumentParser(description="Generate Lernio campus mascot poses.")
    parser.add_argument("--preview", type=pathlib.Path)
    args = parser.parse_args()
    asset = pathlib.Path(__file__).resolve().parents[1] / 'public' / 'mascots' / 'crew-v3'
    for key in roster:
        for pose in poses:
            if pose == 'exam-hidden':
                continue
            for mot in (True, False):
                path = asset / key / (pose + ('.svg' if mot else '-still.svg'))
                path.parent.mkdir(parents=True, exist_ok=True)
                path.write_text(make(key, pose, mot), encoding='utf-8')
    if args.preview:
        preview_dir = args.preview
        preview_dir.mkdir(parents=True, exist_ok=True)
        data={k:{'name':v[0],'role':v[1],'poses':{p:[make(k,p,True),make(k,p,False)] for p in poses if p!='exam-hidden'}} for k,v in roster.items()}
        page='''<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Lernio · Campus companions</title>
        <style>*{box-sizing:border-box}html{color:#092e40;background:#fffaf0;font:16px/1.5 system-ui,sans-serif}body{margin:0}header{padding:46px 28px 25px;border-bottom:1px solid #cec5ab}main,header>div{max-width:1180px;margin:auto}main{padding:24px 28px 60px}.tag{font-size:11px;font-weight:750;letter-spacing:.15em;text-transform:uppercase;color:#48626a}h1,h2,p{margin:0}h1{font:normal clamp(39px,7vw,78px)/1 Georgia,serif;letter-spacing:-.06em;margin:7px 0 12px}header p{max-width:55ch}.controls{display:flex;flex-wrap:wrap;align-items:center;gap:12px;margin-bottom:22px}select,button{font:inherit;color:inherit;background:#fffdf8;border:1px solid #a6a696;border-radius:5px;padding:.45rem .65rem;min-height:44px}button{cursor:pointer}button:focus-visible,select:focus-visible,input:focus-visible{outline:2px solid #8e411c;outline-offset:3px}button[aria-pressed=true]{background:#006961;color:#fff}.crew-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));border-top:1px solid #cec5ab;gap:1px;background:#cec5ab}.card{padding:17px 15px 21px;min-width:0;background:#fffaf0}.card:nth-child(2n){background:#f9f2e1}.pet{height:164px;display:grid;place-items:center;margin-bottom:9px}.pet img{width:154px;height:154px;object-fit:contain}.card h2{font:normal 31px Georgia,serif;letter-spacing:-.05em}.card p{font-size:13px;color:#45606b;min-height:38px}.card button{margin-top:9px;width:100%;text-align:start;font-size:13px}.foot{margin:20px 0;font-size:13px;color:#45606b}@media(max-width:470px){header{padding:28px 16px 18px}main{padding:20px 16px}.crew-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.card{padding:11px}.pet{height:117px}.pet img{width:115px;height:115px}}.dark{color:#f6efe6;background:#112b39}.dark :is(header,.crew-grid){border-color:#496474}.dark .card,.dark button,.dark select{background:#163847;color:#f6efe6;border-color:#68808a}.dark .card:nth-child(2n){background:#12313d}.dark :is(.tag,.card p,.foot){color:#c5dddc}</style>
        <header><div><div class="tag">Lernio / Campus field guide</div><h1>Meet the campus crew.</h1><p>Five study companions with their own motion. Watch Coda’s tail, Byte’s nodes or Nova’s radio waves, then pick another reaction.</p></div></header>
        <main><div class="controls"><label>Preview pose <select id="pose"></select></label><label><input id="motion" type="checkbox" checked> Animate</label><button id="dark" aria-pressed="false">Dark background</button></div><div class="crew-grid" id="crew"></div><p class="foot">Original vector artwork. Motion respects the operating system’s reduced-motion setting. The real app keeps mascots out of exams when hidden.</p></main>
        <script>
        const roster=__DATA__;const pose=document.querySelector('#pose'),crew=document.querySelector('#crew');
        for(const p of Object.keys(roster.leo.poses)){const o=document.createElement('option');o.value=p;o.textContent=p.replaceAll('-',' ');pose.append(o)}
        function draw(){const old=crew.querySelectorAll('.pet img');if(!old.length)for(const [k,v] of Object.entries(roster)){const card=document.createElement('article');card.className='card';card.innerHTML='<div class="pet"><img alt=""></div><h2></h2><p></p><button type="button">Replay pose ↻</button>';card.querySelector('h2').textContent=v.name;card.querySelector('p').textContent=v.role;card.querySelector('button').addEventListener('click',()=>put(card.querySelector('img'),v,true));crew.append(card)}
        const imgs=Array.from(crew.querySelectorAll('img'));Object.values(roster).forEach((v,i)=>put(imgs[i],v,false));}
        let counter=0;function put(img,v,replay){const p=pose.value;const animate=document.querySelector('#motion').checked&&!matchMedia('(prefers-reduced-motion:reduce)').matches;img.alt=v.name+' · '+p.replaceAll('-',' ');img.src='data:image/svg+xml;charset=UTF-8,'+encodeURIComponent(v.poses[p][animate?0:1]+(replay?'<!-- replay '+(++counter)+' -->':''))}
        document.querySelector('#dark').onclick=e=>{const p=document.documentElement.classList.toggle('dark');e.currentTarget.setAttribute('aria-pressed',p)};
        pose.onchange=draw;document.querySelector('#motion').onchange=draw;matchMedia('(prefers-reduced-motion:reduce)').addEventListener('change',draw);draw();
        </script>'''
        (preview_dir/'Lernio-Campus-Crew-Motion.html').write_text(page.replace('__DATA__',json.dumps(data,separators=(',',':')).replace('<','\\u003c')))

if __name__ == "__main__":
    main()
