// AL • turn-based encounters. Actors and their announced moves persist for the
// entire round. A player can change the order of the party before each action.
const Combat = (() => {
  const HEROES = {
    kevin: { name:['Kevin','凱文'], hp:120, power:36, skill:['Grit','毅力'], boost:2.7 },
    otto:  { name:['Otto','奧托'], hp:210, power:42, skill:['Solar','日光充能'], boost:2.3 },
    patch: { name:['Patch','補丁'], hp:95, power:30, skill:['Stealth','潛行'], boost:3.3 },
    venn:  { name:['Venn','溫恩'], hp:140, power:32, skill:['Analyze','解析'], boost:1 }
  };
  // Feet in percent of the stage. Width and height reserve space for the art.
  const HOME = {
    kevin: [59.2,62.5,9.9,20.8], otto:[68.9,53.7,11,21.5],
    patch: [73.4,72.1,14.3,16.6], venn:[81.3,60.4,9.4,21.5]
  };
  const FOES = {
    drone:  { name:['Spider','蜘蛛機兵'], hp:154, size:[18.2,22.7] },
    scarab: { name:['Scarab','沙甲蟲'], hp:180, size:[16,18.5] },
    wolf:   { name:['Wolf','山狼'], hp:195, size:[18,20] },
    sentry: { name:['Sentry','警衛機'], hp:230, size:[16.7,25] }
  };
  const SOLO = {
    kevin:{ hp:96, hits:[100,32,44] },
    patch:{ hp:93, hits:[82,28,45] },
    otto: { hp:96, hits:[62,80,90] },
    venn: { hp:72, hits:[90,64,96] }
  };
  const FORMATIONS = [
    [], [[28,65]], [[23.3,71],[36.1,55.8]], [[16,54],[27.3,71.2],[38.4,54]]
  ];
  const ARC = '<svg viewBox="0 0 24 16" class="cb-arrow" aria-hidden="true"><path d="M1 1h22L12 14Z" fill="#ffdc81" stroke="#432a10" stroke-width="1.6"/><path d="M5 3h14l-7 3Z" fill="#fff8d1"/></svg>';
  const SHIELD = '<svg viewBox="0 0 16 18" aria-hidden="true"><path d="M8 1l7 2v6q-1 4-7 8-6-4-7-8V3z" fill="#557581" stroke="#d6f7ff" stroke-width="1.4"/><path d="M8 3l5 1.5V9q0 2-5 5Z" fill="#b5dee4"/></svg>';
  const clamp = (n,min,max) => Math.min(max, Math.max(n,min));
  const alive = a => a.hp > 0;
  const free = a => alive(a) && !a.spent;
  const move = (x,y) => 'translate('+x+'cqw,'+(y*.5625)+'cqw)';
  const meter = (n,max) => (100*n/max).toFixed(2)+'%';
  let current;

  class Encounter {
    constructor(opts) {
      this.opt = opts;
      this.lang = opts.lang === 1 ? 1 : 0;
      this.solo = opts.party.length === 1 && opts.enemies.length === 1;
      this.root = document.getElementById('combat');
      this.quiet = opts.reducedMotion || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      this.input = new AbortController();
      const listen = (type, cb) => this.root.addEventListener(type, cb, { signal:this.input.signal });
      listen('click', e => this.click(e));
      // Replacing a menu can fire pointerover under a stationary mouse.
      // Only actual pointer movement should take focus away from a keyboard.
      listen('pointermove', e => this.hover(e));
      this.reset(false);
    }
    tr(en,zh) { return this.lang ? zh : en; }
    sound(id) { this.opt.sfx?.(id); }
    reset(retry) {
      const opt = this.opt;
      this.kits = opt.kits ?? 0;
      this.round = 0;
      this.heroes = opt.party.map((id,i) => {
        const type = HEROES[id], pose = [...HOME[id]];
        if (this.solo) {
          pose[0]=69; pose[1]=65; pose[2]*=1.16; pose[3]*=1.16;
        }
        return {
          id, i, pose, name:type.name[this.lang], max:type.hp,
          hp: retry ? type.hp : clamp(opt.hp?.[id] ?? type.hp,1,type.hp),
          power:type.power, skill:type.skill[this.lang], boost:type.boost
        };
      });
      this.enemies = opt.enemies.map((id,i,ids) => {
        const type=FOES[id], first=ids.indexOf(id);
        const max=this.solo ? SOLO[this.heroes[0].id].hp : type.hp;
        const name=type.name[this.lang]+(first!==ids.lastIndexOf(id) ? ' '+String.fromCharCode(65+ids.slice(0,i).filter(f=>f===id).length) : '');
        const pose=[...FORMATIONS[ids.length][i], ...type.size];
        if(this.solo) { pose[2]*=1.1; pose[3]*=1.1; }
        return {id, i, pose, name, foe:true, max, hp:max, shield:id==='sentry'};
      });
      this.root.hidden=false;
      this.root.innerHTML='<div class="cb-field'+(this.quiet?' cb-quiet':'')+'"><div class="cb-actors"></div><div class="cb-fx"></div><div class="cb-head" aria-live="polite"></div><div class="cb-info" aria-live="polite"></div><div class="cb-box cb-list"></div><div class="cb-box cb-party"></div><div class="cb-layer"></div></div>';
      this.field=this.root.firstElementChild;
      for (const k of ['actors','fx','head','info','list','party','layer']) this[k]=this.field.querySelector('.cb-'+k);
      for(const p of [...this.heroes,...this.enemies]) this.addActor(p);
      this.newRound();
    }
    addActor(p) {
      const [x,y,w,h]=p.pose, node=document.createElement('button');
      node.type='button';
      node.className='cb-actor';
      node.dataset[p.foe?'foe':'hero']=p.i;
      node.setAttribute('aria-label', p.name);
      node.style.cssText='left:'+x+'%;top:'+y+'%;width:'+w+'%;height:'+h+'%;z-index:'+Math.round(y)+';--beat:-'+x*.34+'s';
      node.innerHTML='<span class="cb-travel"><img class="cb-cast" draggable="false" alt=""><span class="cb-shadow"></span><span class="cb-body"><img draggable="false" alt=""></span><span class="cb-aura"></span></span><span class="cb-tags"></span>';
      const texture=this.opt.sprite(p.id);
      node.querySelector('.cb-cast').src=texture;
      node.querySelector('.cb-body img').src=texture;
      p.node=node;
      p.travel=node.querySelector('.cb-travel');
      p.body=node.querySelector('.cb-body');
      p.tags=node.querySelector('.cb-tags');
      this.actors.append(node);
    }
    // Intents never silently change target. Removing a foe, intercepting it,
    // disrupting it or hiding from it updates the forecast and the actual hit.
    intent(e) {
      const roster=this.heroes.filter(alive);
      const r=this.round-1;
      const target=roster[(r+2*e.i+Math.floor(e.i/2)+2)%roster.length];
      if (this.solo) return {target, dmg:SOLO[target.id].hits[r%3]};
      const i=(e.i+r)%3;
      switch(e.id) {
        case 'sentry': return {target:i===1 ? null:target, dmg:[87,36,95][i]};
        case 'scarab': return {target:i===2 ? null:target, dmg:[72,58,28][i]};
        case 'wolf': return {target, dmg:[86,62,76][i]};
        default: return {target:i===1 ? null:target, dmg:[77,24,61][i]};
      }
    }
    forecast(e) {
      const {target,dmg}=e.intent;
      const guard=this.heroes.find(a => alive(a)&&a.grit);
      const hits=target ? [target.hidden ? target : guard||target] : this.heroes.filter(alive);
      return hits.filter(alive).map(a=>({
        unit:a, loss:a.hidden ? 0 : Math.max(1, Math.round(dmg*(e.jammed ? .5 : 1)*(a.grit ? .16 : a.defend ? .26 : 1)))
      }));
    }
    newRound() {
      this.round++;
      for(const a of this.heroes) {
        a.defend=a.grit=a.hidden=a.spent=false;
      }
      for(const e of this.enemies.filter(alive)) {
        e.intent=this.intent(e);
        e.jammed=e.spent=false;
      }
      this.turn(this.heroes.find(free));
    }
    turn(a) {
      this.actor=a;
      this.mode='actions';
      this.cursor=(this.solo&&this.round===1)?1:0;
      this.hint='';
      this.render();
    }
    damage(a,e) {
      return Math.round(a.power*(a.charged ? a.boost : 1)*(e.weak ? 1.65 : e.shield ? .22 : 1));
    }
    labels() { return [this.tr('Attack','攻擊'),this.actor.skill,this.tr('Item','道具'),this.tr('Defend','防禦')]; }
    description(i) {
      const a=this.actor, amount=this.damage(a,{});
      if(i===0) {
        if (a.charged && a.id==='otto') return this.tr('Discharge for '+amount+' damage to every foe.','釋放電力，對全體敵人造成 '+amount+' 點傷害。');
        return this.tr('Strike one foe for '+amount+' base damage.','攻擊一名敵人，基礎傷害 '+amount+' 點。');
      }
      if(i===1) {
        if(a.charged) return this.tr('Ready. Use Attack to release the charge.','蓄力完畢。選「攻擊」使出強力一擊。');
        switch(a.id) {
          case 'kevin': return this.solo
            ? this.tr('Brace for the charge. Take 84% less damage. Next attack ×2.7.','站穩腳步，抵擋衝撞。本回合減傷 84%。下次攻擊 ×2.7。')
            : this.tr('Intercept single hits. Resist 84% this round. Next attack ×2.7.','替隊友擋下單體攻擊，本回合減傷 84%。下次攻擊 ×2.7。');
          case 'otto': return this.tr('Repair 70 HP. Next attack hits all foes at ×2.3 power.','修復 70 點 HP。下次攻擊以 2.3 倍威力打擊全體敵人。');
          case 'patch': return this.tr('Dodge this round. Scout enemy HP. Next attack ×3.3.','本回合閃避攻擊並探查敵方 HP。下次攻擊 ×3.3。');
          case 'venn': return this.tr('Break armor, halve the next hit and expose a weakness (+65% damage).','解除裝甲，使敵人下次攻擊減半。找出弱點後，傷害增加 65%。');
        }
      }
      if(i===2) return this.tr('Field kit ×'+this.kits+'   ·   Restore 90 HP or revive an ally.','隨身修護包 ×'+this.kits+'　恢復 90 點 HP，或救起一名隊友。');
      return this.tr('Recover '+Math.round(a.max*.12)+' HP and take 74% less damage this round.','恢復 '+Math.round(a.max*.12)+' 點 HP，本回合減傷 74%。');
    }
    targetLabel(t) {
      if(this.mode==='items') return this.tr('Field kit ×'+this.kits,'隨身修護包 ×'+this.kits)+'  ·  '+t.name+'  +'+Math.min(90,t.max-t.hp)+' HP';
      const n=this.action===1?21:this.damage(this.actor,t);
      return t.name+'   '+t.hp+' / '+t.max+' HP  ·  '+this.tr('Hit ','傷害 ')+n;
    }
    render() {
      const {mode,actor:a}=this;
      const actions=mode==='actions', selecting=mode==='foes'||mode==='items', interactive=actions||selecting;
      const chosen=selecting ? this.choices[this.cursor] : null;
      const incoming=this.enemies.filter(e=>alive(e)&&!e.spent);
      const banner=incoming.map(e=>{
        const hits=this.forecast(e);
        const tag=e.intent.target ? hits[0]?.unit.name||'—' : this.tr('All','全體');
        const n=e.intent.target ? hits[0]?.loss||0 : Math.max(0,...hits.map(h=>h.loss));
        return '<span>'+ (e.shield?SHIELD:'')+e.name+' <i>→</i> '+tag+' <b>'+n+'</b></span>';
      }).join('<i class="cb-dot">·</i>');
      this.head.innerHTML='<div><strong>'+this.tr('Round '+this.round,'第 '+this.round+' 回合')+'</strong>'+banner+'</div>';
      const danger=this.heroes.map(()=>0);
      for(const e of incoming) for(const h of this.forecast(e)) danger[h.unit.i]+=h.loss;
      const last=this.heroes.filter(free).length<2;
      this.party.innerHTML=this.heroes.map((p,i)=>{
        const on=interactive&&(chosen===p||mode!=='items'&&a===p);
        const focus=actions&&free(p)&&!last || mode==='items'&&this.choices.includes(p);
        const loss=Math.min(p.hp,danger[i]);
        return '<button type="button" data-hero="'+i+'" '+(focus?'':'disabled')+' class="cb-row'+(on?' cb-on':'')+(!alive(p)?' cb-down':p.spent?' cb-spent':'')+'">'+
          '<span>'+p.name+(p.charged?' <em>✦</em>':'')+'</span><span class="cb-hp'+(p.hp<=p.max*.25?' cb-low':'')+'">'+p.hp+' / '+p.max+'</span>'+
          '<span class="cb-bar"><i style="width:'+meter(p.hp,p.max)+'"></i><b style="width:'+meter(p.hp-loss,p.max)+'"></b></span></button>';
      }).join('');
      for(const p of [...this.heroes,...this.enemies]) {
        const active=interactive&&(chosen===p||!chosen&&a===p);
        const canTap=actions&&(p.foe&&alive(p)||free(p)&&!last)||selecting&&this.choices.includes(p);
        p.node.disabled=!canTap;
        p.node.classList.toggle('cb-faint',!alive(p));
        p.node.classList.toggle('cb-active',active);
        p.node.classList.toggle('cb-obscured',!!p.hidden);
        p.node.classList.toggle('cb-charged',!!p.charged);
        p.node.classList.toggle('cb-cover',!!(p.grit||p.defend));
        const scope=p.foe&&alive(p)&&(mode==='foes'||p.scouted||p.weak);
        let marks=active ? ARC:'';
        if(scope) marks+='<span class="cb-scan">'+(p.shield?SHIELD:p.weak?'<em>◇</em>':'')+p.hp+'<i><b style="width:'+meter(p.hp,p.max)+'"></b></i></span>';
        if(!p.foe&&alive(p)&&(p.grit||p.defend)) marks+=SHIELD;
        p.tags.innerHTML=marks;
      }
      this.list.classList.toggle('cb-busy',!interactive);
      if(actions) {
        this.list.innerHTML=this.labels().map((name,i)=>'<button type="button" data-command="'+i+'" class="'+(i===this.cursor?'cb-on ':'')+(i===1&&a.charged||i===2&&!this.kits?'cb-empty':'')+'">'+name+(i===2?'<small>×'+this.kits+'</small>':'')+'</button>').join('');
      } else if(selecting) {
        this.list.innerHTML=this.choices.map((p,i)=>'<button type="button" data-pick="'+i+'" class="'+(i===this.cursor?'cb-on':'')+'">'+p.name+'</button>').join('')+'<button type="button" data-back class="cb-return">'+this.tr('Back','返回')+'</button>';
      } else {
        this.list.innerHTML=this.labels().map((s,i)=>'<button type="button" disabled class="'+(this.action===i?'cb-on':'')+'">'+s+'</button>').join('');
      }
      const msg=actions?this.description(this.cursor):selecting?this.targetLabel(chosen):this.message||'';
      const title=interactive?a.name+'  ·  '+this.labels()[actions?this.cursor:this.action]:this.title||'';
      this.info.innerHTML='<div><strong>'+title+'</strong><span>'+(this.hint||msg)+'</span></div>';
      if(interactive) {
        const hint=selecting?this.tr('Choose a target  ·  X  Back','選擇目標　·　X 返回'):
          last?this.tr('↑ ↓  Choose    Z  Confirm','↑ ↓ 選擇　 Z 確認'):this.tr('← →  Switch    Z  Confirm','← → 切換隊員　 Z 確認');
        this.info.innerHTML+='<button type="button" data-help>'+hint+' <b>?</b></button>';
      }
    }
    click(ev) {
      const el=ev.target.closest('button');
      if(!el||el.disabled||this.mode==='busy') return;
      const d=el.dataset;
      if('resume' in d) return this.dismiss();
      if(this.layer.hasChildNodes()) return;
      if('help' in d) return this.help();
      if('back' in d) return this.back();
      if('command' in d&&this.mode==='actions') return this.pick(+d.command);
      if('pick' in d&&this.mode!=='actions') return this.choose(this.choices[+d.pick]);
      const p='hero' in d ? this.heroes[+d.hero] : this.enemies[+d.foe];
      if(!p) return;
      if(this.mode==='actions') {
        if(p.foe) {
          // A direct tap attacks the indicated enemy. Venn can alternatively
          // select Analyze and then tap the desired enemy or its menu entry.
          if(alive(p)) this.pick(0,p);
        } else if(free(p)) {this.sound('move'); this.turn(p);}
      } else if(this.choices.includes(p)) this.choose(p);
    }
    hover(ev) {
      if(ev.pointerType!=='mouse'||(!ev.movementX&&!ev.movementY)||this.layer.hasChildNodes()||this.mode==='busy') return;
      const el=ev.target.closest('button');
      if(!el||el.disabled) return;
      const d=el.dataset;
      let n=this.mode==='actions'?+d.command:+d.pick;
      if(this.mode==='foes'&&'foe' in d) n=this.choices.indexOf(this.enemies[+d.foe]);
      if(this.mode==='items'&&'hero' in d) n=this.choices.indexOf(this.heroes[+d.hero]);
      if(n>=0&&n!==this.cursor) this.focus(n);
    }
    key(key) {
      const k=key.toLowerCase();
      const ok=['z','f','e',' ','enter'].includes(k), cancel=['backspace','escape','x'].includes(k);
      if(this.mode==='busy') return;
      if(this.layer.hasChildNodes()) {
        if(ok||this.mode==='help'&&(cancel||k==='h'||k==='?')) this.dismiss();
        return;
      }
      if(cancel) return this.mode==='actions'?this.help():this.back();
      if(k==='h'||k==='?') return this.help();
      const main=this.mode==='actions';
      const num=/^[1-4]$/.test(k)?Number(k)-1:-1;
      if(ok||num>=0) {
        const n=ok?this.cursor:num;
        if(main) this.pick(n);
        else if(n<this.choices.length) this.choose(this.choices[n]);
        return;
      }
      const x=['arrowleft','a'].includes(k)?-1:['arrowright','d'].includes(k)?1:0;
      const y=['arrowup','w'].includes(k)?-1:['arrowdown','s'].includes(k)?1:0;
      if(!x&&!y) return;
      const pending=this.heroes.filter(free);
      if(x&&main&&pending.length>1) {
        this.sound('move');
        this.turn(pending[(pending.indexOf(this.actor)+x+pending.length)%pending.length]);
      } else {
        const n=main?4:this.choices.length;
        this.focus((this.cursor+(x||y)+n)%n);
      }
    }
    focus(index) {
      this.cursor=index;
      this.hint='';
      this.sound('move');
      this.render();
    }
    back() {
      this.sound('back');
      this.mode='actions';
      this.cursor=this.action;
      this.render();
    }
    warn(msg) {
      this.hint=msg;
      this.sound('back');
      this.render();
    }
    pick(action,target) {
      const a=this.actor;
      this.action=this.cursor=action;
      this.hint='';
      if(action===1&&a.charged) return this.warn(this.description(1));
      if(action===2) {
        if(!this.kits) return this.warn(this.tr('Out of field kits. Defend to recover HP.','修護包用完了。選「防禦」來恢復 HP。'));
        this.choices=this.heroes.filter(p=>p.hp<p.max);
        if(!this.choices.length) return this.warn(this.tr('Everyone is at full health.','所有隊員的 HP 都已全滿。'));
        this.mode='items';
        const lowest=this.choices.reduce((p,v)=>v.hp/v.max<p.hp/p.max?v:p);
        this.cursor=this.choices.indexOf(lowest);
      } else if(action===0&&!(a.id==='otto'&&a.charged)||action===1&&a.id==='venn') {
        this.choices=this.enemies.filter(alive);
        this.mode='foes';
        if(target||this.choices.length===1) return this.choose(target||this.choices[0]);
        this.cursor=action===1?Math.max(0,this.choices.findIndex(e=>e.shield)):0;
      } else return this.choose(a);
      this.sound('ok');
      this.render();
    }
    modal(title,body,label) {
      this.layer.innerHTML='<div class="cb-modal" role="dialog" aria-modal="true"><div class="cb-box"><strong>'+title+'</strong><p>'+body+'</p><button type="button" data-resume>'+label+'  ▸</button></div></div>';
    }
    help() {
      this.prevMode=this.mode;
      this.mode='help';
      this.sound('ok');
      this.modal(this.tr('On the road','戰鬥指南'),this.tr(
        'Above the field, each foe shows its next target and damage. Amber on the HP bars shows the expected loss. If a foe falls, its attack is cancelled.<br><br>Choose a command or tap an enemy to attack. Tap a party name or use ← → to change who acts first. Each traveler acts once, then the enemy moves.<br><br>↑ ↓ Choose　 Z / Enter Confirm　 X / Esc Back',
        '戰場上方顯示敵人的攻擊目標與傷害。HP 條的橙色部分是預計損失的 HP。擊倒敵人即可阻止牠的攻擊。<br><br>選取指令或直接點敵人攻擊。點隊員姓名或按 ← → 切換出手順序。所有隊員各行動一次後，換敵方行動。<br><br>↑ ↓ 選擇　 Z / Enter 確認　 X / Esc 返回'),
        this.tr('Return','返回'));
    }
    dismiss() {
      this.layer.replaceChildren();
      if(this.mode==='help') {
        this.mode=this.prevMode;
        this.sound('back');
        this.render();
      } else if(this.mode==='defeat') {
        this.sound('ok');
        this.reset(true);
      } else if(this.mode==='victory') {
        const hp={...this.opt.hp};
        for(const a of this.heroes) hp[a.id]=Math.max(1,a.hp);
        this.sound('ok');
        this.mode='busy';
        Combat.close();
        this.opt.win(hp,this.kits);
      }
    }
    end(victory) {
      this.mode=victory?'victory':'defeat';
      this.sound(victory?'win':'lose');
      this.modal(victory?this.tr('The way is clear','前路已通'):this.tr('A moment to rest','歇一會兒吧'),
        victory?this.tr('Field kits left  ·  '+this.kits,'剩餘修護包　·　'+this.kits):this.tr('Try again with full HP and your original supplies.','恢復全部 HP 和戰前補給，再試一次。'),
        victory?this.tr('Continue','繼續旅程'):this.tr('Retry','再試一次'));
    }
    wait(ms) {
      return new Promise(resolve=>{
        this.next=resolve;
        this.timer=setTimeout(()=>{this.next=null;resolve(true);},this.quiet?ms*.61:ms);
      });
    }
    close() {
      clearTimeout(this.timer);
      this.next?.(false);
      this.input.abort();
      this.root.replaceChildren();
      this.root.hidden=true;
    }
    animate(node,keys,duration,delay=0) {
      if(!this.quiet&&node.animate) node.animate(keys,{duration,delay,easing:'ease-in-out'});
    }
    // Visual effects are drawn in the same normalized coordinate system as
    // the sprites, so neither a resize nor a different pixel ratio shifts a hit.
    fxAt(p,kind,html='',alt=.48) {
      const el=document.createElement('span');
      el.className='cb-effect cb-'+kind;
      el.style.left=p.pose[0]+'%';
      el.style.top=(p.pose[1]-p.pose[3]*alt)+'%';
      el.innerHTML=html;
      this.fx.append(el);
      setTimeout(()=>el.remove(),1200);
      return el;
    }
    text(p,label,tone='') { this.fxAt(p,'float '+tone,label,.87); }
    beam(a,p,color) {
      const x=a.pose[0]*16, y=(a.pose[1]-a.pose[3]*.51)*9, tx=p.pose[0]*16, ty=(p.pose[1]-p.pose[3]*.5)*9;
      const node=document.createElement('div');
      node.className='cb-ray';
      const d='M'+x+' '+y+'Q'+(x+tx)/2+' '+((y+ty)/2-48)+' '+tx+' '+ty;
      node.innerHTML='<svg viewBox="0 0 1600 900"><path d="'+d+'" fill="none" stroke="'+color+'" stroke-width="12" opacity=".8"/><path d="'+d+'" fill="none" stroke="#fff7dd" stroke-width="4"/></svg>';
      this.fx.append(node);
      setTimeout(()=>node.remove(),480);
    }
    dash(p,t) {
      const sign=p.foe?1:-1;
      const dx=t.pose[0]-p.pose[0]-sign*(t.pose[2]*.31+p.pose[2]*.23), dy=t.pose[1]-p.pose[1];
      p.node.style.zIndex='95';
      this.animate(p.travel,[
        {transform:move(0,0)}, {transform:move(-sign*.9,0),offset:.14},
        {transform:move(dx,dy),offset:.36}, {transform:move(dx-sign*1.1,dy),offset:.52},
        {transform:move(0,0)}
      ],620);
      this.animate(p.body,[
        {transform:'none'}, {transform:'rotate('+(sign*9)+'deg) translateY(-9%)',offset:.28},
        {transform:'rotate('+(sign*6)+'deg)',offset:.42},{transform:'translateY(-6%)',offset:.78},{transform:'none'}
      ],620);
      setTimeout(()=>p.node.style.zIndex=Math.round(p.pose[1]),640);
    }
    hurt(p,n) {
      p.hp=Math.max(0,p.hp-n);
      this.text(p,n||this.tr('Miss','閃避'),!n?'cb-blue':p.foe?'cb-gold':'cb-red');
      if(n) {
        this.animate(p.body,[{filter:'brightness(1.8)', transform:'translateX('+(p.foe?'-':'')+'12%)'},{filter:'brightness(1)',transform:'none'}],340);
        this.fxAt(p,'cut','<i></i><b></b>');
        if(!p.hp&&p.foe) {
          p.node.disabled=true;
          this.animate(p.travel,[{transform:'none',opacity:1},{transform:p.id==='wolf'?'translateX(-160%)':'translateY(5%)',opacity:0}],390);
          setTimeout(()=>p.node.style.visibility='hidden',380);
        }
      } else {
        this.animate(p.travel,[{transform:'none'},{transform:'translateX(42%)',offset:.31},{transform:'none'}],380);
      }
    }
    restore(p,amount) {
      const n=Math.min(p.max-p.hp,amount);
      p.hp+=n;
      if(n) this.text(p,'+'+n,'cb-green');
      this.fxAt(p,'ring cb-mend');
    }
    async choose(t) {
      const a=this.actor, action=this.action;
      this.mode='busy';
      this.hint='';
      this.title=a.name+'  ·  '+this.labels()[action];
      this.message='';
      this.sound('ok');
      this.render();
      if(action===0) {
        const volley=a.charged&&a.id==='otto';
        const targets=volley?this.enemies.filter(alive):[t];
        const ranged=a.id==='venn'||a.id==='otto';
        if(ranged) {
          this.fxAt(a,'ring '+(volley?'cb-sun':'cb-ice'));
          for(const e of targets) this.beam(a,e,volley?'#ffbf4a':'#70dae9');
        } else this.dash(a,t);
        if(!await this.wait(220)) return;
        this.sound(volley?'solar':'slash');
        for(const e of targets) this.hurt(e,this.damage(a,e));
        a.charged=false;
      } else if(action===1) {
        this.sound(a.id==='venn'?'analyze':a.id==='kevin'?'grit':a.id==='patch'?'stealth':'solar');
        this.animate(a.body,[{transform:'none'},{transform:'translateY(-5%)',filter:'brightness(1.35)'},{transform:'none'}],460);
        if(a.id==='venn') {
          this.beam(a,t,'#84edff');
          this.fxAt(t,'ring cb-ice');
          if(!await this.wait(200)) return;
          this.message=t.name+'  ·  '+(t.shield?this.tr('Armor removed','裝甲解除'):this.tr('Weak point exposed','找出弱點'));
          t.weak=t.jammed=true;
          t.shield=false;
          this.hurt(t,21);
        } else {
          a.charged=true;
          if(a.id==='kevin') {
            a.grit=true;
            this.fxAt(a,'ring cb-sun');
            this.message=this.tr('Holding the line.','挺身而出。');
          } else if(a.id==='otto') {
            this.fxAt(a,'ring cb-sun');
            this.restore(a,70);
            this.message=this.tr('Power stored.','蓄電完畢。');
          } else {
            a.hidden=true;
            this.fxAt(a,'ring cb-ice');
            for(const e of this.enemies) e.scouted=true;
            this.message=this.tr('Out of sight.','藏進陰影。');
          }
        }
      } else if(action===2) {
        this.kits--;
        this.sound('heal');
        this.restore(t,90);
        this.message=t.name+'  ·  '+this.tr('Field kit','隨身修護包');
      } else {
        a.defend=true;
        this.sound('grit');
        this.restore(a,Math.round(a.max*.12));
        this.message=this.tr('Braced for impact.','準備迎擊。');
      }
      a.spent=true;
      this.render();
      if(!await this.wait(action===0?465:570)) return;
      if(!this.enemies.some(alive)) return this.end(true);
      const next=this.heroes.find(free);
      if(next) return this.turn(next);
      for(const e of this.enemies.filter(alive)) {
        const hits=this.forecast(e);
        e.spent=true;
        if(!hits.length) continue;
        const area=!e.intent.target;
        this.title=e.name+'  ·  '+(area?this.tr('Sweep','橫掃'):this.tr('Strike','突擊'));
        this.message=area?this.tr('All travelers','全體隊員'):hits[0].unit.name;
        if(area||e.id==='sentry') {
          this.fxAt(e,'ring cb-fire');
          for(const h of hits) this.beam(e,h.unit,'#eb753c');
          this.sound('alert');
        } else this.dash(e,hits[0].unit);
        this.render();
        if(!await this.wait(224)) return;
        this.sound(hits.some(h=>h.loss)?'hit':'stealth');
        for(const h of hits) this.hurt(h.unit,h.loss);
        this.render();
        if(!await this.wait(486)) return;
        if(!this.heroes.some(alive)) return this.end(false);
      }
      this.newRound();
    }
  }

  return {
    start(opts) { current?.close(); current=new Encounter(opts); },
    key(keyString) { current?.key(keyString); },
    update() { /* The scene runs on cancellable, turn-scoped timers. */ },
    close() { current?.close(); current=null; }
  };
})();
