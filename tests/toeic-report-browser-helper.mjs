import assert from 'node:assert/strict';
export async function checkReport(page,button,id,material,{draft=false,empty=false,version='v1',baseline=true}={}){
 const history=button.locator('xpath=following-sibling::details[1]');
 assert.equal(await history.locator('summary').textContent(),'教材改訂履歴（'+version+'）');
 if(baseline){
  await history.locator('summary').click();
  assert.match(await history.innerText(),/初期版/);
  await history.locator('summary').click();
 }
 const before=await page.evaluate(()=>JSON.stringify(localStorage));
 await button.click();
 const dialog=page.locator('dialog[open]');
 await dialog.waitFor({state:'visible'});
 assert.equal(await dialog.getAttribute('aria-labelledby'),'qs-report-title');
 const target=await dialog.locator('.qs-report-target').innerText();
 assert.ok(target.includes(material+' / '+id+'：'),target);
 assert.ok(target.endsWith('（'+version+'）'),target);
 assert.equal(await dialog.locator('.qs-report-status').getAttribute('data-state'),'unavailable');
 assert.equal(await dialog.getByRole('button',{name:'送信'}).isDisabled(),true);
 assert.equal(await dialog.locator('select option').count(),8);
 const privacy=dialog.getByRole('link',{name:'プライバシー通知（別タブ）'});
 assert.equal(await privacy.getAttribute('href'),new URL('../../privacy.html',page.url()).href);
 assert.equal(await privacy.getAttribute('target'),'_blank');
 assert.equal(await dialog.evaluate(e=>{const r=e.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth+1&&r.top>=0&&r.bottom<=innerHeight+1&&e.scrollWidth<=e.clientWidth+1}),true);
 if(empty)assert.equal(await dialog.locator('textarea').inputValue(),'');
 if(draft){
  await dialog.locator('textarea').fill('試験用入力');
  await dialog.locator('select').selectOption('answer');
  await dialog.getByRole('button',{name:'閉じる'}).click();
  await button.click();
  assert.equal(await dialog.locator('textarea').inputValue(),'試験用入力');
  assert.equal(await dialog.locator('select').inputValue(),'answer');
 }
 await dialog.getByRole('button',{name:'閉じる'}).click();
 assert.equal(await page.evaluate(()=>JSON.stringify(localStorage)),before);
}
