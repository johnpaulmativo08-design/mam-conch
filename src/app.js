// ================= Render =================
const app=document.getElementById('app');
const VIEW={dashboard,attention,borrowing:checkout,returning:checkin,loans:loansView,books:catalog,students,clearance:clearanceView,obligations,history:historyView,reports,integration,settings};
function render(){
 const ae=document.activeElement,fid=ae&&ae.id,pos=ae&&ae.selectionStart;
 let html=!S.authed?loginView():shell((['borrowing','students','clearance'].includes(S.view)?sisBanner():'')+(VIEW[S.view]||dashboard)());
 if(S.modal)html+=S.modal.html();
 if(S.toast)html+=`<div class="toast ${S.toast.k||''}" role="status" aria-live="polite"><div style="flex:1"><b>${S.toast.title}</b><p>${S.toast.msg}</p></div><button class="iconbtn" data-a="toastx" aria-label="Dismiss notification">${ic('x',16)}</button></div>`;
 app.className=S.demo?'demo-on':'';app.innerHTML=html;
 if(fid){const el=document.getElementById(fid);if(el&&(el.tagName==='INPUT'||el.tagName==='TEXTAREA')&&!el.disabled){el.focus({preventScroll:true});try{if(pos!=null)el.setSelectionRange(pos,pos)}catch(e){}}}
}
function openModal(fn){S.modal={html:fn};render();const f=app.querySelector('.modal input:not([disabled]),.modal select,.modal textarea,.modal .modal-f .btn-pri,.modal button');if(f)f.focus()}
function closeModal(){S.modal=null;render()}
const val=id=>{const e=document.getElementById(id);return e?e.value.trim():''};
const focusId=id=>setTimeout(()=>{const e=document.getElementById(id);if(e)e.focus()},0);
function setPath(p,v){const k=p.split('.');if(k.length===1)S[k[0]]=v;else S[k[0]][k[1]]=v}

