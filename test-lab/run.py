# python run.py KEY [variant|-] [jobs] [parts] : runs the job list over headless Edge processes and waits
import subprocess,sys,os,time
LAB=os.path.dirname(os.path.abspath(__file__)); key=sys.argv[1]; var=sys.argv[2] if len(sys.argv)>2 else "-"; jobs=sys.argv[3] if len(sys.argv)>3 else "drillJobs"; parts=int(sys.argv[4]) if len(sys.argv)>4 else 10
extra=sys.argv[5] if len(sys.argv)>5 else ""
E=r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"
for x in ("jsonl","done","err","info"):
    p=os.path.join(LAB,"out",f"{key}.{x}")
    if os.path.exists(p): os.remove(p)
while key=='swpC' and not os.path.exists(os.path.join(LAB,'go_swpC')): time.sleep(3)   # lets the AI trials go first
# one run at a time on this PC: wait for the lock
LOCK=os.path.join(LAB,"run.lock"); import atexit
while True:
    try: os.close(os.open(LOCK,os.O_CREAT|os.O_EXCL)); break
    except OSError:
        try:
            if time.time()-os.path.getmtime(LOCK)>400: os.remove(LOCK)
        except OSError: pass
        time.sleep(1)
atexit.register(lambda: os.path.exists(LOCK) and os.remove(LOCK))
import shutil as _s
if _s.disk_usage(LAB).free<8e9: sys.exit("less than 8 GB free on the disk: not starting "+key)
pre="" if var=="-" else f"/v/{var}"; ps=[]
for i in range(parts):
    ps.append(subprocess.Popen([E,"--headless=new","--disable-gpu","--no-first-run","--disable-extensions","--disable-background-timer-throttling","--disable-renderer-backgrounding",f"--user-data-dir={os.path.join(LAB,'prof',key+str(i))}","--remote-debugging-port=0",f"http://127.0.0.1:8799{pre}/table/lab.html?key={key}&part={i}&parts={parts}&jobs={jobs}&{extra}"],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL,creationflags=subprocess.IDLE_PRIORITY_CLASS))
t=time.time(); d=os.path.join(LAB,"out",key+".done")
PS=r"$p=Get-CimInstance Win32_Process -Filter \"Name='msedge.exe'\" | ?{$_.Priority -gt 4 -and $_.CommandLine -match 'lab.prof.%s\d'}; $p|%%{try{(Get-Process -Id $_.ProcessId -EA Stop).PriorityClass='Idle'}catch{}}"%key
nextp=t+15
while time.time()-t<10800:
    time.sleep(2)
    os.path.exists(LOCK) and os.utime(LOCK)
    if time.time()>nextp: subprocess.run(["powershell","-NoProfile","-Command",PS],capture_output=True); nextp=time.time()+90
    if os.path.exists(d) and len(open(d).read().split())>=parts: break
for p in ps: subprocess.run(["taskkill","/PID",str(p.pid),"/T","/F"],capture_output=True)
time.sleep(2); import shutil
for i in range(parts): shutil.rmtree(os.path.join(LAB,"prof",key+str(i)),ignore_errors=True)
f=os.path.join(LAB,"out",key+".jsonl"); print(key,"games",sum(1 for _ in open(f,encoding="utf-8")) if os.path.exists(f) else 0,"sec",round(time.time()-t))
e=os.path.join(LAB,"out",key+".err")
if os.path.exists(e): print(open(e).read()[:800])
