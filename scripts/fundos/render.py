import base64,subprocess,time,sys,os
from playwright.sync_api import sync_playwright
srv=subprocess.Popen(['python3','-m','http.server','8772'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1)
os.makedirs('out',exist_ok=True)
try:
  with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']);pg=b.new_page(viewport={'width':1296,'height':2304})
    pg.on('pageerror',lambda e:print('ERR',e));pg.on('console',lambda m:print(m.text) if m.type=='error' else None)
    pg.goto('http://localhost:8772/r.html');pg.wait_for_function('window.NAMES',timeout=60000)
    for n in (sys.argv[1:] or pg.evaluate('NAMES')):
      t=time.time();u=pg.evaluate('n=>render(n)',n);open(f'out/{n}.jpg','wb').write(base64.b64decode(u.split(',')[1]));print(n,round(time.time()-t,1),os.path.getsize(f'out/{n}.jpg'))
finally:srv.kill()
