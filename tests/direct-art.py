"""Offline Blender authoring integration. Write only to an isolated project copy."""
import json
import math
from pathlib import Path
import runpy
import shutil
import subprocess
import sys
import tempfile

import bpy

ROOT = Path(__file__).resolve().parents[1]


def reject(op):
    try:
        op()
    except (ValueError, KeyError):
        return
    raise AssertionError('Expected rejection')


def test(temp):
    checkout = temp / 'game'
    shutil.copytree(ROOT / 'src', checkout / 'src')
    (checkout / 'node_modules').symlink_to(ROOT / 'node_modules', target_is_directory=True)
    tools = checkout / 'tools'
    shutil.copytree(ROOT / 'tools', tools)
    source = checkout / 'src/render/art-edits.json'
    source.write_text(json.dumps(dict(meshes={}, shaders={}, curves={})))
    panel = runpy.run_path(str(tools / 'blender-visuals.py'))
    home = panel['start']()
    d = panel['direct']
    home.vt_form, home.vt_weapon, home.vt_armor = 'ElfWoman', 5, 5

    def begin(family):
        bpy.context.window.scene = home
        session = d['begin'](home, family)
        reject(lambda: d['proposal'](session))
        return session

    def commit(session, name, reset=False):
        file = temp / (name + '.json')
        before = source.read_bytes()
        d['save'](session, file, reset)
        cmd = ['node', str(tools / 'art-review.mjs'), str(file)]
        subprocess.run(cmd, check=True)
        assert before == source.read_bytes()
        subprocess.run(cmd + ['--apply'], check=True)
        after = source.read_bytes()
        assert after != before
        assert subprocess.run(cmd + ['--apply'], capture_output=True).returncode
        assert after == source.read_bytes()
        return json.loads(after)

    if '--all-patterns' in sys.argv:
        targets = home.bl_rna.properties['vt_target'].enum_items.keys()
        pools = (bpy.data.scenes, bpy.data.objects, bpy.data.meshes, bpy.data.collections,
                 bpy.data.actions, bpy.data.armatures, bpy.data.materials)
        total = count = 0
        for target in targets:
            if target == 'props':
                continue
            before = {item for pool in pools for item in pool}
            home.vt_target = target
            sample = begin('meshes')
            total += len(sample['items'])
            count += 1
            print('Checked bind identity', target, flush=True)
            bpy.context.window.scene = home
            del d['SESSIONS'][sample['scene']['vt_session']]
            del sample
            bpy.data.batch_remove(ids=[item for pool in pools for item in pool if item not in before])
        print('Checked', count, 'targets and', total, 'mesh patterns')
        home.vt_target = 'mage'

    session = begin('meshes')
    key = next(k for k in session['items'] if k.startswith('mage-'))
    obj = session['items'][key][0]
    v = obj.data.vertices[0]
    original = v.co.copy()
    v.co.z += 0.1
    reject(lambda: d['proposal'](session))
    v.co = original
    v.co.x += 0.004
    for g in [g.group for g in v.groups]:
        obj.vertex_groups[g].remove([0])
    for name, amount in [('hips', 0.25), ('spine', 0.25), ('head', 0.5), ('mantle', 0.1)]:
        obj.vertex_groups[name].add([0], amount, 'REPLACE')
    reject(lambda: d['proposal'](session))
    obj.vertex_groups['mantle'].remove([0])
    current = commit(session, 'weight')
    row, = current['meshes'][key]['rows']
    assert row[2] == [[0, 0.25], [1, 0.25], [2, 0.5]]
    obj.data.vertices.add(1)
    reject(lambda: d['proposal'](session))
    reopened = begin('meshes')
    obj = reopened['items'][key][0]
    assert math.dist(d['point'](obj.data.vertices[0]), row[1]) < 1e-6
    assert obj.vertex_groups['head'].weight(0) == 0.5

    session = begin('curves')
    curve = d['fcurve'](session['items']['1'])
    middle = curve.keyframe_points[1]
    middle.co.y = middle.handle_left.y = middle.handle_right.y = 0.65
    curve.update()
    samples = [curve.evaluate(49 + 47 * i / 128) for i in range(129)]
    commit(session, 'recovery')
    curve = d['fcurve'](begin('curves')['items']['1'])
    assert abs(curve.evaluate(67.5) - 0.65) < 1e-5
    output = subprocess.check_output(['node', '--input-type=module', '-e',
        "import { curves } from './src/render/authored.js'; console.log(JSON.stringify(curves[1]))"], cwd=checkout)
    assert max(abs(a - b) for a, b in zip(samples, json.loads(output))) < 0.0001

    session = begin('shaders')
    tree = session['items']['stone'][0].node_tree
    bsdf = next(n for n in tree.nodes if n.type == 'BSDF_PRINCIPLED')
    bsdf.inputs['Base Color'].default_value = (0.9, 0.95, 1, 1)
    facing = tree.nodes.new('ShaderNodeLayerWeight')
    term = tree.nodes.new('ShaderNodeMath')
    term.operation = 'ADD'
    value = tree.nodes.new('ShaderNodeValue')
    value.outputs[0].default_value = 0.32
    tree.links.new(value.outputs[0], term.inputs[1])
    tree.links.new(facing.outputs['Facing'], term.inputs[0])
    tree.links.new(term.outputs[0], bsdf.inputs['Roughness'])
    term.use_clamp = True
    reject(lambda: d['proposal'](session))
    term.use_clamp = False
    current = commit(session, 'stone')
    assert current['shaders']['stone']['roughness'] == ['ADD', 'FACING', ['VALUE', 0.32]]
    session = begin('shaders')
    assert session['initial']['stone'] == current['shaders']['stone']

    home.vt_target = 'ward1'
    session = begin('meshes')
    batch = next(k for k in session['items'] if k.endswith('-stone'))
    session['items'][batch][0].data.vertices[0].co.z += 0.008
    assert batch in commit(session, 'crypt')['meshes']
    session = begin('meshes')
    assert batch not in commit(session, 'reset', True)['meshes']
    print('PASS: positions, three weights, curve fidelity, node links, crypt, stale and reset')


if __name__ == '__main__':
    if not bpy.app.background or sys.flags.optimize:
        raise RuntimeError('Run in background with assertions enabled')
    with tempfile.TemporaryDirectory() as path:
        test(Path(path))
