import {termQuestions} from './term-understanding-questions.js?v=20261125reading1';
// Context-aware vocabulary links in the EXISTING past-question study screen.
// Links use same-origin ?term=<known ID> and open without replacing the exam.
import {groupRelatedTerms} from './term-learning-groups.js?v=20261202group2';
const questionTerms=Object.freeze({
 '2025:am2:6':['nf-1','nf-2','nf-3'],
 '2025:am2:8':['con-immediate','con-deferred','con-deferrable','con-set-constraints','con-unique','con-initially-immediate','con-initially-deferred'],
 '2025:am2:9':['ra-union','ra-intersect','ra-difference'],
 '2025:am2:10':['ra-division','ra-product','ra-project','ra-difference'],
 '2025:am2:12':['con-transaction'],
 '2025:am2:15':['iso-rr','iso-rc','iso-ru','iso-ser','iso-nonrepeat'],
 '2025:am2:16':['iso-ser'],
 '2025:am2:20':['crypto-rsa','crypto-sign','crypto-public','crypto-hash'],
 '2025:am2:21':['crypto-forward','crypto-ecdh'],
 '2025:am2:25':['xp-ci','xp-pair','xp-collective']
});
// Question-specific exclusions: terms appearing in unrelated distractors or incidental SQL statements.
const excludedTerms=Object.freeze({'2017:am2:22':['crypto-rsa'],'2025:am2:11':['ra-intersect'],'2025:am2:8':['con-transaction']});
const preferredGroups=Object.freeze({'2025:am2:10':'division-operations'});
const byId=new Map(termQuestions.map(q=>[q.id,q]));
export function prepareRelatedTermRegion(region){
 region.setAttribute('aria-label','この問題に関連する単語学習');
 region.style.cssText='display:none;gap:7px;flex-wrap:wrap;align-items:center;padding:10px 12px;margin:8px 0 12px;border:1px solid #d8e4ee;border-radius:10px;background:#f4f9fd';
 return region;
}
// Curated aliases; short generic Japanese words are deliberately excluded.
const termAliases=Object.freeze({
  "nf-1": [
    "第一正規形",
    "1NF"
  ],
  "nf-2": [
    "第二正規形",
    "2NF"
  ],
  "nf-3": [
    "第三正規形",
    "3NF"
  ],
  "ra-select": [
    "選択演算",
    "選択操作"
  ],
  "ra-project": [
    "射影"
  ],
  "ra-union": [
    "和演算",
    "UNION"
  ],
  "ra-intersect": [
    "共通演算",
    "INTERSECT",
    "積集合"
  ],
  "ra-difference": [
    "差演算",
    "EXCEPT"
  ],
  "ra-product": [
    "直積"
  ],
  "ra-join": [
    "結合演算",
    "自然結合",
    "内部結合",
    "外部結合"
  ],
  "ra-division": [
    "商演算",
    "除算演算"
  ],
  "ra-rename": [
    "名前変更演算"
  ],
  "iso-dirty": [
    "汚れた読取り",
    "ダーティーリード"
  ],
  "iso-nonrepeat": [
    "反復不能読取り",
    "非反復読取り"
  ],
  "iso-phantom": [
    "ファントム読取り"
  ],
  "xp-tdd": [
    "TDD",
    "テスト駆動開発"
  ],
  "xp-ci": [
    "継続的インテグレーション"
  ],
  "xp-collective": [
    "集団コード所有",
    "共同コード所有"
  ],
  "crypto-hash": [
    "ハッシュ関数"
  ],
  "crypto-ecdh": [
    "ECDH"
  ],
  "crypto-forward": [
    "Forward Secrecy",
    "前方秘匿性"
  ],
  "crypto-salt": [
    "salt",
    "ソルト"
  ],
  "crypto-aead": [
    "AEAD",
    "認証付き暗号"
  ],
  "crypto-rsa": [
    "RSA"
  ],
  "crypto-aes": [
    "AES"
  ],
  "crypto-hmac": [
    "HMAC"
  ],
  "con-unique": [
    "UNIQUE 制約",
    "一意性制約",
    "一意制約"
  ],
  "con-transaction": [
    "COMMIT",
    "ROLLBACK"
  ],
  "lq-rpo": [
    "RPO",
    "目標復旧時点"
  ],
  "lq-rto": [
    "RTO",
    "目標復旧時間"
  ],
  "lq-etl": [
    "ETL"
  ]
});
function normalizeTermText(value){return String(value??'').normalize('NFKC').toUpperCase().replace(/\s+/g,' ');}
function includesTerm(text,term){
 const needle=normalizeTermText(term);
 if(!needle)return false;
 let pos=text.indexOf(needle);
 while(pos!==-1){const end=pos+needle.length;
  const leftOk=!/^[A-Z0-9_]/.test(needle)||pos===0||!/[A-Z0-9_]/.test(text[pos-1]);
  const rightOk=!/[A-Z0-9_]$/.test(needle)||end===text.length||!/[A-Z0-9_]/.test(text[end]);
  if(leftOk&&rightOk)return true;
  pos=text.indexOf(needle,pos+1);
 }return false;
}
export function relatedTermIds(id,text){
 const explicit=questionTerms[id]||[];
 const normalized=normalizeTermText(text);
 const found=termQuestions.filter(q=> (q.term.length>=4&&includesTerm(normalized,q.term)) || (termAliases[q.id]||[]).some(a=>includesTerm(normalized,a))).map(q=>q.id);
 return [...new Set([...explicit,...found])].filter(x=>byId.has(x)&&!(excludedTerms[id]||[]).includes(x));
}
export function renderRelatedTermLinks(region,id,text){
 const ids=relatedTermIds(id,text);
  region.replaceChildren();
  if(!ids.length){region.style.display='none';return;}
  const heading=document.createElement('strong');heading.textContent='関連する単語を学ぶ：';
  region.append(heading);
  for(const item of groupRelatedTerms(ids,preferredGroups[id])){
   const q=item.term?byId.get(item.term):null;
   const link=document.createElement('a');
   const url=new URL(window.location.href);
   url.searchParams.delete('term');
   url.searchParams.delete('termGroup');
   if(item.group)url.searchParams.set('termGroup',item.group.id);else url.searchParams.set('term',item.term);
   url.hash='';
   link.href=url.href;
   link.target='_blank';
   link.rel='noopener noreferrer';
   link.textContent=item.group?item.group.label+'を学ぶ（'+item.group.ids.length+'問）':q.term+' の単語学習へ';
   link.style.cssText='display:inline-block;padding:7px 10px;border:1px solid #90b5d5;border-radius:8px;background:#fff;color:#075d9a;text-decoration:none;font-size:.88rem';
   region.append(link);
  }
  region.style.display='flex';
}
const title=document.getElementById('currentTitle');
const question=document.getElementById('questionText');
if(title&&question){
 const region=document.createElement('div');
 region.id='relatedTermStudyLinks';
 prepareRelatedTermRegion(region);
 // Keep the newly linked terms outside questionText so glossary annotations are untouched.
 const exam=document.querySelector('#study .exam');
 exam?.insertAdjacentElement('beforebegin',region);
 let lastTitle='',lastText='';
 const render=()=>{
  const label=title.textContent.trim();
  // Match only study labels of the form "2025年度 午前Ⅱ・問8".
  const m=label.match(/^(\d{4})年度\s+(午前Ⅰ|午前Ⅱ|午後Ⅰ|午後Ⅱ)・問(\d+)$/);
  if(!m){region.style.display='none';lastTitle='';lastText='';return;}
  const course={'午前Ⅰ':'am1','午前Ⅱ':'am2','午後Ⅰ':'pm1','午後Ⅱ':'pm2'}[m[2]];
  const id=m[1]+':'+course+':'+m[3];
  const text=question.textContent;
  if(id===lastTitle&&text===lastText)return;
  lastTitle=id;lastText=text;
  renderRelatedTermLinks(region,id,text);
 };
 new MutationObserver(render).observe(title,{subtree:true,childList:true,characterData:true});
 // Question content is populated by other scripts after the title changes.
 // Observer only reads question text and updates an element OUTSIDE its subtree.
 new MutationObserver(render).observe(question,{subtree:true,childList:true,characterData:true});
 render();
}
