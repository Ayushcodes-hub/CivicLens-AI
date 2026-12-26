import {useEffect,useState} from "react";
const API=(import.meta as any).env.VITE_API_URL||"http://127.0.0.1:8000";
const L:any={introduced:"Introduced",in_committee:"In committee",passed_house:"Passed House",passed_senate:"Passed Senate",passed_both:"Sent to President",enacted:"Became law",vetoed:"Vetoed",in_progress:"In progress",unclassified:"Not classified"};
const NOW=Math.floor((new Date(Date.now()-172800000).getFullYear()-1789)/2)+1; const TABS=["Today","Live tracker","Bills","Laws","Members","AI research","Contact","Learn"];

async function get(path:string,opt?:RequestInit){
 const r=await fetch(API+path,opt);
 const d=await r.json().catch(()=>({}));
 if(!r.ok)throw new Error(d.detail||"Request failed. Check the backend window.");
 return d;
}
function useGet(path:string,every=0){
 const [s,set]=useState<any>({data:null,error:"",path:""});
 useEffect(()=>{
  let on=true;
  const run=()=>get(path).then(data=>on&&set({data,error:"",path,at:new Date().toLocaleTimeString()})).catch(e=>on&&set({data:null,error:e.message,path}));
  run();
  const t=every?setInterval(run,every):0;
  return()=>{on=false;if(t)clearInterval(t);};
 },[path]);
 return s.path===path?s:{data:null,error:""};
}
const Wait=({q}:{q:any})=>q.error?<p className="note">{q.error}</p>:!q.data?<p className="note">Loading...</p>:null;

function Rows({items,open}:{items:any[],open:any}){
 const [n,setN]=useState(18),[word,setWord]=useState(""),[old,setOld]=useState(false),[peek,setPeek]=useState("");
 const step:any={introduced:1,in_committee:2,passed_house:3,passed_senate:3,passed_both:4,vetoed:4,enacted:5};
 if(!items.length)return <p className="note">Nothing at this stage in the records checked.</p>;
 const shown=items.filter((b:any)=>`${b.type} ${b.number} ${b.title}`.toLowerCase().includes(word.toLowerCase()));
 if(old)shown.reverse();
 return <>
  <div className="bar"><input value={word} onChange={e=>setWord(e.target.value)} placeholder="Filter this list by word or number"/><button onClick={()=>setOld(!old)}>Reverse order</button></div>
  <p className="note">{shown.length} bills in this list</p>
  <div className="docket">{shown.slice(0,n).map((b:any,k:number)=>{const id=`${b.c||""}${b.type}${b.number}`;return <article className="bcard" key={id} style={{animationDelay:`${(k%9)*60}ms`}}>
   <div className="no">{b.c?`Congress ${b.c} | `:""}{b.type.toUpperCase()} {b.number}</div>
   <h3>{b.title}</h3>
   <div className="track">{[1,2,3,4,5].map(s=><i key={s} className={s<=(step[b.stage]||0)?"on":""}/>)}</div>
   <span className={"seal "+b.stage}>{L[b.stage]||"In progress"}</span>
   {peek===id&&<p>{b.action||"No action recorded"}<br/>{b.date||"No date"}</p>}
   <div className="acts"><button onClick={()=>setPeek(peek===id?"":id)}>{peek===id?"Fold":"Latest action"}</button><button className="go" onClick={()=>open(b)}>Open bill</button></div>
  </article>;})}</div>
  {shown.length>n&&<button className="btn" onClick={()=>setN(n+18)}>Turn to more bills</button>}
 </>;
}
function Feed({path,c,open,every}:{path:string,c:number,open:any,every?:number}){
 const q=useGet(`${path}/${c}`,every||0);
 const [f,setF]=useState("all");
 return <><div className="bar">{["all","passed_house","passed_senate","passed_both","enacted","vetoed","override"].map(k=>path==="/api/tracker"&&<button key={k} className={f===k?"on":""} onClick={()=>setF(k)}>{k==="all"?"All":k==="override"?"Veto override":L[k]}</button>)}</div>
  {f==="override"?<Vetoes open={open}/>:<><Wait q={q}/>{q.at&&<p className="note">Source: Congress.gov. Last checked {q.at}.</p>}{q.data&&<Rows items={q.data.filter((b:any)=>f==="all"||b.stage===f)} open={open}/>}</>}</>;
}

function Bills({c,open}:{c:number,open:any}){
 const [s,setS]=useState(""),[st,setSt]=useState("all"),[page,setPage]=useState(1),[ver,setVer]=useState(0),[busy,setBusy]=useState(false),[err,setErr]=useState("");
 const q=useGet(`/api/bills?congress=${c}&status=${st}&search=${encodeURIComponent(s)}&page=${page}&limit=25&v=${ver}`);
 async function load(){setBusy(true);setErr("");try{await get(`/api/sync/${c}?max_pages=8`,{method:"POST"});setVer(ver+1);}catch(e:any){setErr(e.message);}setBusy(false);}
 useEffect(()=>{get(`/api/bills?congress=${c}&limit=1`).then(d=>{if(!d.length)load();}).catch(()=>{});setPage(1);},[c]);
 return <><div className="bar"><input placeholder="Search bill titles" value={s} onChange={e=>{setS(e.target.value);setPage(1);}}/>
  <select value={st} onChange={e=>{setSt(e.target.value);setPage(1);}}><option value="all">All stages</option>{Object.keys(L).map(k=><option key={k} value={k}>{L[k]}</option>)}</select>
  <button onClick={load} disabled={busy}>{busy?"Retrieving bills...":"Retrieve more bills"}</button></div>
  {err&&<p className="note">{err}</p>}<Wait q={q}/>
  {q.data&&<Rows items={q.data.map((b:any)=>({type:b.bill_type,number:b.bill_number,title:b.title,stage:b.status,action:b.latest_action,date:b.latest_action_date}))} open={open}/>}
  <div className="bar"><button disabled={page===1} onClick={()=>setPage(page-1)}>Previous</button><span>Page {page}</span><button disabled={(q.data?.length||0)<25} onClick={()=>setPage(page+1)}>Next</button></div></>;
}

