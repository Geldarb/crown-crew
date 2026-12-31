import { chromium } from '/usr/local/lib/pnpm/5/.pnpm/playwright@1.63.0-alpha-2026-08-31/node_modules/playwright/index.mjs';
import { mkdirSync } from 'fs';
import assert from 'assert';

const URL = process.argv[2] || 'http://127.0.0.1:3089/?nosw=1&seed=42';
const SHOT = '/workspace/crown-crew/shots';
mkdirSync(SHOT, { recursive: true });
const browser = await chromium.launch({
 executablePath: '/usr/bin/google-chrome', headless: true,
 args: ['--use-gl=angle','--use-angle=swiftshader','--enable-webgl','--ignore-gpu-blocklist','--no-sandbox'],
});
const errors = [];
const allSizes = [[360,640],[390,844],[412,915]];
const sizes = process.env.CC_SIZE ? allSizes.filter(s => String(s[0]) === process.env.CC_SIZE) : allSizes;

try {
for (const [width,height] of sizes) {
 const ctx = await browser.newContext({viewport:{width,height},deviceScaleFactor:1,isMobile:true,hasTouch:true,serviceWorkers:'block'});
 const page = await ctx.newPage();
 page.setDefaultTimeout(15000);
 page.on('console',m=>{if(m.type()==='error') errors.push(width+': '+m.text());});
 page.on('pageerror',e=>errors.push(width+': '+e.message));
 await page.addInitScript(() => {
   if (!localStorage.getItem('crowncrew.save.v1')) {
     localStorage.setItem('crowncrew.save.v1',JSON.stringify({
       v:7,crowns:1234,tree:{root:1,str1:2},best:321,bestFight:8,runs:12,
       mastery:{axeman:{xp:120,rank:2}},bestiary:{goblin:{seen:true,kills:8}},
       travelSpeed:1,fightSpeed:1,muted:true
     }));
   }
 });
 await page.goto(URL);
 await page.waitForFunction(()=>window.__cc && window.__cc.mode==='menu');
 const ev = (fn,arg)=>page.evaluate(fn,arg);
 const mode = ()=>ev(()=>window.__cc.mode);
 const tick = ()=>ev(()=>new Promise(r=>setTimeout(r,0)));
 const tag = width+'x'+height;
 await ev(()=>window.__cc.setSimScale(0));

 const migration=await ev(()=>({save:__cc.save,version:__cc.version}));
 assert.equal(migration.version,'v0.9.1');
 assert.equal(migration.save.crowns,1234);
 assert.equal(migration.save.tree.str1,2);
 assert.equal(migration.save.mastery.axeman.rank,2);
 assert.equal(migration.save.bestiary.goblin.kills,8);

 await page.click('#btnPlay');
 await ev(()=>{
   const c=__cc,D=c.D,r=c.run;
   c.setSimScale(0);
   r.fightNo=26;
   r.team=[]; r.bench=[];
   r.bonus.bench=5;
   const classes=['marauder','juggernaut','standardbearer','minstrel','archmage','bard','knight','mage','mage','mage'];
   classes.forEach((cls,i)=>{
     if(!D.CLASSES[cls]) cls='knight';
     const m=D.makeMember(i<5?i:-1,13-Math.floor(i/3),r.bonus,[]);
     m.cls=cls; m.bonusHp=1200-i*90; m.bonusAtk=1000-i*100;
     m.skills=i===0?['tough']:[];
     const rar=['legendary','epic','rare','common'][i%4];
     m.gear={
       sword:{q:4,val:30,rarity:rar,affixes:[{id:'lifesteal',val:.08,text:'+8% Lifesteal'}]},
       shield:{q:4,val:.2,rarity:'epic',affixes:[{id:'crit',val:.16,text:'+16% Crit'}]},
       helmet:{q:3,val:120,rarity:'rare',affixes:[{id:'dodge',val:.1,text:'+10% Dodge'}]}
     };
     if(i===5) m.gear={sword:null,shield:null,helmet:null};
     D.recalc(m,r.bonus,[]); m.hp=m.maxHp;
     (i<5?r.team:r.bench).push(m);
   });
   r.team[4].alive=false;r.team[4].hp=0;
   r.relics.push({id:'leg_axeman',name:'Cleaver of Giants',ico:'🪓',cls:'axeman',rarity:'legendary',stat:'atk',val:.5,special:'axeCleave',desc:'Axemen +50% ATK. Axemen deal +25% cleave splash damage.'});
   D.recalcAll(r);
   r.fightsWon=25; r.bosses=2; r.kills=100;
   c.jumpToFight(26);
 });

 async function checkSpeed(id,label=id) {
   await page.locator('#'+id).waitFor({state:'visible'});
   const info=await ev(id=>{
     const s=document.getElementById(id), p=s.querySelector(':scope > .panel');
     const panel=p.getBoundingClientRect();
     return [...s.querySelectorAll('.overlay-speed')].map(b=>{
       const r=b.getBoundingClientRect();
       const hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
       return {text:b.textContent,w:r.width,h:r.height,left:r.left,right:r.right,top:r.top,bottom:r.bottom,panelTop:panel.top,panelBottom:panel.bottom,hit:hit===b||b.contains(hit)};
     });
   },id);
   assert.equal(info.length,2,label+' speed count');
   for(const b of info) {
     assert(b.w>=100 && b.h>=44, tag+' '+label+' small speed button '+JSON.stringify(b));
     assert(b.left>=0 && b.right<=width && b.top>=0 && b.bottom<=b.panelTop+0.5, tag+' '+label+' speed overlap '+JSON.stringify(b));
     assert(b.bottom<=height && b.panelBottom<=height+1,tag+' '+label+' panel overflow '+JSON.stringify(b));
     assert(b.hit,tag+' '+label+' speed not tappable '+JSON.stringify(b));
   }
   const before=await ev(()=>({t:__cc.run.travelSpeed,f:__cc.run.fightSpeed,m:__cc.mode}));
   await page.locator('#'+id+' [data-speed=travel]').click();
   await page.locator('#'+id+' [data-speed=fight]').click();
   const after=await ev(()=>({t:__cc.run.travelSpeed,f:__cc.run.fightSpeed,m:__cc.mode}));
   const next=n=>n===1?2:n===2?4:1;
   assert.equal(after.t,next(before.t)); assert.equal(after.f,next(before.f));
   assert.equal(after.m,before.m);
 }

 async function checkCards(selector) {
   const bad=await ev(selector=>{
     const out=[];
     for(const card of document.querySelectorAll(selector)) {
       const cr=card.getBoundingClientRect();
       const children=[...card.querySelectorAll('.pn,.pbar,.uc-combat,.uc-gear,.uc-skill,.uc-replace,.uc-hint')];
       let prev=null;
       for(const el of children) {
         const r=el.getBoundingClientRect();
         if(r.top<cr.top-1||r.bottom>cr.bottom+1||r.left<cr.left-1||r.right>cr.right+1) out.push('outside '+el.className+' '+el.textContent);
         if(prev && r.top<prev.bottom-1) out.push('overlap '+el.className+' '+el.textContent);
         prev=r;
       }
       for(const el of card.querySelectorAll('*')) {
         const st=getComputedStyle(el);
         if(st.whiteSpace==='nowrap'||st.textOverflow==='ellipsis') out.push('truncating style '+el.className);
         if(!el.matches('.pbar') && el.scrollWidth>el.clientWidth+2 && el.clientWidth>0) out.push('horizontal '+el.tagName+'.'+el.className+' '+el.textContent);
       }
       const txt=card.innerText;
       if(/\d{4,}|\d+\.\d+/.test(txt)) out.push('number '+txt);
     }
     return out;
   },selector);
   assert.deepEqual(bad,[],tag+' card issues '+selector);
 }

 async function openGearPick() {
   await ev(()=>{
     __cc.run.offers=[
       {kind:'gear',gear:'shield',q:4,rarity:'epic',val:.27,affixes:[{id:'crit',val:.16,text:'+16% Crit'}],ico:'🛡️',title:'Mythril Shield',sub:'Epic · +27% DEF, +16% Crit',cls:'gear rar-epic'},
       {kind:'atk',val:12,ico:'⚔️',title:'+12 Base ATK',sub:'Boosts one unit permanently',cls:'up'},
       {kind:'skill',skill:'tough',...__cc.D.SKILLS.tough,title:'Tough',sub:'Takes 15% less damage.',cls:'skill'},
       {kind:'recruit',ico:'🧑‍🌾',title:'New Peasant',sub:'Joins your team or bench!',cls:'recruit'}
     ];
     __cc.run.picksLeft=2;__cc.run.picksTotal=2;__cc.run.pickedOffers=[];
     __cc.pickOffer(0);
   });
 }

 await ev(()=>__cc.openMarketStall());
 await checkSpeed('screen-stall','market');
 if(width===390) await page.screenshot({path:SHOT+'/v091-menu-speed.png'});
 await openGearPick();
 assert.equal(await mode(),'pick');
 await checkSpeed('screen-pick','equip picker');
 assert.equal(await page.locator('#pickList .pick').count(),10);
 await checkCards('#pickList .pick');
 await page.screenshot({path:SHOT+'/v091-member-picker'+ (width===390?'':'-'+width) +'.png'});
 await page.locator('#pickList .pick .pn').first().click();
 await checkSpeed('screen-unit','unit detail');
 const detail=await page.locator('#unitBody').innerText();
 for(const t of ['Stats','Gear','Relics','Skill','Mastery','+16% Crit','Cleaver of Giants','Raider Swing']) assert(detail.includes(t),'detail missing '+t);
 await page.screenshot({path:SHOT+'/v091-unit-detail'+(width===390?'':'-'+width)+'.png'});
 await page.click('#btnUnitChoose');
 assert.equal(await mode(),'stall');
 assert.equal(await ev(()=>__cc.run.team[0].gear.shield.rarity),'epic');
 assert.equal(await ev(()=>__cc.run.team[0].gear.shield.affixes[0].id),'crit');

 // Other pickers: stat upgrade, passive, replacement.
 await ev(()=>__cc.pickOffer(2));
 await checkCards('#pickList .pick');
 assert(await page.locator('#pickList .pick').first().locator('.uc-choose').isDisabled());
 await page.click('#btnPickBack');
 await ev(()=>__cc.pickOffer(3));
 assert.equal(await mode(),'pick');
 await checkCards('#pickList .pick');
 await page.click('#btnPickBack');
 await ev(()=>__cc.pickOffer(1));
 // Long press opens details without selecting.
 const first=page.locator('#pickList .pick .pn').first();
 const box=await first.boundingBox();
 await page.mouse.move(box.x+20,box.y+8);
 await page.mouse.down(); await page.waitForTimeout(600); await page.mouse.up();
 assert(await page.locator('#screen-unit').isVisible(),'long press detail');
 await page.click('#btnUnitBack');
 assert.equal(await mode(),'pick');

 async function reloadAndCheck(expectedMode, label) {
   await tick();
   const snapshot=await ev(()=>{
     __cc.saveCurrentRun();
     const d=JSON.parse(localStorage.getItem('crowncrew.run.v1'));
     return d;
   });
   await page.reload();
   await page.waitForFunction(()=>window.__cc && window.__cc.mode==='menu');
   await ev(()=>__cc.setSimScale(0));
   assert(await page.locator('#btnContinue').isVisible(),label+' continue visible');
   if(label==='mid-fight' && width===390) await page.screenshot({path:SHOT+'/v091-continue-run.png'});
   else if(width!==390 && label==='mid-fight') await page.screenshot({path:SHOT+'/v091-continue-run-'+width+'.png'});
   await page.click('#btnContinue');
   const actual=await mode();
   assert.equal(actual,expectedMode,tag+' '+label+' restored mode');
   const now=await ev(()=>JSON.parse(JSON.stringify({
      team:__cc.run.team,bench:__cc.run.bench,relics:__cc.run.relics,
      offers:__cc.run.offers,picked:__cc.run.pickedOffers,left:__cc.run.picksLeft,
      event:__cc.run.activeEvent,fight:__cc.run.fightNo,dist:__cc.run.dist,
      relicChoices:__cc.run.relicChoices,rng:__cc.rngState,monsters:__cc.run.monsters,
      atkBuff:__cc.run.atkBuff,alias:__cc.run.crew===undefined?false:__cc.run.crew.length===__cc.run.team.length
   })));
   const sr=snapshot.run;
   if(expectedMode!=='fight') {
      assert.deepEqual(now.team.map(m=>[m.id,m.cls,m.level,m.hp,m.gear]),sr.team.map(m=>[m.id,m.cls,m.level,m.hp,m.gear]),label+' team');
      assert.deepEqual(now.bench,sr.bench,label+' bench');
      assert.deepEqual(now.relics,sr.relics,label+' relics');
      assert.deepEqual(now.offers,sr.offers,label+' offers');
      assert.deepEqual(now.picked,sr.pickedOffers,label+' picked');
      assert.equal(now.left,sr.picksLeft,label+' picks left');
      assert.deepEqual(now.event,sr.activeEvent,label+' event');
      assert.equal(now.fight,sr.fightNo,label+' fight');
      assert.equal(now.dist,sr.dist,label+' distance');
      assert.equal(now.rng,snapshot.rngState,label+' rng');
      assert.deepEqual(now.monsters,sr.monsters,label+' monsters');
   } else {
      const f=await ev(()=>({round:__cc.run.round,team:__cc.run.team.map(m=>m.hp),monsters:__cc.run.monsters.map(m=>[m.kind,m.hp])}));
      assert.equal(f.round,0);
      assert.deepEqual(f.monsters,sr.monsters.map(m=>[m.kind,m.hp]));
   }
   console.log(tag,'resume OK:',label);
 }

 await reloadAndCheck('pick','member picker');
 await page.click('#btnPickBack');
 await reloadAndCheck('stall','stall after one pick');
 await ev(()=>__cc.pickOffer(1));
 await page.locator('#pickList .pick .uc-choose').nth(1).click();
 assert.equal(await mode(),'run');
 await ev(()=>{__cc.setSimScale(1);});
 await page.waitForTimeout(150);
 await ev(()=>__cc.setSimScale(0));
 await reloadAndCheck('run','mid-travel');

 // Formation and preboss
 await ev(()=>{__cc.openFormation('run');__cc.tapSlot({kind:'active',slot:0});});
 await checkSpeed('screen-form','formation');
 await checkCards('#formTip');
 if(width===390) {
   await page.locator('#formTip').scrollIntoViewIfNeeded();
   await page.screenshot({path:SHOT+'/v091-formation.png'});
 }
 await page.locator('#formTip .pn').click();
 assert(await page.locator('#screen-unit').isVisible());
 await page.click('#btnUnitBack');
 await reloadAndCheck('form','formation');
 await page.click('#btnFormDone');

 await ev(()=>__cc.openRoadEvent());
 await checkSpeed('screen-event','road event');
 await reloadAndCheck('event','road event');
 await ev(()=>__cc.chooseEvent(2));
 for(let n=0; n<30 && await mode()==='class'; n++) await ev(()=>document.querySelector('#classList .class-opt:not(:disabled)').click());
 assert.equal(await mode(),'run');

 // Start actual fight and restore from its beginning.
 await ev(()=>{
   __cc.run.marketVisited=true;__cc.run.eventVisited=true;
   __cc.run.nextFightDist=__cc.run.dist+.1;
   __cc.run.encounterDist=__cc.run.nextFightDist;
   __cc.skipToNextStop();
 });
 assert.equal(await mode(),'fight');
 const initialFight=await ev(()=>JSON.parse(localStorage.getItem('crowncrew.run.v1')));
 await ev(()=>{__cc.setSimScale(4);});
 await ev(()=>{
   // Damage the current fight state to verify restoration restarts it.
   __cc.run.team[0].hp=1;
   __cc.run.round=3;
   window.dispatchEvent(new Event('pagehide'));
 });
 await ev(()=>__cc.setSimScale(0));
 const storedFight=await ev(()=>JSON.parse(localStorage.getItem('crowncrew.run.v1')));
 assert.equal(storedFight.rngState,initialFight.rngState);
 assert.deepEqual(storedFight.run.team.map(m=>m.hp),initialFight.run.team.map(m=>m.hp));
 await reloadAndCheck('fight','mid-fight');

 await page.click('#btnMenu');
 await checkSpeed('screen-pause','pause');
 await page.click('#btnHow2');
 await checkSpeed('screen-how','how to play');
 await page.click('#btnHowBack');
 await page.click('#btnResume');
 await page.click('#btnRelics');
 await checkSpeed('screen-relics','owned relics');
 await page.click('#btnRelicsBack');

 // Roster tap
 await ev(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
 await page.locator('#roster .rc').first().click();
 assert(await page.locator('#screen-unit').isVisible(),'roster detail');
 await page.click('#btnUnitBack');

 // Resolve a real fight using strong team.
 await ev(()=>{
   for(const m of __cc.run.team){m.alive=true;m.hp=m.maxHp;}
   __cc.setSimScale(20);
 });
 await page.waitForFunction(()=>__cc.mode!=='fight',null,{timeout:30000});
 await ev(()=>__cc.setSimScale(0));
 console.log(tag,'real fight resolved to',await mode());

 // Clear any class promotions from the won fight.
 async function drainClasses() {
   let n=0;
   while(await mode()==='class' && n++<30) {
     if(n===1 && width===390) await checkSpeed('screen-class','class picker');
     await ev(()=>document.querySelector('#classList .class-opt:not(:disabled)').click());
   }
 }
 if(await mode()==='relic') await ev(()=>__cc.pickRelic(0));
 await drainClasses();

 // Force class choice via victory to check saved continuation.
 await ev(()=>{
   __cc.run.team[0].cls='peasant'; __cc.run.team[0].level=4;
   __cc.jumpToFight(27); __cc.skipToNextStop();
   __cc.addXp(500);
   __cc.winFightNow();
 });
 assert.equal(await mode(),'class');
 await checkSpeed('screen-class','class picker');
 await page.locator('#classSub button').click();
 assert(await page.locator('#screen-unit').isVisible());
 await page.click('#btnUnitBack');
 const clsBefore=await ev(()=>__cc.run.fightNo);
 await reloadAndCheck('class','class choice');
 await drainClasses();
 assert.equal(await mode(),'run');
 assert.equal(await ev(()=>__cc.run.fightNo),clsBefore+1);

 await ev(()=>{__cc.jumpToFight(30);__cc.skipToNextStop();});
 assert.equal(await mode(),'form');
 await checkSpeed('screen-form','pre-boss');
 await reloadAndCheck('form','pre-boss');
 await page.click('#btnFormDone');
 assert.equal(await mode(),'fight');
 await ev(()=>__cc.winFightNow());
 assert.equal(await mode(),'relic');
 await checkSpeed('screen-relic-pick','relic pick');
 const relics=await ev(()=>JSON.stringify(__cc.run.relicChoices));
 await reloadAndCheck('relic','relic pick');
 assert.equal(await ev(()=>JSON.stringify(__cc.run.relicChoices)),relics);
 await ev(()=>__cc.pickRelic(0));
 await drainClasses();
 assert.equal(await mode(),'run');
 await ev(()=>{__cc.run.eliteStallBonus=true;__cc.openMarketStall();});
 await checkSpeed('screen-stall','elite loot');

 // Verify closing saves without manually calling the test hook.
 await ev(()=>{localStorage.removeItem('crowncrew.run.v1');});
 await page.reload();
 await page.waitForFunction(()=>window.__cc && window.__cc.mode==='menu');
 assert(await page.locator('#btnContinue').isVisible(),'automatic close save');

 // Abandon banks exactly once.
 const before=await ev(()=>{
   const d=JSON.parse(localStorage.getItem('crowncrew.run.v1'));
   return {crowns:__cc.save.crowns,earned:d.run.crownsSoFar,runs:__cc.save.runs};
 });
 await page.click('#btnAbandon');
 await page.click('#btnAbandonYes');
 assert.equal(await mode(),'end');
 await ev(()=>__cc.killCrew());
 const after=await ev(()=>({crowns:__cc.save.crowns,runs:__cc.save.runs,stored:localStorage.getItem('crowncrew.run.v1')}));
 assert(before.earned>0,'saved run should contain earned crowns');
 assert.equal(after.crowns,before.crowns+before.earned);
 assert.equal(after.runs,before.runs+1);
 assert.equal(after.stored,null);

 await page.click('#btnEndMenu');
 assert(!(await page.locator('#btnContinue').isVisible()));
 await page.click('#btnPlay');
 await ev(()=>__cc.killCrew());
 await page.reload();
 await page.waitForFunction(()=>window.__cc && window.__cc.mode==='menu');
 assert(!(await page.locator('#btnContinue').isVisible()),'dead run must not return');
 await page.click('#btnPlay');
 await ev(()=>__cc.setSimScale(0));
 assert.equal(await mode(),'run');
 await ev(()=>__cc.killCrew());
 await page.click('#btnAgain');
 assert.equal(await mode(),'run');
 console.log(tag,'ALL CHECKS PASSED');
 await ctx.close();
}
 assert.deepEqual(errors,[],'browser errors');
} finally {
 await browser.close();
}
