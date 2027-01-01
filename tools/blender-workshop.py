"""One session panel for values, colour swatches and direct authoring scenes."""
import atexit
from datetime import datetime
import json
from pathlib import Path
import runpy
import tempfile
import textwrap
import time
import webbrowser

import bpy

# blender-visuals.py supplies its own functions through run_path.
direct = panel['direct']
backend = runpy.run_path(str(Path(__file__).with_name('visual_workshop.py')))
root = backend['ROOT']
require = backend['require']
blender = bpy.app.binary_path
game = backend['Preview']()
atexit.register(game.stop)
storage = Path(bpy.utils.user_resource('CONFIG')) / 'velthrain' / backend['digest'](str(root).encode())[:20]
selection = ('target', 'form', 'weapon', 'armor', 'portrait', 'motion', 'combat', 'resident', 'travel', 'finish', 'group', 'socket',
             'tile_x', 'tile_z', 'timeline')
reviews = {}


def baseline(home):
    data = backend['inputs'](root)
    home['vt_inputs'] = json.dumps(data)
    home['vt_revision'] = backend['digest'](backend['encode'](data))
    reviews.pop(home.session_uid, None)


def sessions(home):
    for scene in bpy.data.scenes:
        session = direct['SESSIONS'].get(scene.get('vt_session'))
        if session and session['scene'] == scene and session['home'] == home:
            yield session


def collect(home):
    require(bpy.context.mode == 'OBJECT', 'Switch to Object Mode first')
    draft = dict(version=1, inputs=json.loads(home['vt_inputs']), numbers=panel['edits'](home),
                 palette=panel['palette_edits'](home), direct=[], subjects=[],
                 selection={key: getattr(home, 'vt_' + key) for key in selection})
    for s in sessions(home):
        scene = s['scene']
        if not scene.vt_include:
            continue
        change = direct['proposal'](s, scene.vt_reset, batch=True)
        if change:
            require(s['revision'] == home['vt_revision'], 'Older direct scene · exclude or reopen ' + scene.name)
            draft['direct'].append(change)
            draft['subjects'].append(dict(s['selection'], name=s['name'], family=s['family'], reset=scene.vt_reset))
    backend['merge'](draft['direct'])
    return draft


def saved():
    return sorted(storage.glob('draft-*.json'), reverse=True)


def save(home):
    draft = collect(home)
    require(backend['destinations'](draft), 'No edits to save')
    path = storage / f'draft-{time.time_ns()}.json'
    backend['store'](path, draft)
    home.vt_draft = 1
    return path


def resume(path):
    draft = backend['refresh_draft'](backend['load'](path))
    # Validate before creating scenes. Keep the current workspace open.
    with tempfile.TemporaryDirectory() as tmp:
        backend['candidate'](Path(tmp), draft, blender)
    home = panel['preview']()
    backend['same'](draft['inputs'], json.loads(home['vt_inputs']))
    palette = draft['palette']
    if palette:
        home.vt_file = palette['file']
        panel['load_colors'](home, home.vt_file, panel['node']('--palette', home.vt_file))
        changes = {c['at']: c['to'] for c in palette['changes']}
        for row in home.vt_swatches:
            if row.offset in changes:
                row.rgb = [v / 255 for v in bytes.fromhex(changes[row.offset])]
    for k, pair in draft['numbers']['changes'].items():
        if k == 'meridianInlayMetres':
            home.velthrain_width = pair['to']
        elif k == 'prismBrassRoughness':
            panel['brass'](home).default_value = pair['to']
        else:
            home.vt_fields[k].value = pair['to']
    for subject, change in zip(draft['subjects'], draft['direct'], strict=True):
        family = subject['family']
        for k in ('target', 'form', 'weapon', 'armor', 'portrait'):
            setattr(home, 'vt_' + k, subject[k])
        if family == 'equipment':
            home.vt_socket = subject['name'][:-1]
        if family == 'actions':
            motion = subject['name'].split('-')[1]
            setattr(home, panel['motion_field'](home), 'Frost nova' if motion == 'Frost' else motion)
        if family == 'curves':
            home.vt_motion = subject['name']
        if family in direct['world']['families']:
            direct['world']['restore'](home, family, subject['name'])
        if family == 'shaders':
            home.vt_finish = subject['name']
        restored = None if subject['reset'] else change['changes'][family]
        session = direct['begin'](home, family, restored)
        session['scene'].vt_reset = subject['reset']
        bpy.context.window.scene = home
    for k in selection:
        setattr(home, 'vt_' + k, draft['selection'][k])
    require(backend['encode'](collect(home)) == backend['encode'](draft),
            'Round trip differs. Keep the saved draft and inspect the reopened scenes.')
    return home


