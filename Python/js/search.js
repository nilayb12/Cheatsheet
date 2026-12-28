/* search.js — searches card titles, previews and the full popup text.
   The same file is used by the Python and PySpark sheets: change one, copy it to the other. */
(function(){
'use strict';
var MAX=15, cards=[], results=[], active=-1, input, box;

function esc(s){ return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'); }
function simple(s){ return s.toLowerCase().replace(/[-_\s]+/g,''); }   // f-string = fstring

function buildIndex(){
  document.querySelectorAll('.card').forEach(function(el){
    var page=el.closest('.page-panel'), tab=page&&document.querySelector('.page-tab[data-page="'+page.id.replace('page-','')+'"]');
    cards.push({el:el, key:el.dataset.key,
      label:el.querySelector('.card-open').textContent.trim(),
      section:el.closest('.section').querySelector('.section-title').textContent.trim(),
      page:tab?tab.textContent.trim():'', pageId:tab?tab.dataset.page:'',
      preview:el.querySelector('pre').textContent, full:false});
  });
}
// Preview text is always there; the popup text is added once its data file has loaded
function bodyOf(c){
  if(!c.full){
    var d=window.CARD_DATA&&window.CARD_DATA[c.key];
    c.body=c.preview;
    if(d){
      c.body+='\n'+[d.example,d.summary,d.when_to_use].concat(d.gotchas||[]).join('\n').replace(/§\/?c§|<[^>]+>/g,'');
      c.full=true;
    }
    c.low=c.body.toLowerCase(); c.simple=simple(c.body);
  }
  return c;
}
function wordCount(text,word){
  var n=0,i=-1,w=/\w/;
  while((i=text.indexOf(word,i+1))>-1&&n<10)
    if((i===0||!w.test(text[i-1])||!w.test(word[0]))&&!w.test(text[i+word.length]||'')) n++;
  return n;
}
function score(c,q){
  var l=c.label.toLowerCase(), s=c.section.toLowerCase();
  if(l===q) return 200;
  if(l.indexOf(q)===0) return 150;
  if(new RegExp('(^|\\W)'+q.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).test(l)) return 130;
  if(l.indexOf(q)>-1||simple(l).indexOf(simple(q))>-1) return 110;
  if(s.indexOf(q)>-1) return 90;
  bodyOf(c);
  var n=wordCount(c.low,q);
  if(n) return 40+n+(wordCount(c.preview.toLowerCase(),q)?10:0);
  if(c.low.indexOf(q)>-1) return 30;
  var words=q.split(/\s+/);
  if(words.length>1){
    var all=l+' '+s+' '+c.low;
    if(words.every(function(w){return all.indexOf(w)>-1;})) return 20+words.filter(function(w){return l.indexOf(w)>-1;}).length*20;
  }
  if(q.length>3&&c.simple.indexOf(simple(q))>-1) return 10;
  return 0;
}
function mark(text,q){
  var low=text.toLowerCase(), out='', i=0, j;
  while((j=low.indexOf(q,i))>-1){ out+=esc(text.slice(i,j))+'<mark class="sr-match">'+esc(text.slice(j,j+q.length))+'</mark>'; i=j+q.length; }
  return out+esc(text.slice(i));
}
// The line that matched, shortened around the match
function snippet(c,q){
  var i=bodyOf(c).low.indexOf(q);
  if(i<0) return '';
  var a=c.body.lastIndexOf('\n',i)+1, b=c.body.indexOf('\n',i);
  if(b<0) b=c.body.length;
  var from=Math.max(a,i-30), line=c.body.slice(from,Math.min(b,from+90)).trim();
  return '<span class="sr-text">'+(from>a?'…':'')+mark(line,q)+'</span>';
}
function show(){
  var q=input.value.trim().toLowerCase().replace(/\(\)$/,'');
  active=-1; results=[];
  input.removeAttribute('aria-activedescendant');
  if(!q){ hide(); box.innerHTML=''; return; }
  results=cards.map(function(c,i){return {c:c,s:score(c,q),i:i};}).filter(function(r){return r.s;})
    .sort(function(a,b){return b.s-a.s||a.i-b.i;}).slice(0,MAX);
  box.innerHTML=results.length?results.map(function(r,i){
    return '<div class="sr-item" role="option" id="sr-'+i+'" aria-selected="false" data-i="'+i+'">'
      +'<span class="sr-top"><span class="sr-label">'+mark(r.c.label,q)+'</span><span class="sr-section">'+mark(r.c.section,q)+'</span>'
      +'<span class="sr-page" data-page="'+r.c.pageId+'">'+esc(r.c.page)+'</span></span>'+(r.s<90?snippet(r.c,q):'')+'</div>';
  }).join(''):'<div class="sr-empty" role="option" aria-disabled="true">No results for “'+esc(input.value.trim())+'”</div>';
  box.scrollTop=0;
  box.classList.add('open'); input.setAttribute('aria-expanded','true');
}
function hide(){ box.classList.remove('open'); input.setAttribute('aria-expanded','false'); active=-1; }
function setActive(i){
  var items=box.querySelectorAll('.sr-item');
  if(!items.length) return;
  active=(i+items.length)%items.length;
  items.forEach(function(el,n){ el.classList.toggle('active',n===active); el.setAttribute('aria-selected',n===active); });
  items[active].scrollIntoView({block:'nearest'});
  input.setAttribute('aria-activedescendant','sr-'+active);
}
// Go to the card, flash it, then open it
function pick(r){
  if(!r) return;
  var el=r.c.el, page=el.closest('.page-panel');
  input.value=''; box.innerHTML=''; results=[]; hide(); input.blur();
  if(page&&window.switchPage) window.switchPage(page.id.replace('page-',''),true);
  setTimeout(function(){
    var calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
    el.scrollIntoView({behavior:calm?'auto':'smooth',block:'center'});
    window.flashCard(el);
    setTimeout(function(){el.click();},calm?50:320);
  },page?120:0);
}
window.flashCard=function(el){
  el.classList.add('sr-flash');
  setTimeout(function(){el.classList.remove('sr-flash');},1600);
};
document.addEventListener('DOMContentLoaded',function(){
  input=document.getElementById('search-input'); box=document.getElementById('search-results');
  buildIndex();
  var mac=/Mac|iPhone|iPad/.test(navigator.platform||'');
  document.getElementById('search-kbd').textContent=mac?'⌘K':'Ctrl+K';
  input.addEventListener('focus',function(){
    if(window.loadAllCards) window.loadAllCards();
    if(input.value) show();
  });
  document.addEventListener('cards-loaded',function(){ if(document.activeElement===input&&input.value&&active<0) show(); });
  input.addEventListener('input',show);
  input.addEventListener('keydown',function(e){
    if(e.key==='ArrowDown'){ e.preventDefault(); setActive(active+1); }
    else if(e.key==='ArrowUp'){ e.preventDefault(); setActive(active<0?-1:active-1); }
    else if(e.key==='Enter'){ e.preventDefault(); pick(results[Math.max(active,0)]); }
    else if(e.key==='Escape'){ input.value=''; show(); input.blur(); }
  });
  box.addEventListener('mousedown',function(e){ e.preventDefault(); });   // keep focus in the box
  box.addEventListener('click',function(e){
    var item=e.target.closest('.sr-item');
    if(item) pick(results[+item.dataset.i]);
  });
  document.addEventListener('mousedown',function(e){ if(!e.target.closest('#search-wrap')) hide(); });
  document.addEventListener('keydown',function(e){
    if(document.documentElement.classList.contains('popup-open')) return;
    var typing=/^(INPUT|TEXTAREA)$/.test(document.activeElement.tagName)&&document.activeElement.type!=='checkbox';
    if(((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k')||(e.key==='/'&&!typing)){
      e.preventDefault(); input.focus(); input.select();
    }
  });
});
}());
