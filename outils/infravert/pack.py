import os, shutil, json, glob
from PIL import Image
H = os.path.dirname(os.path.abspath(__file__))
EXT = os.path.join(H, 'ext'); OUT = os.path.join(H, 'out')
PR = r'C:\Users\GSeveN\AppData\Local\Temp\vc\pr'
LOGOS = r'C:\Users\GSeveN\AppData\Local\Temp\vc\logos'
AP = os.environ['APPDATA']
LIB = r'C:\Users\GSeveN\Desktop\Violet Cypher\2 - Bibliotheque\Infra-Vert'
# extension
os.makedirs(os.path.join(EXT, 'img', 'looks'), exist_ok=True); os.makedirs(os.path.join(EXT, 'CSXS'), exist_ok=True)
shutil.copy(os.path.join(PR, 'style.css'), EXT)
shutil.copy(os.path.join(LOGOS, 'infravert-128.png'), os.path.join(EXT, 'img', 'logo.png'))
Image.open(os.path.join(LOGOS, 'infravert-128.png')).resize((23, 23), Image.LANCZOS).save(os.path.join(EXT, 'img', 'icon.png'))
shutil.copy(os.path.join(OUT, 'previews', '_original.png'), os.path.join(EXT, 'img', 'sample.png'))
for f in glob.glob(os.path.join(OUT, 'previews', '*.png')):
    k = os.path.splitext(os.path.basename(f))[0]
    if k.startswith('_'): continue
    im = Image.open(f).convert('RGB'); im.thumbnail((240, 135)); im.save(os.path.join(EXT, 'img', 'looks', k + '.jpg'), quality=82)
looks = json.load(open(os.path.join(OUT, 'looks.json'), encoding='utf-8'))
open(os.path.join(EXT, 'looks.js'), 'w', encoding='utf-8', newline='\n').write('window.IV_LOOKS = ' + json.dumps(looks, ensure_ascii=False) + ';\n')
js = open(os.path.join(EXT, 'vert.js'), encoding='utf-8').read().replace('"#7ee0a0"', '"#96be71"').replace('"#0b2416"', '"#10210a"')
open(os.path.join(EXT, 'vert.js'), 'w', encoding='utf-8', newline='\n').write(js)
open(os.path.join(EXT, 'CSXS', 'manifest.xml'), 'w', encoding='utf-8', newline='\n').write('''<?xml version="1.0" encoding="UTF-8"?>
<ExtensionManifest Version="7.0" ExtensionBundleId="com.gseven.infravert" ExtensionBundleVersion="6.1.0" ExtensionBundleName="Infra-Vert"
    xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">
  <ExtensionList>
    <Extension Id="com.gseven.infravert.panel" Version="6.1.0"/>
  </ExtensionList>
  <ExecutionEnvironment>
    <HostList>
      <Host Name="PPRO" Version="[22.0,99.9]"/>
      <Host Name="AEFT" Version="[18.0,99.9]"/>
    </HostList>
    <LocaleList>
      <Locale Code="All"/>
    </LocaleList>
    <RequiredRuntimeList>
      <RequiredRuntime Name="CSXS" Version="9.0"/>
    </RequiredRuntimeList>
  </ExecutionEnvironment>
  <DispatchInfoList>
    <Extension Id="com.gseven.infravert.panel">
      <DispatchInfo>
        <Resources>
          <MainPath>./index.html</MainPath>
          <ScriptPath>./host/vert.jsx</ScriptPath>
        </Resources>
        <Lifecycle>
          <AutoVisible>true</AutoVisible>
        </Lifecycle>
        <UI>
          <Type>Panel</Type>
          <Menu>Infra-Vert</Menu>
          <Geometry>
            <Size><Height>780</Height><Width>360</Width></Size>
            <MinSize><Height>320</Height><Width>260</Width></MinSize>
          </Geometry>
          <Icons>
            <Icon Type="Normal">./img/icon.png</Icon>
            <Icon Type="RollOver">./img/icon.png</Icon>
            <Icon Type="DarkNormal">./img/icon.png</Icon>
            <Icon Type="DarkRollOver">./img/icon.png</Icon>
          </Icons>
        </UI>
      </DispatchInfo>
    </Extension>
  </DispatchInfoList>
</ExtensionManifest>
''')
# installation : extension, LUT (Premiere / After Effects), presets (Lightroom Classic / Camera Raw), bibliotheque (Photoshop, Lightroom mobile)
dst = os.path.join(AP, 'Adobe', 'CEP', 'extensions', 'InfraVert')
if os.path.exists(dst): shutil.rmtree(dst)
shutil.copytree(EXT, dst)
lut = os.path.join(AP, 'Adobe', 'Common', 'LUTs', 'Creative'); os.makedirs(lut, exist_ok=True)
xmp = os.path.join(AP, 'Adobe', 'CameraRaw', 'Settings', 'Infra-Vert'); os.makedirs(xmp, exist_ok=True)
for d in ['LUT (Premiere, After Effects, Photoshop)', 'Presets Lightroom et Camera Raw', 'Apercus']: os.makedirs(os.path.join(LIB, d), exist_ok=True)
for f in glob.glob(os.path.join(OUT, 'cube', '*.cube')):
    shutil.copy(f, lut); shutil.copy(f, os.path.join(LIB, 'LUT (Premiere, After Effects, Photoshop)'))
for f in glob.glob(os.path.join(OUT, 'xmp', '*.xmp')):
    shutil.copy(f, xmp); shutil.copy(f, os.path.join(LIB, 'Presets Lightroom et Camera Raw'))
for f in glob.glob(os.path.join(OUT, 'previews', '*.png')): shutil.copy(f, os.path.join(LIB, 'Apercus'))
print('Infra-Vert installe :', len(glob.glob(os.path.join(lut, 'IV *.cube'))), 'LUT,', len(glob.glob(os.path.join(xmp, '*.xmp'))), 'presets')
