"""Local only. Run Blender in background with --factory-startup --python-exit-code 1 --python tests/visual-sync.py."""
import json
import math
import subprocess
from pathlib import Path
import runpy
import shutil
import sys
import tempfile

import bpy

ROOT = Path(__file__).resolve().parents[1]


def rejects(operation):
    try:
        operation()
    except (ValueError, FileExistsError):
        return
    raise AssertionError('Expected the edit to be rejected')


def exercise(folder):
    project = folder / 'project'
    for directory in ('src', 'tools'):
        shutil.copytree(ROOT / directory, project / directory)
    (project / 'node_modules').symlink_to(ROOT / 'node_modules', target_is_directory=True)
    source = project / 'src/render/visual-values.json'
    panel = runpy.run_path(str(project / 'tools/blender-visuals.py'))
    sync = panel['sync']
    scene = panel['start']()
    brass = panel['brass'](scene)
    marks = [o for o in scene.objects if o.get('meridian_mark')]
    assert len(marks) == 12 and len({m.data for m in marks}) == 1
    assert not panel['edits'](scene)['changes']
    rejects(lambda: panel['export'](scene, folder / 'empty.json'))

    # Simulate a source editor, then an artist. No project files are touched.
    base = sync['read_source']()
    for row in scene.vt_fields:
        low, high = sync['LIMITS'][row.name]
        row.value = high if base[row.name] == low else low
    scene.velthrain_width = 0.1 if base['meridianInlayMetres'] != 0.1 else 0.8
    brass.default_value = 1 if base['prismBrassRoughness'] != 1 else 0
    all_edits = panel['edits'](scene)
    assert set(all_edits['changes']) == set(base)
    assert sync['review'](base, all_edits) == panel['settings'](scene)
    panel['refresh'](scene, discard=True)
    current = dict(base, meridianInlayMetres=0.4, prismBrassRoughness=0.4, fireballRoll=0.194, stoneRoughness=0.66)
    source.write_text(json.dumps(current))
    panel['refresh'](scene)
    assert round(brass.default_value, 3) == 0.4
    assert all(round(m.scale.x, 3) == 0.4 for m in marks)
    assert round(scene.vt_fields['fireballRoll'].value, 3) == 0.194
    scene.vt_fields['fireballRoll'].value = 0.126
    scene.vt_fields['stoneRoughness'].value = 0.65
    scene.velthrain_width = 0.53
    brass.default_value = 0.45
    assert all(tuple(round(v, 3) for v in m.scale) == (0.53, 0.53, 0.015) for m in marks)
    rejects(lambda: panel['refresh'](scene))
    rejects(lambda: panel['export'](scene, project / 'bad.json'))
    path = folder / 'amber.json'
    assert bpy.ops.velthrain.export(filepath=str(path)) == {'FINISHED'}
    rejects(lambda: panel['export'](scene, path))
    proposal = sync['decode'](path.read_bytes())
    original = source.read_bytes()
    assert len(sync['apply'](proposal)) == 4 and source.read_bytes() == original

    # A proposal is all-or-nothing, even when only one target changed.
    for bad in (True, '0.2', -1, 0.12345, float('nan'), float('inf')):
        invalid = sync['decode'](path.read_bytes())
        invalid['changes']['prismBrassRoughness']['to'] = bad
        rejects(lambda: sync['apply'](invalid, True))
    rejects(lambda: sync['decode']('{"x":1,"x":2}'))
    for field in ('path', 'collision', 'unknown'):
        rejects(lambda: sync['apply']({**proposal, field: 'unsafe'}, True))
    assert source.read_bytes() == original
    source.write_text(json.dumps(dict(current, prismBrassRoughness=0.37)))
    stale = source.read_bytes()
    rejects(lambda: sync['apply'](proposal, True))
    rejects(lambda: panel['refresh'](scene))
    assert source.read_bytes() == stale and round(brass.default_value, 3) == 0.45
    source.write_bytes(original)
    assert len(sync['apply'](proposal, True)) == 4
    assert sync['read_source']() == dict(current, meridianInlayMetres=0.53, prismBrassRoughness=0.45, fireballRoll=0.126, stoneRoughness=0.65)
    stamp = source.stat().st_mtime_ns
    assert sync['apply'](proposal, True) == {} and source.stat().st_mtime_ns == stamp
    panel['refresh'](scene)
    assert not panel['edits'](scene)['changes']
    scene.velthrain_width = 0.32
    panel['refresh'](scene, discard=True)
    assert round(scene.velthrain_width, 3) == 0.53

    assert not panel['palette_edits'](scene)
    scene.vt_swatches[0].rgb = (0.1, 0.2, 0.3)
    rejects(lambda: panel['refresh'](scene))
    colors = folder / 'colors.json'
    panel['export'](scene, colors, palette_only=True)
    # Exercise both CLI modes against a disposable copy of the actual palette.
    file = scene['vt_file']
    palette = project / file
    palette.parent.mkdir(parents=True, exist_ok=True)
    previous = (ROOT / file).read_text()
    palette.write_text(previous)
    command = ['node', str(project / 'tools/visual-palette.mjs'), str(colors)]
    subprocess.run(command, cwd=project, check=True)
    assert previous == palette.read_text()
    subprocess.run(command + ['--apply'], cwd=project, check=True)
    change, = json.loads(colors.read_text())['changes']
    assert palette.read_text() == previous.replace(change['from'], change['to'], 1)
    accepted = palette.read_bytes()
    assert subprocess.run(command + ['--apply'], cwd=project, capture_output=True).returncode
    assert accepted == palette.read_bytes()
    entries = json.loads(subprocess.check_output(['node', command[1], '--catalog'], cwd=project))
    panel['load_colors'](scene, file, entries[file])
    assert scene.vt_swatches[0].original == change['to'] and not panel['palette_edits'](scene)
    panel['refresh'](scene, discard=True)

    scene.vt_form, scene.vt_weapon, scene.vt_armor = 'ElfWoman', 5, 5
    scene.vt_motion = 'Fireball'
    counts = []
    for _ in range(2):
        result = panel['study'](scene)
        rig, = [o for o in scene.objects if o.type == 'ARMATURE']
        assert len(rig.data.bones) == 37 and rig.animation_data.action
        origin, = [o for o in scene.objects if o.name.startswith('SpellOrigin')]
        assert result['frames'] == len(result['trace']) == 61
        errors = []
        for frame, (x, y, z) in enumerate(result['trace']):
            scene.frame_set(frame)
            errors.append(math.dist(origin.matrix_world.translation, (x, -z, y)))
        print('Maximum tip error (m)', max(errors))
        assert max(errors) < 0.003
        panel['clear_study'](scene)
        counts.append([len(pool) for pool in (bpy.data.objects, bpy.data.meshes, bpy.data.actions, bpy.data.materials)])
    print('After clearing preview', counts)
    assert counts[0] == counts[1] and len(scene.objects) == 25
    if '--all-studies' in sys.argv:
        targets = scene.bl_rna.properties['vt_target'].enum_items.keys()
        scene.vt_combat, scene.vt_resident, scene.vt_travel = 'Attack', 'Talk', 'Run'
        pools = (bpy.data.objects, bpy.data.meshes, bpy.data.actions, bpy.data.materials,
                 bpy.data.armatures, bpy.data.collections)
        before = [len(pool) for pool in pools]
        for key in targets:
            scene.vt_target = key
            panel['study'](scene)
            scene.frame_set(scene.frame_end // 2)
            assert any(o.type == 'MESH' and o.get('vt_study') for o in scene.objects), key
            panel['clear_study'](scene)
            assert [len(pool) for pool in pools] == before, key
        print('Imported and cleared', len(targets), 'studies')

    target = folder / 'candidate.glb'
    sys.argv = ['blender', '--', str(target)]
    runpy.run_path(str(project / 'tools/prism-collar.py'))
    raw = target.read_bytes()
    gltf = json.loads(raw[20:20 + int.from_bytes(raw[12:16], 'little')])
    material = next(m for m in gltf['materials'] if m['name'] == 'Hammered brass')
    assert abs(material['pbrMetallicRoughness']['roughnessFactor'] - 0.45) < 1e-6
    print('PASS: code, Blender, review, conflicts, reset and recipe regeneration')


if __name__ == '__main__':
    if not bpy.app.background or not sys.flags.optimize == 0:
        raise RuntimeError('Test only in a clean background Blender with assertions enabled')
    with tempfile.TemporaryDirectory() as temp:
        exercise(Path(temp))