def compare(home):
    reviews.pop(home.session_uid, None)
    draft = collect(home)
    require(backend['destinations'](draft), 'No edits to compare')
    with tempfile.TemporaryDirectory() as tmp:
        _, lines, token = backend['candidate'](Path(tmp), draft, blender)
    reviews[home.session_uid] = (lines, token)
    return lines


def rebuild(home, pending):
    with tempfile.TemporaryDirectory() as tmp:
        project = root
        if pending:
            project, _, _ = backend['candidate'](Path(tmp), collect(home), blender)
        result = panel['study'](home, project=project)
        home['vt_study_title'] = ('Draft · ' if pending else 'Source · ') + home['vt_study_title']
        return result


def accepted(home):
    for session in sessions(home):
        session['scene'].vt_include = False
    panel['refresh'](home, discard=True)
    if home.get('vt_study_title'):
        panel['clear_study'](home)


def apply_review(home):
    review = reviews.get(home.session_uid)
    require(review, 'Compare and validate first')
    backend['accept'](storage, collect(home), blender, review[1])
    accepted(home)


def undo(home, name):
    path = backend['latest'](storage)
    require(path and name == path.name, 'Review the latest history entry first')
    require(not backend['destinations'](collect(home)), 'Save pending edits and open a fresh workspace first')
    backend['rollback'](storage, path)
    accepted(home)


class Workshop(bpy.types.Operator):
    bl_idname = 'velthrain.workshop'
    bl_label = 'Velthrain workshop'
    operation: bpy.props.StringProperty(options={'SKIP_SAVE'})
    entry: bpy.props.StringProperty(options={'SKIP_SAVE'})

    def invoke(self, context, event):
        if self.operation in ('accept', 'undo'):
            title = 'Accept reviewed changes locally?' if self.operation == 'accept' else 'Restore the previous source files?'
            return context.window_manager.invoke_confirm(self, event, title=title)
        return self.execute(context)

    def execute(self, context):
        scene, op = context.scene, self.operation
        try:
            require(context.mode == 'OBJECT', 'Switch to Object Mode first')
            s = direct['SESSIONS'].get(scene.get('vt_session'))
            home = s['home'] if s else scene
            if op == 'open':
                context.window.scene = next(t['scene'] for t in sessions(home) if t['scene'].name == self.entry)
            elif op == 'fresh':
                panel['preview']()
            elif op == 'save':
                save(home)
                self.report({'INFO'}, 'Saved a local workshop draft')
            elif op == 'resume':
                path = next(p for p in saved() if p.name == self.entry)
                resume(path)
            elif op == 'compare':
                compare(home)
                context.window.scene = home
            elif op == 'frames':
                review = reviews.pop(home.session_uid, None)
                require(review, 'Compare and validate first')
                lines = backend['compare_frames'](collect(home), blender, review[1])
                reviews[home.session_uid] = (lines, review[1])
                self.report({'INFO'}, 'Checked source and packed art in Low and Ultra')
            elif op in ('before', 'after'):
                rebuild(home, op == 'after')
            elif op == 'accept':
                apply_review(home)
                self.report({'INFO'}, 'Accepted locally. Open fresh direct scenes to continue.')
            elif op == 'undo':
                undo(home, self.entry)
                self.report({'INFO'}, 'Restored the previous batch')
            elif op == 'play':
                url = game.launch(collect(home), blender)
                if not bpy.app.background:
                    webbrowser.open_new_tab(url)
            elif op == 'stop':
                game.stop()
            else:
                raise ValueError('Unknown workshop operation')
            return {'FINISHED'}
        except Exception as error:
            self.report({'ERROR'}, str(error) or 'Selection changed. Reopen the workshop.')
            return {'CANCELLED'}


