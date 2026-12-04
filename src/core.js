"use strict";
// Live database settings come from config.js (Project URL + publishable key). Empty = demo with sample records.
const CFG=window.LMS_CONFIG||{};
const CLOUD=!!(CFG.supabaseUrl&&CFG.supabaseKey&&window.supabase&&window.supabase.createClient);
// ================= Icons (stroke, 24px grid) =================
const IC={
 scan:'<path d="M4 7V4h3M20 7V4h-3M4 17v3h3M20 17v3h-3"/><path d="M8 8v8M11 8v8M14 8v8M17 8v8"/>',
 dash:'<rect x="3" y="3" width="7" height="9" rx="1"/><rect x="14" y="3" width="7" height="5" rx="1"/><rect x="14" y="12" width="7" height="9" rx="1"/><rect x="3" y="16" width="7" height="5" rx="1"/>',
 flag:'<path d="M5 21V4"/><path d="M5 4h11l-2 4 2 4H5"/>',
 out:'<path d="M14 4h5v16h-5"/><path d="M3 12h11"/><path d="m10 8 4 4-4 4"/>',
 in:'<path d="M10 4H5v16h5"/><path d="M21 12H10"/><path d="m14 8-4 4 4 4"/>',
 loans:'<path d="M8 6h13M8 12h13M8 18h13"/><circle cx="4" cy="6" r="1"/><circle cx="4" cy="12" r="1"/><circle cx="4" cy="18" r="1"/>',
 book:'<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M4 21V5"/><path d="M8 7h7"/>',
 users:'<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7"/><path d="M18 14.5a6 6 0 0 1 3.5 5.5"/>',
 cert:'<path d="M9 12l2 2 4-4"/><path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6z"/>',
 file:'<path d="M14 3H6v18h12V7z"/><path d="M14 3v4h4"/><path d="M9 13h6M9 17h4"/>',
 hist:'<path d="M3 12a9 9 0 1 0 3-6.7"/><path d="M3 4v4h4"/><path d="M12 8v4l3 2"/>',
 chart:'<path d="M4 20V10"/><path d="M10 20V4"/><path d="M16 20v-7"/><path d="M22 20H2"/>',
 api:'<path d="M7 8 3 12l4 4"/><path d="m17 8 4 4-4 4"/><path d="m14 4-4 16"/>',
 gear:'<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
 school:'<path d="m2 9 10-5 10 5-10 5z"/><path d="M6 11v5c3 2 9 2 12 0v-5"/>',
 help:'<circle cx="12" cy="12" r="9"/><path d="M9.6 9.2a2.5 2.5 0 1 1 3.4 2.3c-.7.3-1 .8-1 1.6"/><path d="M12 16.8v.2"/>',
 flask:'<path d="M9 3h6"/><path d="M10 3v6l-5 9a2 2 0 0 0 1.7 3h10.6a2 2 0 0 0 1.7-3l-5-9V3"/>',
 bell:'<path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4z"/><path d="M10 20a2 2 0 0 0 4 0"/>',
 search:'<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
 logout:'<path d="M14 4h5v16h-5"/><path d="M10 16l-4-4 4-4"/><path d="M6 12h10"/>',
 menu:'<path d="M4 6h16M4 12h16M4 18h16"/>',
 collapse:'<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16"/><path d="m15 10-2 2 2 2"/>',
 x:'<path d="M6 6l12 12M18 6 6 18"/>',
 check:'<path d="m5 12 5 5 9-10"/>',
 plus:'<path d="M12 5v14M5 12h14"/>',
 warn:'<path d="M12 3 2 20h20z"/><path d="M12 10v4"/><path d="M12 17v.5"/>',
 info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v6"/><path d="M12 7.5v.5"/>',
 okc:'<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>',
 err:'<circle cx="12" cy="12" r="9"/><path d="m9 9 6 6M15 9l-6 6"/>',
 refresh:'<path d="M20 11a8 8 0 1 0-2.3 5.7"/><path d="M20 4v7h-7"/>',
 dl:'<path d="M12 4v11"/><path d="m7 10 5 5 5-5"/><path d="M5 20h14"/>',
 edit:'<path d="M4 20h4L19 9l-4-4L4 16z"/>',
 send:'<path d="M4 12 20 4l-6 16-3-7z"/>',
 arrow:'<path d="M5 12h14"/><path d="m13 6 6 6-6 6"/>'
};
const ic=(n,s=18)=>`<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${IC[n]||''}</svg>`;
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const SEAL='__SEAL__';

