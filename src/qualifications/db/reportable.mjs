import {catalog,builtInYears} from './catalog.mjs';
import {questionRef,questionKey} from '../../core/question-ref.mjs';
const refs=[];
for(const [year,courses] of Object.entries(builtInYears))for(const [material,count] of Object.entries(courses))for(let n=1;n<=count;n++)refs.push(questionRef('db-specialist',material,year+':'+material+':'+n));
for(const term of catalog.terms)refs.push(questionRef('db-specialist','term',term.id));
export const reportableRefs=Object.freeze(refs);
const keys=new Set(refs.map(questionKey));
export function isReportable(ref){try{return keys.has(questionKey(ref));}catch{return false;}}
