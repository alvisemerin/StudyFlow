import asyncio, os
from playwright.async_api import async_playwright

URL = 'http://localhost:4173/'
OUT = '/home/ubuntu/shots'

async def main():
    os.makedirs(OUT, exist_ok=True)
    async with async_playwright() as p:
        b = await p.chromium.launch()
        ctx = await b.new_context(viewport={'width': 1360, 'height': 860})
        pg = await ctx.new_page()
        errs = []
        pg.on('pageerror', lambda e: errs.append(f'PAGEERROR: {e}'))
        pg.on('console', lambda m: errs.append(f'{m.type}: {m.text}') if m.type == 'error' else None)
        await pg.goto(URL); await pg.wait_for_timeout(1000)
        # task detail
        await pg.get_by_text('Kinematics numericals').first.click(); await pg.wait_for_timeout(600)
        await pg.screenshot(path=f'{OUT}/10_detail.png')
        # start focus via row play button -> intention popup
        await pg.keyboard.press('Escape')
        await pg.keyboard.press('Space'); await pg.wait_for_timeout(800)
        await pg.screenshot(path=f'{OUT}/11_popup.png')
        # click the start button in modal
        btns = pg.get_by_role('button', name='Start')
        n = await btns.count()
        names = [await btns.nth(i).inner_text() for i in range(n)]
        print('start buttons:', names)
        clicked = False
        for i in range(n):
            t = names[i]
            if 'Start' in t and 'focus' in t.lower():
                await btns.nth(i).click(); clicked = True; break
        if not clicked and n: await btns.last.click()
        await pg.wait_for_timeout(3500)
        await pg.screenshot(path=f'{OUT}/12_focus_running.png')
        # toggle timer mode menu
        tm = pg.get_by_text('Timer Mode')
        if await tm.count():
            await tm.first.click(); await pg.wait_for_timeout(500)
            await pg.screenshot(path=f'{OUT}/13_timer_mode.png')
            await pg.keyboard.press('Escape')
        # close focus view
        await pg.keyboard.press('Escape'); await pg.wait_for_timeout(600)
        await pg.screenshot(path=f'{OUT}/14_running_list.png')
        # garden place an item
        await pg.keyboard.press('Control+4'); await pg.wait_for_timeout(500)
        await pg.get_by_text('Oak Tree').first.click(); await pg.wait_for_timeout(200)
        g = await pg.locator('main div.select-none').first.bounding_box()
        print('garden box', g)
        await pg.mouse.click(g['x'] + 64*2.5, g['y'] + 64*1.5)
        await pg.get_by_text('Wildflowers').first.click(); await pg.wait_for_timeout(200)
        await pg.mouse.click(g['x'] + 64*5.5, g['y'] + 64*2.5)
        await pg.get_by_text('Wildflowers').first.click(); await pg.wait_for_timeout(200)
        await pg.mouse.click(g['x'] + 64*1.5, g['y'] + 64*3.5)
        await pg.wait_for_timeout(500)
        await pg.screenshot(path=f'{OUT}/15_garden.png')
        await pg.keyboard.press('Control+8'); await pg.wait_for_timeout(500)
        await pg.screenshot(path=f'{OUT}/16_settings.png')
        # mini
        mp = await ctx.new_page(); await mp.set_viewport_size({'width': 300, 'height': 64})
        await mp.goto(URL + '#mini'); await mp.wait_for_timeout(800)
        await mp.screenshot(path=f'{OUT}/17_mini.png')
        print('\n'.join(errs[:30]) or 'no errors')
        await b.close()

asyncio.run(main())
