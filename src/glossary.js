/* Generic glossary annotator for the study question panel.
   It observes question re-renders, matches longest phrases first, and never interprets
   dictionary strings as HTML. Hover/focus/click/touch work without a framework. */
(function () {
  'use strict';
  const root = document.getElementById('questionText');
  const terms = window.DBStudyGlossaryTerms;
  if (!root || !Array.isArray(terms) || !terms.length) return;

  const entries = [];
  const seen = new Set();
  for (const item of terms) {
    if (!item || typeof item.definition !== 'string' || !item.definition.trim()) continue;
    for (const phrase of [item.term, ...(Array.isArray(item.aliases) ? item.aliases : [])]) {
      if (typeof phrase !== 'string' || !phrase.trim() || seen.has(phrase)) continue;
      seen.add(phrase);
      entries.push({ phrase, definition: item.definition.trim(), id: item.id,
        questionIds: Array.isArray(item.questionIds) ? item.questionIds : null });
    }
  }
  entries.sort((a, b) => b.phrase.length - a.phrase.length);
  if (!entries.length) return;

  const style = document.createElement('style');
  style.textContent = [
    '.glossary-term{display:inline;color:inherit;background:#e6f3ff;border:0;border-bottom:2px dotted #176b9e;padding:0 1px;min-height:0;min-width:0;vertical-align:baseline;display:inline;border-radius:2px;cursor:help;font:inherit;line-height:inherit;text-align:inherit}',
    '.glossary-term:hover,.glossary-term:focus-visible{background:#cde9ff;outline:2px solid #176b9e;outline-offset:2px}',
    '.glossary-tip{position:fixed;z-index:10000;max-width:min(340px,calc(100vw - 24px));box-sizing:border-box;padding:12px 14px;border-radius:9px;background:#172d42;color:#fff;font-size:14px;line-height:1.65;box-shadow:0 8px 26px #0004;pointer-events:none;white-space:normal}',
    '.learning-assistance-off button.glossary-term{background:transparent;border:0;padding:0;outline:0;color:inherit;opacity:1;cursor:inherit;pointer-events:none;text-decoration:inherit}',
    '.assistance-switch{display:inline-flex;align-items:center;justify-content:center;gap:6px;padding:6px 8px;min-height:36px;white-space:nowrap;font-size:13px;background:transparent;color:#172d42;border:1px solid #b8cbdc;border-radius:8px;cursor:pointer}',
    '.assistance-switch-track{display:inline-flex;align-items:center;width:38px;height:22px;padding:3px;box-sizing:border-box;border-radius:20px;background:#788591}',
    '.assistance-switch-track:before{content:"";width:16px;height:16px;border-radius:50%;background:#fff}',
    '.assistance-switch[aria-checked=true] .assistance-switch-track{background:#156da5;justify-content:flex-end}',
    '.assistance-switch-state{min-width:25px;text-align:center}',
    '.pdfbar:has(.assistance-switch),.assistance-term-heading{display:flex;align-items:center;gap:8px;flex-wrap:wrap}',
    '.pdfbar .assistance-switch,.assistance-term-heading .assistance-switch{margin-left:auto}',
    '.assistance-term-heading h2{margin:0}',
    '.glossary-tip[hidden]{display:none}'
  ].join('\n');
  document.head.append(style);

  const tip = document.createElement('div');
  tip.className = 'glossary-tip';
  tip.id = 'glossary-tooltip';
  tip.setAttribute('role', 'tooltip');
  tip.hidden = true;
  document.body.append(tip);
  let active = null;
  const settingKey='db-study-learning-assistance-v1';
  let enabled=true;
  try{enabled=localStorage.getItem(settingKey)!=='off'}catch{}
  const placements=[
    ['learningAssistance','#study .questionpane .pdfbar'],
    ['quiz25LearningAssistance','#quiz25Screen .pdfbar'],
    ['termLearningAssistance','#termPractice .termPracticeQuestion > h2']
  ];
  function mountSwitches(){
    for(const [id,selector] of placements){
      if(document.getElementById(id))continue;
      let host=document.querySelector(selector);if(!host)continue;
      if(id==='termLearningAssistance'){
        const row=document.createElement('div');row.className='assistance-term-heading';
        host.before(row);row.append(host);host=row;
      }
      const control=document.createElement('button');control.type='button';control.id=id;
      control.className='assistance-switch';control.setAttribute('role','switch');
      control.setAttribute('aria-label','用語解説');
      control.innerHTML='<span>用語解説</span><span class="assistance-switch-track" aria-hidden="true"></span><span class="assistance-switch-state" aria-hidden="true"></span>';
      control.addEventListener('click',()=>{
        enabled=!enabled;close();syncTokens();
        try{localStorage.setItem(settingKey,enabled?'on':'off')}catch{}
      });
      const link=host.querySelector('a');if(link)link.before(control);else host.append(control);
    }
  }
  function syncTokens(){
    mountSwitches();
    for(const control of document.querySelectorAll('.assistance-switch')){
      control.setAttribute('aria-checked',String(enabled));
      const state=control.querySelector('.assistance-switch-state'),text=enabled?'ON':'OFF';
      if(state.textContent!==text)state.textContent=text;
    }
    document.documentElement.classList.toggle('learning-assistance-off',!enabled);
    for(const token of document.querySelectorAll('button.glossary-term')){
      token.disabled=!enabled;
      if(enabled)token.removeAttribute('tabindex');else token.tabIndex=-1;
    }
  }
  const settingsObserver=new MutationObserver(syncTokens);
  settingsObserver.observe(document.body,{childList:true,subtree:true});
  syncTokens();

  function close() {
    tip.hidden = true;
    if (active) active.removeAttribute('aria-describedby');
    active = null;
  }
  function show(button) {
    if (!enabled || !button || !button.isConnected) return;
    if (active && active !== button) active.removeAttribute('aria-describedby');
    active = button;
    tip.textContent = button.dataset.glossaryDefinition;
    tip.hidden = false;
    button.setAttribute('aria-describedby', tip.id);
    const bounds = button.getBoundingClientRect();
    const tooltip = tip.getBoundingClientRect();
    const left = Math.max(12, Math.min(bounds.left, window.innerWidth - tooltip.width - 12));
    const top = bounds.bottom + 8 + tooltip.height <= window.innerHeight - 12
      ? bounds.bottom + 8
      : Math.max(12, bounds.top - tooltip.height - 8);
    tip.style.left = left + 'px';
    tip.style.top = top + 'px';
  }

  function annotate() {
    if (active && !active.isConnected) close();
    // The app defines these in its preceding classic script. Matching without a
    // scope keeps the dictionary reusable for later years and other exams.
    const currentId = (typeof year !== 'undefined' && typeof courseId !== 'undefined' && typeof number !== 'undefined')
      ? String(year) + ':' + String(courseId) + ':' + String(number) : null;
    const applicable = entries.filter(item => !item.questionIds || (currentId && item.questionIds.includes(currentId)));
    const used = new Set();
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, {
      acceptNode(node) {
        if (node.nodeType === 1) return node.matches('.glossary-term') ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_SKIP;
        const parent = node.parentElement;
        if (!node.nodeValue || !node.nodeValue.trim() || !parent ||
          parent.closest('.glossary-term,script,style,textarea,button,a,svg,pre,table,.source')) {
          return NodeFilter.FILTER_REJECT;
        }
        return applicable.some(item => node.nodeValue.includes(item.phrase))
          ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
      }
    });
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    for (const node of nodes) {
      if (!node.parentNode) continue;
      if (node.nodeType === 1) { used.add(node.dataset.glossaryId); continue; }
      const text = node.nodeValue;
      const fragment = document.createDocumentFragment();
      let pos = 0, changed = false;
      while (pos < text.length) {
        let best = null, at = text.length;
        for (const item of applicable) {
          
          let ix = text.indexOf(item.phrase, pos);
          // Do not match ASCII terms inside longer identifiers (IN inside JOIN, etc.).
          while (ix >= 0 && ((/^[A-Za-z0-9_]/.test(item.phrase) && /[A-Za-z0-9_]/.test(text[ix-1] || '')) || (/[A-Za-z0-9_]$/.test(item.phrase) && /[A-Za-z0-9_]/.test(text[ix+item.phrase.length] || '')))) ix = text.indexOf(item.phrase, ix+1);
          if (ix >= 0 && (ix < at || (ix === at && best && item.phrase.length > best.phrase.length))) {
            at = ix; best = item;
          }
        }
        if (!best || at === text.length) break;
        if (at > pos) fragment.append(document.createTextNode(text.slice(pos, at)));
        if (used.has(best.id || best.phrase)) {
          fragment.append(document.createTextNode(best.phrase));
          pos = at + best.phrase.length;
          continue;
        }
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'glossary-term';
        button.textContent = best.phrase;
        button.dataset.glossaryDefinition = best.definition;
        button.dataset.glossaryId = best.id || best.phrase;
        used.add(button.dataset.glossaryId);
        changed = true;
        button.setAttribute('aria-label', best.phrase + '：用語の説明を表示');
        fragment.append(button);
        pos = at + best.phrase.length;
      }
      fragment.append(document.createTextNode(text.slice(pos)));
      if (changed) node.parentNode.replaceChild(fragment, node);
    }
  }

  root.addEventListener('pointerover', event => {
    if (event.pointerType === 'touch') return;
    const button = event.target.closest?.('.glossary-term');
    if (button) show(button);
  });
  root.addEventListener('pointerout', event => {
    if (event.pointerType === 'touch') return;
    const button = event.target.closest?.('.glossary-term');
    if (button && active === button && !button.contains(event.relatedTarget)) close();
  });
  root.addEventListener('focusin', event => {
    const button = event.target.closest?.('.glossary-term');
    if (button) show(button);
  });
  root.addEventListener('focusout', event => {
    if (active === event.target) close();
  });
  root.addEventListener('click', event => {
    const button = event.target.closest?.('.glossary-term');
    if (!button) return;
    show(button);
  });
  document.addEventListener('pointerdown', event => {
    if (active && !event.target.closest?.('.glossary-term')) close();
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape') close();
  });
  window.addEventListener('scroll', close, true);
  window.addEventListener('resize', close);

  // Shared safe text renderer for vocabulary practice. Each call may share a
  // used set across question and choices; answer terms are excluded until reveal.
  window.DBStudyRenderGlossaryText = function(target, text, options = {}) {
    const used = options.used || new Set();
    const excluded = String(options.exclude || '');
    const canonical = s => s.normalize('NFKC').toLowerCase().replace(/[\s()（）]/g, '');
    const normalized = canonical(excluded);
    const blocked = new Set(entries.filter(e => normalized &&
      (canonical(e.phrase) === normalized || (canonical(e.phrase).length >= 2 && normalized.includes(canonical(e.phrase))))).map(e => e.id || e.phrase));
    const applicable = entries.filter(e => (!e.questionIds || (options.questionId && e.questionIds.includes(options.questionId))) && !blocked.has(e.id || e.phrase));
    target.replaceChildren();
    let pos = 0;
    while (pos < text.length) {
      let best = null, at = text.length;
      for (const item of applicable) {
        
        let ix = text.indexOf(item.phrase, pos);
        while (ix >= 0 && ((/^[A-Za-z0-9_]/.test(item.phrase) && /[A-Za-z0-9_]/.test(text[ix-1] || '')) || (/[A-Za-z0-9_]$/.test(item.phrase) && /[A-Za-z0-9_]/.test(text[ix+item.phrase.length] || '')))) ix = text.indexOf(item.phrase, ix+1);
        if (ix >= 0 && (ix < at || (ix === at && best && item.phrase.length > best.phrase.length))) { at = ix; best = item; }
      }
      if (!best) break;
      if (at > pos) target.append(document.createTextNode(text.slice(pos, at)));
      if (used.has(best.id || best.phrase)) {
        target.append(document.createTextNode(best.phrase));
        pos = at + best.phrase.length;
        continue;
      }
      const token = document.createElement('button');
      token.type = 'button'; token.className = 'glossary-term';
      token.textContent = best.phrase;
      token.dataset.glossaryId = best.id || best.phrase;
      token.dataset.glossaryDefinition = best.definition;
      token.setAttribute('aria-label', best.phrase + '：用語の説明を表示');
      token.addEventListener('pointerenter', e => { if (e.pointerType !== 'touch') show(token); });
      token.addEventListener('pointerleave', e => { if (e.pointerType !== 'touch' && active === token) close(); });
      token.addEventListener('focus', () => show(token));
      token.addEventListener('blur', () => { if (active === token) close(); });
      token.addEventListener('click', e => { e.stopPropagation(); show(token); });
      used.add(token.dataset.glossaryId);
      target.append(token);
      pos = at + best.phrase.length;
    }
    target.append(document.createTextNode(text.slice(pos)));
    if (active && !active.isConnected) close();
    return used;
  };
  const observer = new MutationObserver(annotate);
  observer.observe(root, { childList: true, subtree: true, characterData: true });
  annotate();
})();
