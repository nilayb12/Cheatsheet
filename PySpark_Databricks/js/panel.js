/* panel.js — card popup, copy button and code colouring.
   The same file is used by the Python and PySpark sheets: change one, copy it to the other.
   Card details come from window.CARD_DATA, filled by the files in data/. */
(function(){
'use strict';

function esc(s){
  return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}
function icon(name){ return '<svg class="ico" aria-hidden="true"><use href="#bi-'+name+'"/></svg>'; }
// §c§ … §/c§ marks inline code in the card texts
function prose(s){ return String(s||'').replace(/§c§/g,'<code>').replace(/§\/c§/g,'</code>'); }

/* ── Code colouring ── */
var PY_WORDS='False None True and as assert async await break case class continue def del elif else except finally for from global if import in is lambda lazy match nonlocal not or pass raise return try type while with yield'.split(' ');
var PY_BUILTINS='print int float str bool list dict set tuple len range sorted sum abs round type isinstance any all zip map filter getattr setattr hasattr vars bytes bytearray frozenset frozendict sentinel open enumerate reversed min max repr ord chr super object iter next'.split(' ');
var SQL_WORDS='select from where group order by having join left right inner outer on as with create replace table view schema catalog insert into values update set delete merge using when matched then else end case and or not null is in between like exists distinct limit union all alter drop grant revoke to cluster partitioned optimize vacuum full auto show use if describe over partition qualify changes version timestamp of restore declare variable default begin do while for if var function returns return temporary recursive tblproperties refresh streaming aggregate desc asc grants'.split(' ');
var SOFT={match:1,'case':1,type:1,lazy:1};   // only keywords at the start of a line
var STRINGS='(?:\\b[rbftuRBFTU]{1,2})?(?:"""[\\s\\S]*?"""|\'\'\'[\\s\\S]*?\'\'\'|"(?:\\\\.|[^"\\\\\\n])*"|\'(?:\\\\.|[^\'\\\\\\n])*\')';
function highlight(code){
  var sql=/^\s*--/.test(code), shell=/^#[^\n]*\n(?:python -m|uv |pip )/.test(code);
  var re=new RegExp((sql?'(--[^\\n]*)':'(#[^\\n]*)')+'|('+STRINGS+')|(^[ \\t]*@[\\w.]+)|([A-Za-z_]\\w*)|(\\b\\d[\\w.]*)|([\\s\\S])','gm');
  var calls=!sql&&document.body.hasAttribute('data-color-calls');   // colour name( too
  var out='', last='', m;
  function span(c,t){ return '<span class="'+c+'">'+esc(t)+'</span>'; }
  while((m=re.exec(code))){
    var t=m[0];
    if(m[1]) out+=span('cm',t);
    else if(m[2]) out+=span('st',t);
    else if(m[3]) out+=span('de',t);
    else if(m[4]&&!shell&&(last!=='.'||calls)){
      var lineStart=/(^|\n)[ \t]*$/.test(code.slice(Math.max(0,m.index-60),m.index));
      var next=code.slice(m.index+t.length);
      var kw=last==='.'?false:sql?SQL_WORDS.indexOf(t.toLowerCase())>-1
               :PY_WORDS.indexOf(t)>-1&&(!SOFT[t]||(lineStart&&/^[ \t]+[^\s=.,)\]:]/.test(next)));
      if(kw) out+=span('kw',t);
      else if(/\b(?:def|class)[ ]+$/.test(code.slice(Math.max(0,m.index-8),m.index))) out+=span('fn',t);
      else if(last!=='.'&&!sql&&PY_BUILTINS.indexOf(t)>-1&&!/^\s*=[^=]/.test(next)) out+=span('bi',t);
      else if(calls&&next.charAt(0)==='(') out+=span('fn',t);
      else out+=esc(t);
    }
    else if(m[5]) out+=span('bi',t);
    else out+=esc(t);
    last=t.slice(-1);
  }
  return out;
}

/* ── Copy button ── */
var example='';                      // plain text of the example on screen
function copyCode(btn){
  if(navigator.clipboard&&navigator.clipboard.writeText){
    navigator.clipboard.writeText(example).then(function(){copied(btn);},function(){oldCopy(btn);});
  } else oldCopy(btn);
}
function oldCopy(btn){
  var ta=document.createElement('textarea');
  ta.value=example; ta.style.position='fixed'; ta.style.opacity='0';
  btn.parentElement.appendChild(ta); ta.select();
  try{ if(document.execCommand('copy')) copied(btn); }catch(e){}
  ta.remove(); btn.focus();
}
function setCopy(btn,done){
  btn.innerHTML=icon(done?'check-lg':'copy');
  btn.classList.toggle('copied',done);
  btn.title=done?'Copied':'Copy code';
  btn.setAttribute('aria-label',btn.title);
}
function copied(btn){
  setCopy(btn,true);
  clearTimeout(btn._t);
  btn._t=setTimeout(function(){setCopy(btn,false);},2000);
}

