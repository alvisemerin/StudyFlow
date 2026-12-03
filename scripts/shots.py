import asyncio, sys, json
from playwright.async_api import async_playwright

URL = 'http://localhost:4173/'
OUT = '/home/ubuntu/shots'

async def main():
    import os; os.makedirs(OUT, exist_ok=True)
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--autoplay-policy=no-user-gesture-required'])
        pg = await b.new_page(viewport={'width': 1360, 'height': 860}, device_scale_factor=1)
        errs = []
        pg.on('console', lambda m: errs.append(f'{m.type}: {m.text}') if m.type in ('error', 'warning') else None)
        pg.on('pageerror', lambda e: errs.append(f'PAGEERROR: {e}'))
        await pg.goto(URL); await pg.wait_for_timeout(1200)
        # load demo data via store in localStorage? use settings button
        async def shot(name):
            await pg.wait_for_timeout(700)
            await pg.screenshot(path=f'{OUT}/{name}.png')
        await shot('01_tasks')
        steps = sys.argv[1:] or ['all']
        # navigate with ctrl+number
        keys = {'home': 'Control+1'}
        await pg.keyboard.press('Control+8'); await shot('08_settings_key')
        # load demo
        btn = pg.get_by_role('button', name='Load demo')
        if await btn.count():
            await btn.first.click(); await pg.wait_for_timeout(500)
        for i in range(1, 8):
            await pg.keyboard.press(f'Control+{i}')
            await shot(f'{i:02d}_view')
        # click first task row to show detail
        await pg.keyboard.press('Control+2')
        await pg.wait_for_timeout(400)
        print('\n'.join(errs[:40]))
        await b.close()

asyncio.run(main())
