"use client";
import { useState } from "react";
import { Activity, ArrowUpRight, Bot, Cpu, LockKeyhole, Play, Radio, ShieldCheck, Square, TerminalSquare, Wallet, Zap } from "lucide-react";
import { GeneratedInterface } from "@/components/generated-interface";

type ExecResult = { success?: boolean; exitCode?: number; stdout?: string; stderr?: string; error?: string };
export default function Home() {
  const [prompt,setPrompt]=useState("Create an execution plan for analyzing a CSV with Python. Include validation, resource limits, and expected outputs.");
  const [response,setResponse]=useState(""); const [streaming,setStreaming]=useState(false);
  const [language,setLanguage]=useState<"python"|"node">("python");
  const [code,setCode]=useState("print('Hello from an isolated machine!')\nprint('SandboxPilot is ready.')");
  const [workerToken,setWorkerToken]=useState(""); const [sandbox,setSandbox]=useState<{id:string;name:string}|null>(null);
  const [execResult,setExecResult]=useState<ExecResult|null>(null); const [busy,setBusy]=useState(false);
  const [files,setFiles]=useState<any[]>([]); const [filePath,setFilePath]=useState("/workspace");
  const [selectedFile,setSelectedFile]=useState<string|null>(null); const [fileContent,setFileContent]=useState("");
  const [metrics,setMetrics]=useState<any>(null);
  const [monidQuery,setMonidQuery]=useState("web search and research current Python sandbox security guidance");
  const [monidItems,setMonidItems]=useState<any[]>([]); const [selected,setSelected]=useState<any>(null);
  const [input,setInput]=useState("{}"); const [monidResult,setMonidResult]=useState<any>(null); const [monidBusy,setMonidBusy]=useState(false);
  async function generate(){
    setStreaming(true);setResponse("");
    try{const res=await fetch("/api/generate",{method:"POST",headers:{"Content-Type":"application/json","Authorization":`Bearer ${workerToken}`},body:JSON.stringify({prompt})});if(!res.ok||!res.body)throw new Error(await res.text());const reader=res.body.getReader();const decoder=new TextDecoder();while(true){const {value,done}=await reader.read();if(done)break;setResponse(v=>v+decoder.decode(value,{stream:true}));}}
    catch(e){setResponse(`Generation unavailable: ${e instanceof Error?e.message:"unknown error"}`);}finally{setStreaming(false);}
  }
  async function createSandbox(){
    if(!workerToken.trim()){setExecResult({error:"Enter the worker access token first."});return;}
    setBusy(true);setExecResult(null);
    try{const res=await fetch("/api/sandboxes",{method:"POST",headers:{"Content-Type":"application/json","Authorization":`Bearer ${workerToken}`},body:JSON.stringify({language})});const data=await res.json();if(!res.ok)throw new Error(data.error||"Could not create sandbox.");setSandbox({id:data.id,name:data.name});setFiles([]);setSelectedFile(null);setMetrics(null);}
    catch(e){setExecResult({error:e instanceof Error?e.message:"Sandbox creation failed"});}finally{setBusy(false);}
  }
  async function execute(){
    if(!sandbox){setExecResult({error:"Create a sandbox before executing code."});return;}
    setBusy(true);setExecResult({stdout:"",stderr:""});
    let stdout="",stderr="",exitCode:number|undefined;
    try{
      const res=await fetch(`/api/sandboxes/${sandbox.id}/stream`,{method:"POST",headers:{"Content-Type":"application/json","Authorization":`Bearer ${workerToken}`},body:JSON.stringify({language,code})});
      if(!res.ok||!res.body)throw new Error(await res.text()||"Could not start execution stream.");
      const reader=res.body.getReader(),decoder=new TextDecoder();let buffer="";
      while(true){
        const {value,done}=await reader.read();if(done)break;
        buffer+=decoder.decode(value,{stream:true});
        let boundary=buffer.indexOf("\n\n");
        while(boundary>=0){
          const frame=buffer.slice(0,boundary);buffer=buffer.slice(boundary+2);
          const line=frame.split("\n").find(item=>item.startsWith("data: "));
          if(line){
            const event=JSON.parse(line.slice(6));
            if(event.kind==="stdout"){stdout+=event.data;setExecResult({stdout,stderr});}
            else if(event.kind==="stderr"){stderr+=event.data;setExecResult({stdout,stderr});}
            else if(event.kind==="exited"){exitCode=event.code;setExecResult({success:exitCode===0,exitCode,stdout,stderr});}
            else if(event.kind==="error")throw new Error(event.message||"Stream failed.");
          }
          boundary=buffer.indexOf("\n\n");
        }
      }
      if(exitCode===undefined)setExecResult({error:"Execution stream ended without an exit event.",stdout,stderr});
    }catch(e){setExecResult({error:e instanceof Error?e.message:"Execution failed",stdout,stderr});}
    finally{setBusy(false);}
  }
  async function loadFiles(path="/workspace"){
    if(!sandbox)return;
    try{const res=await fetch(`/api/sandboxes/${sandbox.id}/files?path=${encodeURIComponent(path)}`,{headers:{"Authorization":`Bearer ${workerToken}`}});const data=await res.json();if(!res.ok)throw new Error(data.error||"Could not list files.");setFiles(data.entries||[]);setFilePath(path);setSelectedFile(null);}
    catch(e){setExecResult({error:e instanceof Error?e.message:"File listing failed"});}
  }
  async function openFile(path:string){
    if(!sandbox)return;
    try{const res=await fetch(`/api/sandboxes/${sandbox.id}/files?file=${encodeURIComponent(path)}`,{headers:{"Authorization":`Bearer ${workerToken}`}});const data=await res.json();if(!res.ok)throw new Error(data.error||"Could not read file.");setSelectedFile(path);setFileContent(data.content||"");}
    catch(e){setExecResult({error:e instanceof Error?e.message:"File read failed"});}
  }
  async function saveFile(){
    if(!sandbox||!selectedFile)return;
    try{const res=await fetch(`/api/sandboxes/${sandbox.id}/files`,{method:"PUT",headers:{"Content-Type":"application/json","Authorization":`Bearer ${workerToken}`},body:JSON.stringify({path:selectedFile,content:fileContent})});const data=await res.json();if(!res.ok)throw new Error(data.error||"Could not save file.");setExecResult({success:true,stdout:`Saved ${data.path} (${data.bytes} bytes)`});}
    catch(e){setExecResult({error:e instanceof Error?e.message:"File save failed"});}
  }
  async function loadMetrics(){
    if(!sandbox)return;
    try{const res=await fetch(`/api/sandboxes/${sandbox.id}/metrics`,{headers:{"Authorization":`Bearer ${workerToken}`}});const data=await res.json();if(!res.ok)throw new Error(data.error||"Metrics unavailable.");setMetrics(data);}
    catch(e){setExecResult({error:e instanceof Error?e.message:"Metrics unavailable"});}
  }
  async function stopSandbox(){
    if(!sandbox)return;setBusy(true);
    try{const res=await fetch(`/api/sandboxes/${sandbox.id}`,{method:"DELETE",headers:{"Authorization":`Bearer ${workerToken}`}});const data=await res.json();if(!res.ok)throw new Error(data.error||"Stop failed.");setSandbox(null);setExecResult(null);}
    catch(e){setExecResult({error:e instanceof Error?e.message:"Stop failed"});}finally{setBusy(false);}
  }
  async function monid(operation:string,extra:Record<string,unknown>){
    const res=await fetch("/api/monid",{method:"POST",headers:{"Content-Type":"application/json","Authorization":`Bearer ${workerToken}`},body:JSON.stringify({operation,...extra})});const data=await res.json();if(!res.ok||!data.ok)throw new Error(data.error||"Monid request failed");return data.result;
  }
  async function discover(){
    setMonidBusy(true);setMonidResult(null);setSelected(null);
    try{const data=await monid("discover",{query:monidQuery,limit:5});setMonidItems(data.results||[]);}
    catch(e){setMonidResult({error:e instanceof Error?e.message:"Discovery failed"});}finally{setMonidBusy(false);}
  }
  async function inspect(item:any){
    setMonidBusy(true);setSelected(null);setMonidResult(null);
    try{const detail=await monid("inspect",{provider:item.provider,endpoint:item.endpoint});setSelected(detail);const props=detail.inputSchema?.properties||{};const defaults:Record<string,unknown>={};for(const [key,spec] of Object.entries<any>(props))defaults[key]=spec.type==="string"?"":spec.type==="boolean"?false:spec.type==="array"?[]:spec.type==="object"?{}:1;setInput(JSON.stringify(defaults,null,2));}
    catch(e){setMonidResult({error:e instanceof Error?e.message:"Inspect failed"});}finally{setMonidBusy(false);}
  }
  async function runMonid(){
    if(!selected)return;let parsed:Record<string,unknown>;
    try{parsed=JSON.parse(input);if(!parsed||Array.isArray(parsed)||typeof parsed!=="object")throw new Error();}
    catch{setMonidResult({error:"Input must be a JSON object."});return;}
    if(!window.confirm("Run this Monid endpoint? It may incur usage charges."))return;
    setMonidBusy(true);setMonidResult(null);
    try{
      const data=await monid("run",{provider:selected.provider,endpoint:selected.endpoint,input:parsed,approved:true,expectedPrice:selected.price});
      setMonidResult(data);
      if(data.runId && data.status!=="COMPLETED" && data.status!=="FAILED"){
        for(let attempt=0;attempt<24;attempt++){
          await new Promise(resolve=>setTimeout(resolve,5000));
          const poll=await fetch(`/api/monid/runs/${encodeURIComponent(data.runId)}`,{headers:{"Authorization":`Bearer ${workerToken}`}});
          const payload=await poll.json();
          if(!poll.ok||!payload.ok)throw new Error(payload.error||"Unable to poll Monid run.");
          setMonidResult(payload.result);
          if(payload.result.status==="COMPLETED"||payload.result.status==="FAILED")break;
        }
      }
    }
    catch(e){setMonidResult({error:e instanceof Error?e.message:"Execution failed"});}finally{setMonidBusy(false);}
  }
  return <main className="shell min-h-screen">
    <header className="h-16 border-b border-[#202833] px-6 flex items-center justify-between"><div className="flex items-center gap-3"><div className="w-9 h-9 rounded-xl bg-[#15382d] border border-[#2c7657] flex items-center justify-center"><TerminalSquare className="w-5 h-5 text-[#8be0b2]"/></div><div><div className="font-semibold">sandbox<span className="green">pilot</span></div><div className="text-[10px] muted tracking-[.18em] uppercase">Agent execution workspace</div></div></div><div className="hidden sm:flex items-center gap-4 text-xs muted"><span className="flex items-center gap-2"><span className="w-2 h-2 rounded-full bg-[#6bd59b]"/> Buildathon workspace</span><span className="border border-[#293340] rounded-lg px-3 py-2 flex items-center gap-2"><ShieldCheck className="w-4 h-4 green"/> Protected worker</span></div></header>
    <div className="max-w-[1440px] mx-auto p-5 lg:p-8">
      <section className="grid-bg panel p-6 lg:p-8 relative overflow-hidden"><div className="absolute right-10 top-8 opacity-10"><Cpu size={160}/></div><div className="relative max-w-3xl"><div className="text-[11px] uppercase tracking-[.22em] green flex items-center gap-2"><Zap size={13}/> A machine for every agent</div><h1 className="text-3xl lg:text-5xl font-semibold tracking-tight mt-4 leading-[1.1]">Stop asking agents to<br/><span className="green">share your machine.</span></h1><p className="muted mt-4 max-w-xl leading-7">Give every task an isolated environment, a live execution trail, and an interface built for the work at hand.</p><div className="flex flex-wrap gap-2 mt-6 text-xs"><span className="panel px-3 py-2 flex gap-2 items-center"><LockKeyhole size={14} className="green"/> Hardware isolation</span><span className="panel px-3 py-2 flex gap-2 items-center"><Activity size={14} className="green"/> Observable runs</span><span className="panel px-3 py-2 flex gap-2 items-center"><Bot size={14} className="green"/> OpenUI generated</span></div></div></section>
      <section className="grid grid-cols-1 xl:grid-cols-[minmax(0,1.35fr)_minmax(340px,.8fr)] gap-5 mt-5">
        <div className="panel p-5"><div className="flex items-center justify-between"><div><div className="text-sm font-semibold flex items-center gap-2"><Bot size={16} className="green"/> Agent workspace</div><div className="text-xs muted mt-1">Describe a task. Get a purpose-built interface.</div></div><span className="text-[10px] muted border border-[#2a3541] rounded-md px-2 py-1">OPENUI LANG</span></div><textarea value={prompt} onChange={e=>setPrompt(e.target.value)} className="w-full mt-4 min-h-24 bg-[#0b1017] border border-[#293340] rounded-xl p-3 text-sm outline-none focus:border-[#4b9b76] resize-y"/><div className="flex justify-end mt-3"><button onClick={generate} disabled={streaming} className="rounded-lg bg-[#8be0b2] text-[#08130e] font-semibold text-sm px-4 py-2.5 flex items-center gap-2 disabled:opacity-50">{streaming?<Radio size={15} className="animate-pulse"/>:<Zap size={15}/>} Generate workspace</button></div><div className="mt-5 border-t border-[#252d38] pt-4 min-h-52"><div className="text-[10px] muted uppercase tracking-[.18em] mb-3">Generated interface</div><GeneratedInterface response={response} isStreaming={streaming}/></div></div>
        <div className="space-y-5">
          <div className="panel p-5"><div className="flex items-center justify-between"><div className="font-semibold text-sm flex items-center gap-2"><TerminalSquare size={16} className="green"/> Persistent sandbox</div><span className="text-[10px] muted">MICROSANDBOX</span></div><p className="muted text-xs mt-2">Create a VM, run commands, inspect output, and stop it when finished. Worker sessions are process-local.</p><label className="block text-[11px] muted mt-3 mb-1">Worker access token</label><input type="password" autoComplete="off" value={workerToken} onChange={e=>setWorkerToken(e.target.value)} placeholder="SANDBOXPILOT_WORKER_TOKEN" className="w-full bg-[#0b1017] border border-[#293340] rounded-lg px-3 py-2.5 text-xs outline-none focus:border-[#4b9b76]"/><div className="flex gap-2 mt-3">{(["python","node"] as const).map(x=><button key={x} disabled={!!sandbox} onClick={()=>setLanguage(x)} className={`text-xs px-3 py-2 rounded-lg border ${language===x?"border-[#4b9b76] bg-[#15382d]":"border-[#293340] muted"}`}>{x==="python"?"Python":"Node.js"}</button>)}</div><div className="flex gap-2 mt-3"><button onClick={createSandbox} disabled={busy||!!sandbox} className="flex-1 rounded-lg border border-[#3a775a] bg-[#143629] text-[#a8efc8] font-semibold text-xs px-3 py-2.5 disabled:opacity-50">{busy?"Working…":"Create isolated VM"}</button>{sandbox&&<button onClick={stopSandbox} disabled={busy} className="rounded-lg border border-rose-900 text-rose-300 px-3 py-2.5 text-xs flex items-center gap-1"><Square size={12}/> Stop</button>}</div>{sandbox&&<div className="text-[11px] green mt-2">● {sandbox.name} · {sandbox.id.slice(0,8)}</div>}<textarea value={code} onChange={e=>setCode(e.target.value)} spellCheck={false} className="w-full mt-3 min-h-32 bg-[#070a0e] border border-[#293340] rounded-xl p-3 text-xs font-mono text-[#c7d1dc] outline-none focus:border-[#4b9b76]"/><button onClick={execute} disabled={busy||!sandbox} className="w-full mt-3 rounded-lg bg-[#8be0b2] text-[#08130e] font-semibold text-sm px-4 py-3 flex items-center justify-center gap-2 disabled:opacity-40">{busy?<Radio size={15} className="animate-pulse"/>:<Play size={15}/>} Run in existing VM</button>{execResult&&<div className="panel p-3 mt-3"><div className="text-xs font-semibold">Execution result</div><div className={execResult.success?"green":"text-rose-300"}>{execResult.error||(execResult.success?`EXIT ${execResult.exitCode}`:`EXIT ${execResult.exitCode??"failed"}`)}</div><pre className="text-xs font-mono whitespace-pre-wrap mt-2 text-[#c7d1dc]">{execResult.stdout}{execResult.stderr}</pre></div>}
          {sandbox&&<div className="panel p-3 mt-4">
            <div className="flex items-center justify-between"><div className="text-xs font-semibold">Workspace files</div><button onClick={()=>loadFiles(filePath)} className="text-[10px] muted border border-[#293340] rounded px-2 py-1">Refresh</button></div>
            <div className="text-[10px] muted mt-1">{filePath}</div>
            <div className="mt-2 space-y-1 max-h-32 overflow-auto">{files.map((file:any)=><button key={file.path} onClick={()=>file.kind==="directory"?loadFiles(file.path):openFile(file.path)} className="w-full text-left text-xs px-2 py-1.5 rounded hover:bg-[#202833] flex justify-between"><span>{file.kind==="directory"?"📁":"📄"} {file.path.split("/").pop()}</span><span className="muted">{file.kind}</span></button>)}</div>
            {selectedFile&&<div className="mt-3"><div className="text-[10px] green">{selectedFile}</div><textarea value={fileContent} onChange={e=>setFileContent(e.target.value)} spellCheck={false} className="w-full mt-2 min-h-28 bg-[#070a0e] border border-[#293340] rounded-lg p-2 text-[11px] font-mono"/><button onClick={saveFile} className="mt-2 text-xs rounded-md bg-[#15382d] border border-[#3a775a] text-[#a8efc8] px-3 py-2">Save file</button></div>}
          </div>}
          {sandbox&&<div className="panel p-3 mt-3"><div className="flex items-center justify-between"><div className="text-xs font-semibold">Live resource metrics</div><button onClick={loadMetrics} className="text-[10px] muted border border-[#293340] rounded px-2 py-1">Refresh</button></div>{metrics?<div className="grid grid-cols-2 gap-2 mt-3 text-xs"><div><div className="muted">CPU</div><div className="font-semibold">{Number(metrics.cpuPercent).toFixed(1)}%</div></div><div><div className="muted">Memory</div><div className="font-semibold">{(metrics.memoryBytes/1048576).toFixed(0)} / {(metrics.memoryLimitBytes/1048576).toFixed(0)} MiB</div></div><div><div className="muted">Disk read</div><div className="font-semibold">{(metrics.diskReadBytes/1048576).toFixed(2)} MiB</div></div><div><div className="muted">Disk write</div><div className="font-semibold">{(metrics.diskWriteBytes/1048576).toFixed(2)} MiB</div></div><div><div className="muted">Network RX</div><div className="font-semibold">{(metrics.netRxBytes/1024).toFixed(1)} KiB</div></div><div><div className="muted">Network TX</div><div className="font-semibold">{(metrics.netTxBytes/1024).toFixed(1)} KiB</div></div></div>:<p className="muted text-[11px] mt-2">Refresh to inspect current VM resource usage.</p>}</div>}</div>
          <div className="panel p-5"><div className="flex items-center justify-between"><div className="font-semibold text-sm flex items-center gap-2"><Wallet size={16} className="green"/> Monid tool network</div><span className="text-[10px] muted">BONUS TRACK</span></div><p className="muted text-xs mt-2 leading-5">Discover tools, inspect input schema and pricing, then explicitly approve paid calls.</p><input value={monidQuery} onChange={e=>setMonidQuery(e.target.value)} className="w-full mt-3 bg-[#0b1017] border border-[#293340] rounded-lg px-3 py-2.5 text-xs outline-none focus:border-[#4b9b76]"/><button onClick={discover} disabled={monidBusy} className="w-full mt-2 rounded-lg border border-[#293340] hover:border-[#4b9b76] text-sm px-3 py-2.5 flex justify-center items-center gap-2 disabled:opacity-50">{monidBusy?"Working…":<>Discover tools <ArrowUpRight size={14}/></>}</button>{monidItems.map((item:any,i)=><div key={i} className="panel p-3 mt-3"><div className="text-xs font-semibold">{item.providerName||item.provider} <span className="muted font-normal">{item.endpoint}</span></div><p className="muted text-[11px] mt-1">{item.description}</p><div className="flex items-center justify-between mt-2"><span className="text-[10px] green">{item.price?.amount??"Pricing on inspect"} {item.price?.currency||"USD"} · {item.price?.type||""}</span><button onClick={()=>inspect(item)} className="text-xs border border-[#3a775a] rounded-md px-2 py-1 text-[#a8efc8]">Inspect</button></div></div>)}{selected&&<div className="panel p-3 mt-3"><div className="text-xs font-semibold">Approval required · {selected.provider}/{selected.endpoint}</div><p className="muted text-[11px] mt-1">{selected.description||selected.summary}</p><pre className="text-[10px] muted mt-2 whitespace-pre-wrap">{JSON.stringify(selected.price||{},null,2)}</pre><textarea value={input} onChange={e=>setInput(e.target.value)} spellCheck={false} className="w-full mt-2 min-h-24 bg-[#070a0e] border border-[#293340] rounded-lg p-2 text-[11px] font-mono"/><button onClick={runMonid} disabled={monidBusy} className="w-full mt-2 rounded-lg bg-[#8be0b2] text-[#08130e] font-semibold text-xs px-3 py-2.5">Approve & run tool</button></div>}{monidResult&&<pre className="mt-3 p-3 rounded-lg bg-[#070a0e] text-[10px] text-[#a9b8c8] whitespace-pre-wrap break-all max-h-48 overflow-auto">{JSON.stringify(monidResult,null,2)}</pre>}</div>
        </div>
      </section>
      <section className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-5">{[["Runtime","Microsandbox","Hardware-isolated"],["Interface","OpenUI Lang","Streamed UI"],["Tool network","Monid","Discover · inspect · run"],["Trust boundary","Server-side","Secrets stay out of UI"]].map(([a,b,c])=><div key={a} className="panel p-4"><div className="muted text-[10px] uppercase tracking-wider">{a}</div><div className="font-semibold text-sm mt-2">{b}</div><div className="muted text-[11px] mt-1">{c}</div></div>)}</section>
      <footer className="muted text-[10px] flex flex-wrap justify-between gap-2 mt-8 pb-4"><span>SandboxPilot · Buildathon edition</span><span>Worker APIs require a token; sandbox execution is disabled by default.</span></footer>
    </div>
  </main>;
}
