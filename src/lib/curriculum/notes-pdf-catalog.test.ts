import { describe,expect,it } from 'vitest'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { getNotesPdf } from './notes-pdf-catalog'
describe('verified PDF catalog',()=>{it('uses existing exact filenames including aliases',()=>{for(const code of ['R23CI2603','R23CI2604','R23CI2602','R23CI6604']){const href=getNotesPdf(code);expect(href).toBeTruthy();expect(existsSync(join(process.cwd(),'public',href!))).toBe(true)}});it('does not invent missing files',()=>expect(getNotesPdf('UNKNOWN')).toBeNull())})
