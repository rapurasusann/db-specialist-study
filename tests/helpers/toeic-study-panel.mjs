export async function ensureStudyPanelOpen(page){
 const toggle=page.locator(".mobile-study-toggle");
 if(await toggle.isVisible()&&await toggle.getAttribute("aria-expanded")==="false")await toggle.click();
 await page.locator("#studyQuestionPanel").waitFor({state:"visible"});
}
export async function closeStudyPanel(page){
 const toggle=page.locator(".mobile-study-toggle");
 if(await toggle.isVisible()&&await toggle.getAttribute("aria-expanded")==="true"){
  await toggle.click();
  await page.locator("#studyQuestionPanel").waitFor({state:"hidden"});
 }
}
