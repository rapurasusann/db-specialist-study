export function createSession(questions){
 let rows=questions.slice(),i=0,selected=null,graded=false,revealed=false;
 const reset=()=>{selected=null;graded=false;revealed=false;};
 return {
  get current(){return rows[i]??null;}, get position(){return i;},get count(){return rows.length;},
  get selected(){return selected;},get graded(){return graded;},get revealed(){return revealed;},
  filter(category){rows=questions.filter(q=>category==='all'||q.category===category);i=0;reset();},
  replaceRows(next){rows=next.slice();i=0;reset();},
  move(index){if(!Number.isInteger(index)||index<0||index>=rows.length||index===i)return false;i=index;reset();return true;},
  select(optionId){if(graded||revealed||!rows[i]?.options.some(o=>o.optionId===optionId))return false;selected=optionId;return true;},
  grade(){if(!rows[i]||!selected||graded||revealed)return null;graded=true;return selected===rows[i].correctOptionId;},
  reveal(){if(!rows[i]||graded||revealed)return false;revealed=true;return true;},
  retry(){reset();},
  list(){return rows.slice();}
 };
}
