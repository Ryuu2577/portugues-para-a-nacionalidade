(() => {
  const PROJECT='https://ngdjipshgmifieqxbenp.supabase.co', KEY='sb_publishable_mzGxIqSt9sf4GOZdd5lnSQ_UOAEln08';
  const status=document.getElementById('study-status'), library=document.getElementById('study-library'),
    list=document.getElementById('study-list'), search=document.getElementById('study-search'),
    category=document.getElementById('study-category'), count=document.getElementById('study-count');
  const pager=document.getElementById('study-pager'), prev=document.getElementById('study-prev'),
    next=document.getElementById('study-next'), pageLabel=document.getElementById('study-page');
  if(!status||!library||!list||!search||!category||!count||!pager||!prev||!next||!pageLabel)return;
  const selected=Number(new URLSearchParams(location.search).get('q'));
  const PAGE_SIZE=20;
  let items=[], generation=0, currentUser=null, page=1, totalPages=1;
  const normalize=s=>String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
  function message(text,link,href){status.textContent=text;if(link){const a=document.createElement('a');a.className='study-link';a.href=href;a.textContent=link;status.append(a);}}
  function clear(){items=[];page=1;totalPages=1;pager.hidden=true;library.hidden=true;list.replaceChildren();count.textContent='';category.selectedIndex=0;search.value='';while(category.options.length>1)category.remove(1);}
  function element(tag,text,cls){const node=document.createElement(tag);if(text)node.textContent=text;if(cls)node.className=cls;return node;}
  function block(title,text,cls){const b=element('div','',cls);b.append(element('strong',title),element('p',text));return b;}
  function render(){
    list.replaceChildren();
    const term=normalize(search.value.trim());
    const filtered=items.filter(x=>(!category.value||x.category===category.value)&&(!term||normalize([x.category,x.question,x.answer,x.explanation,x.example,x.tip].join(' ')).includes(term)));
    totalPages=Math.max(1,Math.ceil(filtered.length/PAGE_SIZE));
    page=Math.min(Math.max(1,page),totalPages);
    const start=(page-1)*PAGE_SIZE, end=Math.min(start+PAGE_SIZE,filtered.length);
    count.textContent=filtered.length+' de '+items.length+' explicações'+(filtered.length?' · A mostrar '+(start+1)+'–'+end:'');
    pageLabel.textContent='Página '+page+' de '+totalPages;
    pager.hidden=totalPages<=1;prev.disabled=page<=1;next.disabled=page>=totalPages;
    if(!filtered.length){list.append(element('p','Nenhuma explicação encontrada. Experimenta outra pesquisa.','muted'));return;}
    for(const x of filtered.slice(start,end)){
      const card=element('article','','card');card.id='exp-'+x.id;
      if(x.id===selected)card.classList.add('study-selected');
      card.append(element('span',x.category,'tag'),element('h2',x.question),element('p','Resposta: '+x.answer,'study-answer'),element('p',x.explanation),block('Exemplo',x.example,'study-example'),block('Dica de estudo',x.tip,'study-tip'));
      window.PNRelevance.appendForId(card,x.id,x.category);list.append(card);
    }
  }
  if(location.origin!=='https://ryuu2577.github.io'||!window.supabase?.createClient){message('A biblioteca só está disponível no site autorizado.');return;}
  const client=window.supabase.createClient(PROJECT,KEY,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true,flowType:'implicit'}});
  async function load(session){
    const stamp=++generation;clear();currentUser=session?.user?.id||null;
    if(!session){message('Inicia sessão para consultar a biblioteca Premium.','A minha conta','conta.html');return;}
    message('A verificar o acesso…');
    try{
      const {data,error}=await client.auth.getSession();
      if(error||!data.session?.access_token||data.session.user?.id!==currentUser)throw new Error('Sessão inválida');
      const response=await fetch(PROJECT+'/functions/v1/premium-explanations',{
        method:'POST',headers:{Authorization:'Bearer '+data.session.access_token,apikey:KEY,'Content-Type':'application/json'},
        body:'{}',cache:'no-store',signal:AbortSignal.timeout(20000)
      });
      if(stamp!==generation)return;
      if(response.status===403){message('A biblioteca está reservada a contas Premium autorizadas.','Ver Premium','premium.html');return;}
      if(response.status===401){message('Sessão inválida. Volta a iniciar sessão.','A minha conta','conta.html');return;}
      if(!response.ok)throw new Error('Erro do servidor');
      const result=await response.json();if(stamp!==generation)return;
      if(!['premium','sandbox'].includes(result.access)||!Array.isArray(result.items))throw new Error('Resposta inválida');
      items=result.items;
      for(const name of new Set(items.map(x=>x.category))){const option=element('option',name);option.value=name;category.append(option);}
      message(result.access==='sandbox'?'Acesso Premium de teste ativo. Nenhum dinheiro real foi cobrado.':'Acesso Premium ativo.');
      library.hidden=false;
      const selectedIndex=items.findIndex(x=>x.id===selected);
      if(selectedIndex>=0)page=Math.floor(selectedIndex/PAGE_SIZE)+1;
      render();
      if(selectedIndex>=0){
        const target=document.getElementById('exp-'+selected);target?.scrollIntoView({block:'start'});
      }
    }catch{if(stamp===generation){clear();message('Não foi possível carregar a biblioteca. Atualiza a página e tenta novamente.');}}
  }
  function applyFilters(){page=1;render();}
  search.addEventListener('input',applyFilters);category.addEventListener('change',applyFilters);
  prev.addEventListener('click',()=>{if(page>1){page--;render();count.scrollIntoView({block:'start'});}});
  next.addEventListener('click',()=>{if(page<totalPages){page++;render();count.scrollIntoView({block:'start'});}});
  client.auth.onAuthStateChange((event,session)=>{
    if(!['INITIAL_SESSION','SIGNED_IN','SIGNED_OUT'].includes(event))return;
    if(event==='SIGNED_IN'&&currentUser&&currentUser===session?.user?.id)return;
    if(event==='SIGNED_OUT'){++generation;currentUser=null;clear();}
    setTimeout(()=>load(session),0);
  });
})();
