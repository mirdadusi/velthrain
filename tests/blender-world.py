"""End-to-end Phase 7. Keep the current checkout and Blender config untouched."""
import json
from pathlib import Path
import runpy
import shutil
import subprocess
import tempfile

import bpy

ROOT = Path(__file__).resolve().parents[1]


def exercise(tmp):
    project = tmp / 'game'
    for folder in ('src', 'tools'):
        shutil.copytree(ROOT / folder, project / folder)
    (project / 'node_modules').symlink_to(ROOT / 'node_modules', target_is_directory=True)
    (project / 'public').symlink_to(ROOT / 'public', target_is_directory=True)
    file = project / 'src/render/art-edits.json'
    clean = b'{"meshes":{},"curves":{},"shaders":{}}'
    file.write_bytes(clean)
    panel = runpy.run_path(str(project / 'tools/blender-visuals.py'))
    home = panel['start']()
    w, d = panel['workshop'], panel['direct']
    storage = tmp / 'private'
    w['save'].__globals__['storage'] = storage

    def begin(family):
        bpy.context.window.scene = home
        session = d['begin'](home, family)
        assert not d['proposal'](session, batch=True)
        return session

    def item(family):
        return next(iter(begin(family)['items'].values()))

    world = d['world']
    home.vt_finish = 'wood'
    wood = item('tiles')
    for p in wood[0].data.uv_layers.active.data:
        p.uv.y *= 2
    assert world['tile'](wood) == dict(pixels=None, uv=[1, 0, 0, 2, 0, 0])
    home.vt_finish = 'stone'
    surface = item('tiles')
    obj, paint, bsdf, *_ = surface
    tree = bsdf.id_data
    checker = tree.nodes.new('ShaderNodeTexChecker')
    checker.inputs['Scale'].default_value = 4
    tree.links.new(checker.outputs[0], bsdf.inputs[0])
    try:
        world['tile'](surface)
        raise AssertionError('Unbaked graph accepted')
    except ValueError:
        pass
    assert bpy.ops.velthrain.world_edit(operation='bake') == {'FINISHED'}
    assert max(paint.image.pixels[::4]) - min(paint.image.pixels[::4]) > .1
    paint.image.pixels[0:4] = (1, 0, 0, 1)
    for p in obj.data.uv_layers.active.data:
        p.uv.x = 2*p.uv.x + .125
    grid, _, _, mask = item('grounds')
    grid.data.vertices[220].co.z += .02
    grid.data.color_attributes[mask].data[220].color = (.75, .75, .75, 1)
    home.vt_target = 'hall1'
    room = item('layouts')
    assert room.objects.get('Collision bounds')
    for kind in ['wood', 'light']:
        room.vt_module = kind
        assert bpy.ops.velthrain.world_edit(operation='add') == {'FINISHED'}
        bpy.context.object.location.x += 1.5
    for name in ['day', 'boss']:
        home.vt_timeline = name
        curves = item('timelines')
        for obj in curves.values():
            obj.location.z = .1
            obj.keyframe_insert(data_path='location', index=2, frame=50)
    camera = bpy.context.scene.camera
    before = camera.location.copy()
    assert bpy.ops.velthrain.world_edit(operation='camera') == {'FINISHED'}
    assert (camera.location-before).length > .1
    bpy.context.window.scene = home
    saved = w['save'](home)
    home = w['resume'](saved)
    assert len(w['collect'](home)['direct']) == 6
    print(w['compare'](home), flush=True)
    w['apply_review'](home)
    data = json.loads(file.read_bytes())
    assert data['tiles']['wood']['pixels'] is None
    assert len(data['layouts']['hall1']) == 2
    assert data['tiles']['stone']['uv'] == [2, 0, 0, 1, .125, 0]
    assert data['grounds']['p0z0'] == [[220, .02, .35, 1, .25]]
    assert len(data['timelines']['day']) == 4 and len(data['timelines']['boss']) == 3
    for family in world['families']:
        session = begin(family)
        assert d['capture'](session) == {session['name']: data[family][session['name']]}
    bpy.context.window.scene = home
    panel['study'](home)
    assert any(o.type == 'MESH' for o in home.objects)
    history = w['backend']['latest'](storage)
    w['undo'](home, history.name)
    assert file.read_bytes() == clean
    # A developer then supplies a new tile and a ground mask in source.
    data['tiles']['stone']['uv'][0] = 3
    data['grounds']['p0z0'][0][4] = -.125
    file.write_text(json.dumps(data))
    home = panel['preview']()
    assert world['tile'](item('tiles'))['uv'][0] == 3
    assert world['ground'](item('grounds'))[0][4] == -.125
    print('PASS: bake and paint, UVs, sculpt, masks, modules, lights, curves, resume, acceptance and undo')


if __name__ == '__main__':
    assert bpy.app.background and __debug__
    with tempfile.TemporaryDirectory() as temp:
        exercise(Path(temp).resolve())
