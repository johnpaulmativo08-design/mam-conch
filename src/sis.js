// ================= Live link to the Student Information System (Group B) =================
// The SIS keeps its records in its own Supabase project. config.js holds that project's address and
// publishable key (public by design; the SIS's own access rules decide what an account may do).
// The librarian signs in with the SIS *library* account (role 'library' in the SIS's sims_accounts). Then,
// only through functions Group B allows for that role:
//  - sims_library_students(number?)  reads student number, name, course, year, enrollment and clearance
//                                    (no contact numbers; agreed with Group B),
//  - sims_set_library_clearance(number, status)  saves Cleared / Not Cleared; the SIS logs it as "Library account".
// Without config, or before signing in, the sample students are shown and nothing is sent.
const SISC=window.LMS_CONFIG||{},SIS_ON=!!(SISC.sisUrl&&SISC.sisKey);
const SIS={state:SIS_ON?'checking':'off',client:null,email:'',err:'',loaded:null,count:0,f:{email:'',pw:'',busy:false,err:''}};
const SAMPLE={students:D.students,sent:D.sent};
const YEARS=['','First Year','Second Year','Third Year','Fourth Year','Fifth Year'];
const sisLive=()=>SIS.state==='on';
// The SIS stores some courses as codes (IT, CS, HM, Psych) and some in full; both are turned into the full name and a short label.
const COURSES=[['IT','Information Technology','BSIT'],['CS','Computer Science','BSCS'],['HM','Hospitality Management','BSHM'],['Psych','Psychology','BS Psych'],['CE','Civil Engineering','BSCE']];
function courseInfo(c){const k=String(c||'').trim().replace(/^Bachelor of Science in\s*/i,''),x=COURSES.find(r=>r[0].toLowerCase()===k.toLowerCase()||r[1].toLowerCase()===k.toLowerCase()||r[2].toLowerCase()===k.toLowerCase());
 return x?{course:'Bachelor of Science in '+x[1],short:x[2]}:{course:k?'Bachelor of Science in '+k:'',short:k?'BS '+k.split(/\s+/).map(w=>w[0]).join('').toUpperCase():''}}
function sisTime(t){return t?new Date(t).toLocaleString('en-PH',{day:'numeric',month:'short',year:'numeric',hour:'numeric',minute:'2-digit'}):''}
function sisErr(e){const m=String(e&&e.message||e||'');
 if(/invalid login|invalid credentials/i.test(m))return 'The SIS did not accept that email and password.';
 if(/library service access required/i.test(m))return 'The SIS refused: this is not the library account. Disconnect and sign in with the SIS library account.';
 if(/request limit|PT429/i.test(m+(e&&e.code)))return 'Too many requests to the SIS in one minute. Wait a moment and try again.';
 if(/row-level security|permission denied|not allowed|42501/i.test(m+(e&&e.code)))return 'The SIS refused: this account is not allowed to do that. Ask Group B to check the library account.';
 if(/fetch|network|load failed/i.test(m))return 'Could not reach the SIS. Check the internet connection.';
 return m||'Something went wrong talking to the SIS.'}
function sisRow(r){const y=r.year_level,yl=typeof y==='number'?(YEARS[y]||'Year '+y):String(y||''),yn=YEARS.indexOf(yl);
 const name=r.name||[r.first_name,r.middle_name,r.surname,r.suffix].filter(Boolean).join(' ');
 return {sid:r.student_id,rec:{name,...courseInfo(r.course),year:yn>0?yn:9,yl,status:r.enrollment_status||'Not Enrolled',sisId:r.id},clr:r.clearance_status?{status:r.clearance_status,time:sisTime(r.clearance_updated_at)}:null}}
// SIS.base = students and sends from the library side (sample data, or our database after each reload)
const sisBase=()=>SIS.base||SAMPLE;
function sisAfterLoad(){SIS.base={students:D.students,sent:D.sent};if(sisLive()&&SIS.st)sisMerge()}
function sisRestore(){const b=sisBase();D.students=b.students;D.sent=b.sent}
function sisMerge(){const st2={...SIS.st},base=sisBase().students;
 // students with library records who are no longer in the SIS stay visible, marked as missing there
 [...D.loans,...D.history,...D.obl].forEach(o=>{if(o.sid&&!st2[o.sid]&&base[o.sid])st2[o.sid]={...base[o.sid],status:'Not in SIS'}});
 D.students=st2;D.sent={...SIS.sent}}
function sisApply(rows){const st2={},sent={};rows.forEach(r=>{const x=sisRow(r);if(!x.sid)return;st2[x.sid]=x.rec;if(x.clr)sent[x.sid]=x.clr});
 SIS.st=st2;SIS.sent=sent;sisMerge();SIS.count=rows.length;SIS.loaded=sisTime(new Date())}
