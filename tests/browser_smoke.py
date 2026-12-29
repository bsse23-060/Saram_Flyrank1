"""Optional aggregate dashboard browser checks: install Playwright + Chromium."""
from pathlib import Path
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from functools import partial
from threading import Thread
from playwright.sync_api import sync_playwright, expect
import json, os

root=Path(__file__).resolve().parents[1]/'docs'
server=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=root))
Thread(target=server.serve_forever,daemon=True).start()
try:
    with sync_playwright() as p:
        launch={"headless":True}
        if os.getenv('PLAYWRIGHT_CHANNEL'):
            launch["channel"]=os.environ['PLAYWRIGHT_CHANNEL']
        if os.getenv('PLAYWRIGHT_CHROMIUM_EXECUTABLE'):
            launch["executable_path"]=os.environ['PLAYWRIGHT_CHROMIUM_EXECUTABLE']
        browser=p.chromium.launch(**launch)
        page=browser.new_page(viewport={"width":390,"height":844})
        errors=[]
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.goto(f'http://127.0.0.1:{server.server_port}/')
        expect(page.locator('#models tr')).to_have_count(4)
        expect(page.locator('#models tr').first).to_contain_text('random_forest')
        expect(page.locator('#models tr').first).to_contain_text('+50.0 pp')
        expect(page.locator('#summary')).to_contain_text('30,000')
        expect(page.locator('#pairSummary')).to_have_text('5 higher, 0 lower, 0 tied, 0 unavailable.')
        expect(page.locator('#pairDetails')).to_contain_text('Precision at 50: 20 pp higher')
        page.locator('#pairRight').select_option('baseline_rules')
        expect(page.locator('#pairSummary')).to_contain_text('2 unavailable')
        page.locator('#pairRight').select_option('random_forest')
        expect(page.locator('#pairSummary')).to_contain_text('Choose two different models')
        expect(page.locator('#pairDetails li')).to_have_count(0)
        page.locator('#pairRight').select_option('decision_tree')
        page.locator('#template').click()
        custom=json.loads(page.locator('#aggregate').input_value())
        custom['rows']=100
        custom['declining']=20
        custom['models'][0]['roc_auc']=.95
        page.locator('#aggregate').fill(json.dumps(custom))
        page.locator('#apply').click()
        expect(page.locator('#source')).to_contain_text('Custom aggregate')
        expect(page.locator('#summary')).to_contain_text('100 aggregate rows')
        expect(page.locator('#pairSummary')).to_contain_text('4 higher, 1 lower')
        page.locator('#metric').select_option('roc_auc')
        expect(page.locator('#models tr').first).to_contain_text('decision_tree')
        expect(page.locator('#models tr').first).to_contain_text('+32.3 pp')
        custom['records']=[{}]
        page.locator('#aggregate').fill(json.dumps(custom))
        page.locator('#apply').click()
        expect(page.locator('#importError')).to_contain_text('aggregate counts')
        expect(page.locator('#summary')).to_contain_text('100 aggregate rows')
        page.locator('#restore').click()
        expect(page.locator('#source')).to_have_text('Published starter report')
        expect(page.locator('#summary')).to_contain_text('30,000')
        page.locator('#metric').select_option('recall')
        expect(page.locator('#models tr').first).to_contain_text('Unavailable')
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth+1')
        assert not errors, errors
        browser.close()
finally:
    server.shutdown()
    server.server_close()
print('Aggregate dashboard mobile browser flow passed')
