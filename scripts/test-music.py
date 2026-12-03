import asyncio,os
from playwright.async_api import async_playwright

OUT='/home/ubuntu/studyflow/docs/v1.1'
async def main():
 async with async_playwright() as p:
  browser=await p.chromium.launch(args=['--autoplay-policy=no-user-gesture-required'])
  page=await browser.new_page(viewport={'width':1440,'height':900}); errors=[]
  await page.add_init_script('''window.__musicElements=[];const RealAudio=window.Audio;window.Audio=function(...args){const a=new RealAudio(...args);window.__musicElements.push(a);return a;};window.Audio.prototype=RealAudio.prototype;''')
  page.on('pageerror',lambda e:errors.append(str(e)))
  page.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
  await page.goto('http://localhost:4173/'); await page.get_by_text('Focus Mode',exact=True).click()
  await page.get_by_role('button',name='Music & Sound',exact=True).click()
  await page.get_by_role('button',name='Music',exact=True).click()
  await page.get_by_role('button',name='Play Rainy Notes',exact=True).click()
  await page.wait_for_timeout(2200)
  audio=await page.evaluate('''()=>window.__musicElements.map(a=>({src:a.src,paused:a.paused,time:a.currentTime,duration:a.duration,error:a.error?.code}))''')
  assert any(not a['paused'] and a['time']>0 and a['duration']>140 for a in audio),audio
  print('PASS: built-in original music loads and plays')
  await page.get_by_role('slider',name='Music progress').fill('60')
  await page.wait_for_timeout(300)
  audio=await page.evaluate('''()=>window.__musicElements.find(a=>a.src)?.currentTime''')
  assert audio>=60,audio
  await page.get_by_role('button',name='Enable loop',exact=True).click()
  assert await page.evaluate('''()=>window.__musicElements.find(a=>a.src)?.loop''')
  await page.get_by_role('slider',name='Music volume').fill('0.4')
  await page.get_by_role('slider',name='Master volume').fill('0.5')
  vol=await page.evaluate('''()=>window.__musicElements.find(a=>a.src)?.volume''')
  assert abs(vol-.2)<.01,vol
  print('PASS: seeking, loop and combined music/master volume')
  await page.screenshot(path=OUT+'/music-library.png')
  # Close the mixer without stopping playback.
  await page.mouse.click(30,100); await page.wait_for_timeout(800)
  assert not await page.evaluate('''()=>window.__musicElements.find(a=>a.src)?.paused''')
  await page.keyboard.press('m'); await page.wait_for_timeout(400)
  assert await page.evaluate('''()=>window.__musicElements.find(a=>a.src)?.paused''')
  await page.keyboard.press('m'); await page.wait_for_timeout(400)
  assert not await page.evaluate('''()=>window.__musicElements.find(a=>a.src)?.paused''')
  print('PASS: closing library keeps music playing; M toggles audio')
  await page.get_by_role('button',name='Sound On',exact=True).click()
  await page.get_by_role('button',name='Music',exact=True).click()
  await page.get_by_role('button',name='Space ambient',exact=True).click()
  await page.get_by_role('button',name='Play Orbital Drift',exact=True).click()
  await page.wait_for_timeout(1200)
  assert await page.evaluate('''()=>window.__musicElements.some(a=>a.src.includes('orbital-drift')&&!a.paused&&a.currentTime>0)''')
  await page.locator('input[type="file"]').set_input_files('/home/ubuntu/studyflow/public/music/midnight-library.mp3')
  await page.get_by_role('button',name='Play midnight library',exact=True).wait_for()
  await page.get_by_role('button',name='Play midnight library',exact=True).click(); await page.wait_for_timeout(1200)
  assert await page.evaluate('''()=>window.__musicElements.some(a=>a.src.startsWith('blob:')&&!a.paused&&a.currentTime>0)''')
  print('PASS: import stores audio in IndexedDB and plays local blob')
  await page.reload(); await page.get_by_text('Focus Mode',exact=True).click()
  # Global play flag is intentionally not persisted; request a user gesture.
  await page.get_by_role('button',name='Music & Sound',exact=True).click()
  await page.get_by_role('button',name='Music',exact=True).click()
  await page.get_by_role('button',name='My tracks',exact=True).click()
  await page.get_by_role('button',name='Play midnight library',exact=True).click(); await page.wait_for_timeout(1200)
  assert await page.evaluate('''()=>window.__musicElements.some(a=>a.src.startsWith('blob:')&&!a.paused&&a.currentTime>0)''')
  print('PASS: imported music survives app reload')
  await page.get_by_role('button',name='Remove midnight library',exact=True).click()
  await page.wait_for_timeout(300)
  assert await page.get_by_role('button',name='Play midnight library',exact=True).count()==0
  print('PASS: imported file removal')
  assert not errors,errors
  print('PASS: no browser errors during music playback/import')
  await browser.close()

asyncio.run(main())
