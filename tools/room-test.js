#!/usr/bin/env node
/* node tools/room-test.js [gra|pokoj|partia|wejscie]   Pełna gra bez pokoju, gra z telefonami drużyn. Chrome lub Edge, bez internetu. */
'use strict';
const path = require('path'), { run, wait } = require('./browser.js'), ROOT = path.resolve(process.env.APP || path.join(__dirname, '..'));
const txt = 'document.body.innerText', fast = k => `(()=>{const a=setTimeout,b=setInterval;window.setTimeout=(f,m,...x)=>a(f,m/${k},...x);window.setInterval=(f,m,...x)=>b(f,m/${k},...x)})()`;
const boot = async (b, x = '') => { const t = await b.tab(b.page('index.html', x)); await t.until('document.querySelector("#startBtn")'); return t; };
/** gra sama: klika to, co widać */
const auto = `window.__a=setInterval(()=>{const q=s=>document.querySelector(s),c=s=>{const x=[...document.querySelectorAll('#modal '+s)].filter(e=>!e.disabled&&e.getClientRects().length);if(x.length){x[Math.random()*x.length|0].click();return true}};if(!S||S.final)return;if(q('#overlay').hidden){const r=q('#rollBtn');if(r&&!r.disabled)r.click();return}['#next','#go','#ok','#yes','button.ans','[data-b]','.mcard:not(.up)','.pad:not(.locked)','#bT','#skip'].some(c)},15)`;
const finish = T => T.until('S&&S.final', 45000);
run(ROOT, {
  async gra(b, ok) {
    const T = await boot(b); await T.ev(fast(12) + ';cfg.rounds=5;soundOn=false;0'); await T.click('Zaczyn').catch(() => T.ev('document.querySelector("#startBtn").click()')); await T.ev(auto + ';0'); await finish(T);
    ok(await T.ev('S.round===6&&!!document.querySelector(".podium")'), 'cała gra bez pokoju, 5 rund i 5 mini-gier'); if (process.env.APP) return; ok(!(await T.ev('document.querySelector("#roomChip")||document.querySelector(".room-teams")')), 'bez pokoju nie ma nic z telefonów');
    await T.ev('clearInterval(__a);closeModal();renderSetup()'); ok(!(await T.wide()), 'ustawienia: 320, 375, 768 px'); await T.shot('chem-start', 1280, 1000);
    const F = await b.tab(b.file('index.html')); await F.until('document.querySelector("#rOpen")'); await F.click('EN'); ok(await F.ev('/team phones/i.test(' + txt + ')'), 'z dysku i po angielsku');
  },
  async pokoj(b, ok) {
    const T = await boot(b); await T.ev('soundOn=false;0'); await T.click('Otwórz pokój'); await T.until('Room.host&&document.querySelector("#krBox")'); await wait(300); await T.shot('chem-kod', 1280, 800); ok(!(await T.wide()), 'okno z kodem: 320, 375, 768 px'); const link = await T.ev('Room.host.joinUrl'); await T.click('Zamknij');
    const P = await Promise.all([0, 1, 2, 3, 4, 5].map(() => b.pupil(link))); await Promise.all(P.map(p => p.until('document.querySelector("[data-team]")'))); await P[0].shot('chem-tel-druzyna', 375, 700, true);
    for (const [i, t] of [[0, 0], [1, 0], [2, 1], [3, 1], [4, 2]]) await P[i].ev(`document.querySelector('[data-team=t${t}]').click()`); await P[4].until(txt + '.includes("Twoja drużyna")'); await T.until('Room.host.people.filter(p=>p.team).length===5'); await T.shot('chem-ustawienia', 1280, 1100);
    ok(await T.ev(`[...document.querySelectorAll('[data-phones]')].map(e=>e.textContent).join()`) === '2 telefony,2 telefony,1 telefon', 'liczba telefonów przy drużynach');
    await T.ev(`document.querySelector('#pname0').value='Sodowi';document.querySelector('#pname0').dispatchEvent(new Event('change',{bubbles:true}))`); await P[0].until(txt + '.includes("Sodowi")'); ok(true, 'nazwa drużyny od razu na telefonach');
    await T.ev('cfg.rounds=5;0'); await T.ev('document.querySelector("#startBtn").click()');
    await T.ev(`(()=>{const q=QUIZ.find(q=>q[0]==='sp'&&/->/.test(q[3].join())||q[0]==='sp'&&/\\{/.test(q[3].join()));window.__q=q;window.__r=null;Room.canAsk(S.players[0]);Room.question(q,S.players[0]).then(r=>{__r={r}})})()`);
    await Promise.all(P.map(p => p.until('document.querySelector("[data-v]")'))); ok(await T.ev('Room.host.people.every(p=>p.team)'), 'bez wybranej drużyny: trafia do najmniejszej'); ok(!(await P[0].ev('JSON.stringify([Room.guest.round,Room.guest.state])')).includes('correct'), 'telefon nie dostaje poprawnej odpowiedzi'); await P[0].shot('chem-tel-pytanie', 375, 700, true); ok(!(await P[1].wide()), 'telefon: 320, 375, 768 px'); await P[1].size(375, 700, true);
    const good = await T.ev(`Room.host.round.options.findIndex(o=>o.text===__q[3][0])`), bad = good ? 0 : 1, v = (p, k) => p.ev(`document.querySelector('[data-v="${k}"]').click()`);
    for (const [i, k] of [[0, good], [1, bad], [2, bad], [3, bad]]) await v(P[i], k); await T.until('Room.host.round.count===4'); await T.shot('chem-pytanie', 1280, 800); ok(!(await T.ev('document.querySelector("#modal").innerText')).includes('dobrze ') && !(await T.ev('document.querySelector(".ans.ok")')), 'przed końcem widać tylko liczbę odpowiedzi');
    await v(P[4], good); await v(P[5], good); await T.until('document.querySelector(".ans.ok")'); ok(true, 'po ostatniej odpowiedzi koniec bez czekania na zegar'); ok(/1 z 2 dobrze[\s\S]*0 z 2 dobrze[\s\S]*2 z 2 dobrze/.test(await T.ev(txt)), 'wynik drużyn'); await T.shot('chem-wynik', 1280, 800); await P[0].until(txt + '.includes("Dobrze!")'); await P[1].until(txt + '.includes("Niestety nie")'); await P[0].shot('chem-tel-wynik', 375, 700, true);
    const at = await T.ev('S.players.map(p=>p.atoms)'); await T.ev('document.querySelector("#next").click()'); await T.until('__r'); ok(await T.ev('__r.r===true') && String(await T.ev('S.players.map(p=>p.atoms)')) === [at[0], at[1], at[2] + 1].join(), 'połowa dobrych odpowiedzi wystarcza, inna drużyna z dobrą odpowiedzią +1'); await P[0].until(txt + '.includes("Czekaj na pytanie")');
  },
  async partia(b, ok) {
    const T = await boot(b); await T.ev('soundOn=false;cfg.rounds=5;0'); await T.click('Otwórz pokój'); await T.until('Room.host&&document.querySelector("#krBox")'); const link = await T.ev('Room.host.joinUrl'); await T.click('Zamknij'); const P = await Promise.all([0, 1, 2, 3].map(() => b.pupil(link))); await T.until('Room.host.people.length===4'); await T.ev('document.querySelector("#startBtn").click()');
    await T.ev(fast(8) + ';0'); await Promise.all(P.map(p => p.ev(`setInterval(()=>{const x=document.querySelectorAll('[data-v]:not(:disabled)');if(x.length)x[Math.random()*x.length|0].click()},60);0`))); await T.ev(`window.__cls=0;const mg0=mgResults;mgResults=function(n,...a){if(n===Room.MG.n){__cls++;window.__lab=S.players.map((_,i)=>a[1](i)).join()}return mg0(n,...a)};` + auto + ';0'); await finish(T);
    ok(await T.ev('S.round===6&&__cls===3'), 'cała gra: co druga mini-gra dla całej klasy'); ok(/^\d+%,\d+%,\d+%$/.test(await T.ev('__lab')), 'wynik mini-gry w procentach'); await T.ev('clearInterval(__a)');
  },
  async wejscie(b, ok) {
    const T = await boot(b); await T.click('Otwórz pokój'); await T.until('Room.host'); const code = await T.ev('Room.host.displayCode'), link = await T.ev('Room.host.joinUrl'), P = await b.pupil(link); await P.until('document.querySelector("[data-team]")'); await P.ev('document.querySelector("[data-team=t1]").click()'); await P.until(txt + '.includes("Twoja drużyna")');
    await P.reload(); await P.until(txt + '.includes("Twoja drużyna")'); ok(true, 'telefon wraca do drużyny po odświeżeniu'); await T.reload(); await T.until('typeof Room!=="undefined"&&Room.host', 15000); ok(await T.ev('Room.host.displayCode') === code, 'prowadzący wraca do pokoju po odświeżeniu'); await T.until('Room.host.people.some(p=>p.online&&p.team==="t1")', 20000); ok(true, 'drużyna zachowana');
    await T.ev('document.querySelector("#startBtn").click()'); await T.ev(`soundOn=false;window.__r=null;Room.question(takeQuestion(),S.players[1]).then(r=>{__r={r}});0`); await P.until('document.querySelector("[data-v]")'); await T.ev('document.querySelector("#rEnd").click()'); await T.until('document.querySelector("#next")'); ok(await T.ev(txt + '.includes("bez odpowiedzi")'), 'zakończenie przed czasem, brak odpowiedzi'); await P.until(txt + '.includes("bez odpowiedzi")'); await T.ev('document.querySelector("#next").click()'); await T.until('__r'); ok(await T.ev('__r.r===false&&S.players[0].tot===0'), 'brak odpowiedzi nie daje punktów');
    await P.click('Wyjdź'); await P.until('document.querySelector("#startBtn")'); ok(true, 'wyjście z pokoju wraca do gry'); await T.until('!Room.canAsk(S.players[0])'); ok(true, 'bez telefonów pytania wracają na ekran');
    await T.ev('Room.host.end()'); await T.until('!Room.host&&!document.querySelector("#roomChip")'); ok(true, 'zamknięcie pokoju w trakcie gry');
  }
});
