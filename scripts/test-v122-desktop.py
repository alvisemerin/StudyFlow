#!/usr/bin/env python3
"""Reproduce the reported desktop defects in a disposable profile, never real study data."""
import asyncio
import json
import os
from pathlib import Path
import subprocess
import tempfile
import time
import urllib.request
from playwright.async_api import async_playwright

ROOT = Path(__file__).resolve().parents[1]
VERSION = json.loads((ROOT / 'package.json').read_text())['version']
OUT = Path(os.environ.get('OUT', str(ROOT / f'docs/v{VERSION}'))).expanduser()
PORT = 9228

async def state(page, key='studyflow-data'):
    return await page.evaluate('(key) => JSON.parse(localStorage.getItem(key)).state', key)

async def open_focus(page):
    if await page.get_by_text('Focus Mode', exact=True).is_visible():
        await page.get_by_text('Focus Mode', exact=True).click()
    await page.get_by_test_id('wallpaper-status').wait_for()

async def patch_settings(page, values):
    await page.evaluate('''(values) => {
      const data = JSON.parse(localStorage.getItem('studyflow-data'));
      Object.assign(data.state.settings, values);
      data.state.onboarded = true;
      localStorage.setItem('studyflow-data', JSON.stringify(data));
    }''', values)
    await page.reload()
    await page.wait_for_timeout(400)
    await open_focus(page)