function Detail({c,b,close}:{c:number,b:any,close:any}){
 const path=`${c}/${b.type}/${b.number}`;
 const q=useGet(`/api/bills/${path}`);
 const [ai,setAi]=useState<any>(null),[busy,setBusy]=useState(false);
 const acts:any[]=[...new Map((q.data?.actions||[]).map((x:any)=>[x.actionDate+x.text,x])).values()];
 const t=acts.map((a:any)=>a.text).join(" ").toLowerCase();
 const steps:[string,boolean][]=[["Introduced",acts.length>0],["Committee",/referred to|committee/.test(t)],
  ["Passed House",/passed house|passed\/agreed to in house|on passage passed|received in the senate/.test(t)],
  ["Passed Senate",/passed senate|passed\/agreed to in senate|received in the house/.test(t)],
  ["President",/presented to the president|signed by president|vetoed/.test(t)],["Law",/became (public|private) law/.test(t)]];
 useEffect(()=>{if(q.data)analyse();},[q.data]); async function analyse(){setBusy(true);try{const d=await get(`/api/analysis/${path}`);setAi(d.analysis||d);}catch(e:any){setAi({error:e.message});}setBusy(false);}
 return <div className="shade" onClick={close}><div className="panel" onClick={e=>e.stopPropagation()}>
  <button className="btn" onClick={close}>Close</button><h2>{b.type.toUpperCase()} {b.number}</h2><p>{b.title}</p><Wait q={q}/>
  {q.data&&<><div className="steps">{steps.map(([n,on])=><span key={n} className={on?"on":""}>{n}</span>)}</div>
  <h3>Official summary</h3><p>{q.data.summaries?.length?plain(q.data.summaries[q.data.summaries.length-1].text):"No official summary has been published yet."}</p><h3>AI explanation</h3><p className="note">Written by AI from official records. It can be wrong, so check the official record.</p><button className="btn" onClick={analyse} disabled={busy}>{busy?"Analysing...":"Explain this bill"}</button>
  <FullText path={path}/>
  {ai&&<Report ai={ai}/>}
  <AskBill path={path}/><h3>Timeline, newest first</h3>{acts.map((a:any,i:number)=><p className="act" key={i}><b>{a.actionDate} {a.actionTime||""}</b><br/>{a.text}</p>)}</>}
 </div></div>;
}

