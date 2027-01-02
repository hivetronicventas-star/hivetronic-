"""Agrega la voz "tito" a scripts/render_video.py de la habilidad videos-negocios-3d.
Uso: python3 poner_voz_tito.py /ruta/copia-de-la-habilidad   (no hace nada si ya la tiene)"""
import sys
p = sys.argv[1] + "/scripts/render_video.py"
s = open(p, encoding="utf-8").read()
if "VOCES" in s:
    print("la voz tito ya estaba"); sys.exit()
bloque = '''VOCES = {"tito": dict(mezcla={"em_alex": .5, "em_santa": .4, "am_michael": .1}, vel=1.12, tono=.98,
    filtro="equalizer=f=150:t=q:w=1:g=3,highshelf=f=7000:g=-3,aecho=0.8:0.5:25:0.08,acompressor=threshold=-18dB:ratio=3")}

def procesar_voz(a, sr, pr):
    t = pr["tono"]; af = f"asetrate={int(sr * t)},aresample={SR},atempo={1 / t:.5f}," + pr["filtro"]
    r = subprocess.run(["ffmpeg", "-v", "error", "-f", "f32le", "-ar", str(sr), "-ac", "1", "-i", "-", "-af", af, "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"],
                       input=a.tobytes(), capture_output=True, check=True)
    return np.frombuffer(r.stdout, np.float32).copy()

def tts_lines('''
def cambiar(s, a, b):
    if s.count(a) != 1: sys.exit("ERROR: render_video.py cambio; poner la voz tito a mano. No encontre: " + a)
    return s.replace(a, b)
s = cambiar(s, "def tts_lines(", bloque)
s = cambiar(s, "k = Kokoro(m, v); out = []\n", '''k = Kokoro(m, v); out = []
    pr = VOCES.get(voice)
    if pr:
        voice = sum(k.get_voice_style(n) * w for n, w in pr["mezcla"].items()).astype(np.float32); speed *= pr["vel"]
''')
s = cambiar(s, '''        a = np.asarray(a, np.float32)
        if sr != SR''', '''        a = np.asarray(a, np.float32)
        if pr: a = procesar_voz(a, sr, pr); sr = SR
        if sr != SR''')
s = cambiar(s, 'g.get("voz", "em_santa")', 'g.get("voz", "tito")')
open(p, "w", encoding="utf-8").write(s); print("voz tito agregada")
