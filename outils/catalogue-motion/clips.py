import subprocess, glob, os, json
FF = glob.glob(r"C:\Users\GSeveN\AppData\Local\Microsoft\WinGet\Packages\Gyan.FFmpeg*\ffmpeg-*\bin\ffmpeg.exe")[0]
H = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(H, "..", "motioncat")
os.makedirs(os.path.join(OUT, "img"), exist_ok=True); os.makedirs(os.path.join(OUT, "vid"), exist_ok=True)
V = {"zs": "XwLf9dXwqyM.mp4", "ss": "UiAMhQj59RE.mp4"}
# id, source, debut (s), duree (s), image (decalage s)
C = [("m01", "zs", 23.4, 2.6, 1.0), ("m02", "zs", 25.9, 2.6, 0.5), ("m03", "zs", 28.3, 2.0, 0.6), ("m04", "zs", 799.3, 3.0, 1.0),
     ("m05", "zs", 2324.5, 2.5, 1.0), ("m06", "zs", 1012.9, 2.5, 0.6), ("m07", "zs", 1244.8, 2.5, 1.0), ("m08", "ss", 132.9, 1.3, 0.4),
     ("m09", "zs", 1021.6, 3.0, 1.4), ("m10", "zs", 2965.3, 2.6, 0.8), ("m11", "zs", 21.1, 1.6, 0.5), ("m12", "ss", 289.0, 1.0, 0.4),
     ("m13", "zs", 2353.8, 3.0, 1.0), ("m14", "zs", 3051.5, 3.5, 2.8), ("m15", "ss", 211.8, 2.5, 1.0), ("m16", "zs", 180.5, 3.0, 1.5),
     ("m17", "zs", 1777.0, 3.0, 1.0), ("m18", "zs", 1456.5, 3.0, 1.0), ("m19", "zs", 101.0, 3.0, 1.0), ("m20", "ss", 290.0, 2.4, 1.0),
     ("m21", "ss", 0.2, 2.8, 1.0), ("m22", "ss", 142.0, 3.0, 1.0), ("m23", "zs", 1449.5, 2.5, 1.0), ("m24", "ss", 984.5, 2.5, 1.0)]
for i, s, t, d, o in C:
    src = os.path.join(H, V[s])
    subprocess.run([FF, "-v", "error", "-y", "-ss", str(t + o), "-i", src, "-frames:v", "1", "-vf", "scale=480:-2", "-q:v", "5", os.path.join(OUT, "img", i + ".jpg")], check=True)
    subprocess.run([FF, "-v", "error", "-y", "-ss", str(t), "-i", src, "-t", str(d), "-an", "-vf", "scale=480:-2", "-c:v", "libx264", "-crf", "30", "-preset", "veryfast", "-pix_fmt", "yuv420p", "-movflags", "+faststart", os.path.join(OUT, "vid", i + ".mp4")], check=True)
subprocess.run([FF, "-v", "error", "-y", "-i", os.path.join(OUT, "img", "m%02d.jpg"), "-vf", "scale=300:-2,tile=6x4:padding=3", os.path.join(H, "posters.jpg")], check=True)
print("ok")
