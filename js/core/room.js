/* =========================== POKÓJ: TELEFONY DRUŻYN (dodatek) ===========================
   Uczniowie dołączają kodem albo QR do drużyn z planszy i odpowiadają wszyscy naraz.
   Bez pokoju gra działa jak dotąd. Połączenie: js/kapi-room.js (kopia modułu CappyRoom, nie zmieniać tutaj).
   Poprawna odpowiedź trafia na telefony dopiero po zakończeniu odpowiadania. */
Object.assign(STR,{
 rTitle:{pl:'Telefony drużyn',en:'Team phones'},
 rLead:{pl:'Uczniowie dołączają kodem albo QR do drużyn z planszy. Na polu „?” i w mini-grze „Cała klasa” odpowiadają wszyscy naraz. Bez telefonów gra działa tak samo jak zawsze.',en:'Students join the teams on the board with a code or QR. On “?” tiles and in the “Whole Class” mini-game everyone answers at once. Without phones the game works as usual.'},
 rOpen:{pl:'Otwórz pokój',en:'Open a room'}, rHave:{pl:'Mam kod',en:'I have a code'}, rShow:{pl:'Pokaż kod',en:'Show the code'}, rShuffle:{pl:'Rozlosuj drużyny',en:'Shuffle teams'},
 rNote:{pl:'Telefony dostają losowe pseudonimy, bez imion i kont. Potrzebny jest internet.',en:'Phones get random nicknames, no names or accounts. Internet is needed.'},
 rChip:{pl:(c,n)=>`Kod pokoju ${c}, telefonów: ${n}`,en:(c,n)=>`Room code ${c}, phones: ${n}`},
 rPhones:{pl:n=>`${n} ${plural(n,'telefon','telefony','telefonów')}`,en:n=>`${n} phone${n===1?'':'s'}`},
 rRuleQ:{pl:'Drużyna ma dobrze, gdy co najmniej połowa jej odpowiedzi jest poprawna.',en:'A team gets it right when at least half of its answers are correct.'},
 rFor:{pl:'za 5 atomów · pozostali za 1',en:'for 5 atoms · others for 1'},
 rEnd:{pl:'Zakończ odpowiadanie',en:'Close answers'}, rMore:{pl:'+15 s',en:'+15 s'},
 rRight:{pl:(a,b)=>`${a} z ${b} dobrze`,en:(a,b)=>`${a} of ${b} correct`}, rNone:{pl:'bez odpowiedzi',en:'no answers'},
 rCorrect:{pl:'Poprawna odpowiedź',en:'Correct answer'},
 logRoom:{pl:n=>`${n} odpowiada z telefonów: +1 atom.`,en:n=>`${n} answers on phones: +1 atom.`},
 rPick:{pl:'Wybierz drużynę',en:'Pick a team'}, rYour:{pl:'Twoja drużyna',en:'Your team'}, rWait:{pl:'Czekaj na pytanie. Grę widać na wspólnym ekranie.',en:'Wait for a question. The game is on the shared screen.'},
 rSent:{pl:'Odpowiedź wysłana',en:'Answer sent'}, rSentD:{pl:'Czekamy na pozostałych.',en:'Waiting for the others.'}, rMissed:{pl:'Tym razem bez odpowiedzi',en:'No answer this time'},
 rGood:{pl:'Dobrze!',en:'Correct!'}, rLost:{pl:'Brak połączenia, łączę ponownie…',en:'Connection lost, reconnecting…'},
 rOver:{pl:'Pokój jest zamknięty',en:'The room is closed'}, rLeave:{pl:'Wyjdź z pokoju',en:'Leave the room'}, rBack:{pl:'Wróć do gry',en:'Back to the game'}, rClose:{pl:'Zamknij',en:'Close'}
});
const Room=(()=>{
  const KR=window.CappyRoom,SECS={sp:30,lo:35,tech:40},QN=5;
  const MG={n:{pl:'Cała klasa',en:'Whole Class'},sym:'Kl',d:{pl:'5 pytań na telefonach, odpowiadają wszyscy naraz. Liczy się średni procent dobrych odpowiedzi w drużynie, więc wielkość drużyny nie ma znaczenia.',en:'5 questions on the phones, everyone answers at once. The average share of correct answers counts, so team size doesn’t matter.'}};
  let host=null,guest=null,lastClass=false,stop=null;
  function opts(){
    const q=new URLSearchParams(location.search),o={app:'chemiczneparty',lang:L,nicks:'generated'};
    if(!/^https?:$/.test(location.protocol))o.joinUrl='https://app.cappysoft.pl/Chemiczne-Party/';
    if(/^\d+$/.test(q.get('broker')||'')){o.brokers=['ws://127.0.0.1:'+q.get('broker')];o.rtc=false} // testy: tools/room-test.js
    if(q.has('local'))o.local=true;                                                                  // karty tej samej przeglądarki, bez internetu
    return o}
  const online=()=>host?host.people.filter(p=>p.online&&!p.pilot):[];
  const ofTeam=i=>online().filter(p=>p.team==='t'+i);
  /** Tekst z sieci: najpierw zabezpieczenie, potem zapis wzorów. */
  const safe=x=>fmt(esc(x).replace(/&lt;=&gt;/g,'<=>').replace(/-&gt;/g,'->'));
  const problem=()=>KR?KR.support():'unsupported';
  const say=e=>toast(esc(KR.errorText(e,L)),4500);

  /* --- prowadzący --- */
  function useHost(r){host=r;r.on('people status',()=>{chip();counts()});r.on('end',()=>{host=null;chip();if(!S)renderSetup()});sync();chip()}
  function sync(){if(!host)return;const ps=S?S.players:cfg.players;
    host.setTeams(ps.map((p,i)=>({id:'t'+i,name:p.name,color:COLORS[i].c})),'choose');host.setState({lang:L,syms:ps.map(p=>p.sym)});counts()}
  /** Kto nie wybrał drużyny, trafia do najmniejszej. */
  function fill(){const n=S.players.length;for(const p of online())if(!p.team){let b=0;for(let i=1;i<n;i++)if(ofTeam(i).length<ofTeam(b).length)b=i;host.setTeam(p.id,'t'+b)}}
  function counts(){document.querySelectorAll('[data-phones]').forEach(e=>{e.textContent=host?t('rPhones',ofTeam(+e.dataset.phones).length):''})}
  function chip(){let c=$('#roomChip');if(!host){if(c)c.remove();return}
    if(!c){c=document.createElement('button');c.type='button';c.id='roomChip';c.className='btn room-chip';c.onclick=showCode;$('.tools').prepend(c)}
    c.innerHTML=`<b>${esc(host.displayCode)}</b><span>${t('rPhones',online().length)}</span>`;c.setAttribute('aria-label',t('rChip',host.displayCode,online().length));c.classList.toggle('off',host.status!=='connected')}
  function box(title,fill){if(!$('#overlay').hidden)return;openModal(`<h2>${title}</h2><div class="kr-box" id="krBox"></div><div class="actions"><button class="btn primary" id="krClose" type="button">${t('rClose')}</button></div>`,true);
    const ui=fill($('#krBox'));$('#krClose').onclick=()=>{if(ui&&ui.destroy)ui.destroy();closeModal()};return ui}
  function showCode(){if(host)box(t('rTitle'),el=>KR.ui.host(el,host,{lang:L}))}
  function showJoin(){box(t('rHave'),el=>KR.ui.join(el,opts(),{lang:L,onJoin:r=>{closeModal();useGuest(r)}}))}
  function card(){const w=problem();
    return `<div class="card room-card"><h3>${t('rTitle')}</h3><p style="margin-top:0">${t('rLead')}</p>${w?`<p class="note">${esc(KR?KR.errorText(w,L):w)}</p>`:''}<div class="room-row">${host?
      `<button class="btn primary" id="rShow" type="button">${t('rShow')}</button><button class="btn" id="rShuffle" type="button">${t('rShuffle')}</button>`:
      `<button class="btn primary" id="rOpen" type="button" ${w?'disabled':''}>${t('rOpen')}</button><button class="btn" id="rHave" type="button" ${w?'disabled':''}>${t('rHave')}</button>`}</div><p class="note">${t('rNote')}</p></div>`}
  function bind(){const on=(id,f)=>{const b=$(id);if(b)b.onclick=()=>f(b)};
    on('#rOpen',async b=>{b.disabled=true;readNames();try{useHost(await KR.create(opts()));if(S)return;renderSetup();showCode()}catch(e){b.disabled=false;say(e)}});
    on('#rHave',showJoin);on('#rShow',showCode);on('#rShuffle',()=>host.shuffleTeams());sync()}

  /* --- wspólne pytanie --- */
  const live=()=>!!host&&host.status==='connected'&&online().length>0;
  /** Czy na polu „?” odpowiada się z telefonów: aktywna drużyna musi mieć choć jeden. */
  function canAsk(p){if(!live()||!S)return false;fill();return ofTeam(p.i).length>0}
  function ask(q,{tf,head,next,tally}){return new Promise(resolve=>{
    const ans=tf?[{t:t('true'),ok:!!q[3]},{t:t('false'),ok:!q[3]}]:shuffle(qAns(q).map((x,i)=>({t:x,ok:i===0})));
    const secs=SECS[S.cfg.lvl],room=host,offs=[];let done=false,iv=0;
    fill();
    openModal(`${head}<p class="lead">${fmt(qText(q))}</p><div class="bar" id="qbar"><i></i></div>
      <div class="answers">${ans.map((a,k)=>`<div class="ans"><span class="kbd">${k+1}</span><span>${fmt(a.t)}</span></div>`).join('')}</div>
      <div class="room-teams" id="rteams"></div><div id="qres"><div class="actions"><button class="btn" id="rMore" type="button">${t('rMore')}</button><button class="btn primary" id="rEnd" type="button">${t('rEnd')}</button></div></div>`,true);
    const teams=f=>{$('#rteams').innerHTML=S.players.map(p=>`<span style="--pc:${p.color}"><span class="tok big" style="--pc:${p.color};--pk:${p.ink}">${p.sym}</span><span class="pn">${esc(p.name)}</span><b>${f(p)}</b></span>`).join('')};
    const votes=()=>(room.round&&room.round.votes)||{};
    const members=()=>{const m={};room.people.forEach(p=>{if(p.team)m[p.id]=+p.team.slice(1)});return m};
    const progress=()=>{if(done)return;const v=votes(),m=members();teams(p=>`${Object.keys(v).filter(id=>m[id]===p.i).length} / ${ofTeam(p.i).length}`)};
    const clean=()=>{clearInterval(iv);offs.forEach(f=>f());stop=null};
    function finish(){if(done)return;progress();done=true;clean();
      const v=votes(),m=members(),ok=ans.findIndex(a=>a.ok),res=S.players.map(()=>({n:0,right:0}));
      for(const id in v){const r=res[m[id]];if(r){r.n++;if(+v[id]===ok)r.right++}}
      res.forEach(r=>{r.good=r.n>0&&r.right*2>=r.n});
      const n=res.reduce((a,r)=>a+r.n,0),right=res.reduce((a,r)=>a+r.right,0);if(right*2<n||!n)recordWrong(q,tf?'tf':'quiz');
      S.players.forEach((p,i)=>{p.tot+=res[i].n;p.ok+=res[i].right});
      if(host&&room.round)room.showResults({correct:String(ok),note:qExpl(q),tally:false});
      $('#modal').querySelectorAll('.ans').forEach((b,i)=>b.classList.toggle('ok',i===ok));$('#qbar').hidden=true;
      teams(p=>res[p.i].n?t('rRight',res[p.i].right,res[p.i].n):t('rNone'));if(tally)tally(res);
      right*2>=n&&n?sfx.ok():sfx.bad();
      $('#qres').innerHTML=`<div class="expl"><b>${t('rCorrect')}: ${fmt(ans[ok].t)}</b>${fmt(qExpl(q))}</div><div class="actions" style="margin-top:12px"><button class="btn primary" id="next" type="button">${next}</button></div>`;
      const go=()=>{if(host)host.clearRound();closeModal();resolve(res)};
      $('#next').focus();$('#next').onclick=go;S.key=e=>{if(e.key==='Enter'){e.preventDefault();go()}}}
    room.openRound({question:qText(q),options:ans.map((a,k)=>({id:String(k),text:a.t})),seconds:secs,allowChange:false,autoClose:true,validate:p=>!!p.team||t('rPick')});
    offs.push(room.on('vote people',progress),room.on('closed end',()=>setTimeout(finish,0)));progress();
    let total=secs;iv=setInterval(()=>{const left=Math.max(0,room.timeLeft/1000);total=Math.max(total,left);$('#qbar i').style.width=left/total*100+'%';$('#qbar').classList.toggle('warn',left<6)},200);
    $('#rMore').onclick=()=>room.addTime(15);$('#rEnd').onclick=()=>{if(room.round&&room.round.open)room.closeRound();finish()};
    stop=()=>{done=true;clean();if(host)host.clearRound()};
  })}
  async function question(q,p){
    const head=`<div class="meta"><span class="tag who" style="--pc:${p.color};--pk:${p.ink}">${esc(p.name)}</span><span class="tag">${tr(CATS[q[1]])}</span><span class="tag">${t('rFor')}</span></div><p class="note" style="margin:0">${t('rRuleQ')}</p>`;
    const res=await ask(q,{head,next:t('next')});
    S.players.forEach((x,i)=>{if(x!==p&&res[i].good){giveAtoms(x,1);addLog(()=>t('logRoom',nm(x)))}});
    return res[p.i].good}
  async function minigame(){
    const sum=S.players.map(()=>0),tfs=shuffle(tfPool());let k=0;
    for(;k<QN;k++){const tf=k%2===1,q=tf?tfs[k]:takeQuestion();
      const head=`<div class="mg-title"><h2>${tr(MG.n)}</h2><span class="mg-num">${t('qOf',k+1,QN)}</span></div>${questionHead(q)}`;
      const res=await ask(q,{tf,head,next:k+1<QN?t('nextQ'):t('toResults')});
      res.forEach((r,i)=>{sum[i]+=r.n?r.right/r.n:0});if(!live()){k++;break}}
    const pc=sum.map(x=>Math.round(x/k*100));return {s:pc,label:i=>pc[i]+'%'}}
  /** Co druga mini-gra jest dla telefonów. */
  function wantsClass(){lastClass=live()&&!lastClass;return lastClass}

  /* --- telefon ucznia --- */
  function useGuest(room){
    guest=room;document.body.classList.add('is-guest');const el=document.createElement('div');el.id='guest';document.body.appendChild(el);let msg='',sig='';
    const draw=()=>{
      const s=room.state||{},r=room.round,me=room.me||{},T=room.teams||[],st=room.status,over=['ended','kicked','left','replaced'].includes(st);
      const now=JSON.stringify([s,r,me,T,st,msg]);if(now===sig)return;sig=now;
      if(s.lang&&s.lang!==L){L=s.lang;document.documentElement.lang=L}
      const ti=T.findIndex(x=>x.id===me.team),team=T[ti],pk=i=>(COLORS[i]||COLORS[0]).k;
      const pick=()=>`<h1>${t('rPick')}</h1><div class="g-list">${T.map((x,i)=>`<button type="button" class="g-team" data-team="${esc(x.id)}" style="--pc:${COLORS[i].c};--pk:${pk(i)}"><span class="g-sym">${esc((s.syms||[])[i]||'')}</span>${esc(x.name)}</button>`).join('')}</div>`;
      let b;
      if(over)b=`<h1>${st==='replaced'?esc(KR.errorText('replaced',L)):t('rOver')}</h1>`;
      else if(!team)b=pick();
      else if(r&&r.open&&!r.voted)b=`<h1>${safe((r.question))}</h1><div class="g-list">${r.options.map(o=>`<button type="button" class="g-ans" data-v="${esc(o.id)}">${safe((o.text))}</button>`).join('')}</div>`;
      else if(r&&r.open)b=`<h1>${t('rSent')}</h1><p>${t('rSentD')}</p>`;
      else if(r&&r.result){const c=r.options.find(o=>o.id===r.result.correct),ok=r.voted&&r.mine===r.result.correct;
        b=`<div class="expl ${r.voted?(ok?'ok':'bad'):''}"><h1>${r.voted?(ok?t('rGood'):t('wrong')):t('rMissed')}</h1><p><b>${t('rCorrect')}: ${c?safe((c.text)):''}</b></p><p>${safe((r.result.note||''))}</p></div>`}
      else b=`<h1>${t('rYour')}: ${esc(team.name)}</h1><p>${t('rWait')}</p>${S?'':`<details><summary>${t('rPick')}</summary>${pick()}</details>`}`;
      el.innerHTML=`<header class="g-top" style="--pc:${team?COLORS[ti].c:'var(--ink)'};--pk:${team?pk(ti):'var(--bg)'}"><b>${team?esc(team.name):t('docTitle')}</b><span>${esc(me.nick||'')}</span></header><main>${st==='reconnecting'?`<p class="note" role="status">${t('rLost')}</p>`:''}${msg?`<p class="g-msg" role="alert">${esc(msg)}</p>`:''}${b}</main>
        <footer><button type="button" class="btn ghost" data-leave>${over?t('rBack'):t('rLeave')}</button><a href="https://cappysoft.pl" target="_blank" rel="noopener">© 2026 CappySoft.pl</a></footer>`};
    el.onclick=async e=>{const v=e.target.closest('[data-v]'),tm=e.target.closest('[data-team]');
      if(v||tm){el.querySelectorAll('[data-v],[data-team]').forEach(x=>x.disabled=true);msg='';try{if(v)await room.vote(v.dataset.v);else await room.chooseTeam(tm.dataset.team)}catch(err){msg=KR.errorText(err,L)}sig='';draw()}
      else if(e.target.closest('[data-leave]')){try{room.leave()}catch(err){}guest=null;el.remove();document.body.classList.remove('is-guest');history.replaceState(null,'',location.pathname+location.search);applyStatic();renderSetup()}};
    room.on('state me people round status end',draw);draw()}

  async function boot(){
    if(problem())return;
    try{const h=await KR.resumeHost(opts());if(h){useHost(h);h.clearRound();renderSetup();return}
      const g=await KR.resumeJoin(opts());if(g)return useGuest(g)}catch(e){say(e)}
    if(KR.parseJoin(location.hash))showJoin()}
  return {MG,card,bind,sync,chip,canAsk,question,minigame,wantsClass,boot,stop:()=>{if(stop)stop()},get host(){return host},get guest(){return guest}}
})();
