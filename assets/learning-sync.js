/* Separate private learning history. No changes to the question bank or exam scores. */
(() => {
  'use strict';
  const PROJECT='https://ngdjipshgmifieqxbenp.supabase.co', KEY='sb_publishable_mzGxIqSt9sf4GOZdd5lnSQ_UOAEln08';
  const kinds=['lesson','audio','reading'];
  const lessonKey=uid=>'pn-lessons-v19:'+uid,listenKey=uid=>'pn-listening-v20:'+uid;
  let active=null, generation=0, pending=false, running=null, retry=null, timer=null;
  const blank=()=>({kind:'disabled',label:'Sincronização indisponível',totals:null,records:[]});
  let state=blank();
  function valid(r){
    return r&&kinds.includes(r.kind)&&typeof r.item_id==='string'&&/^[a-z0-9-]{1,60}$/.test(r.item_id)&&Number.isInteger(r.score)&&(r.kind==='lesson'?r.score===1:r.score>=0&&r.score<=3);
  }
  function merge(...sets){
    const map=new Map();
    for(const rows of sets)for(const r of rows||[]){
      if(!valid(r))continue;
      const k=r.kind+':'+r.item_id,old=map.get(k);
      if(!old||r.score>old.score)map.set(k,{kind:r.kind,item_id:r.item_id,score:r.score});
    }
    return [...map.values()].sort((a,b)=>a.kind.localeCompare(b.kind)||a.item_id.localeCompare(b.item_id));
  }
  function readJSON(k){try{const x=JSON.parse(localStorage.getItem(k)||'{}');return x&&typeof x==='object'&&!Array.isArray(x)?x:{};}catch{return {};}}
  function local(uid){
    const rows=[];
    for(const [id,value] of Object.entries(readJSON(lessonKey(uid))))if(value===true)rows.push({kind:'lesson',item_id:id,score:1});
    for(const [id,rec] of Object.entries(readJSON(listenKey(uid))))for(const kind of ['audio','reading'])if(Number.isInteger(rec?.[kind]))rows.push({kind,item_id:id,score:rec[kind]});
    return merge(rows);
  }
  function persist(uid,rows){
    const all=merge(local(uid),rows),lessons=Object.create(null),listening=Object.create(null);
    for(const r of all){
      if(r.kind==='lesson')lessons[r.item_id]=true;
      else (listening[r.item_id]??=Object.create(null))[r.kind]=r.score;
    }
    try{
      const a=JSON.stringify(lessons),b=JSON.stringify(listening);
      if(a!==localStorage.getItem(lessonKey(uid)))localStorage.setItem(lessonKey(uid),a);
      if(b!==localStorage.getItem(listenKey(uid)))localStorage.setItem(listenKey(uid),b);
      return true;
    }catch{return false;}
  }
  function snapshot(){return {...state,records:state.records.map(r=>({...r})),totals:state.totals&&{...state.totals}};}
  function publish(kind,label,records=state.records,totals=state.totals){
    const changed=JSON.stringify(records)!==JSON.stringify(state.records)||JSON.stringify(totals)!==JSON.stringify(state.totals);
    state={kind,label,records,totals};
    active?.onUpdate?.(snapshot(),changed);
  }
  function detach(){
    generation++;active=null;pending=false;running=null;clearTimeout(retry);clearInterval(timer);retry=null;timer=null;state=blank();
  }
  function attach(uid,client,onUpdate){
    detach();if(!uid||!client)return Promise.resolve(false);
    active={uid,client,onUpdate};publish('pending','A sincronizar…',local(uid));
    timer=setInterval(()=>{if(!document.hidden)syncNow();},60000);
    return syncNow();
  }
  function record(kind,id,score){
    if(!active)return false;
    const r={kind,item_id:id,score};if(!valid(r))return false;
    const rows=merge(state.records,local(active.uid),[r]),saved=persist(active.uid,rows);
    publish('pending','A sincronizar…',rows);queue();return saved;
  }
  async function perform(stamp,account){
    let success=false;
    do{
      pending=false;if(stamp!==generation||active!==account)return false;
      const uploaded=merge(state.records,local(account.uid));
      if(navigator.onLine===false){publish('offline','Sem ligação · progresso mantido neste dispositivo',uploaded);return false;}
      publish('pending','A sincronizar…',uploaded);
      try{
        const {data,error}=await account.client.auth.getSession();
        if(stamp!==generation||active!==account)return false;
        if(error||!data.session?.access_token||data.session.user?.id!==account.uid){
          publish('disabled','Sessão alterada · volta a iniciar sessão');return false;
        }
        const res=await fetch(PROJECT+'/functions/v1/premium-lessons?action=learning-progress',{method:'POST',headers:{Authorization:'Bearer '+data.session.access_token,apikey:KEY,'Content-Type':'application/json'},body:JSON.stringify({records:uploaded}),cache:'no-store',signal:AbortSignal.timeout(20000)});
        if(stamp!==generation||active!==account)return false;
        if(res.status===401||res.status===403){publish('disabled','Acesso não autorizado · volta a iniciar sessão');return false;}
        if(!res.ok)throw Error('Sync unavailable');
        const result=await res.json();if(stamp!==generation||active!==account)return false;
        if(!['premium','sandbox'].includes(result.access)||result.version!==1||!Array.isArray(result.records)||!result.records.every(valid)||!result.totals||!kinds.every(k=>Number.isSafeInteger(result.totals[k])&&result.totals[k]>=0))throw Error('Invalid sync result');
        const current=merge(state.records,local(account.uid)),combined=merge(current,result.records);
        // New local completions during a request must also be sent.
        if(JSON.stringify(merge(uploaded,result.records))!==JSON.stringify(combined))pending=true;
        const saved=persist(account.uid,combined);
        publish(saved?'synced':'synced-memory',saved?'Sincronizado com a conta':'Sincronizado · cópia local indisponível',combined,result.totals);
        success=true;
      }catch{if(stamp!==generation||active!==account)return false;publish('error','Não foi possível sincronizar · progresso local mantido',merge(state.records,local(account.uid)));return false;}
    }while(pending&&active===account);
    return success;
  }
  function syncNow(){
    if(!active)return Promise.resolve(false);
    if(running){pending=true;return running;}
    clearTimeout(retry);retry=null;
    const stamp=generation,account=active,p=perform(stamp,account);running=p;
    p.finally(()=>{if(stamp===generation&&running===p){running=null;if(pending){pending=false;queue();}}});
    return p;
  }
  function queue(){
    if(!active)return;if(running){pending=true;return;}
    clearTimeout(retry);retry=setTimeout(syncNow,250);
  }
  window.addEventListener('online',()=>{if(active)syncNow();});
  window.addEventListener('focus',()=>{if(active)syncNow();});
  document.addEventListener('visibilitychange',()=>{if(active&&!document.hidden)syncNow();});
  window.addEventListener('storage',e=>{if(active&&[lessonKey(active.uid),listenKey(active.uid)].includes(e.key))queue();});
  window.PNLearningSync={attach,detach,record,syncNow,snapshot,local};
})();
