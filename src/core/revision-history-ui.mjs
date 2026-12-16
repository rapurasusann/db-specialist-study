const labels=Object.freeze({question:'問題文',choices:'選択肢',answer:'正答',explanation:'解説',media:'図',audio:'音声',source:'出典'});
export function renderRevisionHistory(root,ref,index){
 const doc=root.ownerDocument;
 const expanded=root.open;
 const summary=doc.createElement('summary');
 summary.textContent='教材改訂履歴（'+index.version(ref)+'）';
 const rows=index.history(ref);
 const list=doc.createElement('ul');
 const add=text=>{const item=doc.createElement('li');item.textContent=text;list.append(item);};
 if(!rows.length)add('初期版。記録された改訂はありません。');
 else for(const row of [...rows].reverse()){
  const item=doc.createElement('li');const meta=doc.createElement('strong');meta.className='qs-revision-meta';meta.textContent=row.date+' / '+row.version+' / '+labels[row.category];const detail=doc.createElement('div');detail.className='qs-revision-detail';detail.textContent=row.summary+(row.important?'（重要改訂）':'');item.append(meta,detail);list.append(item);
 }
 root.replaceChildren(summary,list);root.open=expanded;
}