/* ── Popup ── */
var $=function(id){return document.getElementById(id);};
var openCard=null;
function render(d){
  example=d.example||'';
  $('detail-left').innerHTML='<h3 class="detail-heading">Overview</h3><div class="detail-prose">'+prose(d.summary)+'</div>'
    +'<h3 class="detail-heading">When to use</h3><div class="detail-prose">'+prose(d.when_to_use)+'</div>'
    +((d.gotchas||[]).length?'<h3 class="detail-heading">Watch out for</h3><div class="gotcha-list">'
      +d.gotchas.map(function(g){return '<div class="gotcha-tag">'+icon('exclamation-triangle')+'<span>'+prose(g)+'</span></div>';}).join('')+'</div>':'')
    +seeAlso(d.see)
    +(d.doc?'<a class="doc-link" href="'+esc(d.doc)+'" target="_blank" rel="noopener">'+icon('box-arrow-up-right')+' Official docs</a>':'');
  $('detail-right').innerHTML='<h3 class="detail-heading">Example</h3><div class="detail-code-block">'
    +'<button type="button" class="copy-btn"></button>'+highlight(example)+'</div>';
  var btn=$('detail-right').querySelector('.copy-btn');
  setCopy(btn,false);
  btn.addEventListener('click',function(){copyCode(btn);});
  $('detail-left').querySelectorAll('.see-link').forEach(function(b){
    b.addEventListener('click',function(){jump($(b.dataset.card));});
  });
}
// "See also": related cards, listed by id in the card's data
function seeAlso(ids){
  if(!ids||!ids.length) return '';
  return '<h3 class="detail-heading">See also</h3><div class="see-list">'+ids.map(function(id){
    var card=$(id), page=card.closest('.page-panel').id.replace('page-','');
    var tab=document.querySelector('.page-tab[data-page="'+page+'"]');
    return '<button type="button" class="see-link" data-card="'+id+'" data-page="'+page+'">'+esc(card.querySelector('.card-open').textContent)
      +' <span>'+esc(tab.textContent)+'</span></button>';
  }).join('')+'</div>';
}
function jump(card){
  close();
  window.switchPage(card.closest('.page-panel').id.replace('page-',''),true);
  card.scrollIntoView({block:'center'});
  open(card);
}
function message(text){
  $('detail-left').innerHTML='<p class="detail-prose" role="status">'+text+'</p>';
  $('detail-right').innerHTML='';
}
function open(card){
  openCard=card;
  var key=card.dataset.key, section=card.closest('.section');
  $('detail-section-label').textContent=section?section.querySelector('.section-title').textContent:'';
  $('detail-card-title').textContent=card.querySelector('.card-open').textContent;
  $('detail-panel').classList.add('open');
  $('detail-overlay').classList.add('open');
  // Everything behind the popup: no scrolling, no focus, no shortcuts
  document.documentElement.classList.add('popup-open');
  $('chrome').inert=$('main-wrapper').inert=true;
  $('detail-panel').focus({preventScroll:true});
  $('detail-left').scrollTop=$('detail-right').scrollTop=$('detail-inner').scrollTop=0;
  var page=card.closest('.page-panel');
  if(page&&window.loadPageCards) window.loadPageCards(page.id.replace('page-',''));
  // The data file may still be downloading: check again for about 5 seconds
  var tries=0;
  (function attempt(){
    if(openCard!==card) return;
    var d=window.CARD_DATA&&window.CARD_DATA[key];
    if(d) return render(d);
    if(!tries) message('Loading…');
    if(tries++<100) setTimeout(attempt,50);
    else message('This card’s details didn’t load. Check your connection, then open the card again.');
  })();
}
function close(){
  if(!openCard) return;
  var card=openCard; openCard=null;
  $('detail-panel').classList.remove('open');
  $('detail-overlay').classList.remove('open');
  document.documentElement.classList.remove('popup-open');
  $('chrome').inert=$('main-wrapper').inert=false;
  card.querySelector('.card-open').focus({preventScroll:true});
}
document.addEventListener('DOMContentLoaded',function(){
  // A click anywhere on a card opens it; the title is a real button for the keyboard
  document.querySelectorAll('.card').forEach(function(card){
    card.addEventListener('click',function(){open(card);});
  });
  $('detail-overlay').addEventListener('click',close);
  $('detail-close').addEventListener('click',close);
  document.addEventListener('keydown',function(e){if(e.key==='Escape') close();});
});
window.closePanel=close;
}());