function Members({c,open}:{c:number,open:any}){
 const q=useGet(`/api/roster/${c}`);
 const [s,setS]=useState(""),[ch,setCh]=useState("Senate"),[m,setM]=useState<any>(null);
 const list:any[]=(q.data||[]).filter((x:any)=>x.chamber===ch&&`${x.name} ${x.state} ${x.party}`.toLowerCase().includes(s.toLowerCase()));
 return <><div className="bar">{["Senate","House"].map(k=><button key={k} className={ch===k?"on":""} onClick={()=>{setCh(k);setM(null);}}>{k}</button>)}<input placeholder="Name, state or party" value={s} onChange={e=>setS(e.target.value)}/></div>
  <Wait q={q}/>{m&&<Card key={m.id} c={c} m={m} open={open}/>}
  <div className="grid">{list.map((x:any)=><button key={x.id} onClick={()=>window.open(`?m=${x.id}&c=${c}`,"_blank")}>{x.photo&&<img src={x.photo} alt="" loading="lazy"/>}<b>{x.name}</b><br/>{x.party}, {x.state}</button>)}</div></>;
}
function Card({c,m,open}:{c:number,m:any,open:any}){
 const q=useGet(`/api/scorecard/${c}/${m.id}?chamber=${m.chamber}`), p=useGet(`/api/member/${m.id}`), v=useGet(`/api/ideology/${c}/${m.id}`);
 const [ask,setAsk]=useState(""),[out,setOut]=useState("");
 const d=q.data, s=v.data?.score, site=p.data?.officialWebsiteUrl, office=p.data?.addressInformation;
 async function send(text:string){if(!text.trim())return;setOut("Reading the records...");
  try{const r=await get(`/api/ai/member/${c}/${m.id}`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({text})});setOut(r.answer);}catch(e:any){setOut(e.message);}}
 return <div className="card"><h2>{m.name}</h2><p><b>{m.party||"Party not listed"}</b> | {m.state} | {m.chamber}</p>
  <h3>Voting record: liberal to conservative</h3><Wait q={v}/>
  {v.data&&(s==null?<p className="note">No score published for this member in this Congress.</p>:<><div className="scale"><i style={{left:`${(s+1)*50}%`}}/></div><p>Liberal -1 | 0 | +1 Conservative<br/><b>{s.toFixed(2)}: {v.data.label}</b>. More conservative than {v.data.percent}% of the {m.chamber}.</p></>)}
  <p className="note">DW-NOMINATE from Voteview, based on roll call votes. It does not measure populism.</p>
  <Wait q={q}/>{d&&<div className="stats">{[["Bills sponsored",d.sponsored],["Passed a chamber",d.passed],["Became law",d.laws],["Recent votes cast",d.votes?`${d.votes.voted} of ${d.votes.checked}`:"No data"]].map(([k,x])=><div key={k}><b>{x}</b>{k}</div>)}</div>}
  <h3>Contact</h3><p>{office?`${office.officeAddress}. Phone ${office.phoneNumber}`:"No current office listed."}</p>
  {site&&<p><a className="btn" href={site} target="_blank" rel="noreferrer">Official website: send your message there</a></p>}
  <h3>Ask about this member</h3>
  <div className="bar">{["What has this member worked on?","What are their recent priorities?"].map(x=><button key={x} onClick={()=>send(x)}>{x}</button>)}<input value={ask} onChange={e=>setAsk(e.target.value)} onKeyDown={e=>{if(e.key==="Enter")send(ask);}} placeholder="Type a question, then press Enter"/></div>
  {out&&<div className="msg">{out}</div>}
  {d&&<Rows items={d.recent} open={open}/>}</div>;
}
function Research({c,open}:{c:number,open:any}){
 const [text,setText]=useState(""),[log,setLog]=useState<any[]>([]),[busy,setBusy]=useState(false);
 async function send(question:string){
  if(!question.trim()||busy)return;
  setBusy(true);setText("");
  const history=log.map((x:any)=>({role:x.role,content:x.content}));
  setLog([...log,{role:"user",content:question}]);
  try{const d=await get("/api/ai/ask",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({question,congress:c,history})});
   setLog(l=>[...l,{role:"assistant",content:d.answer,sources:d.sources}]);}
  catch(e:any){setLog(l=>[...l,{role:"assistant",content:e.message}]);}
  setBusy(false);
 }
 return <><div className="bar">{["Compare this Congress with the previous one","Which recent bills became law?","Find healthcare bills"].map(x=><button key={x} onClick={()=>send(x)}>{x}</button>)}</div>
  {log.map((x:any,i:number)=><div key={i} className={"msg "+x.role}>{clean(x.content)}{x.sources?.slice(0,4).map((s:any,j:number)=><button className="src" key={j} onClick={()=>open({type:s.bill_type,number:s.bill_number,title:s.title,c:s.congress})}>{s.title}</button>)}</div>)}
  {busy&&<p className="note">Researching...</p>}
  <div className="bar"><input value={text} placeholder="Ask about a bill or this Congress" onChange={e=>setText(e.target.value)} onKeyDown={e=>{if(e.key==="Enter")send(text);}}/><button onClick={()=>send(text)}>Ask</button></div></>;
}

