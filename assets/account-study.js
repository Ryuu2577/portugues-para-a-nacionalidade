/* Identify the verified Premium account before recording an ordinary test. */
(() => {
  'use strict';
  const base='https://ngdjipshgmifieqxbenp.supabase.co',key='sb_publishable_mzGxIqSt9sf4GOZdd5lnSQ_UOAEln08';
  let client=null,generation=0,uid=null,sessionUid=null,phase='checking',initialResolve;
  const initial=new Promise(r=>initialResolve=r);
  function publish(){window.dispatchEvent(new CustomEvent('pn-account-progress',{detail:{uid,phase}}));}
  function settle(){initialResolve();publish();}
  function reset(next,owner=null){
    generation++;uid=null;sessionUid=owner;phase=next;window.PNSync?.detach();publish();
  }
  async function check(session){
    const owner=session?.user?.id||null;
    reset(owner?'checking':'local',owner);const stamp=generation;
    if(!owner){settle();return;}
    try{
      const response=await fetch(base+'/functions/v1/premium-quiz',{method:'POST',headers:{Authorization:'Bearer '+session.access_token,apikey:key,'Content-Type':'application/json'},body:JSON.stringify({action:'status'}),cache:'no-store',signal:AbortSignal.timeout(6000)});
      const result=await response.json();
      if(stamp!==generation)return;
      if(response.ok&&['premium','sandbox'].includes(result.access)&&result.unifiedVersion===1){
        uid=owner;phase='premium';
        window.PNSync.attach(owner,async body=>{
          const {data,error}=await client.auth.getSession();
          if(error||data.session?.user?.id!==owner||uid!==owner||stamp!==generation)throw Error('Sessão alterada');
          const r=await fetch(base+'/functions/v1/premium-quiz',{method:'POST',headers:{Authorization:'Bearer '+data.session.access_token,apikey:key,'Content-Type':'application/json'},body:JSON.stringify(body),cache:'no-store',signal:AbortSignal.timeout(20000)});
          if(uid!==owner||stamp!==generation)throw Error('Sessão alterada');
          const data2=await r.json();
          if(!r.ok){const e=Error('Sincronização indisponível');e.code=r.status;e.denied=r.status===401||r.status===403;throw e;}
          return data2;
        });
      }else phase=response.status===403?'local':'unverified';
    }catch{if(stamp!==generation)return;phase='unverified';}
    settle();
  }
  async function loadSdk(){
    if(window.supabase?.createClient)return;
    await new Promise((resolve,reject)=>{
      let script=document.querySelector('script[src*="@supabase/supabase-js"]');
      const timer=setTimeout(()=>reject(Error('SDK indisponível')),6000);
      if(!script){script=document.createElement('script');script.src='https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2';script.async=true;document.head.append(script);}
      script.addEventListener('load',()=>{clearTimeout(timer);resolve();},{once:true});
      script.addEventListener('error',()=>{clearTimeout(timer);reject(Error('SDK indisponível'));},{once:true});
      if(window.supabase?.createClient){clearTimeout(timer);resolve();}
    });
  }
  async function init(){
    if(location.origin!=='https://ryuu2577.github.io'){phase='local';settle();return;}
    try{
      await loadSdk();
      client=window.supabase.createClient(base,key,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true,flowType:'implicit'}});
      client.auth.onAuthStateChange((event,session)=>{
        if(!['INITIAL_SESSION','SIGNED_IN','SIGNED_OUT'].includes(event))return;
        if(event==='SIGNED_IN'&&sessionUid===session?.user?.id&&phase!=='unverified')return;
        // Revoke the current identity synchronously on account switch.
        reset(session?'checking':'local',session?.user?.id||null);
        const stamp=generation;
        setTimeout(()=>{if(stamp===generation)check(session);},0);
      });
    }catch{phase='unverified';settle();}
  }
  async function ready(){
    let timer;
    await Promise.race([initial,new Promise(r=>timer=setTimeout(r,7000))]);
    clearTimeout(timer);
    return uid;
  }
  window.PNAccountStudy={ready,uid:()=>uid,phase:()=>phase,flush:()=>uid?window.PNSync.syncNow():Promise.resolve(false)};
  init();
})();
