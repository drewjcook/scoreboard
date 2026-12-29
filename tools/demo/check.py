# opens the demo on a phone's screen and a computer's: lifting, food, ingredients, the camera button, and Trends. "bad 0" is a pass
import functools, http.server, os, sys, tempfile, threading
from PIL import Image
from playwright.sync_api import sync_playwright
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, '.out')
if not os.path.exists(os.path.join(OUT, 'index.html')): sys.exit('Run tools/demo/make.py first')
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
    def do_GET(self): self.send_error(404) if self.path == '/favicon.ico' else super().do_GET()
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=OUT)); threading.Thread(target=srv.serve_forever, daemon=True).start()
bad = 0
def ok(x, what):
    global bad; bad += not x; print('  ok  ' if x else '  FAIL', what)
photo = os.path.join(tempfile.mkdtemp(), 'plate.jpg'); Image.new('RGB', (600, 800), '#864').save(photo)
with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path=os.environ.get('CHROME_PATH') or None)
    for w, h in ((402, 874), (1200, 800)):
        print(w, h); p = b.new_context(viewport={'width': w, 'height': h}).new_page(); p.set_default_timeout(6000); errs = []; p.on('pageerror', lambda e: errs.append(str(e)))
        p.goto('http://127.0.0.1:%d/index.html' % srv.server_address[1]); p.wait_for_timeout(1500); tab = lambda n: (p.evaluate("n => [...document.querySelectorAll('[data-a=tabs] button')][n].dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 0 }))", n), p.wait_for_timeout(1000)); sheet = lambda: p.inner_text('[data-a=sheet]').replace('\n', ' | ')
        # a lift, put down and picked up
        p.evaluate("[...document.querySelectorAll('[data-a=p0] [data-block]')].find((b) => /Chest/.test(b.innerText)).click()"); p.wait_for_timeout(1500); p.click('[data-a=log]'); p.wait_for_timeout(1500); p.click('[data-a=tuck]'); p.wait_for_timeout(1500); ok('Bench press' in p.inner_text('[data-a=mini]'), 'a set is logged, and the lift goes to the bar'); tab(2)
        # what's in a food, and one more
        p.fill('#food', 'Chicken b'); p.wait_for_timeout(200); p.click('[data-meal="Chicken burrito bowl"] button >> nth=0'); p.wait_for_timeout(900); ok('White rice | 1 cup' in sheet(), 'a food shows what is in it'); p.fill('#mix-add', 'avocado'); p.press('#mix-add', 'Enter'); p.wait_for_timeout(1700); ok('Avocado' in sheet(), 'an ingredient can be added'); p.fill('#mix-add', 'dragonfruit jam'); p.press('#mix-add', 'Enter'); p.wait_for_timeout(1700); ok('only knows a few' in sheet(), 'one it does not know says so'); p.fill('#mix-add', '')
        # the camera button. There is no camera here, so a photo is chosen
        p.click('[aria-label="Estimate the amount from a photo"]'); p.wait_for_timeout(1500)
        with p.expect_file_chooser() as f: p.click('text=Choose one')
        f.value.set_files(photo); p.wait_for_timeout(1500); ok('Blue bowl' in p.inner_text('[data-a=dishAsk]'), 'bowls to pick from'); p.click('[data-a=descBar] >> text=Estimate'); p.wait_for_timeout(1500); ok('look at photos' in sheet(), 'a demo cannot look at photos, and says so'); p.click('text=Leave it as it was'); p.wait_for_timeout(900); ok('Avocado' in sheet(), 'back to the food'); p.click('[data-a=sheet] [aria-label=Close]'); p.wait_for_timeout(900)
        tab(3); t = p.inner_text('[data-a=p3]'); ok('Sets a week' in t and 'Legs' in t, 'Trends is full'); p.screenshot(path=os.path.join(OUT, 'check_%d.png' % w)); ok(not errs, 'no errors: %s' % errs); p.close()
    b.close()
print('bad', bad); sys.exit(bad > 0)
