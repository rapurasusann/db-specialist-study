import {loadArchives} from './helpers/load-am2-archives.mjs';
/** Guard edited archive explanations against losing answer alignment and rationale.
 * Run: node --test tests/am2-archive-explanations-targeted.test.mjs
 * This checks local consistency, not word-for-word identity with the IPA PDF.
 */
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const archives=loadArchives();
function source(year){return archives[year];}

const target={
 2023:{6:['第3正規形','情報無損失','従属性保存','BCNF'],19:['DRDoS','送信元IPアドレス','反射','DNS']},
 2024:{5:['代理キー','UNIQUE','複合キー'],19:['95ⁿ','10¹⁶','15.84','9桁'],22:['RAID5+0','最低6台','同じグループ'],24:['プラットフォーム','結合テスト','複数機器']}
};
test('edited explanations match official answer keys and distinguish incorrect options',()=>{
 for(const [year,questions] of Object.entries(target)){
  const archive=source(Number(year));
  for(const [n,words] of Object.entries(questions)){
   const q=archive.questions['am2:'+n];
   assert.ok(q?.stem&&q.options&&q.explanation,'question and explanation exist: '+year+' Q'+n);
   assert.equal(q.answer,archive.courses[0].answers[Number(n)-1],'stored answer aligns with year key');
   assert.ok(q.explanation.startsWith('正解は'+q.answer),'explanation answer aligns: '+year+' Q'+n);
   assert.ok(q.explanation.length>=150,'explanation supplies more than a one-sentence summary');
   for(const word of words)assert.ok(q.explanation.includes(word),'missing '+word+' in '+year+' Q'+n);
  }
 }
});


test("2023 Q24 enhanced explanation and revision",async()=>{
 const q=archives[2023].questions["am2:24"];
 assert.equal(q.answer,"エ");
 assert.equal(q.answer,archives[2023].courses[0].answers[23]);
 for(const word of ["正解はエ","DOA","ERモデル","顧客","注文明細","DFD","多態性","ア：誤り","イ：誤り","ウ：誤り","エ：正しい"])assert.ok(q.explanation.includes(word),word);
 const data=JSON.parse(readFileSync(new URL("../data/am2-2023-reviewed-partial.json",import.meta.url),"utf8"));
 assert.equal(data.questions["am2:24"].explanation,q.explanation);
 const {revisions}=await import("../src/qualifications/db/revisions.mjs");
 const ref={qualificationId:"db-specialist",materialId:"am2",questionId:"2023:am2:24"};
 assert.equal(revisions.version(ref),"v2");
 assert.equal(revisions.history(ref)[0].category,"explanation");
 assert.equal(revisions.needsReview(ref,"v1"),false);
 assert.equal(revisions.version({...ref,questionId:"2023:am2:25"}),"v1");
});
