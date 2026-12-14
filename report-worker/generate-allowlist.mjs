import {reportableRefs} from '../src/qualifications/db/reportable.mjs';
import {revisions} from '../src/qualifications/db/revisions.mjs';
const q=s=>"'"+String(s).replaceAll("'","''")+"'";
console.log('UPDATE reportable_questions SET accepting=0;');
for(const ref of reportableRefs)console.log("INSERT INTO reportable_questions(qualification_id,material_id,question_id,material_version,accepting) VALUES("+[ref.qualificationId,ref.materialId,ref.questionId,revisions.version(ref)].map(q).join(",")+",1) ON CONFLICT DO UPDATE SET accepting=1;");
