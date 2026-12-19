import { z } from 'zod'

export const plannerConfirmSchema=z.object({messageId:z.string().trim().min(1).max(100),confirm:z.literal(true)}).strict()
const command=/^add to (?:my )?planner:\s*([^;\r\n]{1,100});\s*(\d{4}-\d{2}-\d{2});\s*(\d{1,3})(?:\s*min(?:utes?)?)?$/iu
export const isPlannerRequest=(text:string)=>/^add to (?:my )?planner\b/i.test(text.trim())
export function parsePlannerProposal(text:string,now=new Date()) {
  const match=command.exec(text.trim())
  if (!match) return null
  const [,raw,date,length]=match
  const title=raw.trim()
  const durationMins=Number(length)
  const today=new Date(now.getTime()+330*60_000).toISOString().slice(0,10)
  const scheduled=Date.parse(date+'T00:00:00Z')
  if (!title || /[\x00-\x1f\x7f]/.test(title) || !Number.isFinite(scheduled) ||
      new Date(scheduled).toISOString().slice(0,10)!==date || date<today ||
      scheduled>Date.parse(today)+366*86400000 || durationMins<5 || durationMins>180) return null
  return {title,scheduledDate:date,durationMins}
}

export function formatPlannerProposal(proposal:NonNullable<ReturnType<typeof parsePlannerProposal>>) {
  const title=proposal.title.replace(/[\\`*_{}\[\]()<>#|!]/g,'\\$&')
  return `Ready to add **${title}** to your planner for **${proposal.scheduledDate}**, for **${proposal.durationMins} minutes**. Nothing has been added yet.`
}
