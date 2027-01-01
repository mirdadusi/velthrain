"""Local background Blender only. Start two clean editor processes in one disposable project."""
import json
import os
from pathlib import Path
import runpy
import shutil
import subprocess
import sys
import tempfile

import bpy

ROOT = Path(__file__).resolve().parents[1]


def reject(op, text):
    try:
        op()
    except ValueError as exc:
        assert text in str(exc), exc
        return
    raise AssertionError('Expected rejection · ' + text)


def exercise(project, mode):
    panel = runpy.run_path(str(project / 'tools/blender-visuals.py'))
    home = panel['start']()
    w = panel['workshop']
    d = panel['direct']
    b = w['backend']
    store = w['storage']
    assert project.parent in store.resolve().parents, store
    initial = b['inputs'](project)

    def action(op, entry=''):
        assert bpy.ops.velthrain.workshop(operation=op, entry=entry) == {'FINISHED'}

    def begin(family):
        bpy.context.window.scene = home
        return d['begin'](home, family)

    if mode == 'save':
        home.velthrain_width = 0.48
        home.vt_fields['fireballRoll'].value = 0.126
        panel['brass'](home).default_value = 0.41
        home.vt_swatches[0].rgb = (0.25, 0.55, 0.8)
        mesh = begin('meshes')
        obj = next(data[0] for key, data in mesh['items'].items() if key.startswith('mage-'))
        obj.data.vertices[0].co.x += 0.004
        for g in [g.group for g in obj.data.vertices[0].groups]:
            obj.vertex_groups[g].remove([0])
        for name, amount in [('hips', 0.25), ('spine', 0.25), ('head', 0.5)]:
            obj.vertex_groups[name].add([0], amount, 'REPLACE')
        curve = d['fcurve'](begin('curves')['items']['1'])
        point = curve.keyframe_points[1]
        point.co.y = point.handle_left.y = point.handle_right.y = 0.71
        curve.update()
        for i in range(2):
            graph = begin('shaders')
            mat = graph['items']['stone'][0]
            bsdf = next(n for n in mat.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
            bsdf.inputs['Roughness'].default_value = 0.51
        reject(lambda: w['collect'](home), 'Two scenes')
        graph['scene'].vt_include = False
        bpy.context.window.scene = home
        home.vt_fields['stoneRoughness'].value = 0.56
        reject(lambda: w['compare'](home), 'overridden')
        home.vt_fields['stoneRoughness'].value = panel['sync']['read_source']()['stoneRoughness']
        action('save')
        assert len(w['saved']()) == 1
        assert initial == b['inputs'](project)
        return

    # A new source revision unrelated to this batch must survive acceptance and undo.
    unrelated = project / 'src/main.js'
    unrelated.write_bytes(unrelated.read_bytes() + b'\n')
    initial = b['inputs'](project)
    action('resume', w['saved']()[0].name)
    home = bpy.context.scene
    assert len(list(w['sessions'](home))) == 3
    assert len(w['collect'](home)['direct']) == 3
    action('compare')
    lines, token = w['reviews'][home.session_uid]
    assert any('interiors.js' in line for line in lines)
    assert any('Budget ·' in line for line in lines)
    action('frames')
    checked, same_token = w['reviews'][home.session_uid]
    assert token == same_token and sum('p95' in line for line in checked) == 6
    assert sum('p95' in line and 'max' in line for line in checked) == 6
    assert sum('Capture' in line and 'initial timestamp age' in line for line in checked) == 6
    assert any('motion and both mounts' in line for line in lines)
    home.velthrain_width = 0.51
    reject(lambda: w['apply_review'](home), 'Draft changed')
    home.velthrain_width = 0.48
    source = project / b['VALUES']
    previous = source.read_bytes()
    source.write_bytes(previous + b'\n')
    reject(lambda: w['apply_review'](home), 'Source changed')
    source.write_bytes(previous)
    action('before')
    assert home['vt_study_title'].startswith('Source')
    action('after')
    assert home['vt_study_title'].startswith('Draft')
    try:
        action('play')
        url = w['game'].url
        assert url.startswith('http://127.0.0.1:')
        assert json.loads((Path(w['game'].temp.name) / 'game' / b['VALUES']).read_bytes())['meridianInlayMetres'] == 0.48
        subprocess.run(['node', '--input-type=module', '-e', """
            import { chromium } from 'playwright'
            import assert from 'node:assert/strict'
            import { existsSync } from 'node:fs'
            const browser = await chromium.launch({
              ...(existsSync(chromium.executablePath()) ? {} : { channel: 'chrome' }), args: ['--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1'] })
            try {
              const page = await browser.newPage()
              const errors = []
              page.on('pageerror', e => errors.push(e.message))
              page.on('console', msg => { if (msg.type() === 'error') console.warn(msg.text()) })
              await page.goto(process.argv[1])
              await page.waitForSelector('html[data-startup=ready]', { timeout: 15000 })
              assert.deepEqual(errors, [])
              assert.equal((await (await page.request.get(process.argv[1] + '/health')).json()).game, 'velthrain')
            } finally { await browser.close() }
        """, url], cwd=project, check=True, timeout=40)
    finally:
        action('stop')
    assert initial == b['inputs'](project)
    action('accept')
    assert not b['destinations'](w['collect'](home))
    assert json.loads(source.read_bytes())['prismBrassRoughness'] == 0.41
    art = json.loads((project / b['ART']).read_bytes())
    assert art['curves']['1'][1][1] == 0.71
    assert art['shaders']['stone']['roughness'] == 0.51
    assert next(iter(art['meshes'].values()))['rows'][0][2][2][1] == 0.5
    history = b['latest'](store)
    accepted = source.read_bytes()
    source.write_bytes(accepted + b'\n')
    reject(lambda: w['undo'](home, history.name), 'Later edit protected')
    assert source.read_bytes() == accepted + b'\n'
    source.write_bytes(accepted)
    record = b['load'](history)
    action('undo', history.name)
    assert initial == b['inputs'](project)
    # Simulate interruption after the first file. Recovery can restore either
    # verified revision without touching an unrecognized later edit.
    b['store'](store / 'pending.json', record)
    source.write_bytes(accepted)
    action('undo', 'pending.json')
    assert initial == b['inputs'](project)
    assert not b['latest'](store)
    try:
        b['publish']({b['VALUES']: previous, b['ART']: b'invalid'},
                     {b['VALUES']: accepted, b['ART']: b'unused'})
    except ValueError:
        assert initial == b['inputs'](project)
    else:
        raise AssertionError('Expected guarded write failure')
    print('PASS: restart, batch, conflict, before/after, local Chromium, acceptance, protected undo', flush=True)


if __name__ == '__main__':
    assert bpy.app.background and not sys.flags.optimize
    if '--' in sys.argv and sys.argv[-2] == 'workshop-child':
        # The child can only operate on the temporary project created below.
        folder = Path(os.environ['BLENDER_USER_CONFIG']).resolve().parent
        assert folder.name.startswith('vt-workshop-test-') and (folder / 'game').resolve() != ROOT
        exercise(folder / 'game', sys.argv[-1])
    else:
        with tempfile.TemporaryDirectory(prefix='vt-workshop-test-') as tmp:
            folder = Path(tmp).resolve()
            project = folder / 'game'
            for name in ('src', 'tools', 'public'):
                shutil.copytree(ROOT / name, project / name)
            for name in ('index.html', 'package.json', 'vite.config.js', 'server.js'):
                shutil.copyfile(ROOT / name, project / name)
            (project / 'node_modules').symlink_to(ROOT / 'node_modules', target_is_directory=True)
            (folder / 'config').mkdir()
            (project / 'src/render/art-edits.json').write_text('{"meshes":{},"curves":{},"shaders":{}}')
            for mode in ('save', 'resume'):
                subprocess.run([bpy.app.binary_path, '-b', '--factory-startup', '--offline-mode',
                    '--disable-autoexec', '--python-exit-code', '1', '--python', str(Path(__file__).resolve()),
                    '--', 'workshop-child', mode], env=dict(os.environ, BLENDER_USER_CONFIG=str(folder / 'config')),
                    check=True, timeout=240)