// ================= Sample records (prototype date: Monday 16 Nov 2026) =================
let TODAY='16 Nov 2026',DUE='30 Nov 2026';const LOAN_DAYS=14,MAX_LOANS=3;
let ME={name:'R. Lopez',email:'librarian@sinag.edu.ph',role:'Librarian'};
let clock=10*60+2;
const nowStr=()=>CLOUD?new Date().toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit',hour12:false}):String(Math.floor(clock/60)).padStart(2,'0')+':'+String(clock%60).padStart(2,'0');
const stamp=()=>{if(CLOUD)return nowStr();clock+=1+Math.floor(Math.random()*3);return nowStr()};
const d2n=s=>Date.parse(s)||0;
const ymd=s=>{const d=new Date(d2n(s));return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const monthStart=()=>{const d=new Date(d2n(TODAY));return new Date(d.getFullYear(),d.getMonth(),1).getTime()};
const D={
 students:{
  '202614016':{name:'Jasmine Eliza Lambanog Ramirez',course:'Bachelor of Science in Information Technology',short:'BSIT',year:4,yl:'Fourth Year',status:'Not Enrolled'},
  '202614996':{name:'Mae Zhugat Fhukeko',course:'Bachelor of Science in Psychology',short:'BS Psych',year:1,yl:'First Year',status:'Enrolled'},
  '202614148':{name:'Florence Bilat Florentino',course:'Bachelor of Science in Hospitality Management',short:'BSHM',year:4,yl:'Fourth Year',status:'Enrolled'},
  '202614067':{name:'Jaimeeluz Praning Ronquillo',course:'Bachelor of Science in Information Technology',short:'BSIT',year:5,yl:'Irregular',status:'Enrolled'},
  '202614138':{name:'ArmalynJoy Krungkrung Sallutan',course:'Bachelor of Science in Information Technology',short:'BSIT',year:4,yl:'Fourth Year',status:'Enrolled'}
 },
 books:[
  {id:'BK-10234',title:'Clean Code',author:'Robert C. Martin',isbn:'978-0132350884',cat:'Software Engineering',pub:'Prentice Hall',year:2008,shelf:'A-12',total:5,avail:3,color:'#183451'},
  {id:'BK-10421',title:'Data Structures',author:'Mark A. Weiss',isbn:'978-0132576277',cat:'Computer Science',pub:'Pearson',year:2011,shelf:'B-04',total:6,avail:5,color:'#6B2F36'},
  {id:'BK-10567',title:'Designing Interfaces',author:'Jenifer Tidwell',isbn:'978-1492051961',cat:'Design',pub:"O'Reilly",year:2020,shelf:'D-02',total:3,avail:2,color:'#2E3B33'},
  {id:'BK-10678',title:'Introduction to Algorithms',author:'T. H. Cormen et al.',isbn:'978-0262046305',cat:'Computer Science',pub:'MIT Press',year:2022,shelf:'B-09',total:2,avail:0,color:'#4B3F63'},
  {id:'BK-10712',title:'Database System Concepts',author:'A. Silberschatz',isbn:'978-0078022159',cat:'Information Technology',pub:'McGraw-Hill',year:2019,shelf:'C-03',total:4,avail:4,color:'#264653'},
  {id:'BK-10755',title:'Principles of Marketing',author:'Philip Kotler',isbn:'978-0135766699',cat:'Business',pub:'Pearson',year:2020,shelf:'E-07',total:6,avail:6,color:'#6E3B2E'},
  {id:'BK-10790',title:'Computer Networks',author:'A. S. Tanenbaum',isbn:'978-0132126953',cat:'Information Technology',pub:'Pearson',year:2010,shelf:'C-08',total:3,avail:1,color:'#3B4A2E'},
  {id:'BK-10812',title:'Financial Accounting',author:'J. Weygandt',isbn:'978-1119594604',cat:'Business',pub:'Wiley',year:2019,shelf:'E-02',total:4,avail:0,color:'#5A4A2A'},
  // Added from Open Library (catalog data CC0; covers saved in assets/covers)
  {id:"BK-10830",title:"The Pragmatic Programmer",author:"Andrew Hunt",isbn:"978-0132119177",cat:"Software Engineering",pub:"PEARSON INDIA",year:1999,shelf:"A-20",total:2,avail:2,color:"#183451"},
  {id:"BK-10833",title:"Code Complete",author:"Steve McConnell",isbn:"978-0735691254",cat:"Software Engineering",pub:"Microsoft GmbH",year:1993,shelf:"A-21",total:3,avail:3,color:"#6B2F36"},
  {id:"BK-10836",title:"Design Patterns",author:"Erich Gamma",isbn:"978-0201485370",cat:"Software Engineering",pub:"AW",year:1995,shelf:"A-22",total:4,avail:4,color:"#2E3B33"},
  {id:"BK-10839",title:"Refactoring",author:"Martin Fowler",isbn:"978-0201485677",cat:"Software Engineering",pub:"Addison-Wesley Professional",year:1999,shelf:"A-23",total:5,avail:5,color:"#4B3F63"},
  {id:"BK-10842",title:"Head First Java",author:"Kathy Sierra",isbn:"978-0596004651",cat:"Software Engineering",pub:"O'Reilly Media",year:2003,shelf:"A-24",total:2,avail:2,color:"#264653"},
  {id:"BK-10845",title:"Python Crash Course",author:"Eric Matthes",isbn:"978-1593279288",cat:"Software Engineering",pub:"No Starch Press",year:2019,shelf:"A-25",total:3,avail:3,color:"#6E3B2E"},
  {id:"BK-10848",title:"Eloquent JavaScript",author:"Marijn Haverbeke",isbn:"978-1593276614",cat:"Software Engineering",pub:"No Starch Press, Incorporated",year:2009,shelf:"A-26",total:4,avail:4,color:"#3B4A2E"},
  {id:"BK-10851",title:"Structure and Interpretation of Computer Programs",author:"Harold Abelson",isbn:"978-0070004221",cat:"Computer Science",pub:"MIT Press Ltd",year:1985,shelf:"B-20",total:5,avail:5,color:"#5A4A2A"},
  {id:"BK-10854",title:"Artificial Intelligence: A Modern Approach",author:"Stuart J. Russell",isbn:"978-0130803023",cat:"Computer Science",pub:"CreateSpace Independent Publishing Platform",year:1994,shelf:"B-21",total:2,avail:2,color:"#527A9B"},
  {id:"BK-10857",title:"Computer Systems: A Programmer's Perspective",author:"Randal E. Bryant",isbn:"978-0134092669",cat:"Computer Science",pub:"Pearson",year:2015,shelf:"B-22",total:3,avail:3,color:"#5B3F2E"},
  {id:"BK-10860",title:"The C Programming Language",author:"Brian W. Kernighan",isbn:"978-0133086232",cat:"Computer Science",pub:"Prentice Hall PTR",year:1978,shelf:"B-23",total:4,avail:4,color:"#183451"},
  {id:"BK-10863",title:"Operating System Concepts",author:"Abraham Silberschatz",isbn:"978-0471364146",cat:"Information Technology",pub:"John Wiley and Sons (WIE)",year:1988,shelf:"C-20",total:5,avail:5,color:"#6B2F36"},
  {id:"BK-10866",title:"Fundamentals of Database Systems",author:"Ramez Elmasri",isbn:"978-0321122261",cat:"Information Technology",pub:"Pearson Education, Limited",year:1989,shelf:"C-21",total:2,avail:2,color:"#2E3B33"},
  {id:"BK-10869",title:"Cryptography and Network Security",author:"William Stallings",isbn:"978-0134444284",cat:"Information Technology",pub:"Pearson Education",year:2006,shelf:"C-22",total:3,avail:3,color:"#4B3F63"},
  {id:"BK-10872",title:"Systems Analysis and Design",author:"Kenneth E. Kendall",isbn:"978-0136089162",cat:"Information Technology",pub:"Pearson",year:1988,shelf:"C-23",total:4,avail:4,color:"#264653"},
  {id:"BK-10875",title:"Information Technology Project Management",author:"Kathy Schwalbe",isbn:"978-0760011805",cat:"Information Technology",pub:"Course Technology",year:1999,shelf:"C-24",total:5,avail:5,color:"#6E3B2E"},
  {id:"BK-10878",title:"Don't Make Me Think",author:"Steve Krug",isbn:"978-0321965516",cat:"Design",pub:"New Riders Press",year:2000,shelf:"D-20",total:2,avail:2,color:"#3B4A2E"},
  {id:"BK-10881",title:"The Psychology of Everyday Things",author:"Donald A. Norman",isbn:"978-0385267748",cat:"Design",pub:"Basic Books",year:1988,shelf:"D-21",total:3,avail:3,color:"#5A4A2A"},
  {id:"BK-10884",title:"About Face",author:"Alan Cooper",isbn:"978-0470084113",cat:"Design",pub:"Wiley & Sons, Incorporated, John",year:2007,shelf:"D-22",total:4,avail:4,color:"#527A9B"},
  {id:"BK-10887",title:"Marketing Management",author:"Philip Kotler",isbn:"978-0135561508",cat:"Business",pub:"Pearson College Div",year:1973,shelf:"E-20",total:5,avail:5,color:"#5B3F2E"},
  {id:"BK-10890",title:"Good to Great",author:"Jim Collins",isbn:"978-0066620992",cat:"Business",pub:"HarperBusiness",year:2001,shelf:"E-21",total:2,avail:2,color:"#183451"},
  {id:"BK-10893",title:"The Lean Startup",author:"Eric Ries",isbn:"978-1524762407",cat:"Business",pub:"Portfolio Penguin",year:2011,shelf:"E-22",total:3,avail:3,color:"#6B2F36"},
  {id:"BK-10896",title:"Principles of Economics",author:"N. Gregory Mankiw",isbn:"978-0030272547",cat:"Business",pub:"South-Western College Pub",year:1998,shelf:"E-23",total:4,avail:4,color:"#2E3B33"},
  {id:"BK-10899",title:"Rich Dad, Poor Dad",author:"Robert T. Kiyosaki",isbn:"978-1612681139",cat:"Business",pub:"Tian zi gong ye chu ban she",year:1997,shelf:"E-24",total:5,avail:5,color:"#4B3F63"},
  {id:"BK-10902",title:"Zero to One",author:"Peter Thiel",isbn:"978-0753555194",cat:"Business",pub:"Penguin Random House",year:2001,shelf:"E-25",total:2,avail:2,color:"#264653"},
  {id:"BK-10905",title:"The 7 Habits of Highly Effective People",author:"Stephen R. Covey",isbn:"978-0768837339",cat:"Business",pub:"Zhong guo qing nian chu ban she",year:1989,shelf:"E-26",total:3,avail:3,color:"#6E3B2E"},
  {id:"BK-10908",title:"Accounting Principles",author:"Jerry J. Weygandt",isbn:"978-0471579557",cat:"Business",pub:"John Wiley and Sons",year:1987,shelf:"E-27",total:4,avail:4,color:"#3B4A2E"},
  {id:"BK-10911",title:"Thinking, Fast and Slow",author:"Daniel Kahneman",isbn:"978-0385676533",cat:"Psychology",pub:"Farrar, Straus & Giroux",year:2011,shelf:"F-20",total:5,avail:5,color:"#5A4A2A"},
  {id:"BK-10914",title:"Psychology",author:"David G. Myers",isbn:"978-1429203609",cat:"Psychology",pub:"Worth Publishers",year:1986,shelf:"F-21",total:2,avail:2,color:"#527A9B"},
  {id:"BK-10917",title:"Influence",author:"Robert B. Cialdini",isbn:"978-0321011473",cat:"Psychology",pub:"HarperCollins",year:1983,shelf:"F-22",total:3,avail:3,color:"#5B3F2E"},
  {id:"BK-10920",title:"Man's Search for Meaning",author:"Viktor E. Frankl",isbn:"978-0807067994",cat:"Psychology",pub:"Beacon Press",year:2017,shelf:"F-23",total:4,avail:4,color:"#183451"},
  {id:"BK-10923",title:"Abnormal Psychology",author:"Ronald J. Comer",isbn:"978-0716757924",cat:"Psychology",pub:"Freeman",year:1992,shelf:"F-24",total:5,avail:5,color:"#6B2F36"},
  {id:"BK-10926",title:"Social Psychology",author:"David G. Myers",isbn:"978-0070913974",cat:"Psychology",pub:"McGraw-Hill Ryerson",year:1983,shelf:"F-25",total:2,avail:2,color:"#2E3B33"},
  {id:"BK-10929",title:"The Man Who Mistook His Wife for a Hat",author:"Oliver Sacks",isbn:"978-1555041984",cat:"Psychology",pub:"HarperCollings",year:1980,shelf:"F-26",total:3,avail:3,color:"#4B3F63"},
  {id:"BK-10932",title:"Life-Span Development",author:"John W. Santrock",isbn:"978-1259003066",cat:"Psychology",pub:"Mc Graw Hill Education",year:1983,shelf:"F-27",total:4,avail:4,color:"#264653"},
  {id:"BK-10935",title:"Hotel Operations Management",author:"David K. Hayes",isbn:"978-0130995988",cat:"Hospitality Management",pub:"Pearson/Prentice Hall",year:2004,shelf:"G-20",total:5,avail:5,color:"#6E3B2E"},
  {id:"BK-10938",title:"Kitchen Confidential",author:"Anthony Bourdain",isbn:"978-0060934910",cat:"Hospitality Management",pub:"Thorndike Press",year:2000,shelf:"G-21",total:2,avail:2,color:"#3B4A2E"},
  {id:"BK-10941",title:"Setting the Table",author:"Danny Meyer",isbn:"978-0060742751",cat:"Hospitality Management",pub:"HarperCollins",year:2006,shelf:"G-22",total:3,avail:3,color:"#5A4A2A"},
  {id:"BK-10944",title:"Introduction to Hospitality",author:"John R. Walker",isbn:"978-1282768826",cat:"Hospitality Management",pub:"Pearson",year:2002,shelf:"G-23",total:4,avail:4,color:"#527A9B"},
  {id:"BK-10947",title:"The Professional Chef",author:"Culinary Institute of America",isbn:"978-0471322726",cat:"Hospitality Management",pub:"Natl Book Network",year:1962,shelf:"G-24",total:5,avail:5,color:"#5B3F2E"},
  {id:"BK-10950",title:"Salt, Fat, Acid, Heat",author:"Samin Nosrat",isbn:"978-1782112303",cat:"Hospitality Management",pub:"Canongate Books",year:2017,shelf:"G-25",total:2,avail:2,color:"#183451"},
  {id:"BK-10953",title:"Tourism: Principles, Practices, Philosophies",author:"Charles R. Goeldner",isbn:"978-0470440605",cat:"Hospitality Management",pub:"Wiley & Sons, Incorporated, John",year:2003,shelf:"G-26",total:3,avail:3,color:"#6B2F36"}
 ],
 loans:[
  {tx:'TX-2026-0451',sid:'202614996',book:'BK-10421',copy:'C-02',out:'19 Oct 2026',due:'2 Nov 2026',late:14},
  {tx:'TX-2026-0453',sid:'202614138',book:'BK-10234',copy:'C-04',out:'5 Nov 2026',due:'19 Nov 2026',late:0},
  {tx:'TX-2026-0446',sid:'202614148',book:'BK-10234',copy:'C-05',out:'28 Oct 2026',due:'25 Nov 2026',late:0},
  {tx:'TX-2026-0457',sid:'202614138',book:'BK-10567',copy:'C-01',out:'2 Nov 2026',due:'30 Nov 2026',late:0}
 ],
 history:[
  {tx:'TX-2026-0455',sid:'202614067',book:'BK-10712',type:'Returned',out:'31 Oct 2026',date:'14 Nov 2026'},
  {tx:'TX-2026-0450',sid:'202614067',book:'BK-10790',type:'Returned',out:'29 Oct 2026',date:'12 Nov 2026'},
  {tx:'TX-2026-0444',sid:'202614148',book:'BK-10790',type:'Damaged',out:'22 Oct 2026',date:'5 Nov 2026'},
  {tx:'TX-2026-0431',sid:'202614016',book:'BK-10234',type:'Returned',out:'30 Sep 2026',date:'14 Oct 2026'},
  {tx:'TX-2026-0449',sid:'202614148',book:'BK-10678',type:'Missing',out:'14 Sep 2026',date:'28 Sep 2026'}
 ],
 obl:[
  {id:'OB-0029',sid:'202614138',book:'BK-10567',type:'Unreturned Book',due:'30 Nov 2026',status:'Pending',loan:'TX-2026-0457',action:'Return the book before the clearance deadline (27 Nov).'},
  {id:'OB-0031',sid:'202614996',book:'BK-10421',type:'Overdue Book',due:'2 Nov 2026',status:'Pending',loan:'TX-2026-0451',action:'Return the book; the late return is logged.'},
  {id:'OB-0035',sid:'202614148',book:'BK-10678',type:'Missing Book',due:'12 Oct 2026',status:'Pending',action:'Replace the book or settle its replacement cost at the cashier.'},
  {id:'OB-0036',sid:'202614148',book:'BK-10790',type:'Damaged Book',due:'5 Nov 2026',status:'Pending',action:'Settle the repair cost or replace the copy.'},
  {id:'OB-0022',sid:'202614067',book:'BK-10712',type:'Damaged Book',due:'20 Oct 2026',status:'Resolved',action:'Settled on 5 Nov 2026.'}
 ],
 sent:{'202614067':{status:'Cleared',time:'16 Nov 2026, 09:42'}},
 sisLog:[{sid:'202614067',prev:'Pending',next:'Cleared',time:'16 Nov 2026, 09:42'}],
 clearLog:[{sid:'202614067',time:'16 Nov 2026, 09:42',res:'Cleared'}],
 api:[{t:'09:42',m:'POST',p:'/api/sis/library-clearances',code:'200',ms:210},{t:'09:40',m:'GET',p:'/api/students/202614067',code:'200',ms:240},{t:'08:58',m:'GET',p:'/api/students/202614148',code:'200',ms:240},{t:'08:58',m:'GET',p:'/api/students/202614148',code:'504',ms:10000}],
 sisSeen:{'202614067':'16 Nov 2026, 09:40','202614148':'16 Nov 2026, 08:58'},
 seq:{tx:458,ob:40,rt:212}
};
// Book covers and photos are saved in the project (assets/) so the site works offline.
const COVERS={'BK-10234':'assets/covers/BK-10234.jpg','BK-10421':'assets/covers/BK-10421.jpg','BK-10567':'assets/covers/BK-10567.jpg','BK-10678':'assets/covers/BK-10678.jpg','BK-10712':'assets/covers/BK-10712.jpg','BK-10755':'assets/covers/BK-10755.jpg','BK-10790':'assets/covers/BK-10790.jpg'};
D.books.forEach(b=>{if(/^BK-10(8[3-9]\d|9\d\d)$/.test(b.id))COVERS[b.id]='assets/covers/'+b.id+'.jpg'});
D.books.forEach(b=>{if(COVERS[b.id])b.cover=COVERS[b.id]});

// ================= Library rules (unchanged business logic) =================
const st=id=>D.students[id];
// Same order as the SIS Student records list (numeric-looking keys would otherwise sort by number).
const SID_ORDER=['202614016','202614996','202614148','202614067','202614138'];
const sids=()=>{const k=Object.keys(D.students);return SID_ORDER.filter(id=>D.students[id]).concat(k.filter(id=>!SID_ORDER.includes(id)))};
const bk=id=>D.books.find(b=>b.id===id);
const activeBooks=()=>D.books.filter(b=>!b.archived);
const sum=(a,f)=>a.reduce((s,x)=>s+f(x),0);
const activeLoans=sid=>D.loans.filter(l=>l.sid===sid);
const openObl=sid=>D.obl.filter(o=>o.sid===sid&&o.status==='Pending');
const initials=n=>n.split(' ').filter((w,i)=>i===0||w.length>2).map(w=>w[0]).slice(0,2).join('');
const ord=n=>n+(['th','st','nd','rd'][n]||'th');
const fmt=n=>n.toLocaleString('en-US');
const plural=(n,w,p)=>n+' '+(n===1?w:(p||w+'s'));
function clearance(sid){
 const loans=activeLoans(sid),obl=openObl(sid),items=[];
 obl.forEach(o=>items.push({kind:o.type,book:o.book,date:o.due,ob:o}));
 loans.forEach(l=>{if(!obl.some(o=>o.loan===l.tx))items.push({kind:l.late?'Overdue Book':'Unreturned Book',book:l.book,date:l.due,loan:l})});
 const has=k=>items.some(i=>i.kind===k);
 const checks=[['No unreturned books',!loans.length&&!has('Unreturned Book')],['No overdue books',!loans.some(l=>l.late)&&!has('Overdue Book')],['No missing books',!has('Missing Book')],['No damaged-book obligations',!has('Damaged Book')]];
 return {cleared:!items.length,items,checks,decision:items.length?'Not Cleared':'Cleared'};
}
function eligibility(sid){
 const s=st(sid),loans=activeLoans(sid),overdue=loans.filter(l=>l.late),blocking=openObl(sid).filter(o=>!o.loan);
 const checks=[
  ['Enrollment (from SIS)',s.status==='Enrolled',s.status+' · 1st Sem 2026–27'],
  ['Active loans',loans.length<MAX_LOANS,loans.length+' of '+MAX_LOANS+' allowed'],
  ['Overdue books',!overdue.length,overdue.length?overdue.map(l=>bk(l.book).title+' · '+l.late+' days late').join('; '):'None'],
  ['Unsettled obligations',!blocking.length,blocking.length?blocking.map(o=>o.type+' · '+bk(o.book).title).join('; '):'None']
 ];
 return {ok:checks.every(c=>c[1]),checks,overdue,blocking,left:Math.max(0,MAX_LOANS-loans.length)};
}
const sisStatus=sid=>D.sent[sid]?D.sent[sid].status:'Pending';
const sisCount=s=>sids().filter(id=>sisStatus(id)===s).length;
function syncState(sid){const dec=clearance(sid).decision,cur=sisStatus(sid);return cur===dec?'Up to date':cur==='Pending'?'Not sent':'Out of date'}
const clearanceJson=sid=>{const c=clearance(sid);return {student_id:sid,status:c.decision,outstanding_obligations:c.items.length,reasons:c.items.map(i=>i.kind),decided_by:ME.name+' (Library)',decided_at:ymd(TODAY)+'T'+nowStr()+':00+08:00'}};
const log=(m,p,code,ms)=>D.api.unshift({t:nowStr(),m,p,code:String(code),ms});
function events(){
 return D.loans.map(l=>({tx:l.tx,sid:l.sid,book:l.book,type:'Borrowing',date:l.out,due:l.due,status:l.late?'Overdue':'Borrowed',loan:l}))
  .concat(D.history.map(h=>({tx:h.tx,sid:h.sid,book:h.book,type:h.type==='Returned'?'Returned':h.type,date:h.date,out:h.out,status:h.type,h})));
}
function actionItems(){
 const a=[];
 D.loans.filter(l=>l.late).forEach(l=>a.push({p:1,k:'r',tag:'Overdue',type:'Overdue',book:l.book,t:st(l.sid).name+' · '+bk(l.book).title,d:l.late+' days overdue · due '+l.due+' · '+l.tx,btn:'Return',act:'retopen',v:l.tx}));
 D.obl.filter(o=>o.status==='Pending'&&o.type==='Missing Book').forEach(o=>a.push({p:2,k:'r',tag:'Missing',type:'Missing',book:o.book,t:st(o.sid).name+' · '+bk(o.book).title,d:o.id+' · '+o.action,btn:'Review',act:'openob',v:o.id}));
 D.obl.filter(o=>o.status==='Pending'&&o.type==='Damaged Book').forEach(o=>a.push({p:3,k:'a',tag:'Damaged',type:'Damaged',book:o.book,t:st(o.sid).name+' · '+bk(o.book).title,d:o.id+' · '+o.action,btn:'Review',act:'openob',v:o.id}));
 sids().forEach(sid=>{if(syncState(sid)==='Out of date'){const c=clearance(sid);a.push({p:4,k:'b',tag:'Out of date',type:'Clearance',t:st(sid).name+' · '+sid,d:'The SIS shows '+sisStatus(sid)+'; the library decision is now '+c.decision+'.',btn:'Send to SIS',act:'clsend',v:sid})}});
 const ns=sids().filter(sid=>syncState(sid)==='Not sent');
 if(ns.length)a.push({p:5,k:'a',tag:'Not sent',type:'Clearance',t:plural(ns.length,'clearance result')+' not yet sent to the SIS',d:'The SIS shows Pending for '+ns.map(id=>st(id).name).join(', ')+'.',btn:'Review',act:'clfilter',v:'Not sent'});
 return a.sort((x,y)=>x.p-y.p);
}

// ================= State =================
const blankCo=()=>({q:'',phase:'idle',sid:null,matches:[],picks:[],bq:'',outage:false,fail:false,saving:false,result:null,err:''});
const blankCi=()=>({q:'',phase:'idle',tx:null,matches:[],cond:null,notes:'',err:'',saving:false,result:null});
const S={authed:false,view:'dashboard',pop:null,modal:null,toast:null,demo:false,collapsed:false,navOpen:false,menu:null,desk:{tab:'borrow'},gq:'',gqOpen:false,
 login:{email:CLOUD?'':'librarian@sinag.edu.ph',pw:CLOUD?'':'demo1234',show:false,err:'',busy:false,forgot:false,sent:false},
 co:blankCo(),ci:blankCi(),
 stu:{q:'',course:'All',cl:'All',profile:null,ref:'idle',sim:'normal'},
 cat:{q:'',cat:'All',av:'All',rec:'Active',detail:null},
 ob:{st:'Pending',type:'All',q:''},lo:{st:'All',q:''},hi:{type:'All',q:''},cl:{dec:'All',sync:'All',q:''},at:{type:'All'},
 send:{},sendSim:'normal',
 rep:{type:'Borrowing',from:'2026-10-01',to:'2026-11-16'},
 set:{notif:{overdue:true,api:true,daily:false}},
 sis:{tab:'dash',sid:null},
 sort:{},pg:{},bookEdit:null,editVals:null
};
const VIEWS=['dashboard','attention','borrowing','returning','loans','books','students','clearance','obligations','history','reports','integration','settings','help','sis'];
function go(v){if(!VIEWS.includes(v))v='dashboard';S.view=v;S.pop=null;S.navOpen=false;S.menu=null;S.gqOpen=false;if(location.hash!=='#'+v){try{history.replaceState(null,'','#'+v)}catch(e){location.hash=v}}render();window.scrollTo(0,0)}
function toast(k,title,msg){S.toast={k,title,msg};clearTimeout(toast.t);toast.t=setTimeout(()=>{S.toast=null;render()},4500)}

// ================= Shared components =================
const ST={Available:'g',Returned:'g',Resolved:'g',Cleared:'g',Eligible:'g',Enrolled:'g','Up to date':'g',Good:'g','On shelf':'g',
 Borrowed:'b','On loan':'b',Borrowing:'b',
 Overdue:'r','Not Cleared':'r','Not eligible':'r',Missing:'r','Missing Book':'r','Overdue Book':'r','Not Enrolled':'r',Failed:'r',
 Pending:'a',Damaged:'a','Damaged Book':'a','Unreturned Book':'a','Not sent':'a','Out of date':'a',
 Unavailable:'n',Archived:'n',Withdrawn:'n','Out of circulation':'n'};
const badge=(t,label,lg)=>`<span class="st st-${ST[t]||'n'}${lg?' lg':''}">${esc(label||t)}</span>`;
function phead(crumbs,title,desc,acts){
 return `<header class="phead"><div>${crumbs&&crumbs.length?`<ol class="crumbs" aria-label="Breadcrumb">${crumbs.map(c=>Array.isArray(c)?`<li><button data-a="${c[2]||'go'}" data-v="${c[1]}">${esc(c[0])}</button></li>`:`<li aria-current="page">${esc(c)}</li>`).join('')}</ol>`:''}<h1>${esc(title)}</h1>${desc?`<p class="desc">${desc}</p>`:''}</div>${acts?`<div class="acts">${acts}</div>`:''}</header>`;
}
const panel=(title,body,o={})=>`<section class="panel${o.cls?' '+o.cls:''}"${o.id?` id="${o.id}"`:''} aria-label="${esc(o.aria||title.replace(/<[^>]+>/g,''))}">${title?`<header class="panel-h"><div><h2>${title}</h2>${o.sub?`<p>${o.sub}</p>`:''}</div>${o.acts?`<div class="ph-act">${o.acts}</div>`:''}</header>`:''}${o.pre||''}${o.flush?body:`<div class="panel-b">${body}</div>`}${o.foot?`<div class="panel-f">${o.foot}</div>`:''}</section>`;
const note=(k,title,msg,extra)=>`<div class="note ${k}" role="${k==='r'?'alert':'status'}">${ic({r:'err',a:'warn',g:'okc',b:'info',n:'info'}[k],18)}<div>${title?`<b>${title}</b>`:''}${msg?`<p>${msg}</p>`:''}${extra||''}</div></div>`;
const emptyBox=(title,msg,act)=>`<div class="empty">${ic('search',28)}<b>${title}</b>${msg?`<p>${msg}</p>`:''}${act||''}</div>`;
const skel=(n=3)=>'<div aria-hidden="true">'+Array.from({length:n},(_,i)=>`<span class="skel" style="width:${[70,90,55,80][i%4]}%"></span>`).join('')+'</div><span class="sr" role="status">Loading</span>';
const cover=(b,lg)=>b.cover?`<img class="cover cover-img${lg?' lg':''}" src="${b.cover}" alt="" loading="lazy">`:`<span class="cover${lg?' lg':''}" style="background:${b.color}" aria-hidden="true">${esc(b.title)}</span>`;
const field=(id,label,inner,o={})=>`<div class="field${o.full?' full':''}"><label for="${id}">${label}${o.req?' <span class="req" aria-hidden="true">*</span>':''}</label>${inner}${o.err?`<span class="err" id="${id}-e">${o.err}</span>`:o.help?`<span class="help" id="${id}-h">${o.help}</span>`:''}</div>`;
const sel=(id,path,opts,cur,label)=>field(id,label,`<select class="inp" id="${id}" data-sel="${path}">${opts.map(o=>{const v=Array.isArray(o)?o[0]:o,l=Array.isArray(o)?o[1]:o;return `<option value="${esc(v)}"${v===cur?' selected':''}>${esc(l)}</option>`}).join('')}</select>`);
const searchF=(id,path,val,ph,label)=>`<div class="field search-f"><label for="${id}" class="sr">${label}</label>${ic('search',16)}<input class="inp" id="${id}" type="search" data-live="${path}" value="${esc(val)}" placeholder="${esc(ph)}" autocomplete="off"></div>`;
function table(id,cols,rows,o={}){
 if(!rows.length)return o.empty||emptyBox('No matching records','Try a different search or clear the filters.');
 const s=S.sort[id];let r=rows.slice();
 if(s)r.sort((a,b)=>{const x=a.sv[s.i],y=b.sv[s.i];return (x>y?1:x<y?-1:0)*s.d});
 const size=o.size||10,n=r.length,pages=Math.max(1,Math.ceil(n/size)),p=Math.min(S.pg[id]||1,pages),view=r.slice((p-1)*size,p*size);
 const th=cols.map((c,i)=>{const on=s&&s.i===i;return `<th scope="col"${c.num?' class="num"':''}${c.sort?` aria-sort="${on?(s.d>0?'ascending':'descending'):'none'}"`:''}>${c.sort?`<button class="sortb" data-a="sort" data-v="${id}|${i}">${c.label}<span class="si" aria-hidden="true">${on?(s.d>0?'▲':'▼'):'↕'}</span></button>`:(c.label||'<span class="sr">Actions</span>')}</th>`}).join('');
 const body=view.map(row=>`<tr${row.a?` class="click" tabindex="0" data-a="${row.a}" data-v="${esc(row.v)}"`:''}${row.k?` data-st="${row.k}"`:''}>${row.cells.map((c,i)=>`<td data-label="${cols[i].label||''}"${cols[i].num?' class="num"':cols[i].act?' class="act"':''}>${c}</td>`).join('')}</tr>`).join('');
 const from=(p-1)*size+1,to=Math.min(n,p*size);
 return `<div class="tbl-wrap"><table class="tbl rt"><caption class="sr">${esc(o.caption||id)}</caption><thead><tr>${th}</tr></thead><tbody>${body}</tbody></table></div>`+(o.nopager?'':`<div class="pager"><span>Showing ${from}–${to} of ${n}</span><span class="pgs"><button class="btn btn-sm" data-a="pg" data-v="${id}|${p-1}"${p<=1?' disabled':''}>Previous</button><span>Page ${p} of ${pages}</span><button class="btn btn-sm" data-a="pg" data-v="${id}|${p+1}"${p>=pages?' disabled':''}>Next</button></span></div>`);
}
const two=(a,b)=>`<b>${a}</b><span class="sub">${b}</span>`;
function modalWrap(title,sub,body,foot,wide){return `<div class="scrim" data-a="scrim"><div class="modal${wide?' wide':''}" role="dialog" aria-modal="true" aria-labelledby="mt"><div class="modal-h"><div><h2 id="mt">${title}</h2>${sub?`<p>${sub}</p>`:''}</div><button class="iconbtn" data-a="close" aria-label="Close dialog">${ic('x',18)}</button></div><div class="modal-b">${body}</div>${foot?`<div class="modal-f">${foot}</div>`:''}</div></div>`}
function confirmModal(title,body,ok,act,tone,cancelAct,cancelLabel){return `<div class="scrim" data-a="scrim"><div class="modal" role="alertdialog" aria-modal="true" aria-labelledby="mt" aria-describedby="md" style="width:min(460px,100%)"><div class="modal-h"><div><h2 id="mt">${title}</h2></div></div><div class="modal-b" id="md">${body}</div><div class="modal-f"><button class="btn" data-a="${cancelAct||'close'}">${cancelLabel||'Cancel'}</button><button class="btn ${tone==='r'?'btn-danger':tone==='a'?'btn-warn':'btn-pri'}" data-a="${act}">${ok}</button></div></div></div>`}

// ================= Global layout =================
// Top navigation (design D2). Groups open a small menu.
const TNAV=[
 ['dashboard','Home'],
 ['Circulation',[['borrowing','Borrowing','out'],['returning','Returning','in'],['loans','Current loans','loans'],['attention','Action required','flag']]],
 ['books','Books'],
 ['Students',[['students','Students & borrowers','users'],['obligations','Obligations','file'],['history','Borrowing history','hist']]],
 ['clearance','Clearance',()=>sids().filter(id=>syncState(id)!=='Up to date').length],
 ['Reports',[['reports','Reports','chart'],['integration','SIS connection','api'],['settings','Settings','gear'],['sis','SIS demo (Group B)','school']]]
];
const navOn=n=>Array.isArray(n[1])?n[1].some(x=>x[0]===S.view):S.view===n[0];
function topNav(){
 return TNAV.map(n=>{const on=navOn(n);
  if(!Array.isArray(n[1])){const c=n[2]?n[2]():0;return `<button class="tn${on?' on':''}" data-a="go" data-v="${n[0]}"${on?' aria-current="page"':''}>${n[1]}${c?`<em>${c}</em>`:''}</button>`}
  const open=S.menu===n[0];
  return `<div class="tg"><button class="tn${on?' on':''}" data-a="menu" data-v="${n[0]}" aria-expanded="${open}" aria-haspopup="true">${n[0]}<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></button>${open?`<div class="dd" role="menu">${n[1].map(x=>`<button role="menuitem" class="${S.view===x[0]?'on':''}" data-a="go" data-v="${x[0]}">${ic(x[2],17)}${x[1]}</button>`).join('')}</div>`:''}</div>`}).join('');
}
function mobileNav(){
 return `<nav class="mnav" aria-label="Main">${TNAV.map(n=>Array.isArray(n[1])?`<h3>${n[0]}</h3>${n[1].map(x=>`<button class="${S.view===x[0]?'on':''}" data-a="go" data-v="${x[0]}">${ic(x[2],18)}${x[1]}</button>`).join('')}`:`<button class="${S.view===n[0]?'on':''}" data-a="go" data-v="${n[0]}">${ic(n[0]==='dashboard'?'dash':n[0]==='books'?'book':'cert',18)}${n[1]}</button>`).join('')}<h3>More</h3><button data-a="go" data-v="help">${ic('help',18)}Help & guidelines</button><button data-a="demo">${ic('flask',18)}Demo controls: ${S.demo?'On':'Off'}</button></nav>`;
}
function shell(inner){
 const ai=actionItems().length,home=S.view==='dashboard';
 return `<div class="shell"><header class="tb"><button class="iconbtn tb-menu" data-a="${S.navOpen?'navclose':'navopen'}" aria-label="${S.navOpen?'Close':'Open'} navigation" aria-expanded="${S.navOpen}">${ic(S.navOpen?'x':'menu',20)}</button>
 <button class="tb-brand" data-a="go" data-v="dashboard" aria-label="Sinag University Library, go to Home"><img src="${SEAL}" alt=""><span><b>Sinag University Library</b><small>Library Management System</small></span></button>
 <nav class="tnav" aria-label="Main">${topNav()}</nav><span class="sp"></span>${globalSearch()}
 <button class="iconbtn tb-ic" data-a="go" data-v="help" data-tour="help" aria-label="Help and guidelines">${ic('help',19)}</button>
 <button class="iconbtn tb-ic" data-a="pop" data-v="notif" aria-label="Notifications, ${ai} items need attention" aria-expanded="${S.pop==='notif'}">${ic('bell',19)}${ai?`<span class="dot">${ai}</span>`:''}</button>
 <button class="who tb-who" data-a="pop" data-v="prof" aria-label="Account menu" aria-expanded="${S.pop==='prof'}"><span class="av" aria-hidden="true">${esc(initials(ME.name))}</span><span><b>${esc(ME.name)}</b><small>${ME.role}</small></span></button>${S.pop?popover():''}</header>
 ${S.navOpen?mobileNav():''}
 <main class="page${home?' home':''}" id="main">${inner}<footer class="foot"><span>Sinag University Library · Library Management System</span><span>Student records from the SIS (Group B) · Library records and clearance: this system (Group A)</span></footer></main></div>`;
}
function sisPill(){const x=D.api[0],ok=!x||x.code==='200';return `<button class="sispill ${ok?'ok':'bad'}" data-a="go" data-v="integration" aria-label="SIS ${ok?'connected':'connection problem'}, open SIS connection"><span class="d" aria-hidden="true"></span><span class="t">${ok?'SIS connected':'SIS connection problem'}</span></button>`}
function searchHits(q){
 q=q.trim().toLowerCase();if(!q)return null;
 const s=sids().filter(id=>(id+' '+st(id).name).toLowerCase().includes(q)).slice(0,5);
 const b=D.books.filter(x=>(x.title+' '+x.author+' '+x.isbn+' '+x.id).toLowerCase().includes(q)).slice(0,5);
 const l=D.loans.filter(x=>x.tx.toLowerCase().includes(q)).slice(0,3);
 return {s,b,l,n:s.length+b.length+l.length};
}
function globalSearch(){
 const h=S.gqOpen?searchHits(S.gq):null;
 return `<form class="gs" role="search" data-a="gsearch" id="gsearch"><label for="gq" class="sr">Search students, books and transactions</label><svg class="lead" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">${IC.search}</svg><input id="gq" type="search" autocomplete="off" data-live="gq" value="${esc(S.gq)}" placeholder="Search anything" aria-expanded="${!!h}" aria-controls="gres"><kbd>/</kbd>${h?`<div class="sres" id="gres" role="listbox">${h.n?(h.s.length?'<h4>Students</h4>'+h.s.map(id=>`<button type="button" role="option" data-a="stuopen" data-v="${id}">${ic('users',16)}<span><b>${esc(st(id).name)}</b><small>${id} · ${st(id).short} · ${plural(activeLoans(id).length,'active loan')}</small></span></button>`).join(''):'')+(h.b.length?'<h4>Books</h4>'+h.b.map(x=>`<button type="button" role="option" data-a="bookview" data-v="${x.id}">${ic('book',16)}<span><b>${esc(x.title)}</b><small>${esc(x.author)} · ${x.id} · ${x.archived?'Archived':x.avail+' of '+x.total+' on shelf'}</small></span></button>`).join(''):'')+(h.l.length?'<h4>Active loans</h4>'+h.l.map(x=>`<button type="button" role="option" data-a="retopen" data-v="${x.tx}">${ic('in',16)}<span><b>${x.tx}</b><small>${esc(st(x.sid).name)} · ${esc(bk(x.book).title)} · due ${x.due}</small></span></button>`).join(''):''):`<div class="none">No students, books or active loans match “${esc(S.gq)}”.</div>`}</div>`:''}</form>`;
}
function popover(){
 if(S.pop==='notif'){const a=actionItems();return `<div class="pop" role="dialog" aria-label="Notifications"><div class="pop-h"><h3>Needs attention</h3><button class="link" data-a="go" data-v="attention">View all</button></div>${a.length?a.slice(0,6).map(x=>`<button class="pi" data-a="${x.act}" data-v="${esc(x.v)}">${badge(x.k==='r'?'Overdue':x.k==='a'?'Pending':'Borrowed',x.tag)}<span><b>${esc(x.t)}</b><small>${esc(x.d)}</small></span></button>`).join(''):'<div class="empty"><b>Nothing needs attention</b></div>'}</div>`}
 return `<div class="pop" role="menu" style="width:240px"><div class="pop-h"><div><b>${esc(ME.name)}</b><div class="muted" style="font-size:12px">${esc(ME.email)}</div></div></div><button class="pi" role="menuitem" data-a="go" data-v="settings">${ic('gear',16)}Settings</button><button class="pi" role="menuitem" data-a="go" data-v="help">${ic('help',16)}Help & guidelines</button><button class="pi" role="menuitem" data-a="demo">${ic('flask',16)}Demo controls: ${S.demo?'On':'Off'}</button><button class="pi danger" role="menuitem" data-a="logout">${ic('logout',16)}Sign out</button></div>`;
}

// ================= Sign-in =================
function loginView(){
 const L=S.login;let f;
 if(S.booting)f='<div class="empty"><span class="spin" style="border-color:#C9D3DE;border-top-color:var(--blue)"></span><b>Loading…</b></div>';
 else if(L.recovery)f=`<form data-a="newpw" novalidate><div><h2>Set a new password</h2><p class="muted" style="margin:4px 0 0">Use at least 8 characters.</p></div>${L.err?note('r','',L.err):''}${field('np1','New password','<input class="inp" id="np1" type="password" autocomplete="new-password">')}${field('np2','Repeat new password','<input class="inp" id="np2" type="password" autocomplete="new-password">')}<button class="btn btn-pri btn-block" type="submit"${L.busy?' disabled':''}>Save password</button></form>`;
 else if(L.forgot)f=`<form data-a="forgot" novalidate><div><h2>Reset your password</h2><p class="muted" style="margin:4px 0 0">We will email a reset link to your staff address.</p></div>${L.sent?note('g','Reset link sent','Check your email inbox for the link.'):''}${field('fe','Staff email',`<input class="inp" id="fe" type="email" value="${esc(L.email)}" autocomplete="username">`)}<button class="btn btn-pri btn-block" type="submit"${L.sent?' disabled':''}>Send reset link</button><button class="link" type="button" data-a="forgotoff" style="align-self:center">Back to sign in</button></form>`;
 else f=`<form data-a="login" novalidate><div><h2>Staff sign in</h2><p class="muted" style="margin:4px 0 0">Use your library staff account.</p></div>${L.err?note('r','Sign-in failed',L.err):''}${field('le','Email',`<input class="inp" id="le" type="email" autocomplete="username" value="${esc(L.email)}">`)}${field('lp','Password',`<div class="pw"><input class="inp${L.err?' bad':''}" id="lp" type="${L.show?'text':'password'}" autocomplete="current-password" value="${esc(L.pw)}"><button type="button" data-a="pwshow" aria-pressed="${L.show}">${L.show?'Hide':'Show'}</button></div>`)}<div class="row between"><span></span><button type="button" class="link" data-a="forgoton">Forgot password?</button></div><button class="btn btn-pri btn-block" type="submit"${L.busy?' disabled':''}>${L.busy?'<span class="spin" aria-hidden="true"></span> Signing in…':'Sign in'}</button>${CLOUD?'':'<div class="sim" style="display:block"><b>Prototype</b><div>The demo account is filled in (password <span class="mono">demo1234</span>). Any other password shows the failed sign-in state. No real authentication.</div></div>'}</form>`;
 return `<div class="login"><section class="id"><div class="crest"><img src="${SEAL}" alt="Sinag University seal"><span><b>Sinag University</b><small>University Library</small></span></div><div><h1>Library Management System</h1><div class="rule"></div><p>Circulation, catalog, student records and library clearance for the Sinag University Library.</p><ul><li>${ic('out',16)}Process borrowing and returns at the circulation desk</li><li>${ic('cert',16)}Decide library clearance and send it to the SIS</li><li>${ic('book',16)}Maintain catalog and holdings records</li></ul></div><small class="lfoot">Student records are provided by the Student Information System.</small></section><section class="fm">${f}</section></div>`;
}


