"""Compile and render the site's exact material shader offscreen (no browser automation)."""
from pathlib import Path
import re, sys, json, time
sys.path.insert(0, str(Path('.tmp/gl-qa').resolve()))
import moderngl
import numpy as np
from PIL import Image

source = Path('src/components/MolecularBackdrop.tsx').read_text(encoding='utf-8')
vertex = re.search(r'const vertex=`(.*?)`;', source, re.S).group(1)
fragment = re.search(r'const fragment=`(.*?)`;', source, re.S).group(1)
vertex = '#version 330\n' + vertex.replace('attribute vec2', 'in vec2')
fragment = '#version 330\nout vec4 outputColor;\n' + fragment.replace('precision highp float;', '').replace('gl_FragColor', 'outputColor')
ctx = moderngl.create_standalone_context(require=330)
program = ctx.program(vertex_shader=vertex, fragment_shader=fragment)
vertices = np.array([-1,-1,1,-1,-1,1,-1,1,1,-1,1,1], dtype='f4')
vao = ctx.simple_vertex_array(program, ctx.buffer(vertices.tobytes()), 'position')
Path('qa/atmosphere-20261109').mkdir(parents=True, exist_ok=True)
report = {'shaderCompilation': 'PASS', 'renderer': ctx.info['GL_RENDERER'], 'renders': []}
for name, size, reveal in [('opening', (1440,810), 0.), ('home', (1440,810), 1.), ('mobile', (390,844), 1.)]:
    fbo = ctx.simple_framebuffer(size); fbo.use()
    program['resolution'].value = size; program['time'].value = 2.5; program['reveal'].value = reveal
    started = time.perf_counter(); vao.render(); ctx.finish()
    ms = (time.perf_counter()-started)*1000
    im = Image.frombytes('RGB', size, fbo.read(components=3, alignment=1)).transpose(Image.Transpose.FLIP_TOP_BOTTOM)
    im.save(f'qa/atmosphere-20261109/material-{name}.png')
    if name == 'home':
        im.save('public/art/folded-material-v1.webp', quality=90)
    pixels = np.asarray(im)
    assert pixels.std() > 12, 'Material render is unexpectedly empty'
    report['renders'].append({'view': name, 'size': size, 'renderMs': round(ms,2), 'pixelStd': round(float(pixels.std()),2)})
    fbo.release()
Path('qa/atmosphere-20261109/shader-verification.json').write_text(json.dumps(report,indent=2),encoding='utf-8')
print(json.dumps(report,indent=2))
ctx.release()