const clean=(s:string)=>(s||"").replace(/\[([^\]]*)\]\([^)]*\)/g,"$1").replace(/https?:\/\/\S+/g,"").replace(/\*\*|__|`|\|/g,"").replace(/^\s*#+\s*/gm,"").replace(/^\s*\*\s+/gm,"- ");

function FullText({path}:{path:string}){
 const [t,setT]=useState("");
 return <><button className="btn" onClick={()=>{setT("Loading the text...");get(`/api/text/${path}`).then(d=>setT(d.text)).catch(e=>setT(e.message));}}>Read the full bill here</button>{t&&<div className="fulltext">{t}</div>}</>;
}

function Home({c,go,open}:{c:number,go:any,open:any}){
 const t=useGet(`/api/tracker/${c}`,60000),r=useGet(`/api/roster/${c}`);
 const steps=[["Introduced","A member files the bill."],["Committee","A small group studies it. Most bills stop here."],["Floor votes","The House and Senate must pass the same words."],["President","Signed into law, or vetoed."]];
 return <>
  <section className="intro"><h1>Congress, in plain sight.</h1><p>Follow every step a bill takes, meet the people voting, and ask anything.</p></section>
  <div className="photo reveal"><img src="/img/a.jpg" alt="West front of the United States Capitol"/></div>
  <section className="split"><h2>What moved most recently</h2><div><Wait q={t}/>{t.data?.slice(0,6).map((b:any)=><button className="row" key={b.type+b.number} onClick={()=>open(b)}><span/><span><b>{b.type.toUpperCase()} {b.number}</b><br/>{L[b.stage]}</span><span className="title">{b.title}</span><span>{b.date}</span></button>)}<button className="btn" onClick={()=>go("Bills")}>See all bills</button></div></section>
  <div className="photo reveal"><img src="/img/b.jpg" alt="The Capitol building seen in full"/></div>
  <Chambers/><Faces list={r.data||[]} go={go}/><section className="split"><h2>How a bill travels</h2><div>{steps.map(([h,p],i)=><div className="stack" style={{top:110+i*22}} key={h}><h3>{h}</h3><p>{p}</p></div>)}</div></section>
  <section><h2>The people voting</h2><div className="grid">{r.data?.filter((m:any)=>m.photo&&m.chamber==="Senate").slice(0,12).map((m:any)=><button key={m.id} onClick={()=>go("People")}><img src={m.photo} alt=""/><b>{m.name}</b><br/>{m.state}</button>)}</div></section>
  <div className="photo reveal"><img src="/img/c.jpg" alt="United States Capitol, west side"/></div>
  <Monuments/><section className="intro reveal"><h2>Confused about something?</h2><p>Ask in your own words.</p><button className="btn" onClick={()=>go("Ask")}>Ask a question</button></section></>;
}

function Switch({names,value,set}:{names:string[],value:string,set:any}){
 return <div className="bar">{names.map(n=><button key={n} className={value===n?"on":""} onClick={()=>set(n)}>{n}</button>)}</div>;
}

/*CL5*/
const Q=new URLSearchParams(location.search);
if(Q.get("n"))document.body.classList.add("billwin");
const billUrl=(b:any,c:any)=>"?"+new URLSearchParams({c:String(c),t:b.type,n:String(b.number),h:b.title||"",s:b.stage||""});
function Live({c}:{c:number}){
 const [url,setUrl]=useState(()=>{try{return localStorage.getItem("clvideo")||""}catch{return ""}});
 const id=url.match(/(?:v=|youtu\.be\/|live\/|embed\/)([\w-]{11})/)?.[1];
 return <><h1>Congress, live.</h1>
  <p>Paste a YouTube link to a floor or committee stream, such as one from the House Clerk’s channel, and it plays here.</p>
  <div className="bar"><input value={url} onChange={e=>{setUrl(e.target.value);try{localStorage.setItem("clvideo",e.target.value)}catch{}}} placeholder="Paste a YouTube video link"/></div>
  {id&&<iframe className="cam" src={`https://www.youtube.com/embed/${id}`} title="Congress video" allow="autoplay; encrypted-media; fullscreen"/>}
  <Today c={c}/></>;
}
function Vetoes({open}:{open:any}){
 return <div className="rulebox"><h3>Vetoes and override votes, 119th Congress</h3>
  {[[131,"Finish the Arkansas Valley Conduit Act","248 to 177"],[504,"Miccosukee Reserved Area Amendments Act","236 to 188"]].map(([n,h,v])=><p key={n}><b>H.R. {n}</b> {h}<br/>House override failed, {v}, on January 8, 2026. <button className="btn" onClick={()=>open({c:119,type:"hr",number:n,title:h,stage:"vetoed"})}>Open bill</button></p>)}
  <a href="https://www.senate.gov/legislative/vetoes/TrumpDJ2.htm" target="_blank" rel="noreferrer">Check the official veto list for newer ones</a></div>;
}
function Library(){
 return <><History/><h2>Congress library</h2><div className="rules">{[["The Constitution, explained","https://constitution.congress.gov/"],["House rules","https://clerk.house.gov/legislative/house-rules.pdf"],["Senate procedure sources","https://www.congress.gov/crs-product/RL30788"],["Calendars and schedules","https://www.congress.gov/calendars-and-schedules"],["Bulk bills, laws and statutes","https://www.govinfo.gov/bulkdata/"],["Voting scores","https://voteview.com/"]].map(([t,u])=><button key={u} onClick={()=>window.open(u,"_blank")}>{t}</button>)}</div></>;
}
/*CL5END*/
/*CL6*/
export function MemberPage(){
 const id=Q.get("m")||"", c=Number(Q.get("c"))||119;
 const r=useGet(`/api/roster/${c}`), v=useGet(`/api/record/${c}/${id}`);
 const [tab,setTab]=useState("Votes"),[f,setF]=useState("All"),[word,setWord]=useState("");
 const m=r.data?.find((x:any)=>x.id===id), d=v.data;
 const list=(d?.recent||[]).filter((x:any)=>(f==="All"||x.cast===f)&&x.text.toLowerCase().includes(word.toLowerCase()));
 const open=(b:any)=>window.open(billUrl(b,b.c||c),"_blank");
 const pct=(n:any)=>n==null?"Not published":n+"%";
 return <main><div className="hero">{m?.photo&&<img src={m.photo} alt=""/>}<div><h1>{m?.name||"Loading member..."}</h1><p>{m?`${m.party} | ${m.state} | ${m.chamber} | Congress ${c}`:""}</p></div></div>
  <div className="bar">{["Votes","Profile, bills and questions"].map(x=><button key={x} className={tab===x?"on":""} onClick={()=>setTab(x)}>{x}</button>)}</div>
  {tab==="Votes"?<><Wait q={v}/>{d&&<>
   <div className="stats">{[["Roll calls",d.total],["Voted",d.voted],["Missed",d.missed],["With own party",pct(d.party)],["With President's position",pct(d.president)]].map(([k,n])=><div className="tile" key={k}><b>{n}</b>{k}</div>)}</div>
   <p>Attendance on roll calls</p><div className="meter"><i style={{width:`${d.total?100*(d.total-d.missed)/d.total:0}%`}}/></div>
   <p className="note">Source: Voteview. Working hours are not published; missed votes are not the same as hours worked.</p>
   <div className="bar">{["All","Yea","Nay","Missed","Present"].map(x=><button key={x} className={f===x?"on":""} onClick={()=>setF(x)}>{x}</button>)}<input value={word} onChange={e=>setWord(e.target.value)} placeholder="Search these votes"/></div>
   <div className="docket">{list.map((x:any)=><article className="bcard" key={x.roll}><div className="no">{x.date} | Roll {x.roll} {x.bill}</div><h3>{x.text}</h3><span className={"seal "+(x.cast==="Yea"?"enacted":"")}>{x.cast}</span></article>)}</div></>}</>
  :m&&<Card c={c} m={m} open={open}/>}
 </main>;
}
function LiveFinder(){
 const [ch,setCh]=useState("House");
 const q=useGet(`/api/livevideo?chamber=${ch}`,600000);
 return <><h2>Live now on YouTube</h2><div className="bar">{["House","Senate"].map(x=><button key={x} className={ch===x?"on":""} onClick={()=>setCh(x)}>{x}</button>)}</div><Wait q={q}/>
  {q.data&&!q.data.length&&<p className="note">No live stream found right now.</p>}
  {q.data?.map((x:any)=><div key={x.id}><p><b>{x.title}</b> from {x.channel}</p><iframe className="cam" src={`https://www.youtube.com/embed/${x.id}`} title={x.title} allow="encrypted-media; fullscreen"/></div>)}</>;
}
/*CL6END*/
/*CL7*/
const HISTORY=[["1789","The First Congress meets in New York."],["1800","Congress moves to Washington, D.C."],["1814","British troops burn the Capitol."],["1845","First veto override, under President Tyler."],["1913","17th Amendment: voters elect senators directly."],["1917","The Senate adopts cloture to end filibusters."],["1929","The House is set to stay at 435 seats."],["1933","20th Amendment moves the start of Congress to January 3."],["1946","Legislative Reorganization Act modernizes committees."],["1964","The Senate breaks a long filibuster and the Civil Rights Act passes."],["1974","Congressional Budget Act creates the modern budget process."],["1975","Cloture drops to three-fifths of senators for most matters."],["1979","House floor proceedings go on television. The Senate follows in 1986."],["2013 and 2017","The Senate lowers the cloture threshold for nominations to a majority."]];
function History(){return <><h2>Congress through history</h2>{HISTORY.map(([y,t])=><div className="era reveal" key={y}><b>{y}</b><span>{t}</span></div>)}</>;}
/*CL7END*/
export default function App(){
 const [tab,setTab]=useState("Home"),[c,setC]=useState(Number(Q.get("c"))||NOW),[bill,setBill]=useState<any>(Q.get("n")?{type:Q.get("t"),number:Q.get("n"),title:Q.get("h"),stage:Q.get("s")}:null),[bv,setBv]=useState("Moving now"),[pv,setPv]=useState("Scorecards"),[y,setY]=useState(0);
 const open=(b:any)=>window.open(billUrl(b,b.c||c),"_blank");
 const go=(x:string)=>{setTab(x);scrollTo(0,0);};
 useEffect(()=>{
  const io=new IntersectionObserver(es=>es.forEach(e=>{(e.target as HTMLElement).dataset.in=e.isIntersecting?"1":"0";}),{threshold:.05});
  const scan=()=>document.querySelectorAll(".row,.reveal,.stats>div,.grid>button,h2").forEach(el=>io.observe(el));
  const mo=new MutationObserver(scan);mo.observe(document.body,{childList:true,subtree:true});scan();
  const on=()=>setY(window.scrollY);addEventListener("scroll",on,{passive:true});
  return()=>{io.disconnect();mo.disconnect();removeEventListener("scroll",on);};
 },[]);
 return <div style={{"--y":y} as any}><header><button className="logo" onClick={()=>go("Home")}>CivicLens</button><nav>{["Home","Bills","People","Ask","Learn","Live"].map(x=><button key={x} className={tab===x?"on":""} onClick={()=>go(x)}>{x}</button>)}</nav>
  <select value={c} onChange={e=>setC(Number(e.target.value))}>{Array.from({length:28},(_,i)=>NOW-i).map(n=><option key={n} value={n}>Congress {n} ({1789+2*(n-1)} to {1791+2*(n-1)})</option>)}</select></header>
  <LiveBar/><main key={tab}>
  {tab==="Home"&&<Home c={c} go={go} open={open}/>}
  {tab==="Bills"&&<><h1>Where every bill stands.</h1><Find c={c} open={open}/><Switch names={["Moving now","Became law","Search all"]} value={bv} set={setBv}/>{bv==="Search all"?<Bills c={c} open={open}/>:<Feed key={bv+c} path={bv==="Became law"?"/api/laws":"/api/tracker"} c={c} open={open} every={60000}/>}</>}
  {tab==="People"&&<><h1>Who represents you.</h1><Switch names={["Scorecards","Contact mine"]} value={pv} set={setPv}/>{pv==="Scorecards"?<Members key={c} c={c} open={open}/>:<Contact key={c} c={c}/>}</>}
  {tab==="Learn"&&<><h1>How Congress works.</h1><Library/><Learn/><Rules/></>}{tab==="Live"&&<Live c={c}/>}
  <div hidden={tab!=="Ask"}><Chat c={c} open={open}/></div></main>
  {bill&&<Detail c={bill.c||c} b={bill} close={()=>Q.get("n")?window.close():setBill(null)}/>}</div>;
}

