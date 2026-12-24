// Short games for the Play button. The host supplies the pet, sounds and rewards.
(() => {
  'use strict';

  const choose = list => list[Math.floor(Math.random() * list.length)];
  function shuffle(list) {
    for (let i = list.length - 1; i > 0; --i) {
      const j = Math.floor(Math.random() * (i + 1));
      [list[i], list[j]] = [list[j], list[i]];
    }
    return list;
  }

  const drawings = {
    leaves: '<path fill="#8bcb70" d="M15 53Q13 38 3 32Q14 26 24 38Q17 21 30 9Q41 20 37 36Q46 21 60 24Q48 37 48 53"/><path d="M22 48L18 42M31 46L30 35M39 47L44 39"/>',
    mouse: '<path d="M47 47Q62 45 60 30"/><g fill="#d3b5b9"><circle cx="16" cy="19" r="12"/><circle cx="48" cy="19" r="12"/><path d="M10 39Q12 17 32 17T54 39Q55 55 32 56T10 39Z"/></g><g fill="#fb988d" stroke="none"><circle cx="15" cy="18" r="6"/><circle cx="49" cy="18" r="6"/></g><path fill="#fff9ec" stroke="none" d="M16 46Q32 29 48 46Q34 60 16 46"/><path d="M22 33v3M42 33v3M30 42h4M15 43L4 41M16 47L6 50M48 43L60 41M48 47L58 50"/>',
    egg: '<path fill="#fff5d6" d="M11 40Q11 21 24 9Q32 2 40 9Q53 21 53 40Q51 58 32 58T11 40Z"/><path stroke="#e9aa51" stroke-width="6" d="M25 23h.1M39 32h.1M22 40h.1M33 47h.1"/>',
    apple: '<path fill="#fb7763" d="M32 18Q57 10 55 32T40 57Q32 55 24 57Q12 54 9 32T32 18Z"/><path fill="#80cb63" d="M32 17Q35 2 51 5Q48 18 32 17Z"/><path d="M31 21Q30 13 24 8"/><path stroke="white" d="M17 34Q16 27 22 25"/>',
    grapes: '<path d="M33 18Q36 8 44 6"/><path fill="#82c571" d="M31 19Q20 22 13 8Q25 4 31 19Z"/><g fill="#baa0f0"><circle cx="32" cy="50" r="9"/><circle cx="24" cy="38" r="9"/><circle cx="40" cy="38" r="9"/><circle cx="16" cy="25" r="9"/><circle cx="48" cy="25" r="9"/><circle cx="32" cy="23" r="9"/></g><path stroke="white" d="M30 20h.1M14 22h.1M46 22h.1"/>',
    carrot: '<path fill="#8fc653" d="M35 19Q29 10 40 5L42 15Q51 -1 56 9L48 17Q59 14 60 23L44 27"/><path fill="#ffac49" d="M6 55L24 18Q29 9 43 21T48 39L10 59Q5 60 6 55Z"/><path d="M21 26L28 32M39 43L36 40M14 41L18 44"/>',
    peas: '<path fill="#84c754" d="M4 47Q13 8 50 12L59 8L56 19Q53 58 4 47Z"/><g fill="#b9e971"><circle cx="20" cy="37" r="9"/><circle cx="33" cy="29" r="9"/><circle cx="45" cy="20" r="8"/></g><path fill="#94d773" d="M4 47Q37 45 56 19Q49 56 4 47Z"/>',
    corn: '<path fill="#ffcf48" d="M14 45Q3 36 26 15Q43 0 53 10Q63 20 49 38Q29 61 14 45Z"/><path stroke="#db9028" d="M23 40L45 18M33 11L53 31M24 18L45 39M17 27L35 45"/><path fill="#99d36b" d="M8 54Q10 28 5 21Q21 25 21 40Q31 35 50 47Q31 58 8 54Z"/>',
    tree: '<path fill="#bb7e4a" d="M26 31H38V58H26Z"/><path fill="#50af7c" d="M16 26Q15 5 32 5T48 26C71 38 46 56 32 44C16 56 -7 38 16 26Z"/><path stroke="#a6e286" stroke-width="5" d="M25 19Q27 14 32 14"/>',
    pond: '<path d="M4 35Q4 15 18 21C39 -2 55 29 51 29C75 45 37 61 23 48Q5 51 4 35Z" fill="#72d3ee"/><path stroke="white" d="M19 34H27M32 28H39M31 41H42"/>',
    stable: '<path fill="#ff926a" d="M10 27L32 10L54 27V56H10Z"/><path fill="#905333" d="M21 56V32H43V56Z"/><path d="M24 34L40 53M40 34L24 53" stroke="#ffe5ae"/><path fill="#ffda63" d="M4 24L32 4L60 24L56 30L32 13L8 30Z"/>',
    note: '<path fill="currentColor" d="M26 42V14L49 7V43A10 8 -15 1 1 43 36V20L32 24V46A10 8 -15 1 1 26 42Z"/>'
  };
  const draw = key => '<svg class="pp-art" aria-hidden="true" viewBox="0 0 64 64" stroke="#623d2d" fill="none" stroke-width="3.2" stroke-linejoin="round" stroke-linecap="round">' + drawings[key] + '</svg>';

  // The meadow is deliberately independent of the pet so that all age sprites fit.
  const meadow = `<svg viewBox="0 0 500 170" preserveAspectRatio="none" aria-hidden="true" class="pp-hills">
    <g fill="#fff9e9"><path d="M334 40q-3-16 16-14q9-24 34-5q23-4 22 19Z"/><path d="M90 64q3-21 23-17q13-23 38-5q28-3 28 22Z"/></g>
    <path fill="#75c9aa" d="M0 112Q55 51 154 85T326 84Q430 49 500 82V170H0Z"/>
    <path fill="#a5d77a" d="M0 94 Q60 81 160 111T500 92V170H0Z"/>
    <path fill="#d1e891" d="M0 138Q228 94 500 135V170H0Z"/>
    <path fill="none" stroke="#88bf69" stroke-width="3" stroke-linecap="round" d="M22 149l-3-4m8 4 3-6m88-18-3-4m8 4 2-6m207 23-3-5m8 5 3-7m131-7-3-5m8 5 2-7"/>
    <g stroke="#fffdf1" stroke-width="4" fill="#ffba40"><circle cx="63" cy="132" r="5"/><circle cx="429" cy="145" r="5"/><circle cx="400" cy="125" r="4"/></g>
  </svg>`;

  function start({root, kind, name, stage, sprite, icon, sound, complete, reduced, lang = 'en'}) {
    const t = (en, zh) => lang === 'zh-TW' ? zh : en;
    const controller = new AbortController();
    const timers = new Set();
    let done = false, frame = 0;
    const on = (el, type, fn) => el.addEventListener(type, fn, {signal: controller.signal});
    function after(ms, fn) {
      const id = setTimeout(() => {
        timers.delete(id);
        if (!done) fn();
      }, ms);
      timers.add(id);
      return id;
    }
    function cleanup() {
      done = true;
      controller.abort();
      cancelAnimationFrame(frame);
      timers.forEach(id => clearTimeout(id));
      timers.clear();
    }
    function finish(points) {
      if (done) return;
      cleanup();
      complete(Math.max(0, Math.min(10, points)));
    }
    const $ = sel => root.querySelector('.pp-' + sel);
    root.innerHTML = `<div class="pp-game pp-${kind}${reduced ? ' pp-still' : ''}">
      <h2 class="pp-title"></h2><p class="pp-instruction"></p>
      <div class="pp-scene">${meadow}
        <div class="pp-pet"><img alt="" draggable="false"></div>
        <span class="pp-progress"><i aria-hidden="true">${icon('star')}</i><span class="pp-count"></span></span>
      </div>
      <div class="pp-area"></div>
      <p class="pp-tip" role="status" aria-atomic="true"></p>
    </div>`;
    const area = $('area'), scene = $('scene'), pet = $('pet');
    pet.firstElementChild.src = sprite;
    const tip = text => $('tip').textContent = text;
    const count = (a, b) => $('count').textContent = a + ' / ' + b;
    function setup(title, instructions, goal) {
      $('title').textContent = title;
      $('instruction').textContent = instructions;
      count(0, goal);
    }
    function bounce() {
      pet.classList.remove('pp-bounce');
      void pet.offsetWidth;
      pet.classList.add('pp-bounce');
    }
    function keys(fn) {
      on(document, 'keydown', event => {
        if (!root.isConnected || event.defaultPrevented || event.altKey || event.metaKey || event.ctrlKey) return;
        if (!event.repeat && fn(event.key)) event.preventDefault();
      });
    }
    function numbered(buttons) {
      buttons.forEach((button, i) => button.setAttribute('aria-keyshortcuts', String((i + 1) % 10)));
      keys(key => {
        const button = buttons[key === '0' ? 9 : Number(key) - 1];
        if (!button) return false;
        button.focus({preventScroll: true});
        button.click();
        return true;
      });
    }
    function tileGrid(items, columns, handler) {
      area.classList.add('pp-grid');
      area.style.setProperty('--pp-columns', columns);
      area.innerHTML = items.map((_, i) => `<button type="button" class="pp-tile"><span class="pp-number">${(i+1)%10}</span><span class="pp-face"></span></button>`).join('');
      const buttons = Array.from(area.children);
      buttons.forEach((button, i) => on(button, 'click', () => handler(i)));
      numbered(buttons);
      return buttons;
    }

    const items = {
      apple: t('apple', '蘋果'), carrot: t('carrot', '紅蘿蔔'), peas: t('peas', '豌豆'),
      corn: t('corn', '玉米'), grapes: t('grapes', '葡萄'), grass: t('grass', '草地'),
      tree: t('tree', '樹'), pond: t('pond', '池塘'), stable: t('stable', '馬廄')
    };

    function fetchGame() {
      let attempts = 0, score = 0, pos = 0, goal = 50, paused = false, manual = !!reduced;
      const radius = 15 - stage * 2;
      const explain = () => $('instruction').textContent = manual
        ? t('Slide the ball into the green zone, then throw.', '把球滑到綠色區域，再按「丟球」。')
        : t('Press Throw when the ball is in the green zone.', '球進入綠色區域時，按下「丟球」。');
      setup(t('Go fetch!', '撿球高手'), '', 5);
      scene.insertAdjacentHTML('beforeend', `<span class="pp-flight" aria-hidden="true">${icon('ball')}</span>`);
      area.innerHTML = `<div class="pp-gauge"><div class="pp-zone"></div><div class="pp-aim" aria-hidden="true">${icon('ball')}</div></div>
        <input type="range" min="0" max="100" step="1" class="pp-range" aria-label="${t('Aim the ball', '瞄準目標')}">
        <button type="button" class="pp-main">${t('Throw', '丟球')}</button>
        <button type="button" class="pp-switch"></button>`;
      const marker = $('aim'), zone = $('zone'), fly = $('flight'), range = $('range'), toggle = $('switch');
      const move = value => {
        pos = value;
        marker.style.left = pos + '%';
      };
      const aim = () => {
        if (!paused && !manual) {
          const period = 3300 - stage * 300;
          const phase = (performance.now() % period) / period;
          move(Math.abs(phase * 2 - 1) * 100);
          frame = requestAnimationFrame(aim);
        }
      };
      function mode() {
        explain();
        range.hidden = !manual;
        toggle.textContent = manual ? t('Use moving ball', '讓球自動移動') : t('Aim by hand', '手動瞄準');
        cancelAnimationFrame(frame);
        if (manual) range.value = Math.round(pos);
        else aim();
        hint();
      }
      function hint() {
        tip(manual
          ? t(`Aim between ${goal - radius} and ${goal + radius}.`, `瞄準 ${goal - radius} 到 ${goal + radius} 之間！`)
          : t(`Ready, ${name}?`, `${name}，準備好了嗎？`));
      }
      function place() {
        goal = choose([22, 36, 50, 64, 78].filter(value => Math.abs(value - goal) > 19));
        zone.style.left = (goal - radius) + '%';
        zone.style.width = radius * 2 + '%';
        pet.style.left = goal + '%';
        hint();
      }
      function throwBall() {
        if (paused) return;
        paused = true;
        cancelAnimationFrame(frame);
        const distance = Math.abs(goal - pos);
        const points = distance <= radius ? 2 : distance <= radius + 10 ? 1 : 0;
        score += points;
        count(++attempts, 5);
        fly.style.left = pos + '%';
        fly.classList.add('pp-flying');
        $('main').setAttribute('aria-disabled', 'true');
        sound('tap');
        after(320, () => {
          if (points === 2) bounce();
          sound(points === 2 ? 'chime' : 'pop');
          tip(points === 2 ? t('Great catch!', '接得漂亮！') : points === 1 ? t('So close!', '差一點就接到了！') : t('What a run!', '跑得真遠！'));
        });
        after(1080, () => {
          if (attempts === 5) return finish(score);
          paused = false;
          fly.classList.remove('pp-flying');
          $('main').removeAttribute('aria-disabled');
          place();
          aim();
        });
      }
      on(toggle, 'click', () => {
        if (paused) return;
        manual = !manual;
        mode();
      });
      on(range, 'input', () => move(+range.value));
      on($('main'), 'click', throwBall);
      keys(key => {
        if (key !== ' ' || !root.contains(document.activeElement) || [range, toggle].includes(document.activeElement)) return false;
        throwBall();
        return true;
      });
      place();
      mode();
    }

    function pounceGame() {
      const goal = 8 + stage;
      let hits = 0, misses = 0, target = -1, locked = false, timer;
      setup(t('Mouse hunt', '抓抓小老鼠'), t('Tap the toy mouse when it pops up.', '玩具老鼠一冒出來，就點一下牠！'), goal);
      tip(t('Tap the grass or press keys 1–9.', '點一下草地，或按數字鍵 1～9。'));
      const buttons = tileGrid(Array(9).fill(0), 3, pounce);
      function show() {
        target = choose(buttons.map((_, i) => i).filter(i => i !== target));
        buttons.forEach((btn, i) => {
          btn.classList.toggle('pp-found', i === target);
          btn.lastElementChild.innerHTML = draw(i === target ? 'mouse' : 'leaves');
          btn.setAttribute('aria-label', (i + 1) + ' – ' + (i === target ? t('toy mouse', '玩具老鼠') : items.grass));
        });
        if (!reduced) timer = after(1900 - stage * 200, show);
      }
      function pounce(i) {
        if (locked) return;
        if (i !== target) {
          misses++;
          sound('tap');
          tip(t('Look for the little pink ears!', '找找那對粉紅色的小耳朵！'));
          return;
        }
        clearTimeout(timer);
        timers.delete(timer);
        locked = true;
        buttons[i].lastElementChild.innerHTML = icon('heart');
        count(++hits, goal);
        bounce();
        sound('pop');
        tip(choose(t(['Pounce!', 'Got you!', 'Quick paws!', 'Nice find!'], ['撲到了！', '抓到你了！', '好快的貓爪！', '眼力真好！'])));
        after(520, () => {
          if (hits === goal) return finish(Math.max(4, 10 - misses));
          show();
          locked = false;
        });
      }
      show();
    }

    function songGame() {
      const notes = t(['Pip', 'Peep', 'Tweet'], ['啾', '嗶', '嘰']), sounds = ['tap', 'pop', 'chime'];
      const rounds = 3, sequence = shuffle([0, 1, 2]).slice(0, stage === 2 ? 3 : 2);
      let round = 0, index = 0, errors = 0, listening = false, started = false;
      setup(t('Sing it back', '跟著唱'), t('Watch the keys light up. Play the notes back in order.', '記住琴鍵亮起的順序，再跟著彈一次。'), rounds);
      area.innerHTML = `<div aria-hidden="true" class="pp-dots"></div><div class="pp-notes"></div>
        <button type="button" class="pp-main">${t('Play tune', '播放旋律')}</button>`;
      const replay = $('main');
      $('notes').innerHTML = notes.map((note, i) => `<button type="button" class="pp-key"><span class="pp-number">${i+1}</span>${draw('note')}${note}</button>`).join('');
      const buttons = Array.from($('notes').children);
      function dots() {
        $('dots').innerHTML = sequence.map((k, i) => `<span class="${i < index ? 'pp-lit' : ''}">${i < index ? notes[k] : '·'}</span>`).join('');
      }
      function flash(k, delay) {
        sound(sounds[k]);
        buttons[k].classList.add('pp-glow');
        after(delay, () => buttons[k].classList.remove('pp-glow'));
      }
      function playTune() {
        if (listening) return;
        started = listening = true;
        index = 0;
        dots();
        replay.setAttribute('aria-disabled', 'true');
        replay.textContent = t('Replay tune', '再聽一次');
        tip(t('Listen…', '仔細聽⋯⋯'));
        const beat = reduced ? 1000 : 790;
        sequence.forEach((k, i) => after(i * beat + 200, () => {
          tip((i + 1) + '. ' + notes[k] + t('!', '！'));
          bounce();
          flash(k, beat - 180);
        }));
        after(sequence.length * beat + 200, () => {
          listening = false;
          replay.removeAttribute('aria-disabled');
          tip(t('Your turn!', '換你彈了！'));
        });
      }
      function press(k) {
        if (listening) return;
        flash(k, 230);
        if (!started) return;
        if (sequence[index] !== k) {
          errors++;
          tip(t('Try ' + notes[sequence[index]] + ' next.', '接下來試試「' + notes[sequence[index]] + '」！'));
          return;
        }
        index++;
        dots();
        if (index < sequence.length) return tip(t('That’s it! What comes next?', '答對了！接著是哪一個音呢？'));
        count(++round, rounds);
        tip(t('Pitch perfect!', '彈得真好！'));
        bounce();
        listening = true;
        after(850, () => {
          if (round === rounds) return finish(Math.max(4, 10 - errors));
          sequence.push(choose([0, 1, 2]));
          listening = false;
          playTune();
        });
      }
      buttons.forEach((btn, i) => on(btn, 'click', () => press(i)));
      numbered(buttons);
      on(replay, 'click', playTune);
      tip(t('Press “Play tune” to start.', '按「播放旋律」開始。'));
      dots();
    }

    function pairsGame() {
      const kinds = shuffle(['apple', 'carrot', 'peas', 'corn', 'grapes']).slice(0, stage ? 5 : 4);
      const cards = shuffle(kinds.concat(kinds));
      let first = -1, matched = 0, turns = 0, locked = false;
      setup(t('Picnic pairs', '野餐配對'), t('Turn over two eggs at a time. Find matching snacks.', '每次翻開兩顆蛋，找出一樣的點心。'), kinds.length);
      const buttons = tileGrid(cards, kinds.length, turn);
      function cover(i) {
        buttons[i].classList.remove('pp-open');
        buttons[i].setAttribute('aria-label', (i + 1) + ' – ' + t('hidden snack', '藏起來的點心'));
        buttons[i].lastElementChild.innerHTML = draw('egg');
      }
      function turn(i) {
        const button = buttons[i];
        if (locked || button.classList.contains('pp-open')) return;
        button.classList.add('pp-open');
        button.lastElementChild.innerHTML = draw(cards[i]);
        button.setAttribute('aria-label', (i + 1) + ' – ' + items[cards[i]]);
        sound('tap');
        if (first < 0) {
          first = i;
          tip(t('Find the matching ' + items[cards[i]] + '.', '找出另一份' + items[cards[i]] + '！'));
          return;
        }
        turns++;
        if (cards[i] === cards[first]) {
          [button, buttons[first]].forEach(el => {
            el.classList.add('pp-match');
            el.setAttribute('aria-disabled', 'true');
          });
          first = -1;
          count(++matched, kinds.length);
          sound('chime');
          tip(t('You found a pair!', '配對成功！'));
          bounce();
          if (matched === kinds.length) after(670, () => finish(Math.max(4, 12 + kinds.length - turns)));
        } else {
          locked = true;
          tip(t('Remember these for later.', '記住這兩個位置，下次就找得到囉！'));
          after(930, () => {
            cover(first);
            cover(i);
            first = -1;
            locked = false;
            tip(t('Which two match?', '哪兩個是一對呢？'));
          });
        }
      }
      buttons.forEach((_,i) => cover(i));
      tip(t('Which two match?', '哪兩個是一對呢？'));
    }

    function trailGame() {
      // Each trail has at least one route through all the apples to the stable.
      const trails = [
        ['..t.S','.t.a~','a~t..','P..a.'],
        ['..a.S','.t.~t','a~.a.','P..~.'],
        ['a...S','t.t.a','..a~.','P~...']
      ];
      const mirror = Math.random() < .5;
      const cells = trails[stage].flatMap(row => mirror ? [...row].reverse() : [...row]);
      const total = 3;
      let pos = cells.indexOf('P'), apples = 0, steps = 0;
      cells[pos] = '.';
      setup(t('Orchard trail', '果園探險'), t('Collect all three apples, then walk to the stable.', '先收集 3 顆蘋果，再走回馬廄。'), total);
      scene.insertAdjacentHTML('beforeend', '<span class="pp-steps"></span>');
      $('progress').firstElementChild.innerHTML = draw('apple');
      const art = {a: 'apple', t: 'tree', '~': 'pond', S: 'stable'};
      area.classList.add('pp-path');
      area.innerHTML = cells.map(() => '<button type="button" class="pp-square"></button>').join('');
      const buttons = Array.from(area.children);
      const near = i => Math.abs(i % 5 - pos % 5) + Math.abs(Math.floor(i / 5) - Math.floor(pos / 5)) === 1;
      const clear = i => !['~', 't'].includes(cells[i]);
      function repaint() {
        $('steps').textContent = steps + t(steps === 1 ? ' step' : ' steps', ' 步');
        buttons.forEach((b, i) => {
          const item = art[cells[i]];
          const active = i === pos;
          b.tabIndex = active ? 0 : -1;
          b.classList.toggle('pp-here', active);
          b.classList.toggle('pp-near', near(i) && clear(i));
          const row = Math.floor(i / 5) + 1, col = i % 5 + 1;
          const prefix = t('Row ' + row + ', column ' + col + ', ', '第 ' + row + ' 列，第 ' + col + ' 欄，');
          b.setAttribute('aria-label', prefix + (active ? name : items[item || 'grass']));
          b.innerHTML = item ? draw(item) : '';
          if (active) b.append(pet);
        });
        count(apples, total);
      }
      function walk(i, keyboard = false) {
        if (cells[pos] === 'S' && apples === total) return;
        if (i < 0 || i >= cells.length || !near(i)) return tip(t('Move one square at a time.', '一次只能走一格喔！'));
        if (!clear(i)) {
          const obstacle = items[art[cells[i]]];
          return tip(t('Try going around the ' + obstacle + '.', '試著繞過' + obstacle + '吧！'));
        }
        pos = i;
        steps++;
        const found = cells[i] === 'a';
        if (found) {
          apples++;
          cells[i] = '.';
        }
        sound(found ? 'chime' : 'tap');
        repaint();
        if (keyboard) buttons[i].focus({preventScroll: true});
        if (apples === total && cells[i] === 'S') {
          tip(t('Home in ' + steps + ' steps!', '走了 ' + steps + ' 步就到家了！'));
          bounce();
          after(720, () => finish(Math.max(4, Math.min(10, 21 + 2 * stage - steps))));
        } else if (apples === total) tip(t('Time to head for the stable!', '收集完了，回馬廄吧！'));
        else if (cells[i] === 'S') tip(t('Find the remaining apples first.', '先找齊所有蘋果吧！'));
        else if (found) tip(apples === 1 ? t('Two more apples to find!', '還有 2 顆蘋果！') : t('Just one apple left!', '只差 1 顆蘋果了！'));
        else tip(t('Follow the golden dots.', '跟著金色圓點走。'));
      }
      buttons.forEach((button, i) => on(button, 'click', () => walk(i)));
      keys(key => {
        const delta = {ArrowUp: -5, ArrowDown: 5, ArrowLeft: -1, ArrowRight: 1}[key];
        if (!delta) return false;
        walk(pos + delta, true);
        return true;
      });
      repaint();
      tip(t('Tap an adjacent square or use the arrow keys.', '點一下相鄰的格子，或按方向鍵移動。'));
    }

    function basketGame() {
      const rounds = 3, size = 3 + stage, needed = stage === 2 ? 3 : 2;
      // With bundles 1…size, every total between the smallest and largest sums is possible.
      const min = needed * (needed + 1) / 2;
      const targets = shuffle(Array.from({length: needed * (size - needed) + 1}, (_, i) => min + i));
      const picked = [];
      let round = 0, misses = 0, locked = false;
      const bundle = n => {
        const width = n * 8 + 4;
        const stalks = Array.from({length: n}, (_, i) => {
          const offset = i - (n - 1) / 2;
          return `<g transform="translate(${32 + offset * 8} 55) rotate(${offset * 5})">
            <rect x="-4.5" y="-44" width="9" height="44" rx="2" fill="#88ce6d"/>
            <path d="M-1.5-40V-5" stroke="#d8f598"/>
            <path d="M-5-15H5M-5-30H5"/>
            <ellipse cy="-44" rx="4.5" ry="2.2" fill="#ffedaa"/>
          </g>`;
        }).join('');
        return `<g stroke="#245948" stroke-width="2" stroke-linejoin="round" stroke-linecap="round">
          ${stalks}<path d="M30 30Q7 32 8 16Q25 17 30 30Z" fill="#88d553"/>
          <path d="M33 29Q36 12 51 14Q50 28 33 29Z" fill="#52b665"/>
          <rect x="${32 - width / 2}" y="35" width="${width}" height="8" rx="3" fill="#fc9c66" stroke="#773e2a"/>
          <path d="M32 40Q13 28 22 47L32 41Q51 53 42 34Z" fill="#ff8060" stroke="#773e2a"/>
          <circle cx="32" cy="40" r="4" fill="#ffd469" stroke="#773e2a"/>
        </g>`;
      };
      setup(t('Bamboo basket', '竹林小幫手'), '', rounds);
      const bamboo = `<path d="M16 121L34-8M48 101L46-8" stroke="#60b893" stroke-width="12"/>
        <path d="M17 71L30 73M22 36L35 38M40 53H53M40 16H53" stroke="#b7e792" stroke-width="4"/>
        <path fill="#409c7a" d="M47 17Q58 34 79 24Q71 15 47 17M47 17Q53 43 68 45Q66 24 47 17M48 54Q58 74 85 59Q68 48 48 54M48 54Q67 37 78 40Q68 55 48 54M25 73Q22 92 0 94Q2 76 25 73"/>`;
      scene.insertAdjacentHTML('beforeend', `<svg class="pp-grove" aria-hidden="true" viewBox="0 0 500 170" preserveAspectRatio="none">
        ${bamboo}<g transform="translate(500 0) scale(-1 1)">${bamboo}</g>
      </svg>
      <svg class="pp-basket" aria-hidden="true" viewBox="0 0 116 96" fill="none" stroke-linecap="round">
        <ellipse cx="58" cy="88" rx="48" ry="6" fill="#6e74234f"/>
        <path d="M17 52Q58 42 99 52V80H17Z" fill="#894b34"/>
        <g class="pp-harvest"></g>
        <g stroke="#78432e" stroke-width="3">
          <path fill="#edaa55" d="M17 55L24 82Q27 92 89 85Q92 85 94 81L99 55Z"/>
          <path d="M25 70H92M27 78H90M32 63L35 82M45 63L46 84M58 63V84M71 63L70 84M84 63L81 82" stroke="#c47a3c"/>
          <rect x="12" y="50" width="92" height="12" rx="6" fill="#ffda86"/>
          <path d="M20 54H62" stroke="#fff5cc"/>
          <path d="M58 79C33 64 52 56 58 64C66 56 82 65 58 79Z" fill="#ff8775"/>
        </g>
      </svg>`);
      area.innerHTML = `<div class="pp-sum" aria-hidden="true"><span class="pp-formula"></span><span class="pp-equals"></span><span class="pp-target"></span></div>
        <div class="pp-bundles">${Array.from({length: size}, (_, i) => {
          const n = i + 1;
          return `<button type="button" class="pp-bundle" data-value="${n}" aria-label="${t(n === 1 ? '1 stalk' : n + ' stalks', n + ' 根竹子')}">
            <svg aria-hidden="true" viewBox="0 0 64 64">${bundle(n)}</svg>${n}</button>`;
        }).join('')}</div>`;
      const buttons = Array.from($('bundles').children);
      function repaint() {
        const target = targets[round];
        $('instruction').textContent = t(`Pick ${needed} bundles to collect exactly ${target} bamboo stalks.`,
          `挑 ${needed} 捆竹子，剛好湊成 ${target} 根！`);
        $('target').textContent = target;
        $('formula').innerHTML = Array.from({length: needed}, (_, i) =>
          picked[i] ? `<b>${picked[i]}</b>` : '<i>?</i>').join(' + ');
        $('harvest').innerHTML = picked.map((n, i) => {
          const offset = i - (picked.length - 1) / 2;
          return `<g transform="translate(${58 + 27 * offset} 65) rotate(${offset * 15}) scale(.94) translate(-32 -55)">${bundle(n)}</g>`;
        }).join('');
        const total = picked.reduce((sum, n) => sum + n, 0);
        locked = picked.length === needed;
        const match = total === target;
        $('equals').textContent = locked && !match ? '≠' : '=';
        buttons.forEach((button, i) => {
          button.setAttribute('aria-pressed', String(picked.includes(i + 1)));
          button.setAttribute('aria-disabled', String(locked));
        });
        if (!picked.length) return tip(t(`Aim for ${target}. Tap a bundle or press 1–${size}.`, `目標 ${target} 根。點竹子或按數字鍵 1～${size}。`));
        if (!locked) return tip(t(`${total} of ${target} collected. Tap again to undo.`, `已收集 ${total} 根，目標 ${target} 根。再點一次可取消。`));
        if (match) {
          count(++round, rounds);
          bounce();
          sound('chime');
          tip(t(`Exactly ${target}! A perfect basket!`, `剛好 ${target} 根！裝得真好！`));
        } else {
          misses++;
          tip(t(`That’s ${total}. Try for ${target} again!`, `這次有 ${total} 根，再試一次湊成 ${target} 根吧！`));
        }
        after(match ? 900 : 1200, () => {
          if (round === rounds) return finish(Math.max(4, 10 - misses));
          picked.length = 0;
          repaint();
        });
      }
      buttons.forEach((button, i) => on(button, 'click', () => {
        if (locked) return;
        const index = picked.indexOf(i + 1);
        if (index < 0) picked.push(i + 1);
        else picked.splice(index, 1);
        sound('tap');
        repaint();
      }));
      numbered(buttons);
      repaint();
    }

    ({dog: fetchGame, cat: pounceGame, bird: songGame, hen: pairsGame, pony: trailGame, panda: basketGame})[kind]();
    return cleanup;
  }
  window.PetPlay = {start};
})();
