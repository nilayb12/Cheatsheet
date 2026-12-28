/* theme.js — light/dark switch. Remembers your choice; until you make one, follows the system.
   The same file is used by both sheets, except for KEY. */
(function(){
'use strict';
var KEY='spark-theme';
var system=matchMedia('(prefers-color-scheme: light)');
function saved(){ try{return localStorage.getItem(KEY);}catch(e){return null;} }
function apply(theme){
  document.body.classList.toggle('light',theme==='light');
  ['theme-input','theme-input-mob'].forEach(function(id){
    var box=document.getElementById(id);
    if(box) box.checked=theme!=='light';        // checked = night
  });
  var label=document.getElementById('mob-theme-label');
  if(label) label.textContent=theme==='light'?'Light mode':'Dark mode';
}
function current(){ return saved()||(system.matches?'light':'dark'); }
// This script runs at the end of <body>, so the theme is set before the first paint.
// .preload stops the switch from animating while the page loads.
document.body.classList.add('preload');
apply(current());
requestAnimationFrame(function(){requestAnimationFrame(function(){document.body.classList.remove('preload');});});
document.addEventListener('change',function(e){
  if(!/^theme-input/.test(e.target.id)) return;
  var theme=e.target.checked?'dark':'light';
  try{localStorage.setItem(KEY,theme);}catch(err){}
  apply(theme);
});
system.addEventListener('change',function(){ if(!saved()) apply(current()); });
addEventListener('storage',function(e){ if(e.key===KEY) apply(current()); });   // other open tabs
}());
