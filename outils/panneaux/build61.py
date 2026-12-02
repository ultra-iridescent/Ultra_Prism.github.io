import os, shutil
from PIL import Image
PR = r'C:\Users\GSeveN\AppData\Local\Temp\vc\pr'
OUT = r'C:\Users\GSeveN\AppData\Local\Temp\vc\build'
LOGOS = r'C:\Users\GSeveN\AppData\Local\Temp\vc\logos'
CHIBI = r'C:\Users\GSeveN\AppData\Local\Temp\claude\C--Users-GSeveN-Desktop-Violet-Cypher-v5-2\7405854b-41f8-4507-8e69-0dd3e78153b9\scratchpad\demo\chibi-bleu.png'
EXT = [('UltraJaune', 'ultrajaune', 'UltraJaune', True), ('Infrarouge', 'infrarouge', 'Infra-Rouge', False), ('UltraBleu', 'ultrableu', 'Ultra Bleu', False), ('InfraOrange', 'infraorange', 'Infra-Orange', 'only')]
shutil.rmtree(OUT, ignore_errors=True)
for folder, pid, menu, ae in EXT:
    d = os.path.join(OUT, folder)
    os.makedirs(d + r'\host'); os.makedirs(d + r'\CSXS'); os.makedirs(d + r'\img')
    for f in ['index.html', 'panel.js', 'style.css']: shutil.copy(os.path.join(PR, f), d)
    shutil.copy(PR + r'\host\vcpr.jsx', d + r'\host')
    if ae is True: shutil.copy(PR + r'\host\vcae.jsx', d + r'\host')
    if ae == 'only': shutil.copy(PR + r'\host\io.jsx', d + r'\host')
    shutil.copy(os.path.join(PR, 'data-%s.js' % pid), os.path.join(d, 'data.js'))
    shutil.copy(os.path.join(LOGOS, pid + '-128.png'), d + r'\img\logo.png')
    # icone d'onglet du panneau (23 px) tiree du logo
    Image.open(os.path.join(LOGOS, pid + '-128.png')).resize((23, 23), Image.LANCZOS).save(d + r'\img\icon.png')
    if pid == 'ultrajaune':
        im = Image.open(CHIBI); im.thumbnail((160, 220), Image.LANCZOS); im.save(d + r'\img\chibi.png', optimize=True)
    bid = 'com.gseven.%s' % pid
    hosts = ('' if ae == 'only' else '      <Host Name="PPRO" Version="[22.0,99.9]"/>\n') + ('      <Host Name="AEFT" Version="[18.0,99.9]"/>\n' if ae else '')
    m = '''<?xml version="1.0" encoding="UTF-8"?>
<ExtensionManifest Version="7.0" ExtensionBundleId="%(bid)s" ExtensionBundleVersion="6.1.0" ExtensionBundleName="%(menu)s"
    xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">
  <ExtensionList>
    <Extension Id="%(bid)s.panel" Version="6.1.0"/>
  </ExtensionList>
  <ExecutionEnvironment>
    <HostList>
%(hosts)s    </HostList>
    <LocaleList>
      <Locale Code="All"/>
    </LocaleList>
    <RequiredRuntimeList>
      <RequiredRuntime Name="CSXS" Version="9.0"/>
    </RequiredRuntimeList>
  </ExecutionEnvironment>
  <DispatchInfoList>
    <Extension Id="%(bid)s.panel">
      <DispatchInfo>
        <Resources>
          <MainPath>./index.html</MainPath>
        </Resources>
        <Lifecycle>
          <AutoVisible>true</AutoVisible>
        </Lifecycle>
        <UI>
          <Type>Panel</Type>
          <Menu>%(menu)s</Menu>
          <Geometry>
            <Size><Height>760</Height><Width>340</Width></Size>
            <MinSize><Height>320</Height><Width>240</Width></MinSize>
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
''' % {'bid': bid, 'menu': menu, 'hosts': hosts}
    open(d + r'\CSXS\manifest.xml', 'w', encoding='utf-8', newline='\n').write(m)
print(sorted(os.listdir(OUT)))
PV = r'C:\Users\GSeveN\AppData\Local\Temp\claude\C--Users-GSeveN-Desktop-Violet-Cypher-v5-2\7405854b-41f8-4507-8e69-0dd3e78153b9\scratchpad\extprev\pr'
shutil.rmtree(PV, ignore_errors=True); shutil.copytree(OUT, PV); print('apercu pret')
