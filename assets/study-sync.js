/* Automatic cloud reconciliation, restricted to an already verified Premium account. */
(() => {
  'use strict';
  let active=null, generation=0, pending=false, running=null, retry=null, timer=null, lastWire=null, lastRevision=null;
  let status={kind:'disabled',label:'Sincronização não disponível',last:null};
  function publish(kind,label,last=status.last){
    status={kind,label,last};window.dispatchEvent(new CustomEvent('pn-cloud-status',{detail:{uid:active?.uid||null,...status}}));
  }
  function detach(){
    generation++;active=null;pending=false;running=null;lastWire=null;lastRevision=null;clearTimeout(retry);clearInterval(timer);retry=null;timer=null;
    publish('disabled','Sincronização não disponível',null);
  }
  function attach(uid,request){
    if(!uid||typeof request!=='function')return Promise.resolve(false);
    detach();active={uid,request};publish('pending','A sincronizar…',null);
    timer=setInterval(()=>{if(!document.hidden)syncNow();},60000);
    return syncNow();
  }
  async function perform(stamp,account){
    let success=false;
    do{
      pending=false;
      if(stamp!==generation)return false;
      if(!navigator.onLine){publish('offline','Sem ligação · progresso guardado neste dispositivo');return false;}
      publish('pending','A sincronizar…');
      try{
        const state=window.PNStudy.exportCloud(account.uid), fingerprint=JSON.stringify(state);
        const pullOnly=lastRevision!==null&&fingerprint===lastWire;
        const result=await account.request({action:'study_sync',
          state:pullOnly?{answers:{},tests:{},bookmarks:{}}:state,
          ...(pullOnly?{known_revision:lastRevision}:{})});
        if(stamp!==generation||active!==account)return false;
        if(!result||!Number.isSafeInteger(result.revision))throw Error('Resposta inválida');
        const noLocalChange=JSON.stringify(window.PNStudy.exportCloud(account.uid))===fingerprint;
        if(result.unchanged===true){
          if(!pullOnly||result.revision!==lastRevision)throw Error('Resposta inválida');
        }else if(!result.state||!window.PNStudy.applyCloud(account.uid,result.state)){
          throw Error('Não foi possível guardar a cópia local');
        }
        // Only skip upload if the local state was fully reconciled. A new
        // answer/bookmark during the request is always included in a later upload.
        lastRevision=result.revision;
        lastWire=noLocalChange?JSON.stringify(window.PNStudy.exportCloud(account.uid)):null;
        if(!noLocalChange)pending=true;
        success=true;publish('synced','Sincronizado',Date.now());
      }catch(err){
        if(stamp!==generation||active!==account)return false;
        if(err.denied){detach();return false;}
        publish('error',err.code===413?'Limite de armazenamento da nuvem atingido · progresso local mantido':'Não foi possível sincronizar · progresso local mantido');
        return false;
      }
    }while(pending&&active===account);
    return success;
  }
  function syncNow(){
    if(!active)return Promise.resolve(false);
    if(running){pending=true;return running;}
    clearTimeout(retry);retry=null;
    const stamp=generation,account=active;
    const p=perform(stamp,account);
    running=p;
    p.finally(()=>{if(stamp===generation&&running===p){running=null;if(pending){pending=false;queue();}}});
    return p;
  }
  function queue(){
    if(!active)return;
    if(running){pending=true;return;}
    clearTimeout(retry);retry=setTimeout(syncNow,250);
  }
  window.addEventListener('pn-study-change',e=>{if(active&&e.detail?.uid===active.uid)queue();});
  window.addEventListener('online',()=>{if(active)syncNow();});
  window.addEventListener('focus',()=>{if(active)syncNow();});
  document.addEventListener('visibilitychange',()=>{if(active&&!document.hidden)syncNow();});
  window.addEventListener('storage',e=>{if(active&&e.key==='pn-study-v13:premium:'+active.uid)queue();});
  window.PNSync={attach,detach,syncNow,status:()=>({...status})};
})();
