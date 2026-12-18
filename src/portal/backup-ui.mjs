import {getQualification} from '../core/registry.mjs';
import {exportBackup,planRestore,restoreBackup,rawRetreat,PORTAL_KEY} from '../core/history/backup.mjs';
const $=id=>document.getElementById(id), storage={getItem:k=>localStorage.getItem(k),setItem:(k,v)=>localStorage.setItem(k,v),removeItem:k=>localStorage.removeItem(k)};
function download(name,value){const url=URL.createObjectURL(new Blob([JSON.stringify(value,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
const status=s=>{$('backupStatus').textContent=s;};
for(const [id,scope] of [['exportDb','qualification'],['exportAll','all']])$(id).addEventListener('click',()=>{try{if(scope==='qualification'&&!getQualification($('qualification').value)?.published)throw Error('未公開資格');download('qualification-study-'+scope+'.json',exportBackup(storage,scope,scope==='qualification'?$('qualification').value:'db-specialist'));status('バックアップを作成しました。');}catch{status('バックアップに失敗しました。保存データは変更していません。');}});
let pending=null,readGeneration=0;
$('backupFile').addEventListener('change',async()=>{
 const ticket=++readGeneration;pending=null;$('applyBackup').disabled=true;$('retreatBackup').disabled=true;
 try{const f=$('backupFile').files[0];if(!f)return;if(f.size>10*1024*1024)throw Error('ファイルが大きすぎます');const value=JSON.parse(await f.text());if(ticket!==readGeneration)return;const plan=planRestore(value);pending=value;$('applyBackup').disabled=false;$('retreatBackup').disabled=false;status('復元対象 '+plan.size+'項目：'+[...plan.keys()].join('、')+'。対象外のデータは維持します。');}catch(e){if(ticket===readGeneration)status('復元できません：'+e.message);}
});
$('retreatBackup').addEventListener('click',()=>{if(!pending)return;try{download('qualification-study-recovery.json',rawRetreat(storage,pending));status('復元前の対象データを退避しました。');}catch{status('退避できませんでした。');}});
$('applyBackup').addEventListener('click',()=>{if(!pending||!confirm('他の学習タブを閉じ、表示した対象を上書きしますか？'))return;try{const result=restoreBackup(storage,pending);if(result.status==='ok'){pending=null;$('applyBackup').disabled=true;$('retreatBackup').disabled=true;status('復元しました。');window.dispatchEvent(new Event('qualification-restored'));}else status(result.status==='rolled-back'?'復元失敗：変更を元に戻しました。':'復元失敗：一部を戻せませんでした。退避データを保管してください。');}catch(e){status('復元できません：'+e.message);}});
