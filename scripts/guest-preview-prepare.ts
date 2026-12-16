// This seed script is permitted ONLY on the isolated Render preview database.
import { db } from '../src/lib/db'
import { guestPreviewEnabled } from '../src/lib/guest-preview'
import { spawnSync } from 'node:child_process'
async function main(){
 if(!guestPreviewEnabled())throw Error('Refusing to initialize non-preview database.')
 for(const args of [['run','db:migrate:deploy'],['run','db:departments'],['run','curriculum:import','--','--write']]){
  const result=spawnSync('npm',args,{stdio:'inherit',env:process.env});if(result.status!==0)throw Error('Guest data initialization failed: '+args[1])
 }
 // Official syllabus structure only, in this disposable demo database.
 await db.academicScheme.updateMany({where:{code:'R23',archivedAt:null},data:{status:'published'}})
 await db.subject.updateMany({where:{scheme:{code:'R23'},reviewStatus:{in:['structure_verified','content_verified','published']}},data:{status:'active',publishedAt:new Date()}})
}
main().catch(e=>{console.error(e instanceof Error?e.message:'Guest preview preparation failed');process.exitCode=1}).finally(()=>db.$disconnect())
