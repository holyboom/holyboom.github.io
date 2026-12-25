/* Short main journey, opt-in depth. No audio policy, motion toggle or scroll hijack. */
(()=>{
 'use strict';
 const library=document.getElementById('skill-library'),notes=document.getElementById('workbench-notes');if(!library)return;
 let refreshFrame=0,refreshes=0,pendingEl=null,lastHeight=document.documentElement.scrollHeight;
 window.ScrollTrigger?.addEventListener?.('refresh',()=>{lastHeight=document.documentElement.scrollHeight;});
 document.addEventListener('holymind:layout-refreshed',()=>{lastHeight=document.documentElement.scrollHeight;});
 const refresh=el=>{
  const target=el&&el.nodeType===1?el:library;
  if(!pendingEl||target.compareDocumentPosition(pendingEl)&Node.DOCUMENT_POSITION_FOLLOWING)pendingEl=target;
  if(refreshFrame)return;
  refreshFrame=requestAnimationFrame(()=>{
   refreshFrame=0;const node=pendingEl;pendingEl=null;
   const h=document.documentElement.scrollHeight;
   if(!window.ScrollTrigger||Math.abs(h-lastHeight)<=1)return;
   if(window.HolyMindRefreshFrom){if(window.HolyMindRefreshFrom(node))refreshes++;}
   else{lastHeight=h;window.ScrollTrigger.refresh();refreshes++;}
  });
 };
 library.addEventListener('toggle',e=>refresh(e.currentTarget));notes?.addEventListener('toggle',e=>refresh(e.currentTarget));document.getElementById('brief-drawer')?.addEventListener('toggle',e=>refresh(e.currentTarget));
 document.getElementById('close-skill-library')?.addEventListener('click',()=>{
  window.HolyMindScrollSound?.suppressForNavigation();library.open=false;
  const summary=library.querySelector(':scope>summary');summary.focus({preventScroll:true});summary.scrollIntoView({behavior:'instant',block:'center'});refresh(library);
 });
 // Older section links/externally supplied hashes still reach the optional content.
 function exposeHash(){
  let id;try{id=decodeURIComponent(location.hash.slice(1));}catch(_){return;}
  const el=id&&document.getElementById(id);if(!el)return;
  for(let p=el.parentElement;p;p=p.parentElement)if(p.tagName==='DETAILS')p.open=true;
 }
 addEventListener('hashchange',exposeHash);exposeHash();
 document.querySelectorAll('[data-explore-category]').forEach(a=>a.addEventListener('click',()=>{library.open=true;refresh(library);}));
 window.HolyMindEdit=Object.freeze({version:'edited-journey-v27',snapshot:()=>({libraryOpen:library.open,notesOpen:!!notes?.open,refreshes,story:'hero → orbit → assembly → question → skills → practice → Boom → contact',removedCapabilities:0})});
})();
