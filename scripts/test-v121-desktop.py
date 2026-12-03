import asyncio, json, os
from pathlib import Path
from playwright.async_api import async_playwright

OUT=Path('/home/ubuntu/studyflow/docs/v1.2.1'); OUT.mkdir(parents=True,exist_ok=True)
async def state(page,key='studyflow-data'):
 return await page.evaluate('(k)=>JSON.parse(localStorage.getItem(k)).state',key)
async def main():
 async with async_playwright() as p:
  browser=await p.chromium.connect_over_cdp('http://127.0.0.1:9224')
  page=next(x for x in browser.contexts[0].pages if x.url.startswith('file:'))
  errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  await page.evaluate("()=>{localStorage.removeItem('studyflow-data');localStorage.removeItem('studyflow-timer');}")
  await page.reload();await page.wait_for_timeout(700)
  await page.keyboard.press('Control+8')
  await page.locator('input[value="Student"]').fill('Regression Tester')
  assert await page.evaluate('!!window.studyflow')
  # All data here belongs to the explicitly isolated /tmp test profile.
  await page.evaluate('''()=>{let d=JSON.parse(localStorage.getItem('studyflow-data'));Object.assign(d.state.settings,{focusMin:45,askIntention:false,askReflection:false,notifications:false,alarmSound:false});localStorage.setItem('studyflow-data',JSON.stringify(d));let t=JSON.parse(localStorage.getItem('studyflow-timer'))||{state:{taskId:null,intention:'',round:0,distractions:[],warned:false},version:1};Object.assign(t.state,{mode:'pomodoro',phase:'focus',status:'idle',durationMs:2700000,remainingMs:2700000,endAt:null,resumeAt:null,accumMs:0,phaseStart:null});localStorage.setItem('studyflow-timer',JSON.stringify(t));}''')
  await page.reload();await page.wait_for_timeout(400);await page.keyboard.press('Control+8')
  await page.get_by_role('spinbutton',name='Pomodoro focus length',exact=True).fill('15')
  assert (await state(page,'studyflow-timer'))['remainingMs']==900000
  await page.get_by_text('Focus Mode',exact=True).click()
  assert await page.get_by_text('15:00',exact=True).count()>0
  await page.get_by_role('button',name='Focus length',exact=True).click()
  await page.get_by_role('spinbutton',name='Focus minutes',exact=True).fill('20')
  assert (await state(page))['settings']['focusMin']==20
  assert (await state(page,'studyflow-timer'))['remainingMs']==1200000
  await page.screenshot(path=str(OUT/'focus-length.png'))
  await page.mouse.click(750,100)
  await page.get_by_role('button',name='Start to Focus',exact=True).click();await page.wait_for_timeout(500)
  await page.get_by_role('button',name='Pause',exact=True).click()
  old=await state(page,'studyflow-timer')
  await page.keyboard.press('Escape');await page.keyboard.press('Control+8')
  await page.get_by_role('spinbutton',name='Pomodoro focus length',exact=True).fill('12')
  new=await state(page,'studyflow-timer')
  assert new['remainingMs']==old['remainingMs'] and new['durationMs']==1200000
  await page.get_by_role('button',name='Reset XP',exact=True).click()
  assert await page.get_by_role('dialog').get_by_role('button',name='Reset XP & level',exact=True).is_disabled()
  await page.get_by_role('dialog').get_by_role('button',name='Cancel',exact=True).click()
  await page.get_by_text('Focus Mode',exact=True).click();await page.get_by_role('button',name='Stop',exact=True).click()
  assert (await state(page,'studyflow-timer'))['remainingMs']==720000
  print('PASS Settings 45→15 immediately updates idle Focus; direct Focus editing; paused session preserved; stop uses next length',flush=True)
  await page.keyboard.press('Escape');await page.keyboard.press('Control+8')
  await page.get_by_role('button',name='Set #exam to Teal',exact=True).click()
  await page.get_by_role('button',name='Set #practice to Tomato',exact=True).click()
  colors=(await state(page))['settings']['tagColors'];assert colors['exam']=='#22A6A0' and colors['practice']=='#E5534B'
  await page.get_by_text('Tag colours',exact=True).scroll_into_view_if_needed()
  await page.screenshot(path=str(OUT/'tag-colours.png'))
  await page.reload();await page.wait_for_timeout(400)
  assert (await state(page))['settings']['tagColors']==colors
  spans=page.locator('span').filter(has_text='#exam')
  backgrounds=await spans.evaluate_all('(es)=>es.map(e=>getComputedStyle(e).backgroundColor)')
  assert 'rgb(34, 166, 160)' in backgrounds,backgrounds
  print('PASS independent tag colours persist after reload and render on task chips',flush=True)
  # Seed one imported saved copy, never touch a real user's music files.
  await page.evaluate('''async()=>{let d=JSON.parse(localStorage.getItem('studyflow-data'));d.state.xp=1234;localStorage.setItem('studyflow-data',JSON.stringify(d));localStorage.setItem('studyflow-music',JSON.stringify({version:1,state:{importedTracks:[{id:'imported-reset-test',fileId:'reset-test',title:'Reset test audio',subtitle:'Test fixture',source:'imported',playlist:'my'}],currentTrackId:null,isPlaying:false,loop:false,musicVolume:.7}}));await new Promise((resolve,reject)=>{const r=indexedDB.open('studyflow-music',1);r.onupgradeneeded=()=>{if(!r.result.objectStoreNames.contains('audio-blobs'))r.result.createObjectStore('audio-blobs')};r.onsuccess=()=>{const db=r.result;const tx=db.transaction('audio-blobs','readwrite');tx.objectStore('audio-blobs').put(new Blob(['test audio']),'reset-test');tx.oncomplete=()=>{db.close();resolve()};tx.onerror=()=>reject(tx.error)};r.onerror=()=>reject(r.error)});}''')
  await page.reload();await page.wait_for_timeout(400);await page.keyboard.press('Control+8')
  before=await state(page)
  await page.get_by_role('button',name='Reset XP',exact=True).click()
  dialog=page.get_by_role('dialog')
  await page.keyboard.press('Space')
  assert (await state(page,'studyflow-timer'))['status']=='idle'
  if await page.get_by_role('dialog').count():
   await page.get_by_role('dialog').get_by_role('button',name='Cancel',exact=True).click()
  assert (await state(page))['xp']==1234
  await page.get_by_role('button',name='Reset XP',exact=True).click()
  await page.get_by_role('dialog').get_by_role('button',name='Reset XP & level',exact=True).click()
  await page.wait_for_function("()=>JSON.parse(localStorage.getItem('studyflow-data')).state.xp===0")
  after=await state(page);assert after['tasks']==before['tasks'] and after['garden']==before['garden'] and after['settings']==before['settings']
  assert len((await state(page,'studyflow-music'))['importedTracks'])==1
  print('PASS XP reset/cancel, preserved tasks/garden/preferences/music and automatic backup',flush=True)
  await page.get_by_role('button',name='Reset app',exact=True).click();dialog=page.get_by_role('dialog')
  assert await dialog.get_by_role('button',name='Reset app',exact=True).is_disabled()
  await dialog.get_by_role('textbox',name='Type RESET to confirm',exact=True).fill('RESET')
  await page.screenshot(path=str(OUT/'reset-app.png'))
  await dialog.get_by_role('button',name='Reset app',exact=True).click()
  await page.wait_for_function("()=>JSON.parse(localStorage.getItem('studyflow-data')).state.tasks.length===0")
  after=await state(page);assert after['xp']==0 and after['settings']['focusMin']==25 and after['settings']['name']=='Student' and after['settings']['tagColors']=={}
  timer=await state(page,'studyflow-timer');assert timer['mode']=='pomodoro' and timer['remainingMs']==1500000 and timer['taskId'] is None and timer['round']==0
  assert (await state(page,'studyflow-music'))['importedTracks']==[]
  count=await page.evaluate('''()=>new Promise((resolve,reject)=>{const r=indexedDB.open('studyflow-music',1);r.onsuccess=()=>{const db=r.result;const q=db.transaction('audio-blobs','readonly').objectStore('audio-blobs').count();q.onsuccess=()=>{db.close();resolve(q.result)};q.onerror=()=>reject(q.error)};r.onerror=()=>reject(r.error)})''')
  assert count==0,count
  assert len(list(Path('/tmp/studyflow-121-regression/backups').glob('*.json')))>=2
  await page.reload();await page.wait_for_timeout(500);assert (await state(page))['tasks']==[]
  assert not errors,errors
  print('PASS full reset typed confirmation, complete stores/audio cleanup, backup files, reload persistence and no renderer errors',flush=True)

asyncio.run(main())