function AskBill({path}:{path:string}){
 const [text,setText]=useState(""),[out,setOut]=useState(""),[busy,setBusy]=useState(false);
 async function send(q:string){ if(!q.trim()||busy)return; setBusy(true); setOut("Reading the live record...");
  try{const d=await get(`/api/ai/bill/${path}`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({text:q})});setOut(d.answer);}catch(e:any){setOut(e.message);} setBusy(false); }
 return <div><h3>Ask about this bill</h3><div className="bar">{["Where is it now?","Why has it stalled?","Who does it affect?"].map(x=><button key={x} onClick={()=>send(x)}>{x}</button>)}<input value={text} onChange={e=>setText(e.target.value)} placeholder="Your question"/><button onClick={()=>send(text)}>Ask</button></div><p className="msg">{clean(out)}</p></div>;
}

function Today({c}:{c:number}){
 const now=useNow(), t=useGet(`/api/tracker/${c}`,60000);
 const [cam,setCam]=useState("");
 const next:any={passed_house:"Goes to the Senate",passed_senate:"Goes to the House, unless the House already passed the same text",passed_both:"Waiting on the President",enacted:"Finished: now law",vetoed:"Needs two-thirds of both chambers to override"};
 const feeds:any={House:"https://live.house.gov/",Senate:"https://www.senate.gov/legislative/floor_activity_pail.htm"};
 return <>
  <h2>Congress right now</h2>
  <div className="chambers">{["House","Senate"].map(h=>{const live=MEETINGS.find(m=>m.who.includes(h)&&now>=+new Date(m.at)&&now<+new Date(m.at)+900000);const up=MEETINGS.find(m=>m.who.includes(h)&&+new Date(m.at)>now);
   return <div className="chamber" key={h}><h3>{h}</h3><b>{live?"Scheduled to be meeting now":"No meeting scheduled at this moment"}</b>
    <p>{up?<>Next listed: {up.what}<br/>{when(up.at)}<br/>In {left(+new Date(up.at)-now)}</>:"No further date listed here. Check the official page."}</p>
    <button className="btn" onClick={()=>window.open(feeds[h],"live"+h,"width=960,height=640")}>Watch in a pop-up</button> <a href={feeds[h]} target="_blank" rel="noreferrer">Open official page</a></div>;})}</div>
  {cam&&<><iframe className="cam" src={feeds[cam]} title={cam+" live"} allowFullScreen/><p className="note">If this box stays blank, the official site does not allow embedding. Use Open official page.</p></>}
  <p className="note">Speakers and recesses are not tracked here. Check the official video or floor log.</p>
  <h2>Schedule</h2>
  {MEETINGS.map(m=><p className={"act"+(+new Date(m.at)<now?" past":"")} key={m.at+m.who}><b>{m.who}</b>: {m.what}<br/>{when(m.at)}</p>)}
  <p className="note">Entered by hand on December 27, 2026. Times can change.</p>
  <h2>Where bills are going</h2><Wait q={t}/>
  {t.data?.slice(0,8).map((b:any)=><p className="act" key={b.type+b.number}><b>{b.type.toUpperCase()} {b.number}</b> {b.title}<br/>{L[b.stage]} ({b.date}). {next[b.stage]}</p>)}
 </>;
}
const MEETINGS=[
 {who:"Senate",what:"Pro forma session (no business)",at:"2026-12-28T13:00:00-05:00"},
 {who:"Senate",what:"Pro forma session (no business)",at:"2026-12-31T12:00:00-05:00"},
 {who:"Senate",what:"Last pro forma of the 119th Congress",at:"2027-01-03T11:45:00-05:00"},
 {who:"House and Senate",what:"120th Congress convenes",at:"2027-01-03T12:00:00-05:00"}];
