// Run against the Hosting emulator or a deployed origin.
const { chromium } = require('playwright');
const fs = require('node:fs');
const base = process.env.STUDIO_ORIGIN || 'http://127.0.0.1:5000';
const modules = JSON.parse(fs.readFileSync('migration/sources.json')).slice(1);
(async () => {
  const browser = await chromium.launch({executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome', args:['--no-sandbox','--enable-unsafe-swiftshader']});
  const failures = [];
  const paths = ['/', '/apps/', '/bookshelf/', '/privacy', '/terms', ...modules.map(m=>'/'+m.slug+'/')];
  // Visit nested HTML entries as well as the top-level cards.
  function collect(dir) {
    for (const e of fs.readdirSync(dir,{withFileTypes:true})) {
      const file = dir+'/'+e.name;
      if (e.isDirectory()) collect(file);
      else if (e.name.endsWith('.html')) paths.push(file.slice(6).replace(/\/index\.html$/,'/').replace(/\.html$/,''));
    }
  }
  for (const m of modules) collect('public/'+m.slug);
  // These WebGL games share SwiftShader on CI. Running them together stalls
  // animation-driven controls, especially when testing another 3D release.
  const isolated = new Set(['/that-cake-is-a-bomb/', '/kakapo-adventure/', '/lost-legion/', '/fluffy-gosling/', '/magnificent-mangalica/', '/music-playing-yellow-truck/', '/the-knocker-up/', '/the-turret/', '/al/', '/the-shootout/', '/skyscraper-launcher/', '/jollychubby-unit-01/', '/cloud-salon/', '/planet-caldera/', '/just-one-more-push/', '/monkey-business/']);
  const parallel = [], serial = [];
  for (const path of new Set(paths)) (isolated.has(path) ? serial : parallel).push(path);
  async function visit(queue) {
    for (let path; (path = queue.shift());) {
      // Lost Legion selects its mobile graphics preset at startup from the
      // primary pointer type. A resized desktop page still uses desktop MSAA.
      const context = await browser.newContext(path === '/lost-legion/'
        ? {viewport:{width:390,height:844}, hasTouch:true}
        : path === '/the-turret/' ? {viewport:{width:640,height:360}, hasTouch:true}
        : (path === '/jollychubby-unit-01/' || path === '/cloud-salon/' || path === '/planet-caldera/' || path === '/just-one-more-push/' || path === '/monkey-business/') ? {viewport:{width:640,height:360}, locale:'en-US', reducedMotion:'reduce'}
        : path === '/skyscraper-launcher/' ? {viewport:{width:640,height:360}, locale:'en-US', reducedMotion:'reduce'}
        : {viewport:{width:900,height:760}});
      const page = await context.newPage();
      page.on('response', r=>{
        const url = new URL(r.url());
        if (url.origin === base && r.status() >= 400 && url.pathname !== '/favicon.ico') failures.push([path,r.status(),url.pathname]);
      });
      if (path === '/cloud-salon/' || path === '/planet-caldera/' || path === '/just-one-more-push/' || path === '/monkey-business/') page.on('console', msg => {
        if (msg.type() === 'error' && /WebGLProgram|shader error|shader compilation/i.test(msg.text()))
          failures.push([path, 'WebGL', msg.text().slice(0,250)]);
      });
      page.on('pageerror', e=>failures.push([path,'JavaScript',e.message.slice(0,220)]));
      try {
        const auth = path === '/travelcanvas/' ? page.waitForResponse(r=>new URL(r.url()).hostname === 'identitytoolkit.googleapis.com' && r.url().includes('accounts:signUp'),{timeout:18000}).then(r=>r.status()).catch(()=>0) : undefined;
        if (path === '/music-playing-yellow-truck/' || path === '/the-knocker-up/') await page.setViewportSize({width: 640, height: 360});
        const r = await page.goto(base+path,{waitUntil:'domcontentloaded',timeout:45000});
        if (!r || r.status()!==200) failures.push([path,'entry',r?.status()]);
        await page.waitForTimeout(650);
        if (path === '/monkey-business/') {
          const timed = {timeout: 60000};
          // The loader hides only after the first frame. The first hiker waits for input.
          await page.locator('#boot').waitFor({...timed, state: 'hidden'});
          await page.locator('#yoink').waitFor(timed);
          await page.keyboard.press('x');
          await page.locator('#count').filter({hasText: 'LOOT: 1'}).waitFor(timed);
          await page.keyboard.press('b');
          await page.locator('body.hoard #stash').waitFor(timed);
          await page.locator('#lang').click(timed);
          await page.locator('html[lang="zh-Hant-TW"] #count').filter({hasText: '戰利品：1'}).waitFor(timed);
          await page.locator('#stash').click(timed);
          await page.locator('body:not(.hoard) #front').waitFor(timed);
        }
        if (path === '/just-one-more-push/') {
          const timed = {timeout: 45000};
          const click = id => page.locator('#' + id).click(timed);
          await page.locator('#loading').waitFor({...timed, state: 'hidden'});
          await click('language');
          await page.locator('#play').filter({hasText: '開始盪鞦韆'}).waitFor(timed);
          await click('language');
          await click('rabbit');
          await click('play');
          await click('release');
          await page.locator('#result h2').filter({hasText: 'Round Trip'}).waitFor(timed);
          await click('again');
          await click('push');
          await click('pause');
          await click('continue');
          await page.locator('#release').waitFor(timed);
        }
        if (path === '/planet-caldera/') {
          const timed = { timeout: 45000 };
          const click = id => page.locator('#' + id).click(timed);
          await click('lang');
          await page.locator('html[lang="zh-Hant"] #start').waitFor(timed);
          await click('guide');
          await page.locator('#heading').filter({ hasText: '戰地手冊' }).waitFor(timed);
          await click('close');
          await click('lang');
          await click('start');
          await page.locator('#hud:not([hidden])').waitFor(timed);
          await page.keyboard.down('Space');
          await page.locator('#p3.cool').waitFor(timed);
          await page.keyboard.up('Space');
          await page.keyboard.press('Escape');
          await click('resume');
          await page.locator('#hud:not([hidden])').waitFor(timed);
        }
        if (path === '/cue-the-sky/') {
          const timed = {timeout: 30000};
          const cue = text => page.waitForFunction(
            phrase => document.getElementById('status').textContent.includes(phrase), text, timed);
          await cue('Ring the bell to begin');
          await page.locator('#bell').click(timed);
          await cue('coax down a star');
          await page.locator('#help').click(timed);
          await page.locator('#go3').click(timed);
          await cue('light the harbour');
          await page.keyboard.press('3');
          await cue('Pull FLASH');
          await page.locator('#rope').click(timed);
          await cue('unlit lantern');
          await page.setViewportSize({width:390, height:844});
          await page.locator('#lang').click(timed);
          await cue('瞄準還沒亮的燈');
          await page.locator('#help').click(timed);
          await page.locator('#go4').click(timed);
          await cue('按鈴，升空');
          await page.locator('#bell').click(timed);
          await cue('讓星星升高');
        }
        if (path === '/cloud-salon/') {
          const timed = {timeout: 45000};
          const click = id => page.locator('#' + id).click(timed);
          await page.locator('#scene[aria-label*="Fluffy Cumulus"]').waitFor(timed);
          await click('props');
          await click('shades');
          await page.locator('#shades[aria-pressed="true"]').waitFor(timed);
          await click('frames');
          await click('beret');
          await page.locator('#frames[aria-pressed="true"]').waitFor(timed);
          await page.locator('#beret[aria-pressed="true"]').waitFor(timed);
          if (await page.locator('#shades').getAttribute('aria-pressed') !== 'false')
            failures.push([path, 'overlapping eyewear']);
          await click('dye');
          await click('pink');
          await page.mouse.click(320, 165);
          const name = page.locator('#cloudName');
          await name.fill('小雲朵 1', timed);
          await name.press('Enter', timed);
          await click('release');
          await page.locator('#scene[aria-label*="Stocky Anvil"]').waitFor(timed);
          if (await name.inputValue() !== '') failures.push([path, 'cloud name carried over']);
          await click('parade');
          await click('lang');
          await page.getByRole('button', {name:'回到沙龍', exact:true}).waitFor(timed);
          if (await page.locator('#countText').textContent() !== '已造型: 1' || await page.locator('#empty').isVisible())
            failures.push([path, 'styled cloud missing from parade']);
          await page.locator('#skyNames').getByText('小雲朵 1', {exact:true}).waitFor(timed);
          await click('back');
          await page.locator('#release:enabled').waitFor(timed);
        }
        if (path === '/jollychubby-unit-01/') {
          const timed = {timeout: 45000};
          const button = name => page.getByRole('button', {name, exact: true});
          await button('Start engine').waitFor(timed);
          await page.keyboard.press('l');
          await button('啟動引擎').waitFor(timed);
          await page.keyboard.press('Enter');
          await button('略過').waitFor(timed);
          if (!(await page.locator('#live').textContent()).includes('雪崩'))
            failures.push([path, 'missing emergency transmission']);
          await page.keyboard.press('Enter');
          await button('暫停').waitFor(timed);
          await page.keyboard.press('q');
          await page.locator('button[data-action="tire"][aria-pressed="true"]').waitFor(timed);
          await page.keyboard.press('p');
          await button('繼續').waitFor(timed);
          await page.keyboard.press('l');
          await button('Resume').waitFor(timed);
          if (await page.locator('#loader').isVisible()) failures.push([path, 'game loading error']);
        }
        if (path === '/skyscraper-launcher/') {
          const timed = {timeout: 45000};
          const status = page.locator('#status');
          const button = name => page.getByRole('button', {name, exact:true});
          // The tap hint is positioned by the first rendered frame at a launchable building.
          const hint = page.locator('#coach');
          await hint.waitFor({state:'visible', ...timed});
          if (await page.title() !== 'Skyscraper Launcher · New Year’s Eve' || !(await button('Daytime').isVisible()))
            failures.push([path, 'missing default New Year’s Eve island']);
          const point = await hint.evaluate(el => [parseFloat(el.style.left), parseFloat(el.style.top)]);
          await page.mouse.click(...point);
          if ((await status.textContent()) !== 'LAUNCHED 1 / 28. HERO LANDMARKS 0 / 5.')
            failures.push([path, 'first launch']);
          await button('Switch to Traditional Chinese').click(timed);
          if (await page.title() !== '摩天大樓發射器 · 跨年夜' || (await status.textContent()) !== '已發射 1 / 28. 地標建築 0 / 5.')
            failures.push([path, 'language switch lost launch']);
          await button('白天').click(timed);
          if (await page.title() !== '摩天大樓發射器' || (await status.textContent()) !== '已發射 0 / 28. 地標建築 0 / 5.')
            failures.push([path, 'daytime should have its own launch count']);
          await button('跨年夜').click(timed);
          if (await page.title() !== '摩天大樓發射器 · 跨年夜' || (await status.textContent()) !== '已發射 1 / 28. 地標建築 0 / 5.')
            failures.push([path, 'return to midnight lost launch']);
          await button('軌道視角').click(timed);
          await button('回到島嶼').waitFor(timed);
          await button('重建城市').click(timed);
          await button('軌道視角').waitFor(timed);
          if ((await status.textContent()) !== '已發射 0 / 28. 地標建築 0 / 5.' || await page.locator('#problem').isVisible())
            failures.push([path, 'rebuild from orbit']);
        }
        if (path === '/the-shootout/') {
          const timed = {timeout: 45000};
          const waitForMode = mode => page.locator('body[data-mode="' + mode + '"]').waitFor(timed);
          const portraits = page.getByRole('radio');
          if (await portraits.count() !== 5) failures.push([path, 'missing animal portraits']);
          await portraits.nth(1).click(timed);
          await page.locator('#lang').click(timed);
          if (await page.locator('#animalName').textContent() !== '小白兔')
            failures.push([path, 'language switch lost the bunny']);
          await page.locator('#time').fill('00:30');
          await page.locator('#start').click(timed);
          await waitForMode('play');
          await page.keyboard.press('Digit4');
          await page.keyboard.down('f');
          await page.waitForTimeout(400);
          await page.keyboard.up('f');
          await page.keyboard.press('p');
          await waitForMode('pause');
          await page.locator('#finish').click(timed);
          await waitForMode('tour');
          await page.locator('#next').click(timed);
          await waitForMode('home');
          if (await portraits.nth(1).getAttribute('aria-checked') !== 'true')
            failures.push([path, 'missing selected character on return']);
        }
        if (path === '/al/') {
          const timed = {timeout: 35000};
          const click = selector => page.locator(selector).click(timed);
          const wait = selector => page.locator(selector).waitFor({state:'visible',...timed});
          await click('#title [data-act="practice"]');
          await wait('#combat .cb-list button[data-command="1"]');
          if (await page.locator('#combat .cb-party .cb-row').count() !== 4)
            failures.push([path,'expected four travelers in practice']);
          await click('#practiceExit');
          await click('#title [data-act="lang"]');
          // The selected button is flanked by decorative star glyphs.
          await page.locator('#opening [data-act="new"]').filter({hasText:'開始新旅程'}).click(timed);
          await click('.map-go');
          for (let i=0; i<3; i++) await click('.talk-panel');
          await wait('#field #objective');
          if (!(await page.locator('#objective').innerText()).includes('去看看那個孩子'))
            failures.push([path,'missing first objective']);
          await click('#objective');
          await wait('.talk-panel .speaker-name');
          const art = await page.evaluate(() => performance.getEntriesByType('resource')
            .filter(r => new URL(r.name).pathname.startsWith('/al/assets/') && r.name.endsWith('.webp')).length);
          if (art < 49) failures.push([path,'incomplete artwork',art]);
        }
        if (path === '/amei/') {
          const timed = {timeout: 35000};
          const ready = text => page.waitForFunction(value => document.querySelector('#live')?.textContent.includes(value), text, timed);
          await page.getByRole('button', {name:'繁體中文', exact:true}).click(timed);
          await page.getByRole('button', {name:'開始遊戲', exact:true}).click(timed);
          await ready('跟阿爸說話');
          await page.keyboard.press('e');
          await ready('今天換妳下去拿米');
          await page.keyboard.press('l');
          await ready('Amei, will you fetch the rice?');
          await page.keyboard.press('Escape');
          await page.getByRole('button', {name:'Resume', exact:true}).click(timed);
          await ready('Amei, will you fetch the rice?');
          const loaded = await page.evaluate(() => performance.getEntriesByType('resource')
            .filter(entry => new URL(entry.name).pathname.startsWith('/amei/art/') && entry.name.endsWith('.webp')).length);
          if (loaded !== 9) failures.push([path, 'expected nine paintings', loaded]);
        }
        if (path === '/fur-street/') {
          const timed = {timeout: 45000};
          const language = page.locator('#stage [data-do="language"]');
          const notice = page.locator('#marketNotice');
          await notice.filter({hasText: 'Nothing in this game constitutes financial or investment advice.'}).waitFor(timed);
          await language.filter({hasText: /^繁$/}).press('Enter', timed);
          await notice.filter({hasText: '亦不構成任何投資或理財建議。'}).waitFor(timed);
          await page.locator('html[lang="zh-TW"] body[data-colors="tw"] h1').filter({hasText: '毛爾街'}).waitFor(timed);
          await page.locator('[data-do="start"]').press('Enter', timed);
          await page.locator('#sheet').waitFor({...timed, state: 'hidden'});
          // The opening salmon stall never produces potatoes, so this quantity is stable.
          await page.locator('#symbol1').press('Enter', timed);
          await page.locator('#buy1').filter({hasText: '進場 1'}).press('Enter', timed);
          await page.locator('#qty1').filter({hasText: /^1$/}).waitFor(timed);
          await language.filter({hasText: /^EN$/}).press('Enter', timed);
          await page.locator('html[lang="en"] body[data-colors="us"] #sellall').press('Enter', timed);
          await page.locator('#qty1').filter({hasText: /^0$/}).waitFor(timed);
        }
        if (path === '/the-turret/') {
          const timed = {timeout: 60000};
          const canvas = page.locator('#surface');
          const gear = page.locator('#options');
          await page.locator('#lang').click(timed);
          await page.getByRole('button', {name: /城堡垛口/}).click(timed);
          await canvas.waitFor(timed);
          // The left siege tower is visible throughout the first shot.
          const field = await canvas.boundingBox(timed);
          await page.mouse.click(field.x + field.width * .305, field.y + field.height * .417);
          await page.waitForFunction(() => /[1-9]/.test(document.querySelector('#count').textContent), undefined, timed);
          for (const [i, title] of ['城堡垛口', 'B-17 機腹砲塔', '方陣快砲', '太空前哨站'].entries()) {
            const view = await canvas.boundingBox(timed);
            const rect = await gear.boundingBox(timed);
            if (!(await canvas.getAttribute('aria-label')).includes(title) ||
                rect.width < 44 || rect.height < 44 || rect.x < view.x + .75 * view.width ||
                rect.y > view.y + .2 * view.height || rect.x + rect.width > view.x + view.width + 1) {
              throw Error('Unexpected post or settings placement for ' + title);
            }
            if (i === 1) await page.keyboard.press('Space');
            if (i === 2) {
              await page.touchscreen.tap(view.x + view.width * .5, view.y + view.height * .68);
            }
            await gear.click(timed);
            if (i < 3) await page.locator('#quick button').nth(i + 1).click(timed);
          }
          await page.locator('#languages button[lang=en]').click(timed);
          await page.locator('#resume').press('Enter', timed);
          await canvas.press('Escape', timed);
          await page.locator('#home').click(timed);
          await page.getByRole('button', {name: /Castle Battlement/}).waitFor(timed);
          if (await page.locator('#fault').isVisible()) throw Error('The Turret display failed');
        }
        if (path === '/borrowed-moon/') {
          const timed = {timeout: 45000};
          const button = name => page.getByRole('button', {name, exact: true});
          await button('繁體中文').press('Enter', timed);
          await button('出發').press('Enter', timed);
          await page.getByRole('slider', {name: '移動月亮'}).waitFor(timed);
          await button('English').press('Enter', timed);
          // Canvas owns pointer events. Drag from the slider's rendered center.
          const moon = await page.getByRole('slider', {name: 'Move the moon'}).boundingBox(timed);
          const sky = await page.locator('canvas').boundingBox(timed);
          const y = moon.y + moon.height / 2;
          await page.mouse.move(moon.x + moon.width / 2, y);
          await page.mouse.down();
          await page.mouse.move(sky.x + sky.width * .88, y, {steps: 6});
          await page.mouse.up();
          await button('Fish 1 · jump').press('Enter', timed);
          await page.locator('#live').filter({hasText: 'Drag the moon left to ride the fish.'}).waitFor(timed);
          await page.keyboard.press('p');
          await button('Resume').press('Enter', timed);
          await button('Undo jump').waitFor(timed);
        }
        if (path === '/the-knocker-up/') {
          const timed = {timeout: 90000};
          // The diamonds flanking title actions also appear in Chromium's
          // computed names. Match the action and its localized DOM text.
          const button = (action, label) => page.locator('#menu button[data-do="' + action + '"]').filter({hasText: label});
          await button('lang', /^繁中$/).press('Enter', timed);
          await button('start', /^上工$/).press('Enter', timed);
          await button('play', /^開始值班$/).waitFor(timed);
          await button('title', /^主畫面$/).press('Enter', timed);
          await button('lang', /^EN$/).press('Enter', timed);
          await button('start', /^Clock in$/i).press('Enter', timed);
          await button('play', /^Begin shift$/).press('Enter', timed);
          await page.locator('#menu').waitFor({...timed, state:'hidden'});
          await page.mouse.move(290, 175);
          await page.keyboard.press('q');
          await button('play', /^Return$/).press('Enter', timed);
          await page.keyboard.press('p');
          await button('play', /^Resume$/).waitFor(timed);
          if (await page.locator('#warning').isVisible()) throw Error('Bell Yard failed to initialize');
        }
        if (path === '/music-playing-yellow-truck/') {
          const timed = {timeout: 90000};
          const button = name => page.getByRole('button', {name, exact:true});
          await page.locator('#splash').waitFor({...timed, state:'hidden'});
          await button('開始比賽').waitFor(timed);
          if (!(await page.title()).includes('暴走垃圾車')) throw Error('Missing zh-TW game title');
          await button('Switch to English (L)').press('Enter', timed);
          await button('Start race').waitFor(timed);
          await page.keyboard.press('l');
          await button('開始比賽').press('Enter', timed);
          await button('暫停比賽').press('Enter', timed);
          await button('繼續比賽').press('Enter', timed);
          await button('暫停比賽').waitFor(timed);
        }
        if (path === '/magnificent-mangalica/') {
          const timed = {timeout: 90000};
          await page.setViewportSize({width: 640, height: 360});
          await page.locator('#load').waitFor({...timed, state: 'hidden'});
          const button = name => page.getByRole('button', {name});
          await button(/^Start in Tokaj$/).waitFor(timed);
          await button(/^繁中$/).press('Enter', timed);
          await button(/^前往托考伊$/).waitFor(timed);
          await button(/^English$/).press('Enter', timed);
          await button(/^Start in Tokaj$/).press('Enter', timed);
          await button(/^Start run/).waitFor(timed);
          await page.keyboard.press('Enter');
          await page.locator('#live', {hasText: /^run$/}).waitFor({...timed, state:'attached'});
          await page.keyboard.press('Space');
          await page.keyboard.press('Escape');
          await button(/^Resume$/).waitFor(timed);
          await page.keyboard.press('Escape');
          await page.locator('#live', {hasText: /^run$/}).waitFor({...timed, state:'attached'});
          if (await page.locator('#load').isVisible()) throw Error(await page.locator('#status').innerText());
        }
        if (path === '/fluffy-gosling/') {
          const timed = {timeout: 90000};
          await page.setViewportSize({width: 390, height: 844});
          const phone = page.locator('#phoneButtons');
          await phone.locator('[data-action="play"]').click(timed);
          await phone.locator('[data-action="next"]').click(timed);
          await phone.locator('[data-action="prev"]').waitFor(timed);
          await phone.locator('[data-action="skip"]').click(timed);
          await page.locator('#pad').waitFor(timed);
          await page.keyboard.press('Escape');
          await phone.locator('[data-action="resume"]').waitFor(timed);
          await page.setViewportSize({width: 640, height: 360});
          await page.locator('#controls [data-action="resume"]').press('Enter', timed);
          await page.locator('#world').waitFor(timed);
          await page.locator('#controls [data-action="pause"]').waitFor(timed);
          if (await page.locator('#status').isVisible()) throw Error(await page.locator('#status').innerText());
        }
        if (path === '/lost-legion/') {
          // Keep the real WebGL battlefield small under SwiftShader. In portrait
          // the labelled orders move below the canvas, into the two-column pad.
          const timed = {timeout: 90000};
          await page.setViewportSize({width: 390, height: 844});
          const pad = page.locator('#pad');
          const order = pad.locator('[data-action="stance2"]');
          await page.locator('#pad [data-action="start"]:enabled, #reload:visible').first().waitFor(timed);
          if (await page.locator('#reload').isVisible()) throw Error(await page.locator('#message').innerText());
          await pad.locator('[data-action="start"]').press('Enter', timed);
          // The first volley unlocks Testudo. A fixed delay is unreliable because
          // the simulation caps the time it advances per frame on slower GPUs.
          await pad.locator('[data-action="stance2"]:enabled').waitFor(timed);
          await order.press('Enter', timed);
          await pad.locator('[data-action="stance2"][aria-pressed="true"]').waitFor(timed);
          await page.keyboard.press('Escape');
          await pad.locator('[data-action="resume"]').waitFor(timed);
          await page.setViewportSize({width: 640, height: 360});
          await page.locator('#buttons [data-action="resume"]').press('Enter', timed);
          await page.locator('#buttons [data-action="stance2"][aria-pressed="true"]').waitFor(timed);
          if (await page.locator('#reload').isVisible()) throw Error(await page.locator('#message').innerText());
        }
        if (path === '/kakapo-adventure/') {
          const timed = {timeout: 60000};
          const press = id => page.locator('#' + id).press('Enter', timed);
          await page.locator('#fieldOpen').waitFor(timed);
          if (await page.locator('#version').textContent() !== 'BUILD 03') failures.push([path,'build number']);
          await press('language');
          await press('fieldOpen');
          await page.locator('#fieldTitle').filter({hasText:'野外圖鑑'}).waitFor(timed);
          await press('plate1');
          await press('pose4');
          await page.locator('#pose4[aria-pressed="true"]').waitFor(timed);
          await press('plate2');
          await page.locator('#angles').waitFor({...timed,state:'hidden'});
          await press('fieldClose');
          await press('begin');
          await page.locator('#comic').waitFor(timed);
          await press('skip');
          await page.locator('#act').filter({hasText:'逃出貨車'}).waitFor(timed);
        }
        if (path === '/that-cake-is-a-bomb/') {
          const timed = {timeout: 25000};
          await page.locator('#loading').waitFor({...timed,state:'hidden'});
          await page.locator('#lang').press('Enter',timed);
          if (await page.locator('#eat span').innerText(timed) !== '吃掉') failures.push([path,'Traditional Chinese']);
          await page.locator('#notes').press('Enter',timed);
          await page.locator('[data-do="slice-0-0"]').press('Enter',timed);
          await page.locator('#flag').press('Enter',timed);
          if (!(await page.locator('#eat').isDisabled())) failures.push([path,'flag protection']);
          await page.locator('#flag').press('Enter',timed);
          await page.locator('#eat').press('Enter',timed);
          await page.waitForFunction(() => document.querySelector('#count b').textContent === '1 / 15', undefined, timed);
        }
        if (path === '/hugger/') {
          const timed = {timeout: 15000};
          const control = id => page.locator('[data-do="' + id + '"]');
          const use = id => control(id).press('Enter', timed);
          await use('lang');
          if (await control('play').innerText(timed) !== '開始') failures.push([path,'Traditional Chinese']);
          await use('play');
          await use('pick.friend.starship');
          if (await control('pick.friend.starship').getAttribute('aria-pressed', timed) !== 'true') {
            failures.push([path,'Starship selection']);
          }
          await use('lang');
          await use('start');
          await page.keyboard.press('Escape');
          await control('resume').waitFor(timed);
          await page.setViewportSize({width:390, height:844});
          await use('resume');
          await use('assist');
          if (await control('assist').getAttribute('aria-pressed', timed) !== 'false') failures.push([path,'side view']);
          await page.keyboard.press('Space');
          await control('again').waitFor(timed);
          await use('home');
          await use('album');
          await page.locator('[data-shot="bear.starship.tumble"]').waitFor(timed);
        }
        if (path === '/motor-defense/') {
          const timed = {timeout: 15000};
          const control = id => page.locator('#control-' + id);
          const use = id => control(id).press('Enter', timed);
          const label = id => control(id).getAttribute('aria-label', timed);
          await use('language');
          if (await label('start') !== '開始防守') failures.push([path, 'Traditional Chinese']);
          await use('language');
          await use('garage');
          if (await label('line4') !== 'Builders') failures.push([path, 'Builders garage']);
          await use('line4');
          await use('close');
          await use('start');
          await use('deploy');
          await use('deploy');
          await use('b3');
          await use('b6');
          if (!(await label('b6')).includes('Mid Motorcycle tier 2')) failures.push([path, 'merge']);
          await use('deploy');
          if (!(await label('deploy')).includes('Mini Excavator')) failures.push([path, 'Builders preview']);
          await use('wave');
          await use('speed');
          if (await label('speed') !== '2×') failures.push([path, 'speed']);
          await use('pause');
          await page.setViewportSize({width:390, height:844});
          await page.waitForFunction(() => {
            const box = document.querySelector('#view').getBoundingClientRect();
            return box.width < box.height;
          }, null, timed);
          await use('resume');
          await page.keyboard.press('p');
          await control('resume').waitFor({state:'attached', ...timed});
        }
        if (path === '/cafe-barrage/') {
          const timed = {timeout: 15000};
          // The canvas mirrors each current control in a keyboard-accessible button.
          const action = key => page.locator('#actions [data-key="' + key + '"]');
          const wait = key => action(key).waitFor({state: 'attached', ...timed});
          await wait('play');
          for (const [index, lang, start] of [
            [1, 'zh-TW', '開始遊戲'], [2, 'ja', 'ゲーム開始'],
            [3, 'zh-CN', '开始游戏'], [0, 'en', 'START GAME']
          ]) {
            await action('lang' + index).press('Enter', timed);
            if (await page.locator('html').getAttribute('lang') !== lang ||
                await action('play').textContent() !== start)
              failures.push([path, 'language and start label', lang]);
          }
          await page.keyboard.press('2');
          await page.locator('#actions [data-key="maid1"][aria-pressed="true"]').waitFor({state: 'attached', ...timed});
          await action('play').press('Enter', timed);
          await wait('pause');
          await page.keyboard.press('Escape');
          await wait('resume');
          await page.keyboard.press('Escape');
          await wait('pause');
          await page.setViewportSize({width: 390, height: 844});
          await wait('bomb');
          await wait('focus');
          // Exercise the painted pause target in portrait playfield coordinates.
          const rect = await page.locator('#game').boundingBox();
          await page.mouse.click(rect.x + rect.width * 505 / 540, rect.y + rect.height * 30 / 880);
          await wait('pause-right');
          await page.keyboard.press('Enter');
          await wait('bomb');
        }
        if (path === '/pet-keeping-international/') {
          await page.emulateMedia({reducedMotion: 'reduce'});
          await page.setViewportSize({width: 390, height: 844});
          const press = selector => page.locator(selector).first().click({timeout: 15000});
          const care = key => press('#actions [data-care="' + key + '"]');
          const wait = selector => page.locator(selector).first().waitFor({timeout: 15000});
          await press('#language');
          await wait('html[lang="zh-TW"] #identity');
          await press('.side [data-open="pets"]');
          await wait('.secret');
          if (await page.locator('[data-pet="panda"]').count()) failures.push([path,'early reveal']);
          await press('#dismiss');
          await page.keyboard.press('l');
          await wait('html[lang="en"] #identity');
          // Advance with ordinary care actions and check both growth dialogs.
          for (let day = 2; day <= 5; day++) {
            await care('feed');
            for (let i=0; i<3; i++) await press('#portion');
            await care('clean');
            for (let i=0; i<5; i++) await press('.clean-spot');
            await care('cuddle');
            await care('sleep');
            for (let i=0; i<3; i++) await press('.sleep-star');
            await page.locator('#clock').filter({hasText:'Day '+day}).waitFor({timeout:15000});
            if (day === 3) await press('#dismiss');
          }
          await press('.unlock[data-pet="panda"]');
          await page.reload({waitUntil:'domcontentloaded'});
          await wait('#setting.bamboo');
          await care('play');
          await wait('.pp-panda .pp-bundle');
          await press('#dismiss');
          await care('cuddle');
          await wait('#actions [data-care="cuddle"] .icon-check');
        }
        if (path === '/saving-daemon/') {
          const control = key => page.locator('button[data-key="' + key + '"]');
          const timed = { timeout: 30000 };
          await control('lang').click(timed);
          await page.getByRole('button', {name: '開始遊戲', exact: true}).waitFor(timed);
          await control('lang').click(timed);
          await control('play').click(timed);
          await control('skip').click(timed);
          await control('pause').waitFor(timed);
          const screen = page.locator('#screen');
          const box = await screen.boundingBox();
          // Sector 1 switch A, measured in logical tiles under the HUD.
          await screen.click({ position: {x: box.width * 176 / 640, y: box.height * 240 / 420}, ...timed });
          await page.locator('#status').filter({hasText:'Flip B'}).waitFor({state:'attached', ...timed});
          await page.keyboard.press('p');
          await control('resume').click(timed);
          await control('pause').waitFor(timed);
        }
        if (path === '/hero-on-demand-01/' || path === '/hero-on-demand-02/') {
          const action = id => page.locator('button[data-action="' + id + '"]');
          const timed = {timeout: 30000};
          await action('lang').click(timed);
          await page.getByRole('button', {name: '開始遊戲', exact: true}).waitFor(timed);
          await action('lang').click(timed);
          await page.getByRole('button', {name: 'START GAME', exact: true}).click(timed);
          await action('skip').click(timed);
          await action('pause').waitFor(timed);
          await page.keyboard.press('p');
          await action('resume').click(timed);
          await action('pause').waitFor(timed);
        }
        if (path === '/dude-make-waves/') {
          const action = id => page.locator('#act-' + id);
          const timed = {timeout: 60000};
          page.on('console', message => {
            if (message.type() === 'error' && /shader|webgl/i.test(message.text()))
              failures.push([path, 'renderer', message.text().slice(0, 260)]);
          });
          await action('lang').click(timed);
          await page.getByRole('button', {name: '衝向大海！', exact: true}).waitFor(timed);
          await action('lang').click(timed);
          await action('turtle4').click(timed);
          await page.locator('#status').filter({hasText: 'ALBINO'}).waitFor({state:'attached', ...timed});
          await action('race').click(timed);
          await action('pause').waitFor(timed);
          await page.keyboard.press('p');
          await action('resume').waitFor(timed);
          await action('home').click(timed);
          await action('race').waitFor(timed);
        }
        if (path === '/dude-im-not-your-sushi/') {
          const action = id => page.locator('#act-' + id);
          const timed = {timeout: 60000};
          page.on('console', message => {
            if (message.type() === 'error' && /shader|webgl/i.test(message.text()))
              failures.push([path, 'renderer', message.text().slice(0, 260)]);
          });
          await action('lang').click(timed);
          await page.getByRole('button', {name: '逆流出發！', exact: true}).waitFor(timed);
          await action('lang').click(timed);
          await action('fish4').click(timed);
          await page.locator('#status').filter({hasText: 'WHITE STURGEON'}).waitFor({state:'attached', ...timed});
          await action('race').click(timed);
          await action('pause').waitFor(timed);
          await page.keyboard.press('p');
          await action('resume').waitFor(timed);
          await action('home').click(timed);
          await action('race').waitFor(timed);
        }
        if (path === '/dude-thats-my-sushi/') {
          const action = id => page.locator('#act-' + id);
          const timed = {timeout: 60000};
          page.on('console', message => {
            if (message.type() === 'error' && /shader|webgl/i.test(message.text()))
              failures.push([path, 'renderer', message.text().slice(0, 260)]);
          });
          await action('lang-zh-Hant').click(timed);
          await page.getByRole('button', {name: '出發！', exact: true}).waitFor(timed);
          await action('lang-ja').click(timed);
          await page.getByRole('button', {name: 'スタート！', exact: true}).waitFor(timed);
          await action('lang-en').click(timed);
          await page.getByRole('button', {name: 'ROLL OUT!', exact: true}).waitFor(timed);
          await action('next').click(timed);
          await page.locator('#status').filter({hasText: 'TAMAGO'}).waitFor({state:'attached', ...timed});
          await action('race').click(timed);
          await action('pause').waitFor(timed);
          await page.keyboard.press('p');
          await action('resume').waitFor(timed);
          await action('choose').click(timed);
          await action('race').waitFor(timed);
        }
        if (path === '/dude-wheres-my-bag/') {
          const action = id => page.locator('#act-' + id);
          const timed = {timeout: 45000};
          page.on('console', message => {
            if (message.type() === 'error' && /shader|webgl/i.test(message.text()))
              failures.push([path, 'renderer', message.text().slice(0, 260)]);
          });
          await action('lang').click(timed);
          await page.getByRole('button', {name: '開始比賽', exact: true}).waitFor(timed);
          await action('lang').click(timed);
          await action('choose').click(timed);
          await action('bag2').click(timed);
          await action('race').click(timed);
          await action('pause').waitFor(timed);
          await page.keyboard.press('p');
          await action('resume').waitFor(timed);
          await action('home').click(timed);
          await action('choose').waitFor(timed);
        }
        if (path === '/holiday-brawl/' || path === '/taiwan-brawl/') {
          const action = id => page.locator('#action-' + id);
          await action('lang').click({timeout: 30000});
          await page.getByRole('button',{name:'開戰！',exact:true}).waitFor({timeout: 10000});
          await action('lang').click();
          if (path === '/taiwan-brawl/') {
            await action('card7').click();
            await action('help').click();
            await action('switchhelp').click();
            await action('back').click();
          }
          await action('card3').click();
          await action('fight').click();
          await action('pause').waitFor({timeout: 30000});
          await page.keyboard.press('Enter');
          await page.keyboard.press('l');
          await action('pause').click();
          await action('opt3').click();
          await action('fight').waitFor({timeout: 10000});
        }
        if (path === '/meeting-the-works-04/') {
          const timed = {timeout: 30000};
          const button = name => page.getByRole('button', { name, exact: true });
          page.on('console', message => {
            if (message.type() === 'error' && /shader|webgl/i.test(message.text()))
              failures.push([path, 'renderer', message.text().slice(0, 260)]);
          });
          await page.locator('#covers .cover').first().click(timed);
          await page.locator('#actions .primary').click(timed);
          await button('Stop').waitFor({state:'visible', ...timed});
          await page.locator('#leave').click(timed);
          await page.locator('#language').click(timed);
          if (await page.locator('#covers strong').last().textContent() !== '聆聽之屋')
            failures.push([path, 'Traditional Chinese cover']);
          await page.locator('#covers .cover').last().click(timed);
          await button('敲門').click(timed);
          await button('進入').click(timed);
          await page.locator('#legend b').filter({hasText:'烏鴉'}).waitFor({state:'visible', ...timed});
          await button('進入').click(timed);
          await button('開窗').click(timed);
          await button('問烏鴉').click(timed);
          await button('我還能再見到麗諾嗎？').click(timed);
          await button('下一扇門').waitFor({state:'visible', ...timed});
        }
        if (path === '/meeting-the-works-03/') {
          const timed = {timeout: 25000};
          const action = name => page.locator('[data-do="' + name + '"]');
          page.on('console', message => {
            if (message.type() === 'error' && /shader|webgl/i.test(message.text()))
              failures.push([path, 'renderer', message.text().slice(0, 260)]);
          });
          await action('train').click(timed);
          if (await action('arrive').isVisible()) await page.keyboard.press('Space');
          // Reeds bob on the water. Hit-test the visible target and click
          // its centre while it is moving, as a player would.
          const keepsake = action('find');
          await keepsake.waitFor({state: 'visible', ...timed});
          await page.waitForFunction(() => {
            const item = document.querySelector('[data-do="find"]');
            if (!item) return false;
            const rect = item.getBoundingClientRect();
            const hit = document.elementFromPoint(rect.x + rect.width / 2, rect.y + rect.height / 2);
            return item.contains(hit);
          }, null, timed);
          const item = await keepsake.boundingBox();
          await page.mouse.click(item.x + item.width / 2, item.y + item.height / 2);
          await page.locator('.rail-meter').filter({hasText:'1/10'}).waitFor(timed);
          await action('home').click(timed);
          await action('chair').click(timed);
          await page.locator('#room').waitFor({state: 'visible', ...timed});
          for (const task of ['task0', 'task1', 'task2', 'task3']) {
            await page.locator('#interface [data-do="' + task + '"]').click(timed);
          }
          await action('go1').click(timed);
          await action('bloom0').click(timed);
          await action('compose').click(timed);
          await action('language').click(timed);
          if ((await page.locator('#interface h2').textContent()) !== '向日葵') failures.push([path, 'language']);
          await action('go2').click(timed);
          // Both easels also compare the paintings. Select the toolbar button by its localized name.
          await page.getByRole('button', {name: '並看', exact: true}).click(timed);
          await action('go3').waitFor({state: 'visible', ...timed});
        }
        if (path === '/meeting-the-works-02/') {
          const inside = page.frameLocator('#player iframe');
          const timed = {timeout: 20000};
          await page.locator('#one').click(timed);
          await inside.locator('#watch').click(timed);
          await inside.locator('#performance').waitFor({state: 'visible', ...timed});
          await page.locator('#other').click(timed);
          await inside.locator('#begin').click(timed);
          await inside.locator('#pass').click(timed);
          await inside.locator('#west').click(timed);
          await inside.locator('#undo').waitFor({state: 'visible', ...timed});
          await page.locator('#back').click(timed);
          await page.locator('#language').click(timed);
          if ((await page.locator('#b2').textContent()) !== '未寫之海') failures.push([path,'language']);
        }
        if (path === '/meeting-the-works-01/') {
          page.on('console', message => {
            if (message.type() === 'error' && /shader|webgl/i.test(message.text()))
              failures.push([path, 'renderer', message.text().slice(0, 260)]);
          });
          await page.locator('[data-do="start"]').click({timeout: 10000});
          await page.locator('#ride #view').waitFor({state: 'visible', timeout: 20000});
          await page.waitForFunction(() => parseFloat(document.querySelector('#progress div').style.width) > 0,
            null, {timeout: 20000});
          if ((await page.locator('#work').textContent()) !== 'Impression, Sunrise')
            failures.push([path, 'opening painting']);
        }
        if(path === '/wdic/') {
          const data = await page.evaluate(async()=>{const r=await fetch('events.json'); return {status:r.status, feed: (await r.json()).generated};});
          if(data.status!==200 || typeof data.feed!=='number') failures.push([path,'live feed',data]);
        }
        if(path === '/travelcanvas/') {
          // Wait for Firebase authentication, without opening or editing any trip.
          const status = await auth;
          if (status !== 200) failures.push([path,'anonymous sign-in',status]);
        }
        if (!(await page.locator('body').innerText()).trim() && !(await page.locator('canvas,iframe,svg,img').count())) failures.push([path,'empty']);
      } catch(e) {failures.push([path,e.message.slice(0,200)]);}
      finally {await context.close();}
    }
  }
  // Check the responsive cover independently of the game canvas.
  // Some mobile decoders completed successfully but returned rippled pixels.
  // Compare 4×3 regional RGB averages to the uncropped Taiwan Brawl master.
  function checkTaiwanArt(img) {
    const ref = [107,80,75, 80,95,107, 116,83,70, 111,84,77,
                 169,116,93, 153,105,86, 159,114,111, 166,102,77,
                 107,74,60, 164,109,83, 181,116,87, 179,97,74];
    const canvas = document.createElement('canvas');
    canvas.width = 480;
    canvas.height = 270;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(img, 0, 0, 480, 270);
    const rgba = ctx.getImageData(0, 0, 480, 270).data;
    const sums = new Uint32Array(ref.length);
    for (let y = 0; y < 270; y++) for (let x = 0; x < 480; x++) {
      const tile = 3 * (Math.floor(y / 90) * 4 + Math.floor(x / 120));
      const p = 4 * (y * 480 + x);
      for (let k = 0; k < 3; k++) sums[tile + k] += rgba[p + k];
    }
    return ref.every((v,i) => Math.abs(v - sums[i] / (120 * 90)) < 10);
  }
  async function checkCover(slug) {
    for (const deviceScaleFactor of [1, 2, 3]) {
      const context = await browser.newContext({
        viewport: {width: 390, height: 844}, deviceScaleFactor, isMobile: true, hasTouch: true
      });
      try {
        const page = await context.newPage();
        for (const path of ['/', '/games/' + slug + '/']) {
          await page.goto(base + path, {waitUntil: 'domcontentloaded'});
          const cover = page.locator(path === '/' ? '[data-project="' + slug + '"] img' : '.detail .work-media img');
          const width = deviceScaleFactor === 1 ? 480 : 960;
          const selected = await cover.evaluate(async img => {
            await img.decode();
            return new URL(img.currentSrc).pathname;
          }, undefined, {timeout: 10000});
          if (!selected.startsWith('/assets/covers/games/' + slug + '.' + width + '.') || !(await cover.isVisible())) {
            failures.push([path, 'mobile cover at ' + deviceScaleFactor + 'x', selected]);
          }
          if (slug === 'taiwan-brawl') {
            if (!await cover.evaluate(checkTaiwanArt)) failures.push([path, 'cover pixels', selected]);
            if (path === '/' && !await cover.evaluate(img =>
              getComputedStyle(img.closest('.work')).webkitTapHighlightColor === 'rgba(0, 0, 0, 0)')) {
              failures.push([path, 'unexpected mobile tap overlay', selected]);
            }
          }
        }
      } finally { await context.close(); }
    }
  }
  try {
    await require('./footer.cjs')(browser, base);
    await checkCover('window-playing-vol-8');
    await checkCover('meeting-the-works-01');
    await checkCover('meeting-the-works-02');
    await checkCover('meeting-the-works-03');
    await checkCover('meeting-the-works-04');
    await checkCover('holiday-brawl');
    await checkCover('taiwan-brawl');
    await checkCover('dude-wheres-my-bag');
    await checkCover('saving-daemon');
    await checkCover('dude-thats-my-sushi');
    await checkCover('dude-im-not-your-sushi');
    await checkCover('dude-make-waves');
    await checkCover('hero-on-demand-01');
    await checkCover('hero-on-demand-02');
    await checkCover('pet-keeping-international');
    await checkCover('cafe-barrage');
    await checkCover('motor-defense');
    await checkCover('hugger');
    await checkCover('that-cake-is-a-bomb');
    await checkCover('kakapo-adventure');
    await checkCover('lost-legion');
    await checkCover('fluffy-gosling');
    await checkCover('magnificent-mangalica');
    await checkCover('music-playing-yellow-truck');
    await checkCover('the-knocker-up');
    await checkCover('borrowed-moon');
    await checkCover('the-turret');
    await checkCover('fur-street');
    await checkCover('amei');
    await checkCover('al');
    await checkCover('the-shootout');
    await checkCover('skyscraper-launcher');
    await checkCover('jollychubby-unit-01');
    await checkCover('cloud-salon');
    await checkCover('cue-the-sky');
    await checkCover('planet-caldera');
    await checkCover('just-one-more-push');
    await checkCover('monkey-business');
    await Promise.all(Array.from({length:3}, () => visit(parallel)));
    await visit(serial);
  } finally {await browser.close();}
  if (failures.length) {console.error(JSON.stringify(failures,null,2));process.exitCode=1;}
  else console.log('Browser checked',new Set(paths).size,'routes');
})().catch(e=>{console.error(e);process.exitCode=1;});