def button(layout, op, label, icon='NONE', entry=''):
    action = layout.operator('velthrain.workshop', text=label, icon=icon)
    action.operation, action.entry = op, entry


def lines(layout, context, rows):
    width = max(24, int(context.region.width / (7 * context.preferences.system.ui_scale)) - 6)
    for line in rows:
        for part in textwrap.wrap(line, width):
            layout.label(text=part)


def stamp(path):
    return datetime.fromtimestamp(path.stat().st_mtime).strftime('%d %b %H:%M:%S')


class WorkshopPanel(bpy.types.Panel):
    bl_label = 'Workshop'
    bl_idname = 'VELTHRAIN_PT_workshop'
    bl_order = -1
    bl_space_type = 'VIEW_3D'
    bl_region_type = 'UI'
    bl_category = 'Velthrain'

    @classmethod
    def poll(cls, context):
        return 'visual_base' in context.scene or context.scene.get('vt_session') in direct['SESSIONS']

    def draw(self, context):
        ui, scene = self.layout, context.scene
        session = direct['SESSIONS'].get(scene.get('vt_session'))
        if session:
            ui.prop(scene, 'vt_include')
            if scene.vt_include:
                ui.prop(scene, 'vt_reset')
                button(ui, 'save', 'Save entire draft', 'FILE_TICK')
                button(ui, 'compare', 'Review in workshop', 'CHECKMARK')
            ui.operator('velthrain.direct', text='Back to workshop').family = 'return'
            return
        for s in sessions(scene):
            item = s['scene']
            row = ui.row(align=True)
            row.prop(item, 'vt_include', text='')
            button(row, 'open', ('Reset · ' if item.vt_reset else '') + item.name, 'SCENE_DATA', item.name)
        row = ui.row(align=True)
        button(row, 'save', 'Save draft', 'FILE_TICK')
        button(row, 'fresh', 'New workspace', 'ADD')
        drafts = saved()
        if drafts:
            row = ui.row(align=True)
            row.prop(scene, 'vt_draft', text=f'Of {len(drafts)}')
            if scene.vt_draft <= len(drafts):
                path = drafts[scene.vt_draft - 1]
                button(row, 'resume', 'Resume ' + stamp(path), entry=path.name)
        ui.operator('velthrain.refresh', text='Refresh values and colours', icon='FILE_REFRESH')
        button(ui, 'compare', 'Compare and validate', 'CHECKMARK')
        review = reviews.get(scene.session_uid)
        if review:
            box = ui.box()
            box.label(text='Last comparison · ' + review[1][:8])
            lines(box, context, review[0])
            button(box, 'frames', 'Check rendered frames locally', 'RENDER_STILL')
            button(box, 'accept', 'Accept reviewed changes', 'CHECKMARK')
        row = ui.row(align=True)
        button(row, 'before', 'Study source')
        button(row, 'after', 'Study draft')
        button(ui, 'play', 'Play draft locally', 'PLAY')
        if game.url:
            ui.label(text=game.url)
            button(ui, 'stop', 'Stop local preview', 'PAUSE')
        history = backend['latest'](storage)
        if history:
            ui.prop(scene, 'vt_history', text='History · ' + stamp(history))
            if scene.vt_history:
                lines(ui, context, backend['load'](history)['lines'])
                button(ui, 'undo', 'Recover interrupted review' if history.name == 'pending.json'
                       else 'Undo latest batch', 'LOOP_BACK', history.name)


def register():
    scene = bpy.types.Scene
    scene.vt_include = bpy.props.BoolProperty(name='Include in draft', default=True)
    scene.vt_reset = bpy.props.BoolProperty(name='Reset this subject to generator')
    scene.vt_draft = bpy.props.IntProperty(name='Draft, newest first', default=1, min=1)
    scene.vt_history = bpy.props.BoolProperty(default=False)
    for cls in (Workshop, WorkshopPanel):
        bpy.utils.register_class(cls)
