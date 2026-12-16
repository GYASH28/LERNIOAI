// Small deterministic teaching models. These are deliberately not full C++/8051 interpreters.
export type Register = 'A' | 'R0' | 'R1' | 'R2' | 'R3' | 'R4' | 'R5' | 'R6' | 'R7'
export type CpuState = { registers: Record<Register,number>; carry: boolean; overflow:boolean; auxiliaryCarry:boolean; pc:number }
export type Instruction = {op:'MOV'|'ADD'|'ADDC'|'SUBB'|'ANL'|'ORL'|'XRL'|'INC'|'DEC'|'CLR';dest:Register;source?:Register|number}
export function freshCpu():CpuState { return {registers:{A:0,R0:0,R1:0,R2:0,R3:0,R4:0,R5:0,R6:0,R7:0},carry:false,overflow:false,auxiliaryCarry:false,pc:0} }
const register = /^(A|R[0-7])$/
function operand(value:string):Register|number {
 if(register.test(value))return value as Register
 if(!/^#(?:[0-9]+|[0-9A-F]+H)$/.test(value))throw Error('Use A, R0–R7, #decimal or #hexH.')
 const raw=value.slice(1);const n=raw.endsWith('H')?parseInt(raw.slice(0,-1),16):Number(raw)
 if(!Number.isInteger(n)||n<0||n>255)throw Error('Immediate values must be 0–255.')
 return n
}
export function parse8051(text:string):Instruction[]{
 const result:Instruction[]=[]
 for(const [i,raw] of text.split(/\r?\n/).entries()){
  const line=raw.split(';')[0].trim().toUpperCase()
  if(!line)continue
  try{
   const m=/^(MOV|ADD|ADDC|SUBB|ANL|ORL|XRL|INC|DEC|CLR)\s+(A|R[0-7])(?:\s*,\s*(\S+))?$/.exec(line)
   if(!m)throw Error('Unsupported instruction. See the subset reference.')
   const op=m[1] as Instruction['op'],dest=m[2] as Register
   const unary=['INC','DEC','CLR'].includes(op)
   if(unary===Boolean(m[3]))throw Error('Incorrect operand count.')
   if((!unary&&op!=='MOV'||op==='CLR')&&dest!=='A')throw Error('This instruction requires accumulator A.')
   const source=m[3]?operand(m[3]):undefined
   if(op==='MOV'&&dest!=='A'&&typeof source==='string'&&source!=='A')throw Error('MOV Rn,Rm is not an 8051 register instruction.')
   result.push({op,dest,source})
  }catch(e){throw Error('Line '+(i+1)+': '+(e instanceof Error?e.message:'Invalid instruction.'))}
 }
 if(result.length>100)throw Error('Use at most 100 instructions.')
 return result
}
export function step8051(state:CpuState,instruction:Instruction):CpuState {
 const {op,dest,source}=instruction;const registers={...state.registers};const a=registers[dest];const b=typeof source==='number'?source:source?registers[source]:0
 let n=a,carry=state.carry,overflow=state.overflow,auxiliaryCarry=state.auxiliaryCarry
 if(op==='MOV')n=b
 else if(op==='CLR')n=0
 else if(op==='INC')n=a+1
 else if(op==='DEC')n=a-1
 else if(op==='ANL')n=a&b
 else if(op==='ORL')n=a|b
 else if(op==='XRL')n=a^b
 else {
  const c=op==='ADD'?0:Number(state.carry)
  if(op==='SUBB'){n=a-b-c;carry=n<0;auxiliaryCarry=(a&15)<((b&15)+c);overflow=Boolean(((a^b)&(a^n)&128))}
  else {n=a+b+c;carry=n>255;auxiliaryCarry=((a&15)+(b&15)+c)>15;overflow=Boolean((~(a^b)&(a^n)&128))}
 }
 registers[dest]=n&255
 return {registers,carry,overflow,auxiliaryCarry,pc:state.pc+1}
}
export type Account={id:number;kind:'Savings'|'Current';balance:number}
export function accountAction(account:Account,operation:'deposit'|'withdraw',amount:number):Account{
 if(!Number.isSafeInteger(amount)||amount<=0)throw Error('Enter a positive whole-number amount.')
 const balance=account.balance+(operation==='deposit'?amount:-amount)
 if(!Number.isSafeInteger(balance))throw Error('Amount is too large.')
 if(balance<0)throw Error('Insufficient balance.')
 return {...account,balance}
}
