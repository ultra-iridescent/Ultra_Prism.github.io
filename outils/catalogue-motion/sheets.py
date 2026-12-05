import subprocess, sys, os, glob
FF = glob.glob(r"C:\Users\GSeveN\AppData\Local\Microsoft\WinGet\Packages\Gyan.FFmpeg*\ffmpeg-*\bin\ffmpeg.exe")[0]
vid, step, cols, rows = sys.argv[1], float(sys.argv[2]), int(sys.argv[3]), int(sys.argv[4])
start = sys.argv[5] if len(sys.argv) > 5 else None
OFF = sum(float(x) * 60 ** i for i, x in enumerate(reversed(start.split(":")))) if start else 0
dur = sys.argv[6] if len(sys.argv) > 6 else None
w = int(sys.argv[7]) if len(sys.argv) > 7 else 256
out = os.path.splitext(vid)[0] + ("_%s" % start.replace(":", "") if start else "") + "_s%03d.jpg"
vf = ("fps=1/%g," % step) + "scale=%d:-2," % w + \
     "drawtext=fontfile='C\\:/Windows/Fonts/arialbd.ttf':text='%%{pts\\:hms\\:%g}':x=4:y=4:fontsize=%d:fontcolor=yellow:box=1:boxcolor=black@0.7," % (OFF, 14 if w <= 300 else 18) + \
     "tile=%dx%d:padding=3:color=white" % (cols, rows)
cmd = [FF, "-v", "error"] + (["-ss", start] if start else []) + ["-i", vid] + (["-t", dur] if dur else []) + ["-vf", vf, "-q:v", "4", out]

subprocess.run(cmd, check=True)
print(len(glob.glob(out.replace("%03d", "*"))), "planches")
