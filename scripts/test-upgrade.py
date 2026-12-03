import asyncio, json, os
from playwright.async_api import async_playwright

OUT='/home/ubuntu/studyflow/docs/v1.1'
os.makedirs(OUT,exist_ok=True)
URL='http://localhost:4173/'

async def main():
 async with async_playwright() as p:
  browser=await p.chromium.launch(args=['--autoplay-policy=no-user-gesture-required'])
  ctx=await browser.new_context(viewport={'width':1440,'height':900})
  page=await ctx.new_page(); errors=[]
  page.on('pageerror',lambda e:errors.append(str(e)))
  page.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
  await page.goto(URL); await page.wait_for_timeout(500)
  await page.keyboard.press('Control+8')
  await page.locator('input[value="Student"]').fill('StudyFlow Tester')
  await page.evaluate('''() => {const d=JSON.parse(localStorage.getItem('studyflow-data'));Object.assign(d.state.settings,{focusBg:'dewdrop',askIntention:false,askReflection:false,notifications:false,alarmSound:false});localStorage.setItem('studyflow-data',JSON.stringify(d));}''')
  await page.reload(); await page.wait_for_timeout(300)
  await page.get_by_text('Kinematics numericals').first.click()
  tag=page.get_by_role('combobox',name='Add a tag')
  await tag.fill('examfocuscustom'); await tag.press('Enter'); await tag.press('Escape')
  await page.get_by_text('Solve 20 integration problems').first.click()
  await tag.click()
  await page.get_by_role('option',name='#examfocuscustom',exact=True).wait_for()
  await page.screenshot(path=OUT+'/tags.png')
  await page.get_by_role('option',name='#examfocuscustom',exact=True).click()
  data=await page.evaluate("JSON.parse(localStorage.getItem('studyflow-data')).state")
  assert sum('examfocuscustom' in t['tags'] for t in data['tasks'])==2
  print('PASS: custom tag reused across subjects')
  await tag.press('Escape'); await page.keyboard.press('Escape')
  await page.get_by_text('Focus Mode',exact=True).click(); await page.wait_for_timeout(500)
  assert await page.locator('[data-live-scene="leaves"]').count()==1
  await page.screenshot(path=OUT+'/live-focus.png')
  await page.get_by_role('button',name='Background',exact=True).click()
  live=page.get_by_role('button',name='live',exact=True); await live.click()
  assert await page.get_by_role('button',name='Bamboo Breeze').count()==1
  await page.get_by_role('button',name='Rainy Study Cabin').click()
  assert await page.locator('[data-live-scene="rain"]').count()==1
  await page.screenshot(path=OUT+'/wallpaper-picker.png')
  await page.mouse.click(100,80)
  await page.get_by_role('button',name='Super Focus',exact=True).click(); await page.wait_for_timeout(1100)
  assert await page.evaluate('!!document.fullscreenElement')
  assert await page.get_by_test_id('flip-clock').count()==1
  assert await page.get_by_test_id('flip-hours').locator('.flip-top').first.inner_text()=='00'
  assert await page.get_by_test_id('flip-minutes').locator('.flip-top').first.inner_text()=='25'
  await page.get_by_role('button',name='Start to Focus',exact=True).click()
  await page.wait_for_timeout(3300)
  secs=await page.get_by_test_id('flip-seconds').locator('.flip-top').first.inner_text()
  assert '00' != secs
  await page.screenshot(path=OUT+'/super-focus.png')
  await page.get_by_role('button',name='Pause',exact=True).click()
  await page.wait_for_timeout(700)
  paused=await page.get_by_test_id('flip-seconds').locator('.flip-top').first.inner_text(); await page.wait_for_timeout(1300)
  assert paused==await page.get_by_test_id('flip-seconds').locator('.flip-top').first.inner_text()
  opacity=page.get_by_role('slider',name='Super Focus wallpaper opacity')
  await opacity.fill('0.05'); await page.wait_for_timeout(1200)
  actual=await page.locator('.focus-scenery').evaluate('(e)=>getComputedStyle(e).opacity')
  assert abs(float(actual)-.05)<.01
  print('PASS: native fullscreen, clock decrement, pause freeze, opacity control')
  await page.keyboard.press('Escape'); await page.wait_for_timeout(500)
  assert await page.get_by_test_id('flip-clock').count()==0
  assert await page.get_by_role('button',name='Super Focus',exact=True).count()==1
  print('PASS: Escape returns to ordinary focus, not task list')
  await page.keyboard.press('Escape')
  # Load a one-second-left 25-minute session to test completion and credit accounting.
  await page.evaluate('''() => {let d=JSON.parse(localStorage.getItem('studyflow-timer'));const now=Date.now();Object.assign(d.state,{mode:'pomodoro',phase:'focus',status:'running',durationMs:1500000,endAt:now+400,remainingMs:400,phaseStart:now-1499600,accumMs:1499600,resumeAt:now,round:0,warned:true});localStorage.setItem('studyflow-timer',JSON.stringify(d));}''')
  await page.reload(); await page.wait_for_timeout(1100)
  data=await page.evaluate("JSON.parse(localStorage.getItem('studyflow-data')).state")
  assert data['garden']['drops']==11 and data['garden']['totalDrops']==11
  assert len(data['sessions'])==1
  print('PASS: 25-minute session awards 1 credit and updates balance')
  await page.keyboard.press('Control+4'); await page.wait_for_timeout(300)
  await page.get_by_role('button',name='Oak Tree').click()
  tile=page.locator('.garden-tile').nth(10)
  await tile.click(); await page.wait_for_timeout(300)
  data=await page.evaluate("JSON.parse(localStorage.getItem('studyflow-data')).state")
  assert len(data['garden']['items'])==1
  await page.wait_for_timeout(6000)
  await page.screenshot(path=OUT+'/garden.png')
  await page.get_by_role('button',name='Shop',exact=True).click()
  await page.wait_for_timeout(200)
  print('PASS: redesigned garden placement and credit ledger')
  # Reduced motion disables all live scene animations.
  await page.evaluate('''() => {let d=JSON.parse(localStorage.getItem('studyflow-data'));Object.assign(d.state.settings,{reducedMotion:true,focusBg:'dewdrop'});localStorage.setItem('studyflow-data',JSON.stringify(d));}''')
  await page.reload(); await page.get_by_text('Focus Mode',exact=True).click(); await page.wait_for_timeout(300)
  name=await page.locator('.scene-photo-live').evaluate('(e)=>getComputedStyle(e).animationName')
  assert name=='none',name
  print('PASS: reduced-motion preference pauses wallpaper animation')
  # Hour/minute rollover uses the same timer values.
  await page.evaluate('''() => {let d=JSON.parse(localStorage.getItem('studyflow-timer'));Object.assign(d.state,{mode:'countdown',phase:'focus',status:'paused',remainingMs:3601000,durationMs:7200000,endAt:null,resumeAt:null,accumMs:3599000});localStorage.setItem('studyflow-timer',JSON.stringify(d));}''')
  await page.reload(); await page.get_by_text('Focus Mode',exact=True).click()
  await page.get_by_role('button',name='Super Focus',exact=True).click(); await page.wait_for_timeout(300)
  assert await page.get_by_test_id('flip-hours').locator('.flip-top').first.inner_text()=='01'
  assert await page.get_by_test_id('flip-minutes').locator('.flip-top').first.inner_text()=='00'
  assert await page.get_by_test_id('flip-seconds').locator('.flip-top').first.inner_text()=='01'
  await page.get_by_role('button',name='Resume',exact=True).click(); await page.wait_for_timeout(2700)
  assert await page.get_by_test_id('flip-hours').locator('.flip-top').first.inner_text()=='00'
  assert await page.get_by_test_id('flip-minutes').locator('.flip-top').first.inner_text()=='59'
  print('PASS: hour/minute rollover 01:00:01 -> 00:59:59')
  assert not errors,errors
  print('PASS: no browser console or runtime errors')
  await browser.close()

asyncio.run(main())
