import {describe,expect,it} from 'vitest'
import {freshCpu,parse8051,step8051,accountAction} from './studio-lab-models'
describe('bounded 8051 teaching model',()=>{
 it('wraps 8 bit arithmetic and sets carry',()=>{const cpu=parse8051('MOV A,#250\nADD A,#10\nMOV R0,A').reduce(step8051,freshCpu());expect(cpu.registers.A).toBe(4);expect(cpu.registers.R0).toBe(4);expect(cpu.carry).toBe(true);expect(cpu.pc).toBe(3)})
 it('sets signed overflow and auxiliary carry',()=>{const cpu=parse8051('MOV A,#127\nADD A,#1').reduce(step8051,freshCpu());expect(cpu.registers.A).toBe(128);expect(cpu.overflow).toBe(true);expect(cpu.auxiliaryCarry).toBe(true);expect(cpu.carry).toBe(false)})
 it('models subtraction with borrow',()=>{const cpu=parse8051('MOV A,#0\nSUBB A,#1').reduce(step8051,freshCpu());expect(cpu.registers.A).toBe(255);expect(cpu.carry).toBe(true)})
 it('rejects invalid instructions',()=>{expect(()=>parse8051('MOV R0,R1')).toThrow();expect(()=>parse8051('MOV A,#256')).toThrow();expect(()=>parse8051('JMP 10')).toThrow()})
})
describe('object instance model',()=>{it('preserves original object and rejects overdrafts',()=>{const a={id:1,kind:'Savings' as const,balance:100};expect(accountAction(a,'deposit',50).balance).toBe(150);expect(a.balance).toBe(100);expect(()=>accountAction(a,'withdraw',101)).toThrow();expect(()=>accountAction(a,'deposit',-1)).toThrow()})})
