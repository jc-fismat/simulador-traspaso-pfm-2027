"use strict";
const rules=window.PFM_RULES;
const $=id=>document.getElementById(id);
const fmt=x=>new Intl.NumberFormat("es-CL",{maximumFractionDigits:1,minimumFractionDigits:1}).format(x);
const normRut=s=>s.toUpperCase().replace(/[.\s-]/g,"");
function validRut(r){if(!/^\d{7,8}[\dK]$/.test(r))return false;let m=2,n=0;for(let i=r.length-2;i>=0;i--){n+=Number(r[i])*m;m=m===7?2:m+1}let d=11-n%11;return r.at(-1)===(d===11?"0":d===10?"K":String(d))}
const yes=r=>["A","C","E"].includes(r?.state);
const issue=r=>r&&(r.code!==r.graphic_code||r.warnings?.includes("ESTADO_DE_RECONOCIMIENTO_DIFERENTE"));
const byTargetE=new Map(rules.equivalencias.map(r=>[r.destino,r]));
const originNames=rules.origen;
let current=null;
const text=(tag,content,cls)=>{const e=document.createElement(tag);e.textContent=content;if(cls)e.className=cls;return e};
function readBase64(x){if(typeof x!=="string"||x.length>4000000)throw Error();return Uint8Array.from(atob(x),c=>c.charCodeAt(0))}
async function decryptFile(file,rut,code){
 if(!file||file.size>3000000||!validRut(rut)||!code||code.length>120||!crypto.subtle)throw Error();
 let box=JSON.parse(await file.text());if(box.format!=="PFM2027-v1")throw Error();
 let salt=readBase64(box.salt),iv=readBase64(box.iv),cipher=readBase64(box.ciphertext);
 if(salt.length!==16||iv.length!==12||cipher.length<16)throw Error();
 let enc=new TextEncoder(),raw=await crypto.subtle.importKey("raw",enc.encode(rut+"|"+code),"HKDF",false,["deriveKey"]);
 let key=await crypto.subtle.deriveKey({name:"HKDF",hash:"SHA-256",salt,info:enc.encode("PFM2027-v1")},raw,{name:"AES-GCM",length:256},false,["decrypt"]);
 let bytes=await crypto.subtle.decrypt({name:"AES-GCM",iv,additionalData:enc.encode("PFM2027-v1")},key,cipher);
 let data=JSON.parse(new TextDecoder().decode(bytes));if(data.type!=="PFM-TRANSFER-PRIVATE"||data.rut!==rut||data.rule_id!==window.PFM_RULE_ID||!Array.isArray(data.records)||data.records.length>100||typeof data.name!=="string")throw Error();return data;
}
function simulation(data){
 const origin=new Map(data.records.map(r=>[r.code,r]));
 const isV2=data.origin_plan==="2017(v.2)", usedH=new Set(),results=[];
 const test=q=>{const rr=q.origen.map(c=>origin.get(c));return {rr,complete:rr.every(yes),ambiguous:rr.some(issue),missing:q.origen.filter(c=>!yes(origin.get(c))),used:q.origen.filter(c=>usedH.has(c))}};
 const hs=new Map();
 for(const h of rules.homologaciones){
  const a=test(h);if(a.complete&&!a.ambiguous){h.origen.forEach(c=>usedH.add(c));let notes=a.rr.map(r=>r.grade).filter(Number.isFinite),grade=notes.length===a.rr.length?Math.round((notes.reduce((t,v)=>t+v,0)/notes.length+Number.EPSILON)*10)/10:null;
   hs.set(h.destino,{type:isV2?"H":"V",status:isV2?"Homologación declarada · simulada":"Validar plan 2017v1",rule:h,grade,origin:a.rr,detail:isV2?"Cumple asignaturas de origen registradas. Confirmación de Registraduría pendiente.":"La tabla declara 2017v2; escenario condicionado a aplicabilidad."});
  }else if(a.ambiguous&&a.complete){hs.set(h.destino,{type:"V",status:"Verificar código / reconocimiento",rule:h,grade:null,origin:a.rr,detail:"Discrepancia en código o estado. No se reconoce automáticamente."});}
  else{hs.set(h.destino,{type:"P",status:"Pendiente de homologación",rule:h,origin:a.rr,grade:null,detail:"Faltan: "+a.missing.map(c=>c+" "+originNames[c]).join("; ")})}
 }
 const usedE=new Set();
 for(const c of rules.malla){
  if(hs.has(c.code)){results.push({...c,...hs.get(c.code)});continue}
  const e=byTargetE.get(c.code);let ret={type:"P",status:"Pendiente",detail:"No hay homologación declarada ni equivalencia aplicable en esta simulación.",grade:null,origin:[]};
  if(e){const a=test(e);ret={...ret,rule:e,origin:a.rr,detail:e.condiciones};
   if(a.complete&&e.estado!=="NO_RECOMENDAR_DIRECTA"&&!a.ambiguous&&!a.used.length&&!e.origen.some(code=>usedE.has(code))){ret={...ret,type:isV2?"E":"V",status:isV2?"Equivalencia propuesta":"Validar equivalencia y plan"};e.origen.forEach(code=>usedE.add(code))}
   else if(a.complete){ret={...ret,type:"V",status:a.ambiguous?"Verificar código":a.used.length?"Origen utilizado en homologación":e.estado==="NO_RECOMENDAR_DIRECTA"?"No recomendada directa":"Requiere revisión",detail:e.condiciones+(a.used.length?" Origen utilizado: "+a.used.join(", ")+".":"")}}
   else{ret={...ret,status:"Pendiente",detail:"Faltan antecedentes o aprobaciones de: "+a.missing.map(k=>k+" "+originNames[k]).join("; ")+". "+e.condiciones}}
  }results.push({...c,...ret});
 }return results;
}
function detailFor(c){
 const d=document.createElement("details");d.append(text("summary","Ver detalle"));
 if(c.rule){d.append(text("p","Origen: "+c.rule.origen.map(code=>code+" "+(originNames[code]||"")).join(" + ")));if(c.origin.some(x=>x))d.append(text("p","Antecedentes: "+c.origin.filter(Boolean).map(x=>x.code+": "+x.state+(Number.isFinite(x.grade)?" "+fmt(x.grade):"")+(x.period?" ("+x.period+")":"")).join("; ")));if(c.rule.coincidencias)d.append(text("p","Coincidencias: "+c.rule.coincidencias));if(c.rule.brechas)d.append(text("p","Brechas: "+c.rule.brechas));}d.append(text("p",c.detail));if(Number.isFinite(c.grade))d.append(text("p","Nota orientativa: "+fmt(c.grade)));return d;
}
function render(){
 if(!current)return;const rs=simulation(current),hyp=$("hypothetical").checked,H=rs.filter(x=>x.type==="H"),E=rs.filter(x=>x.type==="E"),hs=H.reduce((t,c)=>t+c.sct,0),es=E.reduce((t,c)=>t+c.sct,0),total=rules.malla.reduce((t,c)=>t+c.sct,0);
 $("hCount").textContent=H.length;$("hCredits").textContent=hs+" SCT en escenario declarado";$("eCount").textContent=E.length;$("advance").textContent=fmt((hs+(hyp?es:0))/total*100)+"%";$("advanceLabel").textContent=(hs+(hyp?es:0))+" / "+total+" SCT · "+(hyp?"hipotético":"solo homologaciones");$("remaining").textContent=rs.length-H.length-(hyp?E.length:0);$("pendingLabel").textContent=hyp?"Si se validan las equivalencias potenciales":"Sin contar equivalencias propuestas";$("barH").style.width=(hs/total*100)+"%";$("barE").style.width=(hyp?es/total*100:0)+"%";
 $("studentName").textContent=current.name;$("scenarioLabel").textContent=current.name.includes("DEMONSTRATIVO")?"DEMOSTRACIÓN · DATOS FICTICIOS":"PROPUESTA INDIVIDUAL · SIN EFECTO OFICIAL";$("studentMeta").textContent="Ingreso PFM "+current.cohort+" · Plan de origen "+current.origin_plan+" · Avance anterior "+fmt(current.old_advance)+"% · Corte "+current.as_of;
 let w=$("warning");w.hidden=current.origin_plan==="2017(v.2)";if(!w.hidden)w.textContent="La tabla oficial corresponde al plan 2017v2. El plan de origen requiere validación de Registraduría; no se contabilizan homologaciones ni equivalencias como avance confirmado.";
 const grid=$("grid");grid.replaceChildren();const body=$("tbody");body.replaceChildren();
 for(let sem=1;sem<=10;sem++){const section=text("section","","sem"),cards=rs.filter(c=>c.semester===sem),banner=text("header","Semestre "+sem);banner.append(text("small",cards.reduce((t,x)=>t+x.sct,0)+" SCT"));section.append(banner);
 for(const c of cards){const card=text("article","","course "+c.type);card.append(text("span",c.code,"code"),text("span",c.name,"name"),text("span",c.sct+" SCT","credit"),text("span",c.status,"state"),detailFor(c));section.append(card);const tr=document.createElement("tr");for(const v of [String(c.semester),c.code+" · "+c.name,String(c.sct)])tr.append(text("td",v));const state=text("td","");state.append(text("span",c.status,"state-tag "+c.type));tr.append(state);const details=text("td","");details.append(detailFor(c));tr.append(details,text("td",Number.isFinite(c.grade)?fmt(c.grade):"—"));body.append(tr)}
 grid.append(section);}
}
function show(data){current=data;$("login").hidden=true;$("dashboard").hidden=false;$("hypothetical").checked=false;render();window.scrollTo(0,0)}
$("loginform").addEventListener("submit",async ev=>{ev.preventDefault();const btn=$("loginform").querySelector("button[type=submit]");btn.disabled=true;$("error").hidden=true;try{let d=await decryptFile($("file").files[0],normRut($("rut").value),$("secret").value.trim());$("loginform").reset();show(d)}catch(e){$("error").hidden=false;$("error").textContent="No se puede abrir la ficha. Comprueba el RUT, código, archivo y fecha de versión. Usa HTTPS o un navegador compatible."}finally{btn.disabled=false}});
$("demo").addEventListener("click",()=>show(window.PFM_DEMO));$("logout").addEventListener("click",()=>{current=null;$("grid").replaceChildren();$("tbody").replaceChildren();$("studentName").textContent="";$("studentMeta").textContent="";$("loginform").reset();$("dashboard").hidden=true;$("login").hidden=false});
$("hypothetical").addEventListener("change",render);$("print").addEventListener("click",()=>window.print());
$("showGrid").addEventListener("click",()=>{$("grid").hidden=false;$("list").hidden=true;$("showGrid").classList.add("active");$("showList").classList.remove("active")});$("showList").addEventListener("click",()=>{$("grid").hidden=true;$("list").hidden=false;$("showGrid").classList.remove("active");$("showList").classList.add("active")});
rules.reglas_generales.forEach(r=>$("criteria").append(text("li",r)));
