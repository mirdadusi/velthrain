"""End-to-end Phase 6. Keep the current checkout and Blender config untouched."""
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

    def rig(session):
        return next(iter(session['items'].values()))[0]

    home.vt_motion = 'Run'
    actor = rig(begin('actions'))
    for b in ['head', 'arm1', 'knee-1']:
        bone = actor.pose.bones[b]
        bone.rotation_euler.x = 0.21
        bone.keyframe_insert(data_path='rotation_euler', index=0, frame=50)
    action = actor.animation_data.action
    for target in ['knight', 'archer', 'warden', 'brewer']:
        home.vt_target = target
        if target != 'brewer':
            home.vt_combat = 'Attack'
        else:
            home.vt_resident = 'Talk'
        session = begin('actions')
        clip = rig(session)
        clip.animation_data.action = action.copy()
        clip.animation_data.action_slot = clip.animation_data.action.slots[0]
        assert d['proposal'](session)['changes']['actions']
        session['scene'].vt_include = target == 'knight'
    home.vt_target = 'mage'
    session = begin('expressions')
    face = next(iter(session['items'].values()))[0][0]
    for i, key in enumerate(['Speech', 'Blink', 'Cast']):
        face.data.shape_keys.key_blocks[key].data[i].co.y += 0.001
    for socket in ('staff', 'badge'):
        home.vt_socket = socket
        item = begin('equipment')
        obj = rig(item)
        obj.data.vertices[0].co.x += 0.007
        patch = next(iter(d['proposal'](item)['changes']['equipment'].values()))
        print(socket, len(patch['indices'])//3, '→', len(patch['low'])//3, flush=True)
    bpy.context.window.scene = home
    saved = w['save'](home)
    home = w['resume'](saved)
    assert len(w['collect'](home)['direct']) == 5
    print(w['compare'](home), flush=True)
    w['apply_review'](home)
    data = json.loads(file.read_bytes())
    assert len(data['actions']) == 2 and len(data['equipment']) == 2
    assert len(data['expressions']['mageHead-1-0']['keys']) == 3
    for family in ('expressions', 'actions', 'equipment'):
        begin(family)
    bpy.context.window.scene = home
    panel['study'](home)
    assert any(o.data.shape_keys for o in home.objects if o.type == 'MESH')
    subprocess.run(['node', str(ROOT / 'tests/character-runtime.mjs'), str(project)], check=True)
    history = w['backend']['latest'](storage)
    w['undo'](home, history.name)
    assert file.read_bytes() == clean
    print('PASS: shared actions, all three shape keys, staff, badge, resume, acceptance and undo')


if __name__ == '__main__':
    assert bpy.app.background and __debug__
    with tempfile.TemporaryDirectory() as temp:
        exercise(Path(temp).resolve())
