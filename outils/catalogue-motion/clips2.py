import subprocess, glob, os
FF = glob.glob(r"C:\Users\GSeveN\AppData\Local\Microsoft\WinGet\Packages\Gyan.FFmpeg*\ffmpeg-*\bin\ffmpeg.exe")[0]
H = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(H, "..", "motioncat")
V = {"zc": "v_-k03KXcQeso.mp4", "za": "v_CNexDY64L1I.mp4", "s1": "v_lVa7a74piHc.mp4", "s2": "v_I5UShFBtgK0.mp4"}
def t(s):
    p = [float(x) for x in s.split(":")]; return p[0] * 60 + p[1] if len(p) == 2 else p[0]
C = [("m25", "zc", "2:04.6", 3.2, 1.2), ("m26", "zc", "3:45.4", 1.6, 0.4), ("m27", "zc", "3:53.3", 3.0, 1.0), ("m28", "zc", "0:10.8", 4.0, 2.5),
     ("m29", "zc", "1:30.6", 2.2, 1.0), ("m30", "zc", "0:32.9", 3.0, 1.0), ("m31", "zc", "1:33", 1.5, 0.5), ("m32", "zc", "5:49.3", 1.2, 0.4),
     ("m33", "zc", "5:31", 3.0, 1.5), ("m34", "zc", "23:07", 3.5, 2.0), ("m35", "zc", "26:13.2", 1.8, 0.6), ("m36", "zc", "0:29.9", 1.2, 0.4),
     ("m37", "za", "0:00.6", 6.0, 4.8), ("m38", "za", "0:51.4", 2.0, 0.8), ("m39", "za", "1:35", 3.0, 1.2), ("m40", "za", "1:07.9", 2.5, 0.3),
     ("m41", "za", "1:11", 3.0, 1.0), ("m42", "za", "2:00.5", 2.5, 0.9), ("m43", "za", "4:00.8", 3.0, 1.5), ("m44", "za", "7:05", 3.0, 1.0),
     ("m45", "s2", "0:09.4", 4.0, 2.4), ("m46", "s2", "0:08", 2.0, 1.0), ("m47", "s1", "2:41", 3.0, 1.2), ("m48", "s2", "2:07.4", 1.6, 0.5),
     ("m49", "s2", "2:38", 3.0, 1.2), ("m50", "s2", "3:12.8", 4.0, 1.5), ("m51", "s2", "4:27.5", 1.2, 0.5), ("m52", "s2", "6:40", 3.5, 2.0),
     ("m53", "s2", "8:42.4", 2.8, 1.0), ("m54", "s2", "5:56", 3.0, 1.2), ("m55", "s1", "1:36.9", 2.5, 1.6), ("m56", "s1", "7:44.3", 2.5, 1.3),
     ("m57", "s2", "11:02", 3.0, 1.5), ("m58", "s1", "0:46", 3.0, 2.0)]
for i, s, st, d, o in C:
    src = os.path.join(H, V[s]); a = t(st)
    subprocess.run([FF, "-v", "error", "-y", "-ss", str(a + o), "-i", src, "-frames:v", "1", "-vf", "scale=480:-2", "-q:v", "5", os.path.join(OUT, "img", i + ".jpg")], check=True)
    subprocess.run([FF, "-v", "error", "-y", "-ss", str(a), "-i", src, "-t", str(d), "-an", "-vf", "scale=480:-2", "-c:v", "libx264", "-crf", "30", "-preset", "veryfast", "-pix_fmt", "yuv420p", "-movflags", "+faststart", os.path.join(OUT, "vid", i + ".mp4")], check=True)
subprocess.run([FF, "-v", "error", "-y", "-start_number", "25", "-i", os.path.join(OUT, "img", "m%02d.jpg"), "-vf", "scale=300:-2,tile=6x6:padding=3", os.path.join(H, "posters2.jpg")], check=True)
print("ok")
