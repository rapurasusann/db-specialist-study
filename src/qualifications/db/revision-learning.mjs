import {questionRef} from '../../core/question-ref.mjs';
import {isReportable} from './reportable.mjs';
import {revisions} from './revisions.mjs';
export function learnedVersion(material,id,index=revisions){
 try{const ref=questionRef('db-specialist',material,id);return isReportable(ref)?index.version(ref):undefined;}catch{return undefined;}
}
export function needsRevisionReview(material,id,record={},index=revisions){
 try{const ref=questionRef('db-specialist',material,id);return isReportable(ref)&&index.needsReview(ref,record?.learnedVersion);}catch{return false;}
}