async def check(profile):
    async with async_playwright() as p:
        browser = await p.chromium.connect_over_cdp(f'http://127.0.0.1:{PORT}')
        page = next(x for x in browser.contexts[0].pages if x.url.startswith('file:'))
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))
        await page.wait_for_selector('#root button')
        await page.get_by_role('button', name=f'Settings v{VERSION}', exact=True).click()
        await page.locator('input[value="Student"]').fill('Regression Tester')
        await page.evaluate('''() => {
          const data = JSON.parse(localStorage.getItem('studyflow-data'));
          Object.assign(data.state.settings, {focusMin:45, askIntention:false, askReflection:false,
            notifications:false, alarmSound:false, reducedMotion:false});
          data.state.onboarded = true;
          localStorage.setItem('studyflow-data', JSON.stringify(data));
        }''')
        await page.reload()
        await page.wait_for_timeout(400)
        await page.get_by_role('button', name=f'Settings v{VERSION}', exact=True).click()
        await page.get_by_role('spinbutton', name='Pomodoro focus length', exact=True).fill('15')
        assert (await state(page, 'studyflow-timer'))['remainingMs'] == 900000
        await open_focus(page)
        assert await page.get_by_text('15:00', exact=True).count() > 0
        trigger = page.get_by_role('button', name='Change timer duration', exact=True)
        duration_panel = page.get_by_role('region', name='Timer duration', exact=True)
        assert await duration_panel.count() == 0
        assert await trigger.get_attribute('aria-expanded') == 'false'
        before_position = await trigger.bounding_box()
        await page.screenshot(path=str(OUT / 'focus-clean.png'))
        await trigger.click()
        assert await duration_panel.is_visible()
        after_position = await trigger.bounding_box()
        assert abs(before_position['y'] - after_position['y']) < 1
        editor = page.get_by_role('spinbutton', name='Focus minutes', exact=True)
        assert await editor.is_visible()
        await editor.fill('20')
        await editor.press('Enter')
        assert (await state(page))['settings']['focusMin'] == 20
        assert (await state(page, 'studyflow-timer'))['remainingMs'] == 1200000
        await editor.fill('0')
        await editor.press('Enter')
        assert (await state(page))['settings']['focusMin'] == 20
        await page.screenshot(path=str(OUT / 'focus-controls.png'))
        await trigger.click()
        assert await duration_panel.count() == 0
        await trigger.focus()
        await trigger.press('Enter')
        assert await duration_panel.is_visible()
        await editor.fill('18')
        await page.locator('svg[width="400"]').click(position={'x': 200, 'y': 20})
        assert await duration_panel.count() == 0
        assert (await state(page))['settings']['focusMin'] == 18
        assert (await state(page, 'studyflow-timer'))['remainingMs'] == 1080000
        await trigger.click()
        await editor.fill('20')
        await editor.press('Enter')
        await trigger.focus()
        await trigger.press('Space')
        assert await duration_panel.count() == 0
        assert (await state(page, 'studyflow-timer'))['status'] == 'idle'
        await trigger.press('Enter')
        await page.keyboard.press('Escape')
        assert await duration_panel.count() == 0
        assert await page.get_by_test_id('wallpaper-status').is_visible()
        await trigger.click()
        await page.get_by_role('button', name='Close timer duration', exact=True).click()
        assert await duration_panel.count() == 0
        print('PASS timer-click popover: hidden by default, no layout shift, click toggle, keyboard Enter/Space, outside-click commit, Escape/Close dismissal', flush=True)
        await page.get_by_role('button', name='Start to Focus', exact=True).click()
        await page.wait_for_timeout(250)
        await page.get_by_role('button', name='Pause', exact=True).click()
        captured = await state(page, 'studyflow-timer')
        await page.keyboard.press('Escape')
        await page.get_by_role('button', name=f'Settings v{VERSION}', exact=True).click()
        await page.get_by_role('spinbutton', name='Pomodoro focus length', exact=True).fill('12')
        changed = await state(page, 'studyflow-timer')
        assert changed['remainingMs'] == captured['remainingMs']
        assert changed['durationMs'] == 1200000
        await page.get_by_role('button', name='Reset XP', exact=True).click()
        assert await page.get_by_role('dialog').get_by_role('button', name='Reset XP & level', exact=True).is_disabled()
        await page.get_by_role('dialog').get_by_role('button', name='Cancel', exact=True).click()
        await open_focus(page)
        await page.get_by_role('button', name='Stop', exact=True).click()
        assert (await state(page, 'studyflow-timer'))['remainingMs'] == 720000
        focus_shell = page.locator('.focus-scenery').locator('..')
        assert await focus_shell.get_by_role('button', name='Reset XP', exact=True).count() == 0
        assert await focus_shell.get_by_role('button', name='Reset app', exact=True).count() == 0
        print('PASS real Electron: Settings 45→15, direct editor, invalid input, paused preservation and Settings-only reset protection', flush=True)

        await page.keyboard.press('Escape')
        await page.get_by_role('button', name=f'Settings v{VERSION}', exact=True).click()
        await page.get_by_role('button', name='Set #exam to Teal', exact=True).click()
        await page.get_by_role('button', name='Set #practice to Tomato', exact=True).click()
        colours = (await state(page))['settings']['tagColors']
        assert colours['exam'] == '#22A6A0' and colours['practice'] == '#E5534B'
        await page.reload()
        await page.wait_for_timeout(400)
        assert (await state(page))['settings']['tagColors'] == colours
        print('PASS real Electron: independent tag colours survive reopening', flush=True)

        await open_focus(page)
        await page.get_by_role('button', name='Super Focus', exact=True).click()
        assert await duration_panel.count() == 0
        await trigger.click()
        assert await duration_panel.is_visible()
        await page.keyboard.press('Escape')
        assert await duration_panel.count() == 0
        assert await page.get_by_role('button', name='Exit Super Focus', exact=True).is_visible()
        await page.get_by_role('button', name='Exit Super Focus', exact=True).click()
        print('PASS Super Focus timer-click editor and Escape closes only the editor first', flush=True)

        video_ids = ['dew-4k', 'rain-kissed-live', 'alpine-4k', 'cabin-4k', 'dewdrop', 'cabin-live', 'fireflies', 'tide', 'stargaze', 'aurora']
        for scene_id in video_ids:
            await patch_settings(page, {'focusBg': scene_id, 'reducedMotion': False})
            video = page.locator('.focus-scenery video')
            await page.wait_for_function('''() => {
              const v = document.querySelector('.focus-scenery video');
              return v && v.readyState >= 2 && !v.paused && v.currentTime > 0;
            }''', timeout=15000)
            before = await video.evaluate('(v) => v.currentTime')
            await page.wait_for_timeout(350)
            after = await video.evaluate('(v) => v.currentTime')
            assert after > before or before > 7.6, (scene_id, before, after)
            assert await page.locator('[data-live-scene]').count() == 0
            await page.wait_for_function('() => document.querySelector("[data-testid=wallpaper-status]")?.textContent.includes("playing")', timeout=15000)
            print(f'PASS real Electron video playback: {scene_id}', flush=True)
        await page.screenshot(path=str(OUT / 'live-wallpaper.png'))

        # The same player reaches its native loop boundary without pausing.
        video = page.locator('.focus-scenery video')
        await video.evaluate('(v) => { v.currentTime = v.duration - 0.15; }')
        await page.wait_for_function('() => { const v = document.querySelector(".focus-scenery video"); return v && !v.seeking && v.currentTime > 0 && v.currentTime < 2 && !v.paused; }', timeout=15000)
        await page.emulate_media(reduced_motion='reduce')
        await page.wait_for_timeout(100)
        assert await page.locator('.focus-scenery video').count() == 0
        assert 'system' in await page.get_by_test_id('wallpaper-status').inner_text()
        await page.emulate_media(reduced_motion='no-preference')
        await page.wait_for_function('() => !!document.querySelector(".focus-scenery video")')
        await patch_settings(page, {'reducedMotion': True})
        assert await page.locator('.focus-scenery video').count() == 0
        assert await page.locator('.focus-scenery img').count() == 1
        assert 'still image' in await page.get_by_test_id('wallpaper-status').inner_text()
        await page.get_by_role('button', name='Enable motion', exact=True).click()
        await page.wait_for_function('() => !!document.querySelector(".focus-scenery video")')
        # Deliberately dispatch the media error event to exercise fallback and retry.
        await page.locator('.focus-scenery video').evaluate('(v) => v.dispatchEvent(new Event("error"))')
        assert await page.locator('.focus-scenery img').count() == 1
        await page.get_by_role('button', name='Retry video', exact=True).click()
        await page.wait_for_function('() => document.querySelector(".focus-scenery video")?.currentTime > 0')
        print('PASS native looping, OS/app still fallback, enable motion and simulated media-error retry', flush=True)

        for scene_id in ['bamboo-live']:
            await patch_settings(page, {'focusBg': scene_id, 'reducedMotion': False})
            effect = page.locator('[data-live-scene] i').first
            animation = await effect.evaluate('(el) => getComputedStyle(el).animationName')
            assert animation != 'none', (scene_id, animation)
            await patch_settings(page, {'reducedMotion': True})
            assert await page.locator('[data-live-scene] i').first.evaluate('(el) => getComputedStyle(el).animationName') == 'none'
        print('PASS procedural bamboo animation and pause controls', flush=True)

        # Real destructive operations are restricted to this disposable profile.
        await page.keyboard.press('Escape')
        await page.evaluate('''() => {
          const data = JSON.parse(localStorage.getItem('studyflow-data'));
          data.state.xp = 1234;
          localStorage.setItem('studyflow-data', JSON.stringify(data));
        }''')
        await page.reload()
        await page.wait_for_timeout(400)
        await page.get_by_role('button', name=f'Settings v{VERSION}', exact=True).click()
        before = await state(page)
        await page.get_by_role('button', name='Reset XP', exact=True).click()
        await page.get_by_role('dialog').get_by_role('button', name='Reset XP & level', exact=True).click()
        await page.wait_for_function('() => JSON.parse(localStorage.getItem("studyflow-data")).state.xp === 0')
        after = await state(page)
        assert after['tasks'] == before['tasks'] and after['garden'] == before['garden'] and after['settings'] == before['settings']
        await page.get_by_role('button', name='Reset app', exact=True).click()
        dialog = page.get_by_role('dialog')
        assert await dialog.get_by_role('button', name='Reset app', exact=True).is_disabled()
        await dialog.get_by_role('textbox', name='Type RESET to confirm', exact=True).fill('RESET')
        await page.screenshot(path=str(OUT / 'reset-settings.png'))
        await dialog.get_by_role('button', name='Reset app', exact=True).click()
        await page.wait_for_function('() => JSON.parse(localStorage.getItem("studyflow-data")).state.tasks.length === 0')
        after = await state(page)
        assert after['xp'] == 0 and after['settings']['focusMin'] == 25
        assert (await state(page, 'studyflow-timer'))['remainingMs'] == 1500000
        assert len(list(profile.rglob('backups/*.json'))) >= 2
        assert VERSION in await page.title()
        assert not errors, errors
        print('PASS XP-only reset, typed full reset, automatic backup files and no renderer errors', flush=True)
        (OUT / 'desktop-test-results.json').write_text(json.dumps({'version':VERSION,'result':'passed','timerEditor':'hidden until timer click; toggle, keyboard, outside commit, Close, Escape and Super Focus passed','videoChoicesTested':video_ids,'rendererErrors':errors,'profile':'disposable test profile'}, indent=2) + '\n')


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(prefix=f'studyflow-v{VERSION}-test-') as tmp:
        profile = Path(tmp)
        env = {**os.environ, 'XDG_CONFIG_HOME': str(profile / 'config')}
        with (OUT / 'electron-test.log').open('w') as log:
            process = subprocess.Popen([str(ROOT / 'node_modules/electron/dist/electron'), str(ROOT), '--no-sandbox', '--disable-gpu', f'--remote-debugging-port={PORT}', f'--user-data-dir={profile / "chromium"}'], cwd=ROOT, env=env, stdout=log, stderr=log)
            try:
                for _ in range(100):
                    if process.poll() is not None:
                        raise RuntimeError(f'Electron exited; see {OUT / "electron-test.log"}')
                    try:
                        urllib.request.urlopen(f'http://127.0.0.1:{PORT}/json/version', timeout=1).read()
                        break
                    except Exception:
                        time.sleep(0.1)
                else:
                    raise TimeoutError('Electron debugging endpoint did not become ready')
                asyncio.run(check(profile))
            finally:
                process.terminate()
                try: process.wait(timeout=10)
                except subprocess.TimeoutExpired:
                    process.kill()
                    process.wait()

if __name__ == '__main__':
    main()
