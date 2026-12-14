import {catalog,builtInYears} from '../src/qualifications/db/catalog.mjs';
const q=s=>"'"+String(s).replaceAll("'","''")+"'";
const ids=[];
for(const [year,courses] of Object.entries(builtInYears))for(const [material,count] of Object.entries(courses))for(let n=1;n<=count;n++)ids.push([material,year+':'+material+':'+n]);
for(const term of catalog.terms)ids.push(['term',term.id]);
console.log('UPDATE reportable_questions SET accepting=0;');
for(const [material,id] of ids)console.log("INSERT INTO reportable_questions(qualification_id,material_id,question_id,material_version,accepting) VALUES('db-specialist',"+q(material)+","+q(id)+",'',1) ON CONFLICT DO UPDATE SET accepting=1;");
