(() => {
  const PROJECT='https://ngdjipshgmifieqxbenp.supabase.co', KEY='sb_publishable_mzGxIqSt9sf4GOZdd5lnSQ_UOAEln08';
  const status=document.getElementById('quiz-status'),panel=document.getElementById('quiz-panel'),sync=window.PNSync;
  if(!status||!panel)return;
  const levels={B:'Inicial',I:'Intermédia',A:'Avançada'};
  let client,user=null,epoch=0,categories=[],questions=[],answers=new Map(),index=0,deadline=0,timer=null,busy=false,expired=false,mode='setup',studyId=null,studyMode='Premium';
  function el(tag,text='',cls=''){const n=document.createElement(tag);if(text)n.textContent=text;if(cls)n.className=cls;return n;}
  function button(text,fn,cls=''){const b=el('button',text,cls);b.type='button';b.addEventListener('click',fn);return b;}
  function message(text,link,href){status.textContent=text;if(link){const a=el('a',link);a.href=href;a.style.display='block';status.append(a);}}
  function clearTimer(){if(timer!==null)clearInterval(timer);timer=null;}
  function reset(){clearTimer();questions=[];answers.clear();index=0;deadline=0;expired=false;busy=false;mode='setup';studyId=null;studyMode='Premium';panel.replaceChildren();}
  async function request(body){
    const uid=user,stamp=epoch;
    const {data,error}=await client.auth.getSession();
    if(error||!data.session?.access_token||data.session.user?.id!==uid)throw new Error('Sessão inválida. Inicia sessão novamente.');
    const res=await fetch(PROJECT+'/functions/v1/premium-quiz',{
      method:'POST',headers:{Authorization:'Bearer '+data.session.access_token,apikey:KEY,'Content-Type':'application/json'},
      body:JSON.stringify(body),cache:'no-store',signal:AbortSignal.timeout(20000)
    });
    const data2=await res.json().catch(()=>({}));
    if(stamp!==epoch||uid!==user)throw new Error('Sessão alterada.');
    if(res.status===401||res.status===403){const err=new Error('Este conteúdo está reservado a contas Premium autorizadas.');err.denied=true;throw err;}
    if(!res.ok){
      const err=new Error(typeof data2.available==='number'?'Só existem '+data2.available+' perguntas com esta configuração. Reduz o número de perguntas.':'Não foi possível concluir o pedido. Tenta novamente.');err.code=res.status;
      throw err;
    }
    return data2;
  }
  function denied(){sync.detach();reset();panel.hidden=true;message('O simulado está reservado a contas Premium autorizadas.','Ver Premium','premium.html');}
  function configure(){
    reset();panel.hidden=false;
    const form=el('form','','card quiz-config'),fieldset=el('fieldset'),legend=el('legend','Categorias'), choices=el('div','','quiz-categories');
    fieldset.append(legend,choices);const inputs=[];
    for(const c of categories){const label=el('label'),input=el('input');input.type='checkbox';input.checked=true;input.value=c.name;inputs.push(input);label.append(input,el('span',c.name));choices.append(label);}
    function selectField(title,values,selected){const label=el('label',title),select=el('select');for(const [v,t] of values){const o=el('option',t);o.value=v;select.append(o);}select.value=selected;label.append(select);return [label,select];}
    const fields=el('div','','quiz-fields'),[difficultyLabel,difficulty]=selectField('Dificuldade',[['','Todas'],...Object.entries(levels)],''),[numberLabel,number]=selectField('Número de perguntas',[10,20,30,50,100].map(n=>[n.toString(),n.toString()]),'20');
    const [relevanceLabel,relevance]=selectField('Relevância temática',[['','Todas'],['alta','Alta'],['media','Média'],['complementar','Complementar']],'');
    fields.append(difficultyLabel,relevanceLabel,numberLabel);
    const timeLabel=el('label'),time=el('input');time.type='checkbox';timeLabel.append(time,el('span',' Cronometrado (30 minutos)'));
    const start=el('button','Começar simulado');start.type='submit';const hint=el('p','','muted');hint.setAttribute('role','status');
    form.append(fieldset,fields,timeLabel,hint,start);panel.append(form);
    form.addEventListener('submit',async e=>{
      e.preventDefault();if(busy)return;
      const selected=inputs.filter(i=>i.checked).map(i=>i.value);
      if(!selected.length){hint.textContent='Seleciona pelo menos uma categoria.';return;}
      const stamp=epoch;busy=true;start.disabled=true;hint.textContent='A preparar perguntas…';
      try{
        const r=await request({action:'start',categories:selected,level:difficulty.value,relevance:relevance.value,count:Number(number.value)});
        if(stamp!==epoch)return;
        if(!Array.isArray(r.questions)||!r.questions.length)throw Error('Não foram recebidas perguntas válidas.');
        studyId=window.PNStudy.id();studyMode=time.checked?'Premium cronometrado':'Premium';questions=r.questions;answers=new Map();index=0;deadline=time.checked?Date.now()+30*60000:0;expired=false;mode='quiz';busy=false;
        message('Simulado Premium · Responde ao teu ritmo e revê a correção no final.');
        renderQuestion();if(deadline)timer=setInterval(tick,500);
      }catch(err){if(stamp!==epoch)return;if(err.denied){denied();return;}hint.textContent=err.message;busy=false;start.disabled=false;}
    });
  }
  async function review(kind){
    const stamp=epoch;
    const all=window.PNStudy.summary(user,'premium')[kind].map(r=>r.qid).filter(Number.isInteger);
    for(let i=all.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[all[i],all[j]]=[all[j],all[i]];}
    const ids=all.slice(0,100);
    if(!ids.length){message('Ainda não tens perguntas para rever.');return;}
    panel.hidden=true;message('A preparar a revisão Premium…');
    try{
      const r=await request({action:'review',ids});
      if(stamp!==epoch)return;
      if(!Array.isArray(r.questions)||!r.questions.length)throw Error('Não foi possível carregar a revisão.');
      studyId=window.PNStudy.id();studyMode=kind==='saved'?'Guardadas Premium':'Revisão Premium';
      questions=r.questions;answers=new Map();index=0;deadline=0;expired=false;mode='quiz';panel.hidden=false;
      message('Revisão Premium · '+questions.length+' perguntas.');renderQuestion();
    }catch(err){if(stamp!==epoch)return;if(err.denied)denied();else{configure();message(err.message);}}
  }
  async function planned(kind){
    const stamp=epoch,plan=window.PNStudy.read(user).plan;
    const config=window.PNPlan.recommendation(kind,plan,window.PNStudy.summary(user),categories.map(c=>c.name));
    if(!config){configure();message('Cria ou renova o plano no painel de progresso.','O teu progresso','progresso.html?view=premium');return;}
    panel.hidden=true;message('A preparar treino personalizado…');
    try{
      const r=await request(config);
      if(stamp!==epoch)return;
      if(!Array.isArray(r.questions)||!r.questions.length)throw Error('Não foram recebidas perguntas válidas.');
      studyId=window.PNStudy.id();
      studyMode=({day:'Plano inteligente',weak:'Reforço por categoria',priority:'Alta relevância'})[kind];
      questions=r.questions;answers=new Map();index=0;deadline=0;expired=false;mode='quiz';panel.hidden=false;
      message(studyMode+' · '+questions.length+' perguntas.');renderQuestion();
    }catch(err){if(stamp!==epoch)return;if(err.denied)denied();else{configure();message(err.message);}}
  }
  function tick(){
    if(!deadline||mode!=='quiz')return;
    const remaining=Math.max(0,Math.ceil((deadline-Date.now())/1000)),clock=document.getElementById('premium-clock');
    if(clock)clock.textContent=' · '+Math.floor(remaining/60)+':'+String(remaining%60).padStart(2,'0');
    if(!remaining){expired=true;clearTimer();if(!busy){renderQuestion();grade();}}
  }
  function renderQuestion(){
    panel.replaceChildren();
    const q=questions[index];if(!q)return;
    const card=el('div','','card');card.append(el('span',q.category+' · '+(levels[q.level]||q.level),'tag')); window.PNRelevance.appendBadge(card,q.relevance);card.append(window.PNStudy.bookmark(user,q.id,q.category));
    const meta=el('p','Pergunta '+(index+1)+' de '+questions.length+' · '+answers.size+' respondidas'),clock=el('strong');clock.id='premium-clock';meta.append(clock);
    const progress=el('progress');progress.max=questions.length;progress.value=answers.size;
    card.append(meta,progress,el('h2',q.question));
    const optionBox=el('div','','quiz-options');
    q.options.forEach((value,i)=>{const selected=answers.get(q.id)===value,b=button('ABCD'[i]+'. '+value,()=>{if(busy||expired)return;answers.set(q.id,value);renderQuestion();},'answer'+(selected?' selected':''));b.disabled=busy||expired;b.setAttribute('aria-pressed',String(selected));optionBox.append(b);});
    const actions=el('div','','actions');
    const prev=button('Anterior',()=>{index--;renderQuestion();},'secondary');prev.disabled=busy||expired||index===0;
    const next=button('Seguinte',()=>{index++;renderQuestion();});next.disabled=busy||expired||index===questions.length-1;
    const finish=button(busy?'A corrigir…':expired?'Verificar resultado':'Terminar teste',()=>{if(expired||answers.size===questions.length||confirm('Terminar com perguntas por responder?'))grade();},'secondary');finish.disabled=busy;
    const leave=button('Sair do teste',()=>{if(confirm('Sair deste teste? As respostas desta sessão não serão guardadas.'))configure();},'secondary');leave.disabled=busy;
    actions.append(prev,next,finish,leave);card.append(optionBox,actions);
    if(expired)card.append(el('p','Tempo terminado. As respostas em falta contam como incorretas.','muted'));
    panel.append(card);
    if(deadline&&!expired){
      const n=Math.max(0,Math.ceil((deadline-Date.now())/1000));clock.textContent=' · '+Math.floor(n/60)+':'+String(n%60).padStart(2,'0');
    }
  }
  async function grade(){
    if(busy||mode!=='quiz'||!questions.length)return;
    const stamp=epoch;busy=true;clearTimer();renderQuestion();
    try{
      const data=await request({action:'grade',answers:questions.map(q=>({id:q.id,answer:answers.get(q.id)??null}))});
      if(stamp!==epoch)return;
      if(!Array.isArray(data.results)||data.total!==questions.length)throw Error('Resultado inválido. Tenta novamente.');
      const rows=data.results.filter(r=>r.answer!==null).map(r=>({qid:r.id,category:r.category,correct:r.correct}));
      const stored=window.PNStudy.finish(user,studyId,{mode:studyMode,total:data.total,answered:rows.length,correct:data.correct},rows);
      busy=false;mode='result';renderResult(data);if(stored)sync.syncNow();if(!stored)message('Simulado concluído, mas o navegador não conseguiu guardar o progresso.');
    }catch(err){if(stamp!==epoch)return;if(err.denied){denied();return;}busy=false;message(err.message+' As respostas continuam disponíveis para nova tentativa.');renderQuestion();if(deadline&&!expired)timer=setInterval(tick,500);}
  }
  function renderResult(data){
    panel.replaceChildren();message('Simulado concluído. Revê as respostas e explicações.');
    const score=el('section','','card');score.append(el('h2','O teu resultado'),el('div',data.correct+'/'+data.total+' · '+Math.round(100*data.correct/data.total)+'%','quiz-score'));
    const progress=el('progress');progress.max=data.total;progress.value=data.correct;score.append(progress,el('p','As perguntas não respondidas contam como incorretas.','muted'),el('h3','Desempenho por categoria'));
    for(const c of [...new Set(data.results.map(r=>r.category))]){
      const group=data.results.filter(r=>r.category===c),row=el('div','','quiz-result-row');row.append(el('span',c),el('strong',group.filter(r=>r.correct).length+'/'+group.length));score.append(row);
    }
    const dashboard=el('a','Ver o meu progresso','btn secondary');dashboard.href='progresso.html?view=premium';const links=el('div','','actions');links.append(button('Novo simulado',configure),dashboard);score.append(links);panel.append(score,el('h2','Rever respostas'));
    for(const r of data.results){
      const detail=el('details','','card quiz-review');if(!r.correct)detail.open=true;
      detail.append(el('summary',(r.correct?'✓ ':'✗ ')+r.question),el('p','A tua resposta: '+(r.answer??'Não respondida'),r.correct?'correct-text':'wrong-text'),el('p','Resposta correta: '+r.correctAnswer,'correct-text'),el('p',r.explanation));window.PNRelevance.appendBadge(detail,r.relevance);window.PNRelevance.appendContext(detail,r.category,r.relevance);detail.append(window.PNStudy.bookmark(user,r.id,r.category));panel.append(detail);
    }
  }
  function showSync(){
    const wrap=document.getElementById('quiz-cloud'),label=document.getElementById('quiz-cloud-label'),retry=document.getElementById('quiz-cloud-retry');
    if(!wrap||!label||!retry)return;
    const state=sync.status();
    wrap.hidden=state.kind==='disabled';
    label.textContent=state.label;
    retry.disabled=state.kind==='pending';
    retry.textContent=state.kind==='pending'?'A sincronizar…':'Sincronizar agora';
    retry.onclick=()=>sync.syncNow();
  }
  window.addEventListener('pn-cloud-status',showSync);showSync();
  if(location.origin!=='https://ryuu2577.github.io'||!window.supabase?.createClient){message('O simulado está disponível apenas no site autorizado.');return;}
  client=window.supabase.createClient(PROJECT,KEY,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true,flowType:'implicit'}});
  async function load(session){
    const stamp=++epoch;sync.detach();reset();panel.hidden=true;user=session?.user?.id||null;
    if(!session){message('Inicia sessão para aceder aos simulados Premium.','A minha conta','conta.html');return;}
    message('A verificar o acesso…');
    try{const r=await request({action:'status'});if(stamp!==epoch)return;
      if(!['premium','sandbox'].includes(r.access)||!Array.isArray(r.categories)||r.total!==600)throw Error('Resposta inválida.');
      if(r.relevanceVersion!==1)throw Error('É necessário atualizar a função Premium antes de iniciar os simulados.');
      categories=r.categories;message(r.access==='sandbox'?'Acesso Premium de teste ativo.':'Acesso Premium ativo.');configure();
      const firstSync=sync.attach(user,request);
      const params=new URLSearchParams(location.search),kind=params.get('review'),planKind=params.get('plan');
      if(['day','weak','priority'].includes(planKind)&&r.planVersion!==1){message('Atualiza a função Premium para usar o plano inteligente.');return;}
      if(kind==='mistakes'||kind==='saved'||['day','weak','priority'].includes(planKind)){
        panel.hidden=true;message('A sincronizar o teu progresso…');
        await firstSync;if(stamp!==epoch)return;
        history.replaceState(null,'',location.pathname);panel.hidden=false;
        if(['day','weak','priority'].includes(planKind))await planned(planKind);else await review(kind);
      }
    }catch(err){if(stamp!==epoch)return;if(err.denied)denied();else message(err.message);}
  }
  client.auth.onAuthStateChange((event,session)=>{
    if(!['INITIAL_SESSION','SIGNED_IN','SIGNED_OUT'].includes(event))return;
    if(event==='SIGNED_IN'&&user&&session?.user?.id===user)return;
    if(event==='SIGNED_OUT'||(user&&session?.user?.id!==user)){++epoch;sync.detach();user=null;reset();panel.hidden=true;}
    setTimeout(()=>load(session),0);
  });
})();
