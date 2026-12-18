import {readFileSync} from 'node:fs';
import {reportableRefs} from '../src/qualifications/db/reportable.mjs';
import {revisions as dbRevisions} from '../src/qualifications/db/revisions.mjs';
import {revisions as toeicRevisions} from '../src/qualifications/toeic/revisions.mjs';
import {validateVocabulary} from '../src/qualifications/toeic/vocabulary.mjs';
import {validateGrammar} from '../src/qualifications/toeic/grammar.mjs';
import {validatePart5} from '../src/qualifications/toeic/part5.mjs';
import {questionRef,questionKey} from '../src/core/question-ref.mjs';

const q=s=>"'"+String(s).replaceAll("'","''")+"'";
const args=process.argv.slice(2);
if(args.length>1||(args.length===1&&args[0]!=='--toeic-candidate'))throw Error('Usage: generate-allowlist.mjs [--toeic-candidate]');
const toeic=args[0]==='--toeic-candidate';
const qualificationId=toeic?'toeic-lr':'db-specialist';
const rows=[];
if(!toeic){
 for(const ref of reportableRefs)rows.push({ref,version:dbRevisions.version(ref)});
}else{
 // Candidate data only; explicit R2-10 release approval is required before applying this SQL to production.
 for(const [materialId,validate,total,prefix] of [
  ['vocabulary',validateVocabulary,500,'v'],['grammar',validateGrammar,100,'g'],['part5',validatePart5,150,'p5']
 ]){
  const data=JSON.parse(readFileSync(new URL('../data/qualifications/toeic/'+materialId+'.json',import.meta.url),'utf8'));
  const problems=validate(data);
  if(problems.length||data.questions.length!==total)throw Error('Invalid TOEIC material: '+materialId+' '+problems.join('; '));
  const expected=new Set(Array.from({length:total},(_,i)=>prefix+'-'+String(i+1).padStart(4,'0')));
  for(const question of data.questions){
   const ref=questionRef(qualificationId,materialId,question.questionId),version=toeicRevisions.version(ref);
   if(!expected.delete(question.questionId)||question.version!==version)throw Error('Unexpected ID or revision: '+questionKey(ref));
   rows.push({ref,version});
  }
  if(expected.size)throw Error('Missing IDs: '+materialId);
 }
}
if(rows.some(({ref})=>ref.qualificationId!==qualificationId)||new Set(rows.map(({ref})=>questionKey(ref))).size!==rows.length)throw Error('Invalid scope or duplicate question');
console.log('-- '+qualificationId+' only; verify target and review before applying.');
if(toeic)console.log('-- TOEIC release candidate: DO NOT apply to production before R2-10 approval.');
console.log('UPDATE reportable_questions SET accepting=0 WHERE qualification_id='+q(qualificationId)+';');
for(const {ref,version} of rows)console.log("INSERT INTO reportable_questions(qualification_id,material_id,question_id,material_version,accepting) VALUES("+[ref.qualificationId,ref.materialId,ref.questionId,version].map(q).join(",")+",1) ON CONFLICT DO UPDATE SET accepting=1;");
