(() => {
  const PROJECT='https://ngdjipshgmifieqxbenp.supabase.co', KEY='sb_publishable_mzGxIqSt9sf4GOZdd5lnSQ_UOAEln08';
  const status=document.getElementById('quiz-status'),panel=document.getElementById('quiz-panel'),sync=window.PNSync;
  if(!status||!panel)return;
  const levels={B:'Inicial',I:'Intermédia',A:'Avançada'};
  let client,user=null,epoch=0,categories=[],questions=[],answers=new Map(),index=0,deadline=0,timer=null,busy=false,expired=false,mode='setup',studyId=null,studyMode='Premium',experience='custom',flags=new Set(),feedback=new Map(),startedAt=0,endedAt=0,examReady=false;
  function el(tag,text='',cls=''){const n=document.createElement(tag);if(text)n.textContent=text;if(cls)n.className=cls;return n;}
  function button(text,fn,cls=''){const b=el('button',text,cls);b.type='button';b.addEventListener('click',fn);return b;}
  function message(text,link,href){status.textContent=text;if(link){const a=el('a',link);a.href=href;a.style.display='block';status.append(a);}}
  function clearTimer(){if(timer!==null)clearInterval(timer);timer=null;}
  function reset(){clearTimer();questions=[];answers.clear();index=0;deadline=0;expired=false;busy=false;mode='setup';studyId=null;studyMode='Premium';experience='custom';flags=new Set();feedback=new Map();startedAt=0;endedAt=0;panel.replaceChildren();}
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
    const form=el('form','','card quiz-config'),modeField=el('fieldset','','quiz-mode-picker'),modeLegend=el('legend','Como queres praticar?'),modeChoices=el('div','','quiz-mode-grid');
    modeField.append(modeLegend,modeChoices);
    let selectedMode=examReady?'exam':'custom';
    for(const [value,title,desc] of [
      ['exam','Simulação de exame','30 perguntas · 30 minutos · 5 por categoria'],
      ['study','Modo estudo','Correção e explicação após confirmares cada resposta'],
      ['custom','Simulado personalizado','Escolhe categorias, dificuldade e duração']
    ]){
      if(!examReady&&value!=='custom')continue;
      const label=el('label','','quiz-mode-option'),radio=el('input');radio.type='radio';radio.name='experience';radio.value=value;radio.checked=value===selectedMode;
      label.append(radio,el('div'));label.lastChild.append(el('strong',title),el('span',desc,'muted'));modeChoices.append(label);
      radio.addEventListener('change',()=>{selectedMode=value;updateMode();});
    }
    const fieldset=el('fieldset'),legend=el('legend','Categorias'), choices=el('div','','quiz-categories');
    fieldset.append(legend,choices);const inputs=[];
    for(const c of categories){const label=el('label'),input=el('input');input.type='checkbox';input.checked=true;input.value=c.name;inputs.push(input);label.append(input,el('span',c.name));choices.append(label);}
    function selectField(title,values,selected){const label=el('label',title),select=el('select');for(const [v,t] of values){const o=el('option',t);o.value=v;select.append(o);}select.value=selected;label.append(select);return [label,select];}
    const fields=el('div','','quiz-fields'),[difficultyLabel,difficulty]=selectField('Dificuldade',[['','Todas'],...Object.entries(levels)],''),[numberLabel,number]=selectField('Número de perguntas',[10,20,30,50,100].map(n=>[n.toString(),n.toString()]),'20');
    const [relevanceLabel,relevance]=selectField('Relevância temática',[['','Todas'],['alta','Alta'],['media','Média'],['complementar','Complementar']],'');
    fields.append(difficultyLabel,relevanceLabel,numberLabel);
    const timeLabel=el('label','','quiz-time-setting'),time=el('input');time.type='checkbox';timeLabel.append(time,el('span',' Cronometrado (30 minutos)'));
    const start=el('button','Começar simulado');start.type='submit';const hint=el('p','','muted');hint.setAttribute('role','status');
    const note=el('p','','quiz-mode-note muted');note.setAttribute('role','status');
    function updateMode(){
      const fixed=selectedMode==='exam';
      fieldset.hidden=fixed;fields.hidden=fixed;timeLabel.hidden=selectedMode!=='custom';
      start.textContent=fixed?'Começar simulação':selectedMode==='study'?'Começar estudo':'Começar simulado';
      note.textContent=fixed?'Treino independente: o tempo e a distribuição são uma configuração pedagógica da plataforma, não o formato de uma prova oficial. A correção é apresentada no final. Mantém esta página aberta até terminar.':selectedMode==='study'?'Confirma cada resposta para ver a correção. Depois de confirmada, não podes alterá-la.':'A correção é apresentada no final do simulado.';
    }
    form.append(modeField,note,fieldset,fields,timeLabel,hint,start);panel.append(form);updateMode();
    form.addEventListener('submit',async e=>{
      e.preventDefault();if(busy)return;
      const selected=inputs.filter(i=>i.checked).map(i=>i.value);
      if(selectedMode!=='exam'&&!selected.length){hint.textContent='Seleciona pelo menos uma categoria.';return;}
      const stamp=epoch,choice=selectedMode,timed=time.checked;busy=true;start.disabled=true;Array.from(form.elements).forEach(n=>n.disabled=true);hint.textContent='A preparar perguntas…';
      try{
        const r=await request(choice==='exam'?{action:'exam_start'}:{action:'start',categories:selected,level:difficulty.value,relevance:relevance.value,count:Number(number.value)});
        if(stamp!==epoch)return;
        if(!Array.isArray(r.questions)||!r.questions.length)throw Error('Não foram recebidas perguntas válidas.');
        if(choice==='exam'&&(r.questions.length!==30||r.duration!==1800||categories.some(c=>r.questions.filter(q=>q.category===c.name).length!==5)))throw Error('Configuração da simulação inválida.');
        studyId=window.PNStudy.id();experience=choice;studyMode=choice==='exam'?'Simulação de exame':choice==='study'?'Estudo Premium':timed?'Premium cronometrado':'Premium';
        questions=r.questions;answers=new Map();index=0;startedAt=Date.now();deadline=choice==='exam'||(choice==='custom'&&timed)?startedAt+30*60000:0;expired=false;mode='quiz';busy=false;
        message(choice==='study'?'Modo estudo · Confirma cada resposta para ver a explicação.':studyMode+' · A correção aparece no final.');
        renderQuestion();if(deadline)timer=setInterval(tick,500);
      }catch(err){if(stamp!==epoch)return;if(err.denied){denied();return;}hint.textContent=err.message;busy=false;Array.from(form.elements).forEach(n=>n.disabled=false);}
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
      questions=r.questions;answers=new Map();index=0;startedAt=Date.now();deadline=0;expired=false;mode='quiz';panel.hidden=false;
      message('Revisão Premium · '+questions.length+' perguntas.');renderQuestion();
    }catch(err){if(stamp!==epoch)return;if(err.denied)denied();else{configure();message(err.message);}}
  }
  async function spacedReview(params){
    const stamp=epoch,kind=params.get('revision'),category=params.get('category')||'',count=Number(params.get('count')||10),single=params.get('qid');
    const api=window.PNRevision;
    if(!api||!api.kinds.includes(kind)||(category&&!categories.some(c=>c.name===category))||![5,10,20,30,50].includes(count)||(single!==null&&!/^\d+$/.test(single))){
      configure();message('Configuração da revisão inválida.','Centro de Revisão','revisao.html');return;
    }
    const list=api.select(window.PNStudy.summary(user),kind,{scope:'premium',category});
    const ids=single===null?list.slice(0,count).map(r=>r.qid):list.filter(r=>r.qid===Number(single)).map(r=>r.qid);
    if(!ids.length){configure();message('Não há perguntas nesta fila de revisão.','Centro de Revisão','revisao.html');return;}
    panel.hidden=true;message('A preparar '+api.labels[kind].toLowerCase()+'…');
    try{
      const r=await request({action:'review',ids});
      if(stamp!==epoch)return;
      if(!Array.isArray(r.questions)||r.questions.length!==ids.length||new Set(r.questions.map(q=>q.id)).size!==ids.length||r.questions.some(q=>!ids.includes(q.id)))throw Error('Não foi possível carregar a revisão.');
      studyId=window.PNStudy.id();studyMode=kind==='saved'?'Guardadas Premium':'Revisão Premium';
      experience='study';questions=r.questions;answers=new Map();index=0;startedAt=Date.now();deadline=0;expired=false;mode='quiz';panel.hidden=false;
      message(api.labels[kind]+' · '+questions.length+' perguntas. Confirma cada resposta para ver a explicação.');renderQuestion();
    }catch(err){if(stamp!==epoch)return;if(err.denied)denied();else{configure();message(err.message,'Centro de Revisão','revisao.html');}}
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
      questions=r.questions;answers=new Map();index=0;startedAt=Date.now();deadline=0;expired=false;mode='quiz';panel.hidden=false;
      message(studyMode+' · '+questions.length+' perguntas.');renderQuestion();
    }catch(err){if(stamp!==epoch)return;if(err.denied)denied();else{configure();message(err.message);}}
  }
  function timeText(ms){const secs=Math.max(0,Math.ceil(ms/1000));return Math.floor(secs/60)+':'+String(secs%60).padStart(2,'0');}
  function tick(){
    if(!deadline||mode!=='quiz')return;
    const remaining=Math.max(0,deadline-Date.now()),clock=document.getElementById('premium-clock');
    if(clock){clock.textContent=timeText(remaining);clock.classList.toggle('quiz-urgent',remaining<=60000);}
    if(!remaining){expired=true;clearTimer();if(!busy){grade();}}
  }
  function canInteract(){if(busy||expired||mode!=='quiz')return false;if(deadline&&Date.now()>=deadline){tick();return false;}return true;}
  function navigate(i){
    if(!canInteract()||i<0||i>=questions.length)return;
    index=i;renderQuestion();document.getElementById('exam-question-heading')?.focus();
  }
  async function checkAnswer(q){
    if(experience!=='study'||!canInteract()||feedback.has(q.id)||!answers.has(q.id))return;
    const stamp=epoch;busy=true;renderQuestion();
    try{
      const data=await request({action:'grade',answers:[{id:q.id,answer:answers.get(q.id)}]});
      if(stamp!==epoch)return;
      const r=data.results?.[0];
      if(data.total!==1||r?.id!==q.id||r.answer!==answers.get(q.id))throw Error('Correção inválida. Tenta novamente.');
      feedback.set(q.id,r);busy=false;renderQuestion();document.getElementById('study-feedback')?.focus();
    }catch(err){if(stamp!==epoch)return;if(err.denied){denied();return;}busy=false;message(err.message+' Podes tentar novamente.');renderQuestion();}
  }
  function renderQuestion(){
    panel.replaceChildren();
    const q=questions[index];if(!q)return;
    const shell=el('div','','exam-layout'),card=el('section','','card exam-question'),nav=el('aside','','card exam-navigator');
    const top=el('div','','exam-question-top'),tag=el('span',experience==='exam'?'Simulação de exame':experience==='study'?'Modo estudo':studyMode,'tag');
    top.append(tag);
    if(deadline){const timerBox=el('div','','exam-timer');timerBox.append(el('span','Tempo restante','muted'));const clock=el('strong',timeText(deadline-Date.now()));clock.id='premium-clock';clock.classList.toggle('quiz-urgent',deadline-Date.now()<=60000);timerBox.append(clock);top.append(timerBox);}
    const meta=el('p','Pergunta '+(index+1)+' de '+questions.length+' · '+q.category+' · '+(levels[q.level]||q.level),'muted');
    const progress=el('progress');progress.max=questions.length;progress.value=answers.size;progress.setAttribute('aria-label','Perguntas respondidas');
    const title=el('h2',q.question);title.id='exam-question-heading';title.tabIndex=-1;
    card.append(top,meta,progress,title);
    if(experience!=='exam'){window.PNRelevance.appendBadge(card,q.relevance);card.append(window.PNStudy.bookmark(user,q.id,q.category));}
    const result=feedback.get(q.id),optionBox=el('div','','quiz-options');
    q.options.forEach((value,i)=>{
      const selected=answers.get(q.id)===value,correct=result&&value===result.correctAnswer,wrong=result&&selected&&!result.correct;
      const b=button('ABCD'[i]+'. '+value,()=>{if(!canInteract()||feedback.has(q.id))return;answers.set(q.id,value);renderQuestion();document.querySelector('.quiz-options .selected')?.focus();},'answer'+(selected?' selected':'')+(correct?' exam-correct':'')+(wrong?' exam-wrong':''));
      b.disabled=busy||expired||!!result;b.setAttribute('aria-pressed',String(selected));if(correct)b.append(el('span',' · Correta','exam-answer-label'));if(wrong)b.append(el('span',' · Incorreta','exam-answer-label'));optionBox.append(b);
    });
    card.append(optionBox);
    if(experience==='study'){
      if(result){const info=el('section','','exam-feedback '+(result.correct?'is-correct':'is-wrong'));info.id='study-feedback';info.tabIndex=-1;info.append(el('h3',result.correct?'Resposta correta':'Resposta incorreta'),el('p','Resposta certa: '+result.correctAnswer),el('p',result.explanation));window.PNRelevance.appendContext(info,q.category,q.relevance);card.append(info);}
      else{const check=button(busy?'A verificar…':'Confirmar resposta',()=>checkAnswer(q));check.disabled=busy||expired||!answers.has(q.id);card.append(check);}
    }
    const tools=el('div','','exam-question-tools'),mark=button(flags.has(q.id)?'⚑ Marcada para rever':'⚐ Marcar para rever',()=>{if(!canInteract())return;if(flags.has(q.id))flags.delete(q.id);else flags.add(q.id);renderQuestion();document.getElementById('exam-flag')?.focus();},'secondary exam-flag');
    mark.id='exam-flag';mark.disabled=busy||expired;mark.setAttribute('aria-pressed',String(flags.has(q.id)));
    const clear=button('Limpar resposta',()=>{if(!canInteract()||feedback.has(q.id))return;answers.delete(q.id);renderQuestion();},'secondary');clear.disabled=busy||expired||!answers.has(q.id)||!!result;tools.append(mark,clear);card.append(tools);
    const actions=el('div','','actions exam-controls'),prev=button('Anterior',()=>navigate(index-1),'secondary'),next=button('Seguinte',()=>navigate(index+1));
    prev.disabled=busy||expired||index===0;next.disabled=busy||expired||index===questions.length-1;
    actions.append(prev,next);card.append(actions);
    nav.append(el('h2','Perguntas'),el('p',answers.size+' / '+questions.length+' respondidas','exam-nav-count'));
    const numberGrid=el('div','','exam-number-grid');numberGrid.setAttribute('aria-label','Navegação entre perguntas');
    questions.forEach((item,i)=>{const answered=answers.has(item.id),flagged=flags.has(item.id),current=i===index;
      const b=button(String(i+1)+(flagged?' ⚑':''),()=>navigate(i),'secondary exam-number'+(answered?' is-answered':'')+(flagged?' is-flagged':'')+(current?' is-current':''));
      b.disabled=busy||expired;b.setAttribute('aria-label','Pergunta '+(i+1)+(answered?', respondida':', por responder')+(flagged?', marcada para rever':''));if(current)b.setAttribute('aria-current','step');numberGrid.append(b);
    });
    nav.append(numberGrid,el('p','Verde: respondida · ⚑: marcada · Contorno: atual','muted exam-legend'),el('p',(questions.length-answers.size)+' por responder · '+flags.size+' marcadas','muted'));
    const finish=button(busy?'A corrigir…':expired?'Tentar corrigir novamente':'Terminar teste',()=>{
      if(expired){grade();return;}
      if(!canInteract())return;
      if((answers.size===questions.length&&!flags.size)||confirm('Terminar o teste? '+(questions.length-answers.size)+' por responder e '+flags.size+' marcadas para rever.'))grade();
    });finish.disabled=busy;
    const leave=button('Sair do teste',()=>{if(confirm('Sair deste teste? As respostas desta sessão não serão guardadas.'))configure();},'secondary');leave.disabled=busy;
    nav.append(finish,leave);if(expired)nav.append(el('p','Tempo terminado. As perguntas em falta contam como incorretas.','muted'));
    shell.append(card,nav);panel.append(shell);
  }
  window.addEventListener('beforeunload',event=>{
    if(mode==='quiz'&&questions.length){event.preventDefault();event.returnValue='';}
  });
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)tick();});
  async function grade(){
    if(busy||mode!=='quiz'||!questions.length)return;
    const stamp=epoch;busy=true;if(!endedAt)endedAt=deadline?Math.min(Date.now(),deadline):Date.now();clearTimer();renderQuestion();
    try{
      const data=await request({action:'grade',answers:questions.map(q=>({id:q.id,answer:answers.get(q.id)??null}))});
      if(stamp!==epoch)return;
      if(!Array.isArray(data.results)||data.total!==questions.length)throw Error('Resultado inválido. Tenta novamente.');
      const rows=data.results.filter(r=>r.answer!==null).map(r=>({qid:r.id,category:r.category,correct:r.correct}));
      const stored=window.PNStudy.finish(user,studyId,{mode:studyMode,total:data.total,answered:rows.length,correct:data.correct},rows);
      busy=false;mode='result';renderResult(data);if(stored)sync.syncNow();if(!stored)message('Simulado concluído, mas o navegador não conseguiu guardar o progresso.');
    }catch(err){if(stamp!==epoch)return;if(err.denied){denied();return;}busy=false;endedAt=0;if(deadline&&Date.now()>=deadline)expired=true;message(err.message+' As respostas continuam disponíveis para nova tentativa.');renderQuestion();if(deadline&&!expired)timer=setInterval(tick,500);}
  }
  function renderResult(data){
    panel.replaceChildren();message(studyMode+' concluído. Revê as respostas e explicações.');
    const score=el('section','','card exam-report'),correct=data.correct,unanswered=data.results.filter(r=>r.answer===null).length,incorrect=data.total-correct-unanswered;
    score.append(el('h2','O teu resultado'),el('div',Math.round(100*correct/data.total)+'%','quiz-score'),el('p',correct+' de '+data.total+' respostas certas · '+studyMode,'muted'));
    const progress=el('progress');progress.max=data.total;progress.value=correct;progress.setAttribute('aria-label','Pontuação');score.append(progress);
    const metrics=el('div','','exam-stat-grid');
    for(const [title,value] of [['Certas',correct],['Incorretas',incorrect],['Sem resposta',unanswered],['Tempo utilizado',timeText(Math.max(0,endedAt-startedAt))]]){const box=el('div','','exam-stat');box.append(el('span',title,'muted'),el('strong',String(value)));metrics.append(box);}
    score.append(metrics,el('p','As perguntas sem resposta contam como incorretas na pontuação. Este resultado é apenas um indicador de estudo, não uma nota oficial.','muted'),el('h3','Desempenho por categoria'));
    for(const c of [...new Set(data.results.map(r=>r.category))]){
      const group=data.results.filter(r=>r.category===c),n=group.filter(r=>r.correct).length,row=el('div','','exam-category');const title=el('div','','quiz-result-row');title.append(el('span',c),el('strong',n+'/'+group.length+' · '+Math.round(100*n/group.length)+'%'));const bar=el('progress');bar.max=group.length;bar.value=n;bar.setAttribute('aria-label',c);row.append(title,bar);score.append(row);
    }
    const dashboard=el('a','Ver o meu progresso','btn secondary');dashboard.href='progresso.html?view=premium';const links=el('div','','actions');const revisionLink=el('a','Centro de Revisão','btn secondary');revisionLink.href='revisao.html';links.append(button('Novo simulado',configure),dashboard,revisionLink);score.append(links);panel.append(score);
    const heading=el('div','','exam-review-heading'),label=el('label','Mostrar '),filter=el('select');filter.setAttribute('aria-label','Filtrar revisão');
    for(const [v,t] of [['all','Todas as perguntas'],['wrong','Incorretas e sem resposta'],['blank','Sem resposta'],['flagged','Marcadas para rever'],['correct','Certas']]){const opt=el('option',t);opt.value=v;filter.append(opt);}label.append(filter);heading.append(el('h2','Rever respostas'),label);panel.append(heading);
    const list=el('div');panel.append(list);
    function draw(){
      list.replaceChildren();let visible=0;
      for(const [i,r] of data.results.entries()){
        const match=filter.value==='all'||(filter.value==='wrong'&&!r.correct)||(filter.value==='blank'&&r.answer===null)||(filter.value==='flagged'&&flags.has(r.id))||(filter.value==='correct'&&r.correct);
        if(!match)continue;visible++;
        const detail=el('details','','card quiz-review');if(!r.correct||filter.value==='flagged')detail.open=true;
        const summary=el('summary',(i+1)+'. '+(r.correct?'✓ ':r.answer===null?'— ':'✗ ')+r.question+(flags.has(r.id)?' · ⚑':''));detail.append(summary,el('p','A tua resposta: '+(r.answer??'Não respondida'),r.correct?'correct-text':'wrong-text'),el('p','Resposta correta: '+r.correctAnswer,'correct-text'),el('p',r.explanation));window.PNRelevance.appendBadge(detail,r.relevance);window.PNRelevance.appendContext(detail,r.category,r.relevance);detail.append(window.PNStudy.bookmark(user,r.id,r.category));list.append(detail);
      }
      if(!visible)list.append(el('p','Não há perguntas neste filtro.','muted'));
    }
    filter.value='all';filter.addEventListener('change',draw);draw();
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
      categories=r.categories;examReady=r.examVersion===1;message(r.access==='sandbox'?'Acesso Premium de teste ativo.':'Acesso Premium ativo.');configure();
      const firstSync=sync.attach(user,request);
      const params=new URLSearchParams(location.search),kind=params.get('review'),planKind=params.get('plan'),revision=params.has('revision');
      if(['day','weak','priority'].includes(planKind)&&r.planVersion!==1){message('Atualiza a função Premium para usar o plano inteligente.');return;}
      if(revision||kind==='mistakes'||kind==='saved'||['day','weak','priority'].includes(planKind)){
        panel.hidden=true;message('A sincronizar o teu progresso…');
        await firstSync;if(stamp!==epoch)return;
        history.replaceState(null,'',location.pathname);panel.hidden=false;
        if(revision)await spacedReview(params);else if(['day','weak','priority'].includes(planKind))await planned(planKind);else await review(kind);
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