const when=(s:string)=>`${new Date(s).toLocaleString()} your time (${new Date(s).toLocaleString("en-US",{timeZone:"America/New_York",weekday:"short",month:"short",day:"numeric",hour:"numeric",minute:"2-digit"})} Washington)`;
const left=(ms:number)=>`${Math.floor(ms/86400000)}d ${Math.floor(ms/3600000)%24}h ${Math.floor(ms/60000)%60}m`;
function useNow(){const [n,set]=useState(Date.now());useEffect(()=>{const t=setInterval(()=>set(Date.now()),15000);return()=>clearInterval(t);},[]);return n;}
function LiveBar(){
 const now=useNow(),[ok,setOk]=useState(typeof Notification!=="undefined"&&Notification.permission==="granted");
 const m=MEETINGS.find(x=>+new Date(x.at)+900000>now);
 const on=!!m&&now>=+new Date(m.at);
 useEffect(()=>{if(on&&ok&&m)new Notification(`${m.who}: scheduled start`,{body:m.what,tag:m.at});},[on,ok]);
 if(!m)return null;
 return <div className={"livebar"+(on?" on":"")}><span>{on?"Scheduled now":`Next in ${left(+new Date(m.at)-now)}`} | {m.who}: {m.what}</span>{!ok&&typeof Notification!=="undefined"&&<button onClick={()=>Notification.requestPermission().then(p=>setOk(p==="granted"))}>Notify me</button>}</div>;
}
function Contact({c}:{c:number}){
 const q=useGet(`/api/roster/${c}`);
 const [state,setState]=useState(""),[id,setId]=useState(""),[issue,setIssue]=useState(""),[out,setOut]=useState("");
 const all:any[]=q.data||[];
 async function draft(){setOut("Writing...");try{const d=await get("/api/ai/letter",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({text:issue})});setOut(d.answer);}catch(e:any){setOut(e.message);}}
 return <><Wait q={q}/><div className="bar"><select value={state} onChange={e=>{setState(e.target.value);setId("");}}><option value="">Choose your state</option>{[...new Set(all.map((m:any)=>m.state))].sort().map((s:any)=><option key={s}>{s}</option>)}</select></div>
  <div className="grid">{all.filter((m:any)=>m.state===state).map((m:any)=><button className="reveal" key={m.id} onClick={()=>setId(m.id)}>{m.photo&&<img src={m.photo} alt=""/>}<b>{m.name}</b><br/>{m.chamber}, {m.party}</button>)}</div>
  {id&&<Profile key={id} id={id}/>}
  <h2>Raise a complaint or request</h2><p className="note">Draft it here, then send it yourself through the member's official website. Nothing is sent from this site.</p>
  <textarea value={issue} onChange={e=>setIssue(e.target.value)} placeholder="Describe the problem and what you want done"/><div className="bar"><button onClick={draft} disabled={!issue.trim()}>Draft my letter</button>{out&&<button onClick={()=>navigator.clipboard.writeText(out)}>Copy letter</button>}</div><p className="msg">{out}</p></>;
}
function Profile({id}:{id:string}){
 const q=useGet(`/api/member/${id}`); const m=q.data; const a=m?.addressInformation;
 return <div className="card"><Wait q={q}/>{m&&<><h2>{m.directOrderName}</h2><p>{a?`${a.officeAddress}, ${a.city} ${a.zipCode}. Phone ${a.phoneNumber}`:"No current office listed."}</p>
  <p>Bills sponsored in career: {m.sponsoredLegislation?.count??"Not listed"}. Leadership roles: {m.leadership?.map((l:any)=>`${l.type} (${l.congress})`).join(", ")||"None listed"}.</p>
  </>}</div>;
}