// ================= Circulation logic =================
function coFind(q){
 const C=S.co;q=(q!=null?q:val('co-q')).trim();C.q=q;C.err='';C.matches=[];
 if(!q){C.phase='nf';render();focusId('co-q');return}
 const ids=sids();let m=ids.filter(id=>id===q);if(!m.length)m=ids.filter(id=>st(id).name.toLowerCase().includes(q.toLowerCase()));
 if(!m.length&&/^\d{9}$/.test(q)&&sisLive()){coLookup(q);return}
 if(!m.length&&/^\d{9}$/.test(q)){C.phase='busy';C.sid=null;render();setTimeout(()=>{log('GET','/api/students/'+q,'404',140);C.phase='nf';render();focusId('co-q')},700);return}
 if(!m.length){C.phase='nf';C.sid=null;render();focusId('co-q');return}
 if(m.length>1){C.phase='pick';C.matches=m;C.sid=null;render();return}
 coLookup(m[0]);
}
function coLookup(id){
 const C=S.co;C.phase='busy';C.sid=null;C.pending=id;C.q=id;render();
 if(sisLive()){sisFetchOne(id).then(s=>{if(C.pending!==id)return;if(!s){C.phase='nf';render();focusId('co-q');return}C.sid=id;C.phase='ok';const e=eligibility(id);if(e.ok&&C.picks.length>e.left)C.picks=C.picks.slice(0,e.left);render();if(e.ok)focusId('co-bq')}).catch(e=>{if(C.pending!==id)return;C.phase='fail';C.err=sisErr(e);render()});return}
 setTimeout(()=>{const p='/api/students/'+id;if(C.outage){log('GET',p,'504',10000);C.phase='fail';C.outage=false;render();return}
  log('GET',p,'200',230);D.sisSeen[id]=TODAY+', '+stamp();C.sid=id;C.phase='ok';const e=eligibility(id);if(e.ok&&C.picks.length>e.left)C.picks=C.picks.slice(0,e.left);render();if(e.ok)focusId('co-bq')},800);
}
function coSave(){
 const C=S.co;S.modal=null;if(C.saving)return;C.saving=true;render();
 if(CLOUD&&!C.fail){cloudBorrow();return}
 setTimeout(()=>{C.saving=false;if(C.fail){C.result={ok:false};render();return}
  const items=C.picks.map(id=>{const b=bk(id),tx='TX-2026-0'+(D.seq.tx++),copy='C-0'+(b.total-b.avail+1);b.avail--;D.loans.push({tx,sid:C.sid,book:b.id,copy,out:TODAY,due:DUE,late:0});return {tx,book:b.id,copy}});
  C.result={ok:true,items,time:stamp()};toast('','Borrowing recorded',plural(items.length,'book')+' issued to '+esc(st(C.sid).name)+', due '+DUE+'.');render();window.scrollTo(0,0)},700);
}
function ciFind(){
 const R=S.ci,q=val('ci-q');R.q=q;R.matches=[];R.err='';const ql=q.toLowerCase();
 if(!q){R.phase='nf';render();focusId('ci-q');return}
 let m=D.loans.filter(l=>l.tx.toLowerCase()===ql||l.book.toLowerCase()===ql||l.sid===q);
 if(!m.length)m=D.loans.filter(l=>(st(l.sid).name+' '+bk(l.book).title+' '+l.tx).toLowerCase().includes(ql));
 if(!m.length){R.phase='nf';R.tx=null;render();focusId('ci-q');return}
 if(m.length>1){R.phase='pick';R.matches=m.map(l=>l.tx);R.tx=null;render();return}
 R.phase='idle';R.tx=m[0].tx;R.cond=null;R.notes='';render();
}
function ciSave(){
 const R=S.ci;S.modal=null;if(R.saving)return;R.saving=true;render();
 if(CLOUD){cloudReturn();return}
 setTimeout(()=>{const l=D.loans.find(x=>x.tx===R.tx),b=bk(l.book);
  D.loans=D.loans.filter(x=>x!==l);const resolved=[];D.obl.forEach(o=>{if(o.loan===l.tx&&o.status==='Pending'){o.status='Resolved';o.action='Book returned on '+TODAY+'.';resolved.push(o.id)}});
  let newOb=null;if(R.cond==='Good')b.avail++;else{newOb='OB-00'+(D.seq.ob++);D.obl.unshift({id:newOb,sid:l.sid,book:l.book,type:R.cond+' Book',due:TODAY,status:'Pending',action:R.cond==='Damaged'?'Settle the repair cost or replace the copy. Notes: '+R.notes.trim():'Replace the book or settle its replacement cost at the cashier.'})}
  D.history.unshift({tx:l.tx,sid:l.sid,book:l.book,type:R.cond==='Good'?'Returned':R.cond,out:l.out,date:TODAY});
  R.result={tx:l.tx,rt:'RT-2026-0'+(D.seq.rt++),sid:l.sid,book:l.book,copy:l.copy,cond:R.cond,late:l.late,time:stamp(),resolved,newOb};R.saving=false;
  toast(newOb?'a':'',newOb?'Obligation created':'Book returned',newOb?esc(st(l.sid).name)+' now has a pending '+R.cond.toLowerCase()+'-book obligation.':esc(b.title)+' is back on shelf '+b.shelf+'.');render();window.scrollTo(0,0)},500);
}
function returnLoan(l){D.loans=D.loans.filter(x=>x!==l);bk(l.book).avail++;D.history.unshift({tx:l.tx,sid:l.sid,book:l.book,type:'Returned',out:l.out,date:TODAY})}
function resolveOb(id){if(CLOUD){cloudResolve(id);return}const o=D.obl.find(x=>x.id===id);if(!o||o.status!=='Pending')return;o.status='Resolved';if(o.loan){const l=D.loans.find(x=>x.tx===o.loan);if(l)returnLoan(l);o.action='Book returned on '+TODAY+'.'}else o.action='Settled on '+TODAY+' (recorded by '+ME.name+').';toast('','Obligation resolved',o.id+' for '+esc(st(o.sid).name)+' is resolved.'+(syncState(o.sid)!=='Up to date'?' Send the updated clearance to the SIS.':''))}

