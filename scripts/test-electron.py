import asyncio
from playwright.async_api import async_playwright

async def main():
 async with async_playwright() as p:
  browser=await p.chromium.connect_over_cdp('http://localhost:9223')
  page=next(x for x in browser.contexts[0].pages if x.url.startswith('file:'))
  assert await page.evaluate('!!window.studyflow'),'Electron preload bridge missing'
  await page.add_init_script('''window.__musicElements=[];const RealAudio=window.Audio;window.Audio=function(...args){const a=new RealAudio(...args);window.__musicElements.push(a);return a;};window.Audio.prototype=RealAudio.prototype;''')
  await page.reload(); await page.get_by_text('Focus Mode',exact=True).click()
  await page.get_by_role('button',name='Music & Sound',exact=True).click()
  await page.get_by_role('button',name='Music',exact=True).click()
  for title,slug in [('Rainy Notes','rainy-notes'),('Midnight Library','midnight-library'),('Countryside','countryside'),('Rainy Forest','rainy-forest'),('Chill Lofi','chill-lofi')]:
   await page.get_by_role('button',name='Play '+title,exact=True).click()
   await page.wait_for_function('''slug=>window.__musicElements.some(a=>a.src.includes(slug+'.mp3')&&a.src.startsWith('file:')&&!a.paused&&a.currentTime>0.2&&a.duration>60&&!a.error)''',arg=slug,timeout=12000)
   print('PASS: Electron file:// playback:',title,flush=True)
  await page.get_by_role('button',name='Space ambient',exact=True).click()
  await page.get_by_role('button',name='Play Orbital Drift',exact=True).click()
  await page.wait_for_function('''()=>window.__musicElements.some(a=>a.src.includes('orbital-drift.mp3')&&!a.paused&&a.currentTime>0.2&&a.duration>140&&!a.error)''')
  print('PASS: Electron original space ambient playback',flush=True)
  gate=page.locator('label').filter(has_text='Play only while focusing').locator('button')
  await gate.click(); await page.wait_for_timeout(300)
  assert await page.evaluate('window.__musicElements.filter(a=>a.src).every(a=>a.paused)')
  await gate.click(); await page.wait_for_timeout(300)
  assert await page.evaluate('window.__musicElements.some(a=>a.src&&!a.paused)')
  print('PASS: focus-only audio pauses while timer is idle',flush=True)
  await page.mouse.click(20,120)
  await page.get_by_role('button',name='Super Focus',exact=True).click(); await page.wait_for_timeout(700)
  assert await page.evaluate('!!document.fullscreenElement')
  assert await page.get_by_test_id('flip-clock').count()==1
  await page.keyboard.press('Escape'); await page.wait_for_timeout(300)
  assert await page.get_by_test_id('flip-clock').count()==0
  print('PASS: Electron native fullscreen flip clock and Escape',flush=True)
  print('PASS: local production build and preload bridge',flush=True)

asyncio.run(main())