function Learn(){
 const items=[["How a bill becomes law","A member introduces it and a committee studies it. One chamber votes, then the other must pass the same text. The President signs or vetoes it. Two thirds of both chambers can override a veto."],
 ["Why bills get blocked","Many never leave committee. Others are never scheduled, cannot get the 60 votes usually needed to end Senate debate, differ between chambers, or are vetoed."],
 ["What a session and adjournment are","A Congress lasts two years, usually with two sessions. Adjourning sine die ends a session."],
 ["The House and the Senate","The House has 435 voting members with two-year terms. The Senate has 100 members with six-year terms."],
 ["A short history","The First Congress met in New York in 1789. Congress moved to Washington in 1800. Since the 17th Amendment in 1913, voters elect senators directly."],
 ["Traditions","The Senate reads Washington's Farewell Address each year. House bills are filed in a box called the hopper. The mace stands for the House's authority."]];
 return <>{items.map(([h,p])=><section className="split reveal" key={h}><h2>{h}</h2><p className="big">{p}</p></section>)}</>;
}

function Pic({src,title,text}:{src:string,title:string,text:string}){
 return <figure className="reveal"><img src={`/img/${src}.jpg`} alt={title} loading="lazy" onError={e=>{e.currentTarget.parentElement!.style.display="none";}}/><figcaption><b>{title}</b><br/>{text}</figcaption></figure>;
}
function Chambers(){
 return <section><h2>The two rooms where laws are made</h2><div className="duo"><Pic src="senate" title="Senate chamber" text="100 senators, two from every state."/><Pic src="house" title="House chamber" text="435 voting members, shared out by population."/></div></section>;
}
function Faces({list,go}:{list:any[],go:any}){
 const people=list.filter((m:any)=>m.photo);
 const rows=["Senate","House"].map(c=>people.filter((m:any)=>m.chamber===c).slice(0,24));
 return <section><h2>Faces of Congress</h2>{rows.map((r:any[],i:number)=><div className={"faces f"+i} key={i}>{r.map((m:any)=><button key={m.id} onClick={()=>go("People")}><img src={m.photo} alt={m.name}/><b>{m.name}</b><br/>{m.party}, {m.state}</button>)}</div>)}</section>;
}
function Monuments(){
 const items=[["white","The White House","Where the President signs or vetoes bills."],["court","Supreme Court","Decides whether laws follow the Constitution."],["library","Library of Congress","Keeps the record and serves Congress with research."],["lincoln","Lincoln Memorial","Honors the sixteenth President."],["washington","Washington Monument","Honors the first President."],["hall","Independence Hall","Where the Constitution was written in 1787."]];
 return <section><h2>Landmarks of American politics</h2><div className="duo">{items.map(([s,t,x])=><Pic key={s} src={s} title={t} text={x}/>)}</div></section>;
}
const plain=(s:string)=>new DOMParser().parseFromString(s,"text/html").body.textContent||"";
const post=(path:string,body:any)=>get(path,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)});

function Report({ai}:{ai:any}){
 const order=["executive_summary","legislative_status","what_it_does","key_provisions","people_affected","advantages","disadvantages","economic_impact","fiscal_impact","government_impact","presidential_context","historical_context","uncertainties","overall_assessment","error"];
 return <div className="report">{order.filter(k=>ai[k]&&String(ai[k]).length).map(k=><section key={k} className={k}><h4>{k==="executive_summary"?"In short":k.replace(/_/g," ")}</h4>{Array.isArray(ai[k])?<ul>{ai[k].map((v:any,i:number)=><li key={i}>{String(v)}</li>)}</ul>:<p>{String(ai[k])}</p>}</section>)}</div>;
}

