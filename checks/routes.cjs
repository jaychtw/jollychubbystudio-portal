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
  const queue = [...new Set(paths)];
  async function visit() {
    for (let path; (path = queue.shift());) {
      const context = await browser.newContext({viewport:{width:900,height:760}});
      const page = await context.newPage();
      page.on('response', r=>{
        const url = new URL(r.url());
        if (url.origin === base && r.status() >= 400 && url.pathname !== '/favicon.ico') failures.push([path,r.status(),url.pathname]);
      });
      page.on('pageerror', e=>failures.push([path,'JavaScript',e.message.slice(0,220)]));
      try {
        const auth = path === '/travelcanvas/' ? page.waitForResponse(r=>new URL(r.url()).hostname === 'identitytoolkit.googleapis.com' && r.url().includes('accounts:signUp'),{timeout:18000}).then(r=>r.status()).catch(()=>0) : undefined;
        const r = await page.goto(base+path,{waitUntil:'domcontentloaded',timeout:45000});
        if (!r || r.status()!==200) failures.push([path,'entry',r?.status()]);
        await page.waitForTimeout(650);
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
        }
      } finally { await context.close(); }
    }
  }
  try {
    await checkCover('window-playing-vol-8');
    await checkCover('meeting-the-works-01');
    await checkCover('meeting-the-works-02');
    await checkCover('meeting-the-works-03');
    await checkCover('meeting-the-works-04');
    await checkCover('holiday-brawl');
    await checkCover('taiwan-brawl');
    await Promise.all(Array.from({length:3},visit));
  } finally {await browser.close();}
  if (failures.length) {console.error(JSON.stringify(failures,null,2));process.exitCode=1;}
  else console.log('Browser checked',new Set(paths).size,'routes');
})().catch(e=>{console.error(e);process.exitCode=1;});
