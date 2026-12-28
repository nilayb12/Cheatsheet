/* layout.js — pages, sidebar, mobile menu and loading of the card data.
   The same file is used by the Python and PySpark sheets: change one, copy it to the other.
   Pages come from the .page-panel blocks in index.html. */
(function(){
'use strict';
var PAGES=[].map.call(document.querySelectorAll('.page-panel'),function(p){return p.id.replace('page-','');});
var SAVED='page:'+location.pathname;              // each sheet remembers its own page
var $=function(id){return document.getElementById(id);};
function all(sel,fn){ document.querySelectorAll(sel).forEach(fn); }

/* ── Card data: one file per page, loaded when needed ── */
var state={};                                   // page → 'loading' | 'ready'
function loadPageCards(page){
  if(state[page]||PAGES.indexOf(page)<0) return;
  state[page]='loading';
  var s=document.createElement('script');
  s.src='data/cards-'+page+'.js';
  s.onload=function(){ state[page]='ready'; document.dispatchEvent(new Event('cards-loaded')); };
  s.onerror=function(){ state[page]=''; s.remove(); };       // allows another try
  document.head.appendChild(s);
}
window.loadPageCards=loadPageCards;
window.loadAllCards=function(){ PAGES.forEach(loadPageCards); };

/* ── Pages: #page-core, #s-strings and #c-lists all work as links ── */
function showPage(page){
  loadPageCards(page);
  document.body.dataset.page=page;              // lets base.css colour a page differently
  all('.page-panel',function(p){p.classList.toggle('active',p.id==='page-'+page);});
  all('.page-tab,.nav-page-btn',function(a){
    if(a.dataset.page===page) a.setAttribute('aria-current','page'); else a.removeAttribute('aria-current');
  });
  all('.nav-page-links,.hdr-badge',function(l){l.hidden=l.dataset.page!==page;});
  try{sessionStorage.setItem(SAVED,page);}catch(e){}
}
// keepScroll (search): only change the page. Otherwise also change the address.
function switchPage(page,keepScroll){
  showPage(page);
  if(keepScroll) return;
  if(location.hash!=='#page-'+page) history.pushState(null,'','#page-'+page);
  scrollTo(0,0);
}
window.switchPage=switchPage;
function target(hash){
  var el=hash&&hash.length>1&&$(hash.slice(1));
  var panel=el&&el.closest('.page-panel');
  return panel?{page:panel.id.replace('page-',''),el:el}:null;
}
var firstPage=PAGES[0];
function followHash(){
  window.closePanel();
  var t=target(location.hash);
  showPage(t?t.page:firstPage);
  if(!t||t.el.classList.contains('page-panel')) return scrollTo(0,0);
  t.el.scrollIntoView();
  if(t.el.classList.contains('card')) window.flashCard(t.el);
}

/* ── Sidebar, mobile menu, header and scrollbar size ── */
function toggleNav(){
  var closed=document.body.classList.toggle('nav-collapsed');
  $('sidebar').classList.toggle('collapsed',closed);
  $('nav-toggle').setAttribute('aria-expanded',!closed);
}
function menu(open){
  if(open){
    // Same links as the sidebar
    var nav=$('mob-nav'); nav.innerHTML=$('nav-body').innerHTML; nav.scrollTop=0;
    $('mob-drawer').classList.add('open'); $('mob-overlay').classList.add('open');
    $('mob-drawer').inert=false; $('mob-drawer-close').focus();
  } else if($('mob-drawer').classList.contains('open')){
    $('mob-drawer').classList.remove('open'); $('mob-overlay').classList.remove('open');
    $('mob-drawer').inert=true; $('mob-drawer-btn').focus({preventScroll:true});
  }
  $('mob-drawer-btn').setAttribute('aria-expanded',open);
  document.documentElement.classList.toggle('menu-open',open);
}
function measure(){
  var root=document.documentElement;
  root.style.setProperty('--header-h',document.querySelector('#chrome>header').offsetHeight+'px');
  if(!root.matches('.popup-open,.menu-open')) root.style.setProperty('--scrollbar',innerWidth-root.clientWidth+'px');
}
document.addEventListener('DOMContentLoaded',function(){
  try{firstPage=sessionStorage.getItem(SAVED)||PAGES[0];}catch(e){}
  if(PAGES.indexOf(firstPage)<0) firstPage=PAGES[0];
  measure();
  if(target(location.hash)) followHash(); else showPage(firstPage);
  measure();                                    // again: the page may now have a scrollbar
  // Show the right page before the browser jumps to the link's target
  document.addEventListener('click',function(e){
    var a=e.target.closest('a[href^="#"]'); if(!a) return;
    var t=target(a.getAttribute('href')); if(!t) return;
    showPage(t.page);
    if(a.closest('#mob-drawer')&&!a.classList.contains('nav-page-btn')) menu(false);
    else if(a.closest('#mob-drawer')) setTimeout(function(){menu(true);},0);   // show that page's links
    if(a.hash===location.hash) followHash();
  });
  $('nav-toggle').addEventListener('click',toggleNav);
  $('mob-drawer-btn').addEventListener('click',function(){menu(true);});
  $('mob-drawer-close').addEventListener('click',function(){menu(false);});
  $('mob-overlay').addEventListener('click',function(){menu(false);});
});
addEventListener('hashchange',followHash);
addEventListener('resize',measure);
document.addEventListener('keydown',function(e){
  if(e.key==='Escape') return menu(false);
  if(e.ctrlKey||e.metaKey||e.altKey||document.documentElement.classList.contains('popup-open')) return;
  if(/^(INPUT|TEXTAREA)$/.test(document.activeElement.tagName)&&document.activeElement.type!=='checkbox') return;
  if(e.key==='[') toggleNav();
  else if(PAGES[e.key-1]) switchPage(PAGES[e.key-1]);
});
}());
