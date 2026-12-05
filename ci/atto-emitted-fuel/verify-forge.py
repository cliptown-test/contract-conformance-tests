import os, subprocess, tempfile, sys
from pathlib import Path
root=Path(sys.argv[1]).resolve()
driver=Path(__file__).resolve().with_name("emit-recursive.cpp")
cxx=os.environ.get("CXX","g++");opt=os.environ.get("OPT","2")
flags=["-std=c++20","-O"+opt,"-Wall","-Wextra","-Werror","-fsanitize=undefined","-fno-sanitize-recover=all","-I"+str(root/"include")]
with tempfile.TemporaryDirectory() as td:
 t=Path(td);emitter=t/"emitter"
 subprocess.run([cxx,*flags,str(driver),"-o",str(emitter)],check=True,timeout=120)
 cases=0
 for n in [0,1,2,17,128,1024]:
  # Each root costs three steps, subject one. Base literal adds one.
  # Recursive self costs three, subtract costs three plus its two leaves.
  exact=5+12*n
  for fuel,want in [(exact,(0,"42\n","")),(exact-1,(77,"","E_FUEL\n"))]:
   code=subprocess.check_output([str(emitter),str(n),str(fuel)],timeout=10)
   assert code==subprocess.check_output([str(emitter),str(n),str(fuel)],timeout=10)
   src=t/"guest.cpp";exe=t/"guest";src.write_bytes(code)
   subprocess.run([cxx,*flags,str(src),"-o",str(exe)],check=True,timeout=120)
   r=subprocess.run([str(exe)],capture_output=True,text=True,timeout=10)
   if (r.returncode,r.stdout,r.stderr)!=want: raise RuntimeError((n,fuel,want,r.returncode,r.stdout,r.stderr))
   cases+=1
 # Enough fuel, but one more recursive edge exceeds the explicit depth bound.
 src=t/"guest.cpp";exe=t/"guest";src.write_bytes(subprocess.check_output([str(emitter),"1025","100000"],timeout=10))
 subprocess.run([cxx,*flags,str(src),"-o",str(exe)],check=True,timeout=120)
 r=subprocess.run([str(exe)],capture_output=True,text=True,timeout=10)
 if (r.returncode,r.stdout,r.stderr)!=(75,"","E_STACK\n"):raise RuntimeError((r.returncode,r.stdout,r.stderr))
 print(f"EMITTED_FORGE_FUEL_PASS cases={cases+1} compiler={cxx} opt={opt}")