// ================= Actions =================
const A={
 go(v){S.cat.detail=null;S.stu.profile=null;if(S.ci.result)S.ci=blankCi();if(S.co.result)S.co=blankCo();S.modal=null;go(v)},
 filtergo(v){const[p,f]=v.split('|');if(p==='loans')S.lo.st=f;if(p==='history')S.hi.type=f;if(p==='clearance'){S.cl.sync=f;S.cl.dec='All'}S.pg={};A.go(p)},
 clfilter(v){S.cl.sync=v;if(v==='All')S.cl.dec='All';S.pg={};S.modal=null;if(S.view!=='clearance')A.go('clearance');else render()},
 cldec(v){S.cl.dec=v;S.cl.sync='All';S.pg={};render()},
 pop(v){S.pop=S.pop===v?null:v;S.menu=null;render()},
 menu(v){S.menu=S.menu===v?null:v;S.pop=null;render()},
 desktab(v){S.desk.tab=v;render();focusId('desk-q')},
 navopen(){S.navOpen=true;render();const n=app.querySelector('.side .nav');if(n)n.focus()},navclose(){S.navOpen=false;render()},
 collapse(){S.collapsed=!S.collapsed;render()},
 logout(){if(CLOUD)sb.auth.signOut();S.authed=false;S.pop=null;S.login.busy=false;S.login.err='';S.login.pw='';S.login.show=false;render()},
 pwshow(){S.login.email=val('le');S.login.pw=document.getElementById('lp').value;S.login.show=!S.login.show;render();focusId('lp')},
 forgoton(){S.login.forgot=true;S.login.sent=false;render()},forgotoff(){S.login.forgot=false;render()},
 toastx(){S.toast=null;render()},close:closeModal,
 sort(v){const[id,i]=v.split('|'),s=S.sort[id];S.sort[id]=s&&s.i===+i?{i:+i,d:-s.d}:{i:+i,d:1};render()},
 pg(v){const[id,p]=v.split('|');S.pg[id]=Math.max(1,+p);render()},
 // check out
 newbor(v){S.co=blankCo();const b=v&&bk(v);if(b&&b.avail)S.co.picks=[v];S.cat.detail=null;S.modal=null;go('borrowing');focusId('co-q')},
 borfor(sid){S.co=blankCo();S.stu.profile=null;S.modal=null;go('borrowing');coLookup(sid)},
 copick(id){S.co.matches=[];coLookup(id)},coretry(){coLookup(S.co.pending)},
 cooutage(){S.co.outage=!S.co.outage;render()},cofail(){S.co.fail=!S.co.fail;render()},
 cochange(){const p=S.co.picks;S.co=blankCo();S.co.picks=p;render();focusId('co-q')},
 coadd(id){const C=S.co,b=bk(id),e=C.sid&&eligibility(C.sid);if(!e||!e.ok||!b.avail||C.picks.includes(id))return;if(activeLoans(C.sid).some(l=>l.book===id)){C.err=esc(st(C.sid).name)+' already has a copy of '+esc(b.title)+'. A student can borrow only one copy of each book.';render();return}if(C.picks.length>=e.left){C.err='Limit reached: '+esc(st(C.sid).name)+' can borrow '+plural(e.left,'more book')+'.';render();return}C.picks.push(id);C.err='';render()},
 coremove(id){S.co.picks=S.co.picks.filter(x=>x!==id);S.co.err='';render()},
 coconfirm(){const C=S.co,s=st(C.sid);openModal(()=>confirmModal('Confirm borrowing?',`<p style="margin:0">Issue ${plural(C.picks.length,'book')} to <b>${esc(s.name)}</b> (${C.sid}), due <b>${DUE}</b>:</p><ul class="plain">${C.picks.map(id=>`<li>${esc(bk(id).title)} <span class="muted">· ${id}</span></li>`).join('')}</ul><p class="muted" style="margin:0">Copies on the shelf go down by one for each title.</p>`,'Confirm borrowing','cosave'))},
 cosave:coSave,coback(){S.co.result=null;render()},coretrysave(){S.co.fail=false;S.co.result=null;coSave()},
 coreset(){S.co=blankCo();render();focusId('co-q')},
 // check in
 retopen(tx){S.ci=blankCi();S.ci.tx=tx;S.modal=null;S.pop=null;S.stu.profile=null;go('returning')},
 ciselect(tx){S.ci.tx=tx;S.ci.cond=null;S.ci.notes='';S.ci.err='';S.ci.phase='idle';render();window.scrollTo(0,0)},
 cicond(c){S.ci.cond=c;S.ci.err='';render();if(c==='Damaged')focusId('ci-notes')},
 ciconfirm(){const R=S.ci;if(R.cond==='Damaged'&&!R.notes.trim()){R.err='Describe the damage so the obligation is clear to the borrower.';render();focusId('ci-notes');return}
  if(R.cond==='Good'){ciSave();return}const l=D.loans.find(x=>x.tx===R.tx),b=bk(l.book),s=st(l.sid);
  openModal(()=>confirmModal(R.cond==='Damaged'?'Record a damaged return?':'Record this book as missing?',`<p style="margin:0">${esc(b.title)} (copy ${l.copy}) from <b>${esc(s.name)}</b>.</p><p style="margin:0">${R.cond==='Damaged'?'A Damaged Book obligation is created and the copy is set aside for repair.':'The copy is removed from stock and a Missing Book obligation is created.'} ${esc(s.name)} cannot borrow until it is settled.</p>`,R.cond==='Damaged'?'Record damaged return':'Record as missing','cisave',R.cond==='Damaged'?'a':'r'))},
 cisave:ciSave,ciback(){S.ci=blankCi();render();focusId('ci-q')},cinext(){S.ci=blankCi();render();focusId('ci-q')},
 txmodal(tx){openModal(()=>txModal(tx))},
 // catalog
 catback(){S.cat.detail=null;render()},catclear(){S.cat={q:'',cat:'All',av:'All',detail:null};render()},
 bookview(id){S.modal=null;S.cat.detail=id;S.gq='';if(S.view!=='books')go('books');else{render();window.scrollTo(0,0)}},
 bookform(id){S.bookEdit=id||null;openModal(()=>bookModal(S.bookEdit))},
 bookcancel(){if(S.bookEdit&&dirty()){S.editVals={};['title','author','isbn','pub','year','cat','total','shelf','desc'].forEach(k=>S.editVals[k]=val('f_'+k));S.modal={html:()=>confirmModal('Discard changes?','<p style="margin:0">Your edits to '+esc(bk(S.bookEdit).title)+' will not be saved.</p>','Discard changes','discard','r','bookreopen','Keep editing')};render()}else closeModal()},
 discard(){S.editVals=null;closeModal()},
 bookreopen(){openModal(()=>bookModal(S.bookEdit));const v=S.editVals||{};Object.keys(v).forEach(k=>{const e=document.getElementById('f_'+k);if(e)e.value=v[k]})},
 booksave(id){const f={};['title','author','isbn','pub','year','cat','total','shelf','desc'].forEach(k=>f[k]=val('f_'+k));const err={};
  ['title','author','isbn','shelf'].forEach(k=>{if(!f[k])err[k]='Required.'});if(!f.cat)err.cat='Choose a subject.';if(!/^\d+$/.test(f.total)||+f.total<1)err.total='Enter a whole number of copies (1 or more).';
  if(f.year&&!/^\d{4}$/.test(f.year))err.year='Enter a four-digit year.';
  if(f.isbn&&D.books.some(b=>b.isbn===f.isbn&&b.id!==id))err.isbn='This ISBN is already in the catalog.';
  if(id){const b=bk(id),out=b.total-b.avail;if(!err.total&&+f.total<out)err.total='At least '+out+' copies are on loan or out of circulation.'}
  if(Object.keys(err).length){S.modal.err=err;render();Object.keys(f).forEach(k=>{const e=document.getElementById('f_'+k);if(e&&f[k])e.value=f[k]});const first=document.getElementById('f_'+Object.keys(err)[0]);if(first)first.focus();return}
  if(CLOUD){cloudSaveBook(id,f);return}
  if(id){const b=bk(id),diff=(+f.total)-b.total;Object.assign(b,{title:f.title,author:f.author,isbn:f.isbn,pub:f.pub,year:+f.year||b.year,cat:f.cat,shelf:f.shelf,desc:f.desc||b.desc,total:+f.total});b.avail=Math.max(0,b.avail+diff);closeModal();toast('','Record updated',esc(b.title)+' · '+b.total+' copies ('+b.avail+' on shelf).');render()}
  else{const nid='BK-'+(10820+D.books.length*7);D.books.unshift({id:nid,title:f.title,author:f.author,isbn:f.isbn,pub:f.pub,year:+f.year||'',cat:f.cat,shelf:f.shelf,desc:f.desc,total:+f.total,avail:+f.total,color:'#527A9B'});S.cat.q='';closeModal();toast('','Book added',nid+' · '+esc(f.title)+' ('+f.total+' copies) is in the catalog.');render()}},
 bookarchive(id){const b=bk(id),out=D.loans.filter(l=>l.book===id);if(out.length){toast('r','Cannot archive yet',plural(out.length,'copy','copies')+' of '+esc(b.title)+' '+(out.length===1?'is':'are')+' on loan. Check '+(out.length===1?'it':'them')+' in first.');render();return}
  openModal(()=>confirmModal('Archive '+esc(b.title)+'?','<p style="margin:0">The title is removed from borrowing and the active catalog. Its copies, transaction history and reports stay available, and you can restore it later.</p>','Archive record','bookarchiveok','a'))},
 bookarchiveok(){if(CLOUD){cloudArchive(S.cat.detail,true);return}const b=bk(S.cat.detail);b.archived=true;b.archivedOn=TODAY;S.co.picks=S.co.picks.filter(x=>x!==b.id);S.modal=null;toast('','Record archived',esc(b.title)+' is archived. Its history is kept.');render()},
 bookrestore(id){if(CLOUD){cloudArchive(id,false);return}const b=bk(id);b.archived=false;delete b.archivedOn;toast('','Record restored',esc(b.title)+' is active again.');render()},
 // students & clearance
 stuopen(sid){S.modal=null;S.pop=null;S.gq='';S.stu.profile=sid;S.stu.ref='idle';if(S.view!=='students')go('students');else{render();window.scrollTo(0,0)}},
 stuback(){S.stu.profile=null;render()},stusim(v){S.stu.sim=v;render()},
 sturefresh(){const sid=S.stu.profile,U=S.stu;U.ref='busy';render();setTimeout(()=>{const p='/api/students/'+sid;if(U.sim==='fail'){log('GET',p,'504',10000);U.ref='fail';U.sim='normal';toast('r','The SIS is not responding','Showing the last retrieved details. Try again in a moment.')}else if(U.sim==='unauth'){log('GET',p,'401',60);U.ref='unauth';U.sim='normal';toast('r','The SIS rejected the request','The library’s API key may have expired.')}else{log('GET',p,'200',220);D.sisSeen[sid]=TODAY+', '+stamp();U.ref='idle';toast('','Student details refreshed','Retrieved from the Student Information System.')}render()},900)},
 openob(id){S.pop=null;openModal(()=>obModal(id))},
 obresolveask(id){const o=D.obl.find(x=>x.id===id);S.resolving=id;S.modal={html:()=>confirmModal('Mark '+o.id+' as resolved?',`<p style="margin:0">Record that <b>${esc(st(o.sid).name)}</b> has settled this ${o.type.toLowerCase()} (${esc(bk(o.book).title)}).${o.loan?' The book is recorded as returned in good condition.':''}</p>`,'Mark resolved','obresolve')};render()},
 obresolve(){resolveOb(S.resolving);S.modal=null;render()},obreset(){S.ob={st:'All',type:'All',q:''};render()},
 clsim(v){S.sendSim=v;render()},
 sisout(){sisSignOut()},sisretry(){sisConnect()},sisreload(){if(sisLive())sisConnect().then(()=>{if(sisLive())toast('','Students reloaded',plural(SIS.count,'student')+' loaded from the SIS.')})},
 clsend(sid){if(!sid||S.send[sid]==='busy')return;S.pop=null;S.send[sid]='busy';render();
  if(sisLive()){const dec=clearance(sid).decision,prev=sisStatus(sid);S.sendErr=S.sendErr||{};sisSend(sid,dec).then(r=>{const t=r.time||sisTime(new Date());D.sent[sid]={status:dec,time:t};D.sisLog.unshift({sid,prev,next:dec,time:t});D.clearLog.unshift({sid,time:t,res:dec});if(CLOUD){cloudLogSend(sid,'sent',200);return}S.send[sid]='idle';toast('','Sent to the SIS',esc(st(sid).name)+' now shows '+dec+' in the Student Information System.');render()}).catch(e=>{S.sendErr[sid]=sisErr(e);S.send[sid]=/refused/.test(S.sendErr[sid])?'unauth':'fail';if(CLOUD)sisSaveBorrower(sid).then(()=>rpc('record_clearance_send',{p_student_id:sid,p_result:S.send[sid]==='unauth'?'rejected':'failed',p_http_code:S.send[sid]==='unauth'?403:0})).catch(()=>{});toast('r','Clearance not sent',esc(S.sendErr[sid]));render()});return}
  setTimeout(()=>{const p='/api/sis/library-clearances';if(S.sendSim==='fail'){log('POST',p,'504',10000);S.send[sid]='fail';S.sendSim='normal';if(CLOUD)cloudLogSend(sid,'failed',504);toast('r','Clearance not sent','The SIS did not respond. '+esc(st(sid).name)+'’s result was not delivered; send it again.')}else if(S.sendSim==='unauth'){log('POST',p,'401',60);S.send[sid]='unauth';S.sendSim='normal';if(CLOUD)cloudLogSend(sid,'rejected',401);toast('r','Clearance rejected','The SIS rejected the update (401).')}else if(CLOUD){log('POST',p,'200',200);cloudLogSend(sid,'sent',200);return}else{log('POST',p,'200',200);const dec=clearance(sid).decision,t=TODAY+', '+stamp(),prev=sisStatus(sid);D.sent[sid]={status:dec,time:t};D.sisLog.unshift({sid,prev,next:dec,time:t});D.clearLog.unshift({sid,time:t,res:dec});S.send[sid]='idle';toast('','Sent to the SIS',esc(st(sid).name)+' now shows '+dec+' in the Student Information System.')}render()},1000)},
 // reports, settings
 reptype(t){S.rep.type=t;render()},
 export(){toast('b','Export prepared',S.rep.type+' report'+(S.rep.type==='Borrowing'?', '+S.rep.from+' to '+S.rep.to:'')+'. CSV download is simulated in this prototype.');render()},
 ntog(k){S.set.notif[k]=!S.set.notif[k];toast('','Preference saved','Notification setting updated.');render()},
 saveprof(){toast('','Profile saved','Your account details were updated.');render()},
 testapi(){S.apiTest='busy';render();setTimeout(()=>{S.apiTest='ok';log('GET','/api/health','200',120);toast('','Connection OK','The SIS answered in 120 ms.');render()},900)},
 // SIS demo
 sistab(t){S.sis.tab=t;S.sis.sid=null;S.navOpen=false;render();window.scrollTo(0,0)},sisopen(id){S.sis.sid=id;render();window.scrollTo(0,0)},
};
function dirty(){const b=bk(S.bookEdit);return ['title','author','isbn','shelf'].some(k=>val('f_'+k)!==String(b[k]))||val('f_total')!==String(b.total)}

