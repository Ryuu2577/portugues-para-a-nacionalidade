(() => {
  'use strict';
  const PROJECT='https://ngdjipshgmifieqxbenp.supabase.co', KEY='sb_publishable_mzGxIqSt9sf4GOZdd5lnSQ_UOAEln08';
  const root=document.getElementById('listening-root'), status=document.getElementById('listening-status');
  if(!root||!status)return;
  const synth=window.speechSynthesis;
  const levels=['Inicial','Intermédio'];
  let owner=null,access=false,epoch=0,exercises=[],records={},current=null,chosen=[],heard=false,reading=false,result=false,rate=1,voiceURI='',speechEpoch=0,utterance=null,playing=false,playerNote='',client;
  function el(tag,text='',cls=''){const e=document.createElement(tag);if(text)e.textContent=text;if(cls)e.className=cls;return e;}
  function btn(text,fn,cls=''){const b=el('button',text,cls);b.type='button';b.addEventListener('click',fn);return b;}
  function link(text,href,cls='btn secondary'){const a=el('a',text,cls);a.href=href;return a;}
  function message(text,action,href){status.textContent=text;if(action){status.append(document.createTextNode(' '),link(action,href,'listen-inline-link'));}}
  function voices(){try{return (synth?.getVoices()||[]).filter(v=>v.lang.toLowerCase().replaceAll('_','-')==='pt-pt');}catch{return [];}}
  function selectedVoice(){const list=voices();return list.find(v=>v.voiceURI===voiceURI)||list.find(v=>v.localService&&v.default)||list.find(v=>v.localService)||list[0];}
  function stop(){
    ++speechEpoch;playing=false;utterance=null;
    try{synth?.cancel();}catch{}
  }
  const cloud=window.PNLearningSync;
  const cloudPanel=document.getElementById('learning-cloud'),cloudLabel=document.getElementById('learning-cloud-label'),cloudRetry=document.getElementById('learning-cloud-retry');
  function cloudUpdate(snapshot,changed){
    if(!access||!owner)return;
    if(cloudPanel)cloudPanel.hidden=false;if(cloudLabel)cloudLabel.textContent=snapshot.label;
    if(cloudRetry)cloudRetry.disabled=snapshot.kind==='pending'||snapshot.kind==='disabled';
    let updated=false;
    for(const r of snapshot.records){
      const x=exercises.find(e=>e.id===r.item_id);
      if(!['audio','reading'].includes(r.kind)||!x||r.score>x.questions.length)continue;
      if(r.score>(records[r.item_id]?.[r.kind]??-1)){(records[r.item_id]??={})[r.kind]=r.score;updated=true;}
    }
    if(changed&&updated&&!current)catalog();
  }
  if(cloudRetry)cloudRetry.onclick=()=>cloud?.syncNow();
  function reset(){
    cloud?.detach();if(cloudPanel)cloudPanel.hidden=true;
    stop();root.replaceChildren();root.hidden=true;access=false;exercises=[];records={};current=null;chosen=[];heard=false;reading=false;result=false;playerNote='';
  }
  const key=()=> 'pn-listening-v20:'+owner;
  function readProgress(){
    let raw;try{raw=JSON.parse(localStorage.getItem(key())||'{}');}catch{raw={};}
    const clean={};
    for(const x of exercises){
      const old=raw?.[x.id];if(!old)continue;
      for(const kind of ['audio','reading']){
        const n=old[kind];if(Number.isInteger(n)&&n>=0&&n<=x.questions.length)(clean[x.id]??={})[kind]=n;
      }
    }
    return clean;
  }
  function saveScore(kind,score){
    if(!access||!owner||!current)return false;
    const merged=readProgress();
    for(const [id,rec] of Object.entries(records)){
      for(const k of ['audio','reading'])if(Number.isInteger(rec[k]))(merged[id]??={})[k]=Math.max(merged[id]?.[k]??-1,rec[k]);
    }
    (merged[current.id]??={})[kind]=Math.max(merged[current.id]?.[kind]??-1,score);records=merged;
    try{localStorage.setItem(key(),JSON.stringify(records));return true;}catch{return false;}
  }
  function focus(){const h=root.querySelector('h2');if(h){h.tabIndex=-1;h.focus();}}
  function meter(value,max,text){
    const wrapper=el('div','','listen-meter'),head=el('div','','listen-row');head.append(el('span',text),el('strong',value+' / '+max));
    const bar=el('progress');bar.max=max;bar.value=value;bar.setAttribute('aria-label',text);wrapper.append(head,bar);return wrapper;
  }
  function voiceStatus(){
    const available=!!selectedVoice()&&typeof window.SpeechSynthesisUtterance==='function';
    const voice=selectedVoice();
    const text=available?'Voz: '+voice.name+' · Português (Portugal)':'Não foi detetada uma voz de português de Portugal. Podes instalar ou ativar uma voz pt-PT nas definições do dispositivo, ou usar o modo leitura.';
    const node=root.querySelector('[data-voice-note]');if(node)node.textContent=text;
    const playButton=root.querySelector('[data-player-play]');if(playButton)playButton.disabled=!available||playing||result;
    const stopButton=root.querySelector('[data-player-stop]');if(stopButton)stopButton.disabled=!playing;
    const msg=root.querySelector('[data-player-status]');if(msg)msg.textContent=playerNote||(heard?'Áudio ouvido. Podes repetir ou responder.':'');
    const correction=root.querySelector('[data-listen-check]');if(correction)correction.disabled=result||chosen.some(x=>x===null)||(!heard&&!reading);
    const select=root.querySelector('[data-voice-select]');
    if(select){
      const all=voices();const signature=all.map(v=>v.voiceURI).join('|');
      if(select.dataset.signature!==signature){select.replaceChildren();select.dataset.signature=signature;
        for(const v of all){const option=el('option',v.name);option.value=v.voiceURI;select.append(option);}
      }
      select.disabled=playing||!all.length||result;if(voice)select.value=voice.voiceURI;
    }
  }
  function catalog(shouldFocus=false){
    if(!access||!owner)return;
    stop();current=null;root.replaceChildren();root.hidden=false;
    const audioCount=exercises.filter(x=>Number.isInteger(records[x.id]?.audio)).length,readingCount=exercises.filter(x=>Number.isInteger(records[x.id]?.reading)).length;
    const hero=el('section','','card listen-overview');
    hero.append(el('h2','O teu treino de escuta'),meter(audioCount,exercises.length,'Exercícios de áudio concluídos'),el('p',readingCount+' exercícios concluídos em modo leitura.','muted'));
    const note=el('p','','muted');note.dataset.voiceNote='';hero.append(note,el('small','O áudio é gerado pela síntese de voz do navegador. As conclusões sincronizam com a tua conta quando a ligação está disponível e não alteram a nota dos testes.','muted'));root.append(hero);
    for(const level of levels){
      const section=el('section','','listen-level');section.append(el('h2',level));const grid=el('div','','listen-grid');
      for(const x of exercises.filter(x=>x.level===level)){
        const tile=el('article','','card listen-tile'),meta=el('div','','listen-row');meta.append(el('span',x.questions.length+' perguntas','muted'));
        if(Number.isInteger(records[x.id]?.audio))meta.append(el('span','✓ Áudio: '+records[x.id].audio+'/'+x.questions.length,'listen-tag'));
        else if(Number.isInteger(records[x.id]?.reading))meta.append(el('span','✓ Leitura','listen-tag'));
        tile.append(meta,el('h3',x.title),el('p',x.context,'muted'),btn('Praticar',()=>open(x.id)));grid.append(tile);
      }
      section.append(grid);root.append(section);
    }
    voiceStatus();if(shouldFocus)focus();
  }
  function open(id){
    if(!access||!owner)return;const x=exercises.find(e=>e.id===id);if(!x)return;
    stop();current=x;chosen=x.questions.map(()=>null);heard=false;reading=false;result=false;rate=1;playerNote='';render(true);
  }
  function play(){
    if(!access||!current||result)return;
    const voice=selectedVoice();if(!voice||typeof window.SpeechSynthesisUtterance!=='function'){voiceStatus();return;}
    stop();const stamp=speechEpoch,x=current;
    try{
      const u=new window.SpeechSynthesisUtterance(x.transcript);
      utterance=u;u.lang='pt-PT';u.voice=voice;u.rate=rate;u.pitch=1;playing=true;playerNote='A preparar áudio…';
      u.onstart=()=>{if(stamp===speechEpoch&&current===x){playerNote='A reproduzir…';voiceStatus();}};
      u.onend=()=>{if(stamp!==speechEpoch||current!==x||!access)return;playing=false;utterance=null;heard=true;playerNote='Áudio ouvido. Podes repetir ou responder.';voiceStatus();};
      u.onerror=()=>{if(stamp!==speechEpoch||current!==x)return;playing=false;utterance=null;playerNote='Não foi possível reproduzir a voz. Experimenta outra voz pt-PT ou usa a leitura.';voiceStatus();};
      synth.speak(u);voiceStatus();
    }catch{playing=false;utterance=null;playerNote='Áudio indisponível neste dispositivo. Podes usar a leitura.';voiceStatus();}
  }
  function render(shouldFocus=false){
    if(!access||!owner||!current)return;
    const x=current;root.replaceChildren();
    root.append(btn('← Todos os exercícios',()=>catalog(true),'secondary listen-back'));
    const player=el('section','','card listen-player'),heading=el('div','','listen-row');heading.append(el('span',x.level,'listen-tag'),el('span',reading?'Modo leitura':'Modo áudio','muted'));
    player.append(heading,el('h2',x.title),el('p',x.context));
    const settings=el('div','','listen-settings');
    const voiceLabel=el('label','Voz de português europeu'),voiceSelect=el('select');voiceSelect.dataset.voiceSelect='';voiceLabel.append(voiceSelect);voiceSelect.addEventListener('change',()=>{voiceURI=voiceSelect.value;voiceStatus();});
    const rateLabel=el('label','Velocidade'),rateSelect=el('select');for(const [v,label] of [[1,'Normal'],[.82,'Mais lenta']]){const opt=el('option',label);opt.value=String(v);rateSelect.append(opt);}rateSelect.value=String(rate);rateSelect.addEventListener('change',()=>{rate=Number(rateSelect.value);});
    rateLabel.append(rateSelect);settings.append(voiceLabel,rateLabel);player.append(settings);
    const actions=el('div','','listen-actions');
    const playButton=btn('▶ Ouvir / repetir',play);playButton.dataset.playerPlay='';
    const stopButton=btn('Parar áudio',()=>{stop();playerNote='Áudio interrompido. Ouve até ao fim para continuar.';voiceStatus();},'secondary');stopButton.dataset.playerStop='';
    actions.append(playButton,stopButton);
    if(!reading)actions.append(btn('Usar modo leitura',()=>{
      if(!confirm('O modo leitura mostra a transcrição e regista este exercício como leitura, não como áudio. Continuar?'))return;
      stop();reading=true;playerNote='Modo leitura ativo.';render();
    },'secondary'));
    player.append(actions);
    const note=el('p','','muted');note.dataset.voiceNote='';const state=el('p','','listen-state');state.dataset.playerStatus='';state.setAttribute('role','status');
    player.append(note,state);
    if(reading){const transcript=el('div','','listen-transcript');transcript.append(el('h3','Transcrição'),el('p',x.transcript));player.append(transcript);}
    else player.append(el('small','Ouve a gravação sintetizada até ao fim. A transcrição aparece depois de corrigires as respostas.','muted'));
    const qs=el('section','','card listen-questions');qs.append(el('h3','O que compreendeste?'));
    x.questions.forEach((q,i)=>{
      const field=el('fieldset','','listen-question');field.append(el('legend',(i+1)+'. '+q.text));const options=el('div','','listen-options');
      q.options.forEach((opt,j)=>{
        const b=btn(opt,()=>{if(result)return;chosen[i]=j;render();root.querySelector('[data-option="'+i+'-'+j+'"]')?.focus();},'answer listen-option'+(chosen[i]===j?' listen-selected':''));
        b.dataset.option=i+'-'+j;b.setAttribute('aria-pressed',String(chosen[i]===j));options.append(b);
      });field.append(options);qs.append(field);
    });
    const check=btn('Corrigir respostas',finish);check.dataset.listenCheck='';qs.append(meter(chosen.filter(x=>x!==null).length,x.questions.length,'Respondidas'),check);
    root.append(player,qs);voiceStatus();if(shouldFocus)focus();
  }
  function finish(){
    if(!access||!owner||!current||result||(!heard&&!reading)||chosen.some(x=>x===null))return;
    stop();result=true;const x=current,score=x.questions.filter((q,i)=>q.correct===chosen[i]).length,kind=reading?'reading':'audio',localSaved=saveScore(kind,score),cloudSaved=cloud?.record(kind,x.id,score),saved=localSaved||cloudSaved;
    root.replaceChildren();
    const card=el('section','','card listen-result');card.append(el('span',reading?'Resultado · Leitura':'Resultado · Áudio','listen-tag'),el('h2',score+' de '+x.questions.length+' respostas certas'),meter(score,x.questions.length,'Pontuação'),el('p',score===x.questions.length?'Muito bem! Compreendeste os elementos essenciais.':'Revê as respostas e tenta novamente quando quiseres.','muted'));
    if(!saved)card.append(el('p','Não foi possível guardar a conclusão neste navegador.','notice'));
    const transcript=el('div','','listen-transcript');transcript.append(el('h3','Transcrição'),el('p',x.transcript));card.append(transcript);
    const review=el('section','','card listen-questions');review.append(el('h3','Correção'));
    x.questions.forEach((q,i)=>{
      const row=el('div','','listen-review '+(q.correct===chosen[i]?'listen-ok':'listen-wrong'));
      row.append(el('strong',(q.correct===chosen[i]?'✓ ':'✕ ')+q.text),el('p','A tua resposta: '+q.options[chosen[i]]),el('p','Resposta certa: '+q.options[q.correct]),el('p',q.explanation,'muted'));review.append(row);
    });
    const actions=el('div','','listen-actions');actions.append(btn('Repetir exercício',()=>open(x.id),'secondary'),btn('Todos os exercícios',()=>catalog(true),'secondary'));
    const next=exercises[exercises.findIndex(e=>e.id===x.id)+1];if(next)actions.append(btn('Exercício seguinte',()=>open(next.id)));
    review.append(actions);root.append(card,review);focus();
  }
  function valid(x){
    return x&&typeof x.id==='string'&&/^[a-z0-9-]+$/.test(x.id)&&levels.includes(x.level)&&typeof x.title==='string'&&typeof x.context==='string'&&typeof x.transcript==='string'&&x.transcript.length>0&&Array.isArray(x.questions)&&x.questions.length>0&&x.questions.every(q=>q&&typeof q.text==='string'&&typeof q.explanation==='string'&&Array.isArray(q.options)&&q.options.length>=2&&q.options.every(o=>typeof o==='string')&&Number.isInteger(q.correct)&&q.correct>=0&&q.correct<q.options.length);
  }
  synth?.addEventListener?.('voiceschanged',voiceStatus);
  window.addEventListener('pagehide',stop);
  if(location.origin!=='https://ryuu2577.github.io'||!window.supabase?.createClient){message('A compreensão oral está disponível no site autorizado.');return;}
  client=window.supabase.createClient(PROJECT,KEY,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true,flowType:'implicit'}});
  async function load(session){
    const stamp=++epoch;reset();owner=session?.user?.id||null;
    if(!owner){message('Inicia sessão para consultar a compreensão oral.','A minha conta','conta.html');return;}
    message('A verificar o acesso…');
    try{
      const {data,error}=await client.auth.getSession();if(stamp!==epoch)return;
      if(error||!data.session?.access_token||data.session.user?.id!==owner){message('Sessão inválida.','A minha conta','conta.html');return;}
      const res=await fetch(PROJECT+'/functions/v1/premium-lessons?action=listening',{method:'POST',headers:{Authorization:'Bearer '+data.session.access_token,apikey:KEY,'Content-Type':'application/json'},body:'{}',cache:'no-store',signal:AbortSignal.timeout(20000)});
      if(stamp!==epoch)return;
      if(res.status===401){message('Sessão inválida. Volta a iniciar sessão.','A minha conta','conta.html');return;}
      if(res.status===403){message('A compreensão oral está reservada a contas Premium autorizadas.','Conhecer Premium','premium.html');return;}
      if(!res.ok)throw Error('Pedido indisponível');
      const data2=await res.json();if(stamp!==epoch)return;
      if(!['premium','sandbox'].includes(data2.access)||data2.version!==1||!Array.isArray(data2.exercises)||!data2.exercises.length||!data2.exercises.every(valid)||new Set(data2.exercises.map(x=>x.id)).size!==data2.exercises.length)throw Error('Resposta inválida');
      exercises=data2.exercises;records=readProgress();access=true;
      message(data2.access==='sandbox'?'Acesso Premium de teste ativo.':'Acesso Premium ativo.');catalog();cloud?.attach(owner,client,cloudUpdate);
    }catch{if(stamp===epoch){reset();message('Não foi possível carregar os exercícios. Atualiza a página e tenta novamente.');}}
  }
  client.auth.onAuthStateChange((event,session)=>{
    if(!['INITIAL_SESSION','SIGNED_IN','SIGNED_OUT'].includes(event))return;
    if(event==='SIGNED_IN'&&access&&owner===session?.user?.id)return;
    if(event==='SIGNED_OUT'||owner!==session?.user?.id){++epoch;reset();owner=null;}
    setTimeout(()=>load(session),0);
  });
})();
