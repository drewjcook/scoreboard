# The demo that can be opened from a link: the real app with a made-up log, and no server.
#   python3 tools/demo/make.py      puts it together in tools/demo/.out, from public/ as it is now
#   python3 tools/demo/check.py     opens it on a phone's screen and a computer's, and tries a few things
# demo.js is the made-up person and what stands in for the server. start.js opens the app without a passcode.
import base64, os, re, shutil
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(os.path.dirname(HERE)); PUBLIC = os.path.join(ROOT, 'public'); OUT = os.path.join(HERE, '.out')
read = lambda *p: open(os.path.join(*p), encoding='utf-8').read()
def write(name, text):
    p = os.path.join(OUT, name); os.makedirs(os.path.dirname(p), exist_ok=True); open(p, 'w', encoding='utf-8').write(text)
shutil.rmtree(OUT, ignore_errors=True); html = read(PUBLIC, 'index.html')

# every script the app has, but for the passcode and starting up
for f in re.findall(r'<script src="([\w-]+\.js)">', html):
    if f not in ('gate.js', 'main.js'): write(f, read(PUBLIC, f))
write('app.css', read(PUBLIC, 'app.css')); write('demo.js', read(HERE, 'demo.js')); write('start.js', read(HERE, 'start.js'))

def swap(a, b):   # stops if the app's page has changed there, so the demo is never quietly wrong
    global html
    assert html.count(a) == 1, ('Not in public/index.html once any more. Change it here too:', a, html.count(a)); html = html.replace(a, b)
swap('<title>Scoreboard</title>', '<title>Scoreboard demo</title>\n<meta name="claude:search" content="A working demo of Scoreboard, a full-screen phone app for logging lifting, food, sleep, body weight and cardio. It opens on a made-up person\'s log with 14 months of workouts, meals and nights, so every screen and chart is full. You can log sets, add food, drag through days and look at trends. Black screen, flat blocks of strong colour, huge condensed numbers.">')
swap(', viewport-fit=cover', '')
for t in ('<link rel="manifest" href="app.webmanifest">\n', '<link rel="apple-touch-icon" href="icons/180.png">\n', '<link rel="icon" type="image/png" href="icons/192.png">\n', '<script src="gate.js"></script>\n'): swap(t, '')
swap('<script src="preact.js"></script>', '<script src="ask.js"></script>\n<script src="demo.js"></script>\n<script src="preact.js"></script>'); swap('<script src="main.js"></script>', '<script src="start.js"></script>')
swap('Close Scoreboard, open it again and tap Allow when it asks. Or take the photo with the iPhone\u2019s own camera.', 'The camera can\u2019t run in this demo. The real app reads barcodes, labels and photos of food.')
i = html.index('<template id="gate">'); html = html[:i] + html[html.index('</template>', i) + len('</template>\n'):]; write('index.html', html)

# the fonts go inside the stylesheet
font = read(PUBLIC, 'fonts', 'fonts.css')
for n in set(re.findall(r'url\(([\w-]+\.woff2)\)', font)): font = font.replace('url(' + n + ')', 'url(data:font/woff2;base64,' + base64.b64encode(open(os.path.join(PUBLIC, 'fonts', n), 'rb').read()).decode() + ')')
write('fonts/fonts.css', font)

# the app's real question about what was said to the microphone, asked through the page instead of the server
c = read(ROOT, 'src', 'claude.js').replace('export ', ''); a = 'async function ask({ key, home, model, log }'; assert c.count(a) == 1, 'ask() in src/claude.js has changed'
c = c.replace(a, '''async function ask(o, content) {
  for (let again = 0; again < 2; again++) { const got = pick(await o.send(content[0].text)); if (got) return got; }
  throw new Error('odd');
}
async function askWithKey({ key, home, model, log }''')
write('ask.js', '/* What the real app asks Claude, from its server (src/claude.js) */\nwindow.ASK = (() => {\n' + c + '\nreturn { said };\n})();\n')
print('The demo is in', os.path.relpath(OUT))
