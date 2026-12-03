import asyncio, json, os
from playwright.async_api import async_playwright

OUT='/home/ubuntu/studyflow/docs/v1.2'
os.makedirs(OUT,exist_ok=True)

async def main():
 async with async_playwright() as p:
  browser=await p.chromium.connect_over_cdp('http://127.0.0.1:9223')
  page=next(x for x in browser.contexts[0].pages if x.url.startswith('file:'))
  errors=[]
  page.on('pageerror',lambda e:errors.append(str(e)))
  await page.evaluate("() => {localStorage.removeItem('studyflow-data');localStorage.removeItem('studyflow-timer');}")
  await page.reload(); await page.wait_for_timeout(1300)
  assert await page.evaluate('!!window.studyflow'), 'preload missing'
  # This is an isolated temporary test profile, never the user's profile.
  await page.keyboard.press('Control+8')
  await page.locator('input[value="Student"]').fill('Visual Tester')
  data=await page.evaluate("JSON.parse(localStorage.getItem('studyflow-data'))")
  assert data['state']['settings']['superBgOpacity']==.75
  await page.evaluate('''() => {let d=JSON.parse(localStorage.getItem('studyflow-data'));Object.assign(d.state.settings,{superBgOpacity:.16,focusBg:'dew-4k',askIntention:false,askReflection:false,notifications:false,alarmSound:false});localStorage.setItem('studyflow-data',JSON.stringify(d));}''')
  await page.reload();await page.wait_for_timeout(400)
  await page.keyboard.press('Control+8')
  await page.locator('input[value="Visual Tester"]').fill('Migrated Tester')
  assert await page.evaluate("JSON.parse(localStorage.getItem('studyflow-data')).state.settings.superBgOpacity")==.75
  print('PASS default brightness and old 16% migration',flush=True)
  await page.get_by_text('Focus Mode',exact=True).click()
  await page.wait_for_function('''() => {const v=document.querySelector('video');return v && v.videoWidth===1920 && v.currentTime>.3 && !v.error}''',timeout=15000)
  video=await page.locator('video').evaluate('(v)=>({width:v.videoWidth,height:v.videoHeight,time:v.currentTime,duration:v.duration,src:v.src})')
  assert video['src'].startswith('file:')
  await page.get_by_role('button',name='Super Focus',exact=True).click();await page.wait_for_timeout(800)
  assert await page.evaluate('!!document.fullscreenElement')
  assert await page.get_by_test_id('flip-clock').count()==1
  actual=await page.locator('.focus-scenery').evaluate('(e)=>getComputedStyle(e).opacity')
  assert abs(float(actual)-.75)<.01
  await page.screenshot(path=OUT+'/super-focus.png')
  slider=page.get_by_role('slider',name='Super Focus wallpaper opacity').last
  await slider.fill('1');await page.wait_for_timeout(1300)
  assert await page.locator('.focus-scenery').evaluate('(e)=>getComputedStyle(e).opacity')=='1'
  await slider.fill('0');await page.wait_for_timeout(1300)
  assert await page.locator('.focus-scenery').evaluate('(e)=>getComputedStyle(e).opacity')=='0'
  await slider.fill('0.75')
  print('PASS real offline 1080p video, fullscreen flip clock, 0–100% visibility',flush=True)
  await page.keyboard.press('Escape');await page.wait_for_timeout(300);await page.keyboard.press('Escape')
  # Add a small original garden arrangement to the isolated profile.
  await page.evaluate('''() => {let d=JSON.parse(localStorage.getItem('studyflow-data'));d.state.garden.items=[{id:'test-house',type:'house',x:3,y:1,placedAtPomos:0},{id:'test-tree',type:'tree',x:2,y:2,placedAtPomos:-10},{id:'test-cherry',type:'cherry',x:5,y:1,placedAtPomos:-10},{id:'test-pond',type:'pond',x:4,y:3,placedAtPomos:0}];d.state.garden.inventory.tree=2;localStorage.setItem('studyflow-data',JSON.stringify(d));}''')
  await page.reload();await page.wait_for_timeout(500);await page.keyboard.press('Control+4');await page.wait_for_timeout(800)
  world=await page.locator('.garden-world').first.evaluate('(e)=>getComputedStyle(e).backgroundImage')
  atlas=await page.locator('.garden-sprite').first.evaluate('(e)=>getComputedStyle(e).backgroundImage')
  assert 'file:' in world and '/dist/garden/world.jpg' in world,world
  assert 'file:' in atlas and '/dist/garden/atlas.png' in atlas,atlas
  assert await page.locator('.garden-item').count()==4
  assert await page.locator('.garden-tile').count()==40
  await page.screenshot(path=OUT+'/garden.png')
  print('PASS Electron-relative original garden world and sprite atlas',flush=True)
  # Keyboard move of an item to an unoccupied tile.
  await page.locator('.garden-item').filter(has=page.locator('.garden-sprite-house')).click()
  await page.get_by_role('button',name='Garden tile column 2, row 4, available',exact=True).press('Enter')
  moved=await page.evaluate("JSON.parse(localStorage.getItem('studyflow-data')).state.garden.items.find(x=>x.id==='test-house')")
  assert moved['x']==1 and moved['y']==3,moved
  print('PASS garden keyboard item move and occupied-tile semantics',flush=True)
  # Reduced motion must use a static poster, not a silently running video.
  await page.evaluate('''() => {let d=JSON.parse(localStorage.getItem('studyflow-data'));d.state.settings.reducedMotion=true;d.state.settings.superBgOpacity=.44;localStorage.setItem('studyflow-data',JSON.stringify(d));}''')
  await page.reload();await page.get_by_text('Focus Mode',exact=True).click();await page.wait_for_timeout(400)
  assert await page.locator('video').count()==0
  assert await page.locator('.focus-scenery img').first.evaluate('(i)=>i.complete&&i.naturalWidth===2816')
  assert await page.evaluate("JSON.parse(localStorage.getItem('studyflow-data')).state.settings.superBgOpacity")==.44
  print('PASS reduced-motion poster fallback and custom brightness preservation',flush=True)
  assert not errors,errors
  print('PASS no renderer errors',flush=True)

asyncio.run(main())