// ================= Events =================
document.addEventListener('click',e=>{
 const el=e.target.closest('[data-a]');
 let changed=false;
 if(S.pop&&!e.target.closest('.pop')&&!(el&&el.dataset.a==='pop')){S.pop=null;changed=true}
 if(S.gqOpen&&!e.target.closest('.gs')){S.gqOpen=false;changed=true}
 if(S.menu&&!e.target.closest('.tg')){S.menu=null;changed=true}
 if(!el||el.tagName==='FORM'){if(changed)render();return}
 if(el.dataset.a==='scrim'){if(e.target===el)closeModal();return}
 if(el.tagName==='BUTTON'&&el.type==='submit'&&el.form)return;
 if(el.closest('.sres')){S.gq='';S.gqOpen=false}
 const f=A[el.dataset.a];if(f){e.preventDefault();f(el.dataset.v,el,e)}else if(changed)render();
});
document.addEventListener('keydown',e=>{
 const typing=/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName);
 if(e.key==='/'&&!typing&&S.authed&&!S.modal){e.preventDefault();const g=document.getElementById('gq');if(g){g.focus();g.select()}return}
 if(e.key==='Escape'&&S.menu){S.menu=null;render();return}
 if(e.key==='Escape'){if(S.modal)closeModal();else if(S.pop){S.pop=null;render()}else if(S.gqOpen){S.gqOpen=false;render()}else if(S.navOpen){S.navOpen=false;render()}return}
 if(e.key==='Enter'&&e.target.matches('tr[data-a]')){e.preventDefault();e.target.click()}
});
document.addEventListener('submit',e=>{
 e.preventDefault();const a=e.target.dataset.a;
 if(a==='login'){const L=S.login;L.email=val('le');L.pw=document.getElementById('lp').value;L.err='';if(!L.email||!L.pw){L.err='Enter your email and password.';render();return}if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(L.email)){L.err='Enter a complete email address, for example name@sinag.edu.ph.';render();focusId('le');return}L.busy=true;render();if(CLOUD){cloudSignIn(L.email,L.pw).then(()=>{L.busy=false;L.pw='';let h=location.hash.slice(1);go(VIEWS.includes(h)?h:'dashboard')}).catch(e=>{L.busy=false;L.err=e.message;render();focusId('lp')});return}setTimeout(()=>{L.busy=false;if(L.email.toLowerCase()!=='librarian@sinag.edu.ph'||L.pw!=='demo1234'){L.err='The email or password is incorrect. Try again or reset your password.';render();focusId('lp');return}S.authed=true;let h=location.hash.slice(1);go(VIEWS.includes(h)?h:'dashboard')},700)}
 if(a==='newpw'){const L=S.login,p1=document.getElementById('np1').value,p2=document.getElementById('np2').value;L.err='';if(p1.length<8){L.err='Use at least 8 characters.';render();return}if(p1!==p2){L.err='The two passwords do not match.';render();return}L.busy=true;render();sb.auth.updateUser({password:p1}).then(async({data,error})=>{L.busy=false;if(error){L.err=error.message;render();return}L.recovery=false;try{await afterAuth(data.user);toast('','Password updated','You are signed in.');go('dashboard')}catch(e){L.err=e.message;render()}})}
 if(a==='forgot'){if(CLOUD){const em=val('fe');S.login.email=em;sb.auth.resetPasswordForEmail(em,{redirectTo:location.origin+location.pathname}).then(({error})=>{if(error)toast('r','Could not send the link',esc(error.message));else S.login.sent=true;render()});return}S.login.sent=true;render()}
 if(a==='sisin'){SIS.f.email=val('sis-e');SIS.f.pw=document.getElementById('sis-p').value;sisSignIn()}
 if(a==='gsearch'){const h=searchHits(S.gq);if(h&&h.n){const t=h.s[0]?['stuopen',h.s[0]]:h.b[0]?['bookview',h.b[0].id]:['retopen',h.l[0].tx];S.gq='';S.gqOpen=false;A[t[0]](t[1])}}
 if(a==='deskgo'){const q=val('desk-q'),T=S.desk.tab,exact=sids().find(id=>id===q);
  if(T==='borrow'){S.co=blankCo();go('borrowing');if(q)coFind(q);else focusId('co-q')}
  else if(T==='return'){S.ci=blankCi();go('returning');if(q){document.getElementById('ci-q').value=q;ciFind()}else focusId('ci-q')}
  else if(T==='student'){if(exact){A.stuopen(exact)}else{S.stu.q=q;S.stu.profile=null;S.pg={};go('students')}}
  else if(T==='catalog'){S.cat.q=q;S.cat.detail=null;S.pg={};go('books')}
  else{if(exact){A.stuopen(exact)}else{S.cl.q=q;S.cl.dec='All';S.cl.sync='All';S.pg={};go('clearance')}}}
 if(a==='cofind')coFind();
 if(a==='cifind')ciFind();
 if(a==='repapply'){const f=val('rf'),t=val('rt');if(!f||!t||f>t){toast('r','Check the period','The start date must be on or before the end date.');render();return}S.rep.from=f;S.rep.to=t;S.pg={};toast('','Period applied',S.rep.type+' report updated.');render()}
});
document.addEventListener('input',e=>{const p=e.target.dataset.live;if(!p)return;setPath(p,e.target.value);if(p==='co.q'&&S.co.phase==='nf')S.co.phase='idle';if(p==='gq')S.gqOpen=true;else S.pg={};render()});
document.addEventListener('change',e=>{const p=e.target.dataset.sel;if(!p)return;setPath(p,e.target.value);S.pg={};render()});
window.addEventListener('hashchange',()=>{const h=location.hash.slice(1);if(S.authed&&VIEWS.includes(h)&&h!==S.view)A.go(h)});
if(CLOUD)bootCloud();
render();
sisBoot();
// ---- Newer version check ----
// GitHub Pages lets browsers keep an old copy of the page for ~10 minutes. Each build writes version.json; when it
// differs from this page's LMS_BUILD, the page reloads itself (on open, when the tab comes back, every 5 minutes).
// It never reloads in the middle of work (books picked, a save running, a dialog open): it shows a note instead.
async function verCheck(boot){if(!window.LMS_BUILD||location.protocol==='file:')return;
 try{const r=await fetch('version.json?t='+Date.now(),{cache:'no-store'});if(!r.ok)return;const v=(await r.json()).build;if(!v||v===window.LMS_BUILD)return;
  const k='sinag-lms-reload-'+v;if(sessionStorage.getItem(k))return; // already reloaded once for this version: no loop
  const busy=S.modal||S.co.picks.length||S.co.saving||Object.values(S.send).includes('busy');
  if(!boot&&busy){if(S.verNote!==v){S.verNote=v;toast('','A newer version of the site is ready','Finish what you are doing, then reload the page (Ctrl+F5).');render()}return}
  sessionStorage.setItem(k,'1');const u=new URL(location.href);u.searchParams.set('v',v);location.replace(u.href)}catch(e){}}
verCheck(true);
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')verCheck()});
setInterval(()=>verCheck(),5*60*1000);
