/* Only public question IDs and links. Extended explanations stay in Supabase. */
(() => {
  const available=new Set([1,2,3,4,5,6,7,8,9,10,26,27,28,29,30,31,32,33,34,35,41,42,43,44,45,46,47,48,49,50,56,57,58,59,60,61,62,63,64,65,71,72,73,74,75,76,77,78,79,80,86,87,88,89,90,91,92,93,94,95]);
  const main=document.getElementById('main');
  if(!main||document.body.dataset.page!=='quiz')return;
  function refresh(){
    let s;try{s=JSON.parse(localStorage.getItem('pn-session'));}catch{return;}
    const id=s?.ids?.[s.index];
    if(!s||s.finished||!available.has(id)||s.answers?.[id]===undefined)return;
    const feedback=main.querySelector('p[role="status"]');
    if(!feedback||main.querySelector('.study-link'))return;
    const a=document.createElement('a');a.className='study-link';a.href='estudo-premium.html?q='+id;
    a.textContent='Ver explicação aprofundada · Premium';feedback.after(a);
  }
  refresh();new MutationObserver(refresh).observe(main,{childList:true,subtree:true});
})();
