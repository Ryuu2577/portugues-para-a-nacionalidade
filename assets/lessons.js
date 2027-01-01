(() => {
  'use strict';
  const PROJECT='https://ngdjipshgmifieqxbenp.supabase.co', KEY='sb_publishable_mzGxIqSt9sf4GOZdd5lnSQ_UOAEln08';
  const root=document.getElementById('lesson-root'), status=document.getElementById('lesson-status');
  if(!root||!status)return;
  let generation=0,owner=null,lessons=[],completed={},current=null,step=0,passed=new Set(),choice=null,feedback=false,done=false,client=null,accessReady=false;
  const levels=['Inicial','Intermédio'];
  function el(tag,text='',cls=''){const e=document.createElement(tag);if(text)e.textContent=text;if(cls)e.className=cls;return e;}
  function button(text,fn,cls=''){const e=el('button',text,cls);e.type='button';e.addEventListener('click',fn);return e;}
  function link(text,href,cls='btn secondary'){const a=el('a',text,cls);a.href=href;return a;}
  function message(text,action,href){status.textContent=text;if(action){status.append(document.createTextNode(' '),link(action,href,'lesson-inline-link'));}}
  const cloud=window.PNLearningSync;
  const cloudPanel=document.getElementById('learning-cloud'),cloudLabel=document.getElementById('learning-cloud-label'),cloudRetry=document.getElementById('learning-cloud-retry');
  function cloudUpdate(snapshot,changed){
    if(!accessReady||!owner)return;
    if(cloudPanel)cloudPanel.hidden=false;if(cloudLabel)cloudLabel.textContent=snapshot.label;
    if(cloudRetry)cloudRetry.disabled=snapshot.kind==='pending'||snapshot.kind==='disabled';
    const next={...completed};for(const r of snapshot.records)if(r.kind==='lesson'&&lessons.some(l=>l.id===r.item_id))next[r.item_id]=true;
    const updated=Object.keys(next).length!==Object.keys(completed).length;completed=next;
    if(changed&&updated&&!current)catalog();
  }
  if(cloudRetry)cloudRetry.onclick=()=>cloud?.syncNow();
  function reset(){
    cloud?.detach();if(cloudPanel)cloudPanel.hidden=true;
    root.replaceChildren();root.hidden=true;lessons=[];completed={};current=null;step=0;passed=new Set();choice=null;feedback=false;done=false;accessReady=false;
  }
  const storeKey=()=> 'pn-lessons-v19:'+owner;
  function readProgress(){
    try{const data=JSON.parse(localStorage.getItem(storeKey())||'{}');
      return Object.fromEntries(lessons.filter(l=>data?.[l.id]===true).map(l=>[l.id,true]));}
    catch{return {};}
  }
  function saveProgress(){
    try{const old=JSON.parse(localStorage.getItem(storeKey())||'{}');
      const merged=Object.fromEntries(lessons.filter(l=>completed[l.id]===true||old?.[l.id]===true).map(l=>[l.id,true]));
      localStorage.setItem(storeKey(),JSON.stringify(merged));completed=merged;return true;}
    catch{return false;}
  }
  function metric(value,max,label){
    const wrapper=el('div','','lesson-progress');
    const header=el('div','','lesson-row');header.append(el('span',label),el('strong',value+' / '+max));
    const bar=el('progress');bar.max=max;bar.value=value;bar.setAttribute('aria-label',label);
    wrapper.append(header,bar);return wrapper;
  }
  function focusHeading(){const title=root.querySelector('h2');if(title){title.tabIndex=-1;title.focus();}}
  function catalog(focus=false){
    if(!accessReady||!owner)return;
    current=null;root.replaceChildren();root.hidden=false;
    const hero=el('section','','card lesson-overview'),total=lessons.filter(l=>completed[l.id]).length;
    const info=el('div');info.append(el('h2','O teu percurso'),el('p','Aprende ao teu ritmo. Podes repetir todas as aulas.','muted'));
    hero.append(info,metric(total,lessons.length,'Aulas concluídas'));
    hero.append(el('small','O progresso das aulas sincroniza com a tua conta quando a ligação está disponível. Não altera o índice de preparação nem a nota dos testes.','muted'));
    root.append(hero);
    for(const level of levels){
      const section=el('section','','lesson-level'),group=lessons.filter(l=>l.level===level);
      const h=el('div','','lesson-row');h.append(el('h2',level),el('span',group.filter(l=>completed[l.id]).length+' / '+group.length+' concluídas','muted'));section.append(h);
      const grid=el('div','','lesson-grid');
      for(const lesson of group){
        const card=el('article','','card lesson-tile');
        const meta=el('div','','lesson-row');meta.append(el('span',lesson.steps.length+' etapas','muted'));if(completed[lesson.id])meta.append(el('span','✓ Concluída','lesson-done'));
        card.append(meta,el('h3',lesson.title),el('p',lesson.goal,'muted'),button(completed[lesson.id]?'Repetir aula':'Começar aula',()=>open(lesson.id)));
        grid.append(card);
      }
      section.append(grid);root.append(section);
    }
    if(focus)focusHeading();
  }
  function open(id){
    if(!owner||!accessReady)return;
    const target=lessons.find(l=>l.id===id);if(!target)return;
    current=target;step=0;passed=new Set();choice=null;feedback=false;done=false;renderStep(true);
  }
  function renderStep(focus=false){
    if(!owner||!accessReady||!current)return;
    const l=current,s=l.steps[step],correct=passed.has(step);
    root.replaceChildren();
    const back=button('← Todas as aulas',()=>catalog(true),'secondary lesson-back');
    const overview=el('section','','card lesson-session');
    const top=el('div','','lesson-row');top.append(el('span',l.level,'lesson-tag'),el('span','Etapa '+(step+1)+' de '+l.steps.length,'muted'));
    overview.append(top,el('h2',l.title),metric(passed.size,l.steps.length,'Etapas concluídas'));
    const card=el('section','','card lesson-content');
    card.append(el('h3',s.title),el('p',s.explanation));
    const example=el('div','','lesson-example');example.append(el('strong','Exemplo'),el('p',s.example));card.append(example);
    const practice=el('section','','card lesson-practice');practice.append(el('h3','Aplica o que aprendeste'),el('p',s.question));
    const options=el('div','','lesson-options');options.setAttribute('role','group');options.setAttribute('aria-label','Opções de resposta');
    for(let i=0;i<s.options.length;i++){
      const b=button(s.options[i],()=>{if(correct)return;choice=i;feedback=false;renderStep();root.querySelector('[data-option="'+i+'"]')?.focus();},'answer lesson-option');
      b.dataset.option=String(i);
      b.disabled=correct;b.setAttribute('aria-pressed',String(choice===i));
      if(correct&&i===s.correct)b.classList.add('lesson-correct');
      else if(feedback&&choice===i)b.classList.add('lesson-wrong');
      else if(choice===i)b.classList.add('lesson-selected');
      options.append(b);
    }
    practice.append(options);
    if(feedback||correct){
      const notice=el('div','','lesson-feedback '+(correct?'lesson-ok':'lesson-retry'));notice.setAttribute('role','status');
      notice.append(el('strong',correct?'✓ Resposta correta':'Ainda não. Tenta novamente.'),el('p',s.feedback));practice.append(notice);
    }
    const actions=el('div','','lesson-actions');
    const previous=button('Anterior',()=>{if(step===0)return;step--;choice=passed.has(step)?current.steps[step].correct:null;feedback=false;renderStep(true);},'secondary');
    previous.disabled=step===0;
    const next=button(correct?(step===l.steps.length-1?'Concluir aula':'Etapa seguinte'):'Verificar resposta',()=>{
      if(!owner||!accessReady||current!==l)return;
      if(passed.has(step)){
        if(step===l.steps.length-1){finish();return;}
        step++;choice=passed.has(step)?current.steps[step].correct:null;feedback=false;renderStep(true);return;
      }
      if(choice===null)return;
      feedback=true;if(choice===s.correct)passed.add(step);
      renderStep();root.querySelector('.lesson-feedback')?.setAttribute('tabindex','-1');root.querySelector('.lesson-feedback')?.focus();
    });
    next.disabled=!correct&&choice===null;
    actions.append(previous,next);practice.append(actions);
    root.append(back,overview,card,practice);if(focus)focusHeading();
  }
  function finish(){
    if(!owner||!accessReady||!current||done||passed.size!==current.steps.length)return;
    done=true;completed[current.id]=true;const localSaved=saveProgress();const cloudSaved=cloud?.record('lesson',current.id,1);const saved=localSaved||cloudSaved;
    const card=el('section','','card lesson-finish');card.append(el('span','✓','lesson-finish-check'),el('h2','Aula concluída!'),el('p','Concluíste todas as etapas de «'+current.title+'».'));
    if(!saved)card.append(el('p','O navegador não permitiu guardar a conclusão. Podes continuar a estudar, mas este resultado pode perder-se ao fechar a página.','notice'));
    const next=lessons[lessons.findIndex(l=>l.id===current.id)+1];
    const actions=el('div','','lesson-actions');actions.append(button('Todas as aulas',()=>catalog(true),'secondary'));
    if(next)actions.append(button('Próxima aula',()=>open(next.id)));
    actions.append(link('Praticar no teste','lingua.html'));
    card.append(actions);root.replaceChildren(card);focusHeading();
  }
  function validLesson(l){
    return l&&typeof l.id==='string'&&/^[a-z0-9-]+$/.test(l.id)&&levels.includes(l.level)&&typeof l.title==='string'&&typeof l.goal==='string'&&Array.isArray(l.steps)&&l.steps.length>0&&l.steps.every(s=>s&&['title','explanation','example','question','feedback'].every(k=>typeof s[k]==='string'&&s[k])&&Array.isArray(s.options)&&s.options.length>=2&&s.options.every(x=>typeof x==='string')&&Number.isInteger(s.correct)&&s.correct>=0&&s.correct<s.options.length);
  }
  if(location.origin!=='https://ryuu2577.github.io'||!window.supabase?.createClient){message('As aulas estão disponíveis no site autorizado.');return;}
  client=window.supabase.createClient(PROJECT,KEY,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true,flowType:'implicit'}});
  async function load(session){
    const stamp=++generation;reset();owner=session?.user?.id||null;
    if(!owner){message('Inicia sessão para consultar as aulas Premium.','A minha conta','conta.html');return;}
    message('A verificar o acesso…');
    try{
      const {data,error}=await client.auth.getSession();
      if(stamp!==generation)return;
      if(error||!data.session?.access_token||data.session.user?.id!==owner){message('Sessão inválida.','A minha conta','conta.html');return;}
      const res=await fetch(PROJECT+'/functions/v1/premium-lessons',{method:'POST',headers:{Authorization:'Bearer '+data.session.access_token,apikey:KEY,'Content-Type':'application/json'},body:'{}',cache:'no-store',signal:AbortSignal.timeout(20000)});
      if(stamp!==generation)return;
      if(res.status===401){message('Sessão inválida. Volta a iniciar sessão.','A minha conta','conta.html');return;}
      if(res.status===403){message('As aulas estão reservadas a contas Premium autorizadas.','Conhecer Premium','premium.html');return;}
      if(!res.ok)throw Error('Pedido indisponível');
      const result=await res.json();if(stamp!==generation)return;
      if(!['premium','sandbox'].includes(result.access)||result.version!==1||!Array.isArray(result.lessons)||!result.lessons.length||!result.lessons.every(validLesson)||new Set(result.lessons.map(l=>l.id)).size!==result.lessons.length)throw Error('Resposta inválida');
      lessons=result.lessons;completed=readProgress();accessReady=true;
      message(result.access==='sandbox'?'Acesso Premium de teste ativo.':'Acesso Premium ativo.');catalog();cloud?.attach(owner,client,cloudUpdate);
    }catch{if(stamp===generation){reset();message('Não foi possível carregar as aulas. Atualiza a página e tenta novamente.');}}
  }
  client.auth.onAuthStateChange((event,session)=>{
    if(!['INITIAL_SESSION','SIGNED_IN','SIGNED_OUT'].includes(event))return;
    if(event==='SIGNED_IN'&&accessReady&&owner===session?.user?.id)return;
    // Clear authorized content synchronously on account switch/sign out.
    if(event==='SIGNED_OUT'||owner!==session?.user?.id){++generation;reset();owner=null;}
    setTimeout(()=>load(session),0);
  });
})();
