// ================= Real database (Supabase) =================
// Used only when config.js has a Project URL and publishable key. Without them the
// page runs as the demo with sample records. All changes go through the database
// functions in database/02-rules.sql, which enforce the library rules; this file
// loads the records into the same shape the screens already use and reloads after
// every change.
const sb=CLOUD?window.supabase.createClient(CFG.supabaseUrl,CFG.supabaseKey):null;
const PAL=['#183451','#6B2F36','#2E3B33','#4B3F63','#264653','#6E3B2E','#3B4A2E','#5A4A2A','#527A9B','#5B3F2E'];
const dateD=d=>d.toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'});
const isoD=s=>s?dateD(new Date(s.length===10?s+'T00:00:00':s)):'';
const tsD=s=>{if(!s)return '';const d=new Date(s);return dateD(d)+', '+d.toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit',hour12:false})};
const COURSE_SHORT={'Information Technology':'BSIT','Computer Science':'BSCS','Psychology':'BS Psych','Hospitality Management':'BSHM','Business Administration':'BSBA','Civil Engineering':'BSCE','Information Systems':'BSIS'};
const shortCourse=c=>{const k=Object.keys(COURSE_SHORT).find(x=>c.endsWith(x));return k?COURSE_SHORT[k]:c.replace(/^Bachelor of Science in /,'BS ')};
const yearSort=y=>({'First Year':1,'Second Year':2,'Third Year':3,'Fourth Year':4,'Fifth Year':5,'Irregular':6}[y]||7);

async function loadAll(){
 const res=await Promise.all([
  sb.from('borrowers').select('student_id,full_name,course,year_level,enrollment_status,synced_at'),
  sb.from('books').select('*').order('id'),
  sb.from('copies').select('book_id,copy_code,status'),
  sb.from('loans').select('tx,student_id,borrowed_on,due_on,returned_on,return_condition,copies(book_id,copy_code)'),
  sb.from('obligations').select('*'),
  sb.from('clearance_sends').select('student_id,decision,result,sent_at').order('sent_at')]);
 const bad=res.find(r=>r.error);if(bad)throw new Error(bad.error.message);
 const [br,bks,cps,lns,obs,snd]=res.map(r=>r.data||[]);
 const today=new Date();today.setHours(0,0,0,0);
 TODAY=dateD(today);DUE=dateD(new Date(today.getTime()+LOAN_DAYS*864e5));
 // reports: default period ends today (the sample data's 16 Nov end only fits demo mode)
 if(S.rep.to==='2026-11-16')S.rep.to=ymd(TODAY);
 D.students={};D.sisSeen={};
 br.forEach(b=>{D.students[b.student_id]={name:b.full_name,course:b.course,short:shortCourse(b.course),year:yearSort(b.year_level),yl:b.year_level,status:b.enrollment_status};D.sisSeen[b.student_id]=tsD(b.synced_at)});
 const cp={};cps.forEach(c=>(cp[c.book_id]=cp[c.book_id]||[]).push(c));
 D.books=bks.map((b,i)=>{const c=(cp[b.id]||[]).filter(x=>x.status!=='withdrawn');return {id:b.id,title:b.title,author:b.author,isbn:b.isbn,cat:b.subject,pub:b.publisher||'',year:b.pub_year||'',shelf:b.shelf,desc:b.description||'',total:c.length,avail:c.filter(x=>x.status==='on_shelf').length,color:PAL[i%PAL.length],cover:COVERS[b.id],archived:!!b.archived_at,archivedOn:b.archived_at?isoD(b.archived_at):undefined}});
 D.loans=lns.filter(l=>!l.returned_on).map(l=>({tx:l.tx,sid:l.student_id,book:l.copies.book_id,copy:l.copies.copy_code,out:isoD(l.borrowed_on),due:isoD(l.due_on),late:Math.max(0,Math.round((today-new Date(l.due_on+'T00:00:00'))/864e5))})).sort((a,b)=>d2n(a.out)-d2n(b.out));
 D.history=lns.filter(l=>l.returned_on).map(l=>({tx:l.tx,sid:l.student_id,book:l.copies.book_id,type:{good:'Returned',damaged:'Damaged',missing:'Missing'}[l.return_condition],out:isoD(l.borrowed_on),date:isoD(l.returned_on)})).sort((a,b)=>d2n(b.date)-d2n(a.date));
 D.obl=obs.map(o=>({id:o.id,sid:o.student_id,book:o.book_id,type:o.type,due:isoD(o.due_on),status:o.status,loan:o.loan_tx||undefined,action:o.required_action})).sort((a,b)=>b.id.localeCompare(a.id));
 D.sent={};D.sisLog=[];D.clearLog=[];const last={};
 snd.forEach(s=>{if(s.result!=='sent')return;const t=tsD(s.sent_at);D.sisLog.unshift({sid:s.student_id,prev:last[s.student_id]||'Pending',next:s.decision,time:t});D.clearLog.unshift({sid:s.student_id,time:t,res:s.decision});last[s.student_id]=s.decision;D.sent[s.student_id]={status:s.decision,time:t}});
 sisAfterLoad();
}
async function rpc(name,args){const {data,error}=await sb.rpc(name,args);if(error)throw new Error(error.message);return data}
async function refresh(){try{await loadAll()}catch(e){toast('r','Could not reload records',esc(e.message))}render()}

// ---------- staff sign-in ----------
async function afterAuth(user){
 const {data,error}=await sb.from('staff').select('full_name,role').eq('user_id',user.id).maybeSingle();
 if(error)throw new Error(error.message);
 if(!data){await sb.auth.signOut();throw new Error('This account is not set up as library staff. Ask the library administrator to add it.')}
 ME={name:data.full_name,email:user.email,role:data.role==='admin'?'Administrator':'Librarian'};
 await loadAll();S.authed=true;S.rep.to=ymd(TODAY);S.rep.from=ymd(dateD(new Date(d2n(TODAY)-30*864e5)));
}
async function cloudSignIn(email,pw){
 let data,error;
 try{({data,error}=await sb.auth.signInWithPassword({email,password:pw}))}catch(e){error=e}
 if(error&&/fetch|network/i.test(error.message||''))throw new Error('Can’t reach the library database. Check the internet connection, then try again.');
 if(error)throw new Error(/invalid/i.test(error.message)?'The email or password is incorrect. Try again or reset your password.':error.message);
 await afterAuth(data.user);
}
function bootCloud(){
 S.booting=true;
 sb.auth.onAuthStateChange(ev=>{if(ev==='PASSWORD_RECOVERY'){S.login.recovery=true;S.authed=false;S.booting=false;render()}});
 sb.auth.getSession().then(async({data})=>{
  if(data.session&&!S.login.recovery){try{await afterAuth(data.session.user);let h=location.hash.slice(1);S.booting=false;go(VIEWS.includes(h)?h:'dashboard');return}catch(e){S.login.err=e.message}}
  S.booting=false;render();
 });
 document.addEventListener('visibilitychange',()=>{if(S.authed&&document.visibilityState==='visible'&&!S.modal)refresh()});
}

// ---------- changes, all through the database rules ----------
async function cloudBorrow(){
 const C=S.co;
 try{await sisSaveBorrower(C.sid);const r=await rpc('borrow_books',{p_student_id:C.sid,p_book_ids:C.picks});await loadAll();C.result={ok:true,items:r.map(x=>({tx:x.tx,book:x.book_id,copy:x.copy_code})),time:stamp()};toast('','Borrowing recorded',plural(r.length,'book')+' issued to '+esc(st(C.sid).name)+', due '+DUE+'.')}
 catch(e){C.result={ok:false,msg:e.message}}
 C.saving=false;render();window.scrollTo(0,0);
}
async function cloudReturn(){
 const R=S.ci;
 try{const r=await rpc('return_loan',{p_tx:R.tx,p_condition:R.cond.toLowerCase(),p_notes:R.notes||null});await loadAll();
  R.result={tx:r.tx,rt:r.tx,sid:r.student_id,book:r.book_id,copy:r.copy_code,cond:R.cond,late:r.late_days,time:stamp(),resolved:r.resolved||[],newOb:r.new_obligation};
  toast(r.new_obligation?'a':'',r.new_obligation?'Obligation created':'Book returned',r.new_obligation?esc(st(r.student_id).name)+' now has a pending '+R.cond.toLowerCase()+'-book obligation.':esc(bk(r.book_id).title)+' is back on the shelf.')}
 catch(e){toast('r','Return not saved',esc(e.message))}
 R.saving=false;render();window.scrollTo(0,0);
}
async function cloudResolve(id){
 try{const o=D.obl.find(x=>x.id===id);await rpc('resolve_obligation',{p_id:id});await loadAll();toast('','Obligation resolved',id+' for '+esc(st(o.sid).name)+' is resolved.'+(syncState(o.sid)!=='Up to date'?' Send the updated clearance to the SIS.':''))}
 catch(e){toast('r','Not resolved',esc(e.message))}
 render();
}
async function cloudSaveBook(id,f){
 try{const nid=await rpc('save_book',{p_id:id||null,p_title:f.title,p_author:f.author,p_isbn:f.isbn,p_subject:f.cat,p_publisher:f.pub||null,p_pub_year:f.year?+f.year:null,p_shelf:f.shelf,p_description:f.desc||null,p_total:+f.total});
  await loadAll();S.modal=null;S.cat.q='';toast('',id?'Record updated':'Book added',(id?'':nid+' · ')+esc(f.title)+' ('+f.total+' copies) is in the catalog.')}
 catch(e){toast('r','Book not saved',esc(e.message))}
 render();
}
async function cloudArchive(id,on){
 try{await rpc('set_book_archived',{p_id:id,p_archived:on});await loadAll();S.modal=null;toast('',on?'Record archived':'Record restored',esc(bk(id).title)+(on?' is archived. Its history is kept.':' is active again.'))}
 catch(e){S.modal=null;toast('r',on?'Not archived':'Not restored',esc(e.message))}
 render();
}
async function cloudLogSend(sid,result,code){
 try{await sisSaveBorrower(sid);const r=await rpc('record_clearance_send',{p_student_id:sid,p_result:result,p_http_code:code});await loadAll();
  if(result==='sent'){S.send[sid]='idle';toast('','Sent to the SIS',esc(st(sid).name)+' now shows '+r.decision+' in the Student Information System.')}}
 catch(e){S.send[sid]='fail';toast('r','Could not record the send',esc(e.message))}
 render();
}