function Find({c,open}:{c:number,open:any}){
 const [q,setQ]=useState(""),[list,setList]=useState<any[]|null>(null),[note,setNote]=useState("");
 async function run(){if(!q.trim())return;setNote("Searching the record...");setList(null);
  try{const d=await get(`/api/find/${c}?q=${encodeURIComponent(q)}`);setList(d);setNote(d.length?"Closest matches first. Open one to confirm it is yours.":"No match in the records searched. Try other words, another Congress, or a number like HR 3838.");}catch(e:any){setNote(e.message);}}
 return <div className="find"><div className="bar"><input value={q} onChange={e=>setQ(e.target.value)} onKeyDown={e=>{if(e.key==="Enter")run();}} placeholder="Describe the bill, such as: 1986 tax reform"/><button className="on" onClick={run}>Find bill</button></div><p className="note">{note}</p>{list&&list.length>0&&<Rows items={list} open={open}/>}</div>;
}

function Chat({c,open}:{c:number,open:any}){
 const [log,setLog]=useState<any[]>([]),[text,setText]=useState(""),[mode,setMode]=useState("Simple"),[busy,setBusy]=useState(false);
 async function send(q:string){
  if(!q.trim()||busy)return;setBusy(true);setText("");const history=log;
  setLog([...history,{role:"user",content:q}]);
  try{const d=await post("/api/chat",{text:q,c,mode,history});setLog(l=>[...l,{role:"ai",content:d.answer,sources:d.sources,q}]);}
  catch(e:any){setLog(l=>[...l,{role:"ai",content:e.message,q}]);}
  setBusy(false);
 }
 const ideas=["Which bill created the big tax changes of this Congress?","Explain how a bill can die in the Senate","What became law most recently?","What should I ask my representative?"];
 return <div className="chat2">{!log.length&&<><h1>What can I help you understand?</h1><div className="ideas">{ideas.map(x=><button key={x} onClick={()=>send(x)}>{x}</button>)}</div></>}
  {log.map((x:any,i:number)=><div key={i} className={"turn "+x.role}>{x.role==="ai"?clean(x.content):x.content}
   {x.sources?.map((s:any)=><button className="src" key={s.type+s.number} onClick={()=>open(s)}>{s.type.toUpperCase()} {s.number}: {s.title}</button>)}
   {x.role==="ai"&&<div className="tools"><button onClick={()=>navigator.clipboard.writeText(clean(x.content))}>Copy</button><button onClick={()=>send(x.q)}>Try again</button><button onClick={()=>send("Explain that more simply: "+x.q)}>Simpler</button></div>}</div>)}
  {busy&&<div className="turn ai thinking">Reading the record</div>}
  <div className="composer"><textarea value={text} onChange={e=>setText(e.target.value)} onKeyDown={e=>{if(e.key==="Enter"&&!e.shiftKey){e.preventDefault();send(text);}}} placeholder="Ask anything about Congress"/>
   <div className="bar">{["Simple","Detailed","Both sides"].map(x=><button key={x} className={mode===x?"on":""} onClick={()=>setMode(x)}>{x}</button>)}<button onClick={()=>setLog([])}>New chat</button><button className="on" onClick={()=>send(text)} disabled={busy}>Send</button></div></div></div>;
}

const HOUSE="The Speaker|Other officers|Members and delegates|The Hall of the House|Broadcasting|Reporters and media galleries|Records|Subpoenas|Questions of privilege|Organization of committees|Committee procedure|Receipt and referral of bills|Calendars and committee reports|Order of business|Business on special days|Motions and amendments|Decorum and debate|Committee of the Whole|Motions after amendments|Voting and quorum calls|Restrictions on certain bills|Relations with the Senate|Code of conduct|Use of official funds|Outside income and gifts|Financial disclosure|Employment negotiations|Reserved|General provisions";
const SENATE="Appointing a Senator to the chair|Credentials and oath questions|Oaths|Start of daily sessions|Suspending and amending rules|Quorum|Morning business|Order of business|Messages|Special orders|Papers|Voting|Reconsideration|Bills and resolutions|Amendments and motions|Appropriations|Referral to committees|Business carried between sessions|Debate|Questions of order|Closed sessions|Precedence of motions and cloture|Floor privileges|Appointing committees|Standing committees|Committee procedure|Committee staff|Conference committees|Executive sessions|Treaties|Nominations|Records for the President|The Chamber and Senate wing|Financial disclosure|Gifts|Outside earned income|Conflict of interest|Unofficial office accounts|Foreign travel|Franked mail|Political fund activity|Employment practices|Representation by Members|Earmarks";
function Rules(){
 const [ch,setCh]=useState("House"),[s,setS]=useState(""),[sel,setSel]=useState(""),[out,setOut]=useState("");
 async function explain(name:string){setSel(name);setOut("Explaining...");try{setOut((await post("/api/rule",{text:name})).answer);}catch(e:any){setOut(e.message);}}
 return <section><h2>The rulebooks, rule by rule</h2><p className="note">Rule numbers and short titles, with AI explanations. This is a guide, not the official text, and rules can change each Congress.</p><Switch names={["House","Senate"]} value={ch} set={(x:string)=>{setCh(x);setSel("");}}/><div className="bar"><input placeholder="Search the rules" value={s} onChange={e=>setS(e.target.value)}/></div>
  {sel&&<div className="turn ai rulebox"><b>{sel}</b><br/>{clean(out)}</div>}
  <div className="rules">{(ch==="House"?HOUSE:SENATE).split("|").map((t,i)=>({t,n:i+1})).filter(r=>r.t.toLowerCase().includes(s.toLowerCase())).map(r=><button key={ch+r.n} onClick={()=>explain(`${ch} Rule ${r.n}: ${r.t}`)}><small>Rule {r.n}</small>{r.t}</button>)}</div></section>;
}