// Our database keeps its own copy of a borrower (needed for loans and clearance logs); refresh it from the SIS first.
async function sisSaveBorrower(sid){if(!CLOUD||!sisLive())return;const s=st(sid);if(!s||!s.sisId)return;
 await rpc('upsert_borrower',{p_student_id:sid,p_full_name:s.name,p_course:s.course,p_year_level:s.yl||'Irregular',p_enrollment_status:s.status==='Enrolled'?'Enrolled':'Not Enrolled'})}
async function sisTimed(path,m,fn){const t0=performance.now();try{const r=await fn();if(r.error)throw r.error;log(m,path,'200',Math.round(performance.now()-t0));D.api[0].t=sisClock();return r}catch(e){log(m,path,e.status||e.code||'ERR',Math.round(performance.now()-t0));D.api[0].t=sisClock();throw e}}
const sisClock=()=>new Date().toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'});
async function sisLoad(){const {data}=await sisTimed('sims_library_students','GET',()=>SIS.client.rpc('sims_library_students'));sisApply(data||[])}
async function sisFetchOne(id){const {data:rows}=await sisTimed('sims_library_students('+id+')','GET',()=>SIS.client.rpc('sims_library_students',{p_student_id:id}));const data=(rows||[])[0];
 if(!data)return null;const x=sisRow(data);SIS.st=SIS.st||{};SIS.sent=SIS.sent||{};SIS.st[id]=x.rec;D.students[id]=x.rec;if(x.clr){SIS.sent[id]=x.clr;D.sent[id]=x.clr}else{delete SIS.sent[id];delete D.sent[id]}D.sisSeen[id]=sisTime(new Date());return x.rec}
async function sisSend(sid,status){const s=st(sid);if(!s||!s.sisId)throw new Error('This student has no record in the SIS.');
 const {data}=await sisTimed('sims_set_library_clearance('+sid+')','POST',()=>SIS.client.rpc('sims_set_library_clearance',{p_student_id:sid,p_status:status}));
 if(!data||data.error)throw new Error(data&&data.error==='invalid_clearance_request'?'The SIS rejected the request as invalid.':'The SIS did not confirm the update.');
 if(!data.updated)throw new Error('The SIS has no student with number '+sid+'.');
 // read it back so the library shows exactly what the SIS saved
 const rec=await sisFetchOne(sid),c=SIS.sent&&SIS.sent[sid];if(!rec||!c||c.status!==status)throw new Error('The SIS did not confirm the update.');
 return {status,updated_at:null,time:c.time}}
async function sisConnect(){SIS.state='checking';if(!SIS.real){D.api=[];SIS.real=true}render();
 try{await sisLoad();SIS.state='on';SIS.err=''}catch(e){SIS.state='err';SIS.err=sisErr(e);sisRestore()}render()}
async function sisBoot(){if(!SIS_ON)return;
 if(typeof supabase==='undefined'){SIS.state='err';SIS.err='Could not load the connection library. Check the internet connection.';render();return}
 SIS.client=supabase.createClient(SISC.sisUrl,SISC.sisKey,{auth:{storageKey:'sinag-lms-sis-auth',persistSession:true,autoRefreshToken:true}});
 try{const {data:{session}}=await SIS.client.auth.getSession();if(!session){SIS.state='signin';render();return}SIS.email=session.user.email||'';await sisConnect()}
 catch(e){SIS.state='err';SIS.err=sisErr(e);render()}}
async function sisSignIn(){const f=SIS.f;if(f.busy)return;f.err='';if(!f.email.trim()||!f.pw){f.err='Enter the SIS email and password.';render();return}
 f.busy=true;render();
 try{const {data,error}=await SIS.client.auth.signInWithPassword({email:f.email.trim(),password:f.pw});if(error)throw error;SIS.email=data.user.email||f.email.trim();f.pw='';f.busy=false;await sisConnect();if(sisLive())toast('','Connected to the SIS',plural(SIS.count,'student')+' loaded from the Student Information System.')}
 catch(e){f.busy=false;f.pw='';f.err=sisErr(e);render()}}
async function sisSignOut(){try{await SIS.client.auth.signOut({scope:'local'})}catch(e){}SIS.state='signin';SIS.email='';SIS.st=null;SIS.sent=null;sisRestore();S.co.sid=null;S.co.phase='';render();toast('','Disconnected from the SIS',CLOUD?'Showing the students saved in the library database until you connect again.':'Showing the sample students until you connect again.')}
// banner on pages that show students while the live link is not on
const sisBanner=()=>SIS_ON&&!sisLive()?`<div style="margin:0 0 14px">${note(SIS.state==='err'?'r':'a',SIS.state==='checking'?'Connecting to the SIS…':SIS.state==='err'?'Not connected to the SIS':'Not connected to the SIS yet',SIS.state==='checking'?'Loading students from the Student Information System.':(SIS.state==='err'?esc(SIS.err)+' ':'')+(CLOUD?'Showing students saved in the library database. ':'Showing sample students. ')+'<button class="link" data-a="go" data-v="integration">Connect in SIS connection</button>')}</div>`:'';
