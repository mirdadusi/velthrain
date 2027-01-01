"""Run from this checkout with blender --factory-startup --offline-mode --python tools/blender-visuals.py.

The panel lives for this session. The workshop reviews accepted changes separately from manual exports.
"""
import json
import math
from pathlib import Path
import runpy
import shutil
import subprocess
import tempfile
import uuid

import bmesh
import bpy
from bpy_extras.io_utils import ExportHelper

TOOLS = Path(__file__).resolve().parent
direct = runpy.run_path(str(TOOLS / 'blender-direct.py'))
sync = runpy.run_path(str(TOOLS / 'visual_sync.py'))
COLLAR = TOOLS.parent / 'src/expeditions/dhoram/prism-collar.glb'


FIELDS = sync['FIELDS']
GROUPS = list(dict.fromkeys(row[0] for row in FIELDS.values()))


def node(*args, request=None, tools=TOOLS):
    binary = shutil.which('node')
    if not binary:
        raise ValueError('Launch Blender from a terminal with the project Node executable on PATH')
    result = subprocess.run([binary, str(tools / 'visual-preview.mjs'), *args],
                            cwd=tools.parent, input=json.dumps(request), capture_output=True,
                            timeout=45, text=True, encoding='utf8')
    if result.returncode:
        error = next((line for line in result.stderr.splitlines() if 'Error:' in line), result.stderr[:240])
        raise ValueError(error)
    return json.loads(result.stdout)


def brass(scene):
    obj = scene.objects[scene['collar']]
    material = next(slot.material for slot in obj.material_slots if slot.name.split('.')[0] == 'Hammered brass')
    shader = next(node for node in material.node_tree.nodes if node.type == 'BSDF_PRINCIPLED')
    return shader.inputs['Roughness']


def resize(scene, _context):
    size = scene.velthrain_width
    for obj in scene.objects:
        if obj.get('meridian_mark'):
            obj.scale = (size, size, 0.015)


def settings(scene):
    values = {row.name: round(row.value, 3) for row in scene.vt_fields}
    values['meridianInlayMetres'] = round(scene.velthrain_width, 3)
    values['prismBrassRoughness'] = round(brass(scene).default_value, 3)
    return sync['validate'](values)


def edits(scene):
    return sync['proposal'](sync['decode'](scene['visual_base']), settings(scene))


def palette_edits(scene):
    changes = []
    for row in scene.vt_swatches:
        color = ''.join(f'{round(c * 255):02x}' for c in row.rgb)
        if color != row.original.lower():
            changes.append({'at': row.offset, 'from': row.original, 'to': color})
    if changes:
        return {'format': 'velthrain.palette/1', 'file': scene['vt_file'],
                'base': scene['vt_hash'], 'changes': changes}
    return None


def load_colors(scene, file, entry):
    scene.vt_swatches.clear()
    scene['vt_file'], scene['vt_hash'] = file, entry['base']
    for swatch in entry['colors']:
        row = scene.vt_swatches.add()
        row.name = f"{swatch['line']} · {swatch['label']}"
        row.original = swatch['color']
        row.offset = swatch['at']
        row.rgb = [v / 255 for v in bytes.fromhex(row.original)]


def refresh(scene, discard=False):
    current = sync['read_source']()
    if not discard and 'visual_base' in scene:
        request = edits(scene)
        if request['changes'] and sync['review'](current, request) != current:
            raise ValueError('Export your edits or reset the preview before refreshing')
        if palette_edits(scene):
            raise ValueError('Export colours or reset the preview before refreshing')
    entry = node('--palette', scene.vt_file)
    load_colors(scene, scene.vt_file, entry)
    scene.velthrain_width = current['meridianInlayMetres']
    brass(scene).default_value = current['prismBrassRoughness']
    for key, value in current.items():
        if key in ('meridianInlayMetres', 'prismBrassRoughness'):
            continue
        row = scene.vt_fields.get(key) or scene.vt_fields.add()
        row.name = key
        row.value = value
        _, _, low, high = FIELDS[key]
        row.id_properties_ui('control').update(min=low, max=high, default=value, precision=3)
    scene['visual_base'] = json.dumps(current)
    workshop['baseline'](scene)


def export(scene, path, palette_only=False):
    request = edits(scene)
    colors = palette_edits(scene)
    if palette_only:
        if not colors:
            raise ValueError('No colour changes to export')
        request = colors
    if not request['changes']:
        raise ValueError('No changes to export')
    if path.suffix.lower() != '.json' or TOOLS.parent in path.resolve().parents:
        raise ValueError('Choose a new JSON file outside the game folder')
    with path.open('x', encoding='utf8') as file:
        json.dump(request, file, indent=2)
        file.write('\n')


class Refresh(bpy.types.Operator):
    bl_idname = 'velthrain.refresh'
    bl_label = 'Refresh from source'
    bl_options = {'UNDO'}
    discard: bpy.props.BoolProperty(default=False, options={'SKIP_SAVE'})

    def invoke(self, context, event):
        if self.discard:
            return context.window_manager.invoke_confirm(self, event)
        return self.execute(context)

    def execute(self, context):
        try:
            refresh(context.scene, self.discard)
        except (ValueError, OSError, KeyError, subprocess.SubprocessError) as exc:
            self.report({'ERROR'}, str(exc))
            return {'CANCELLED'}
        return {'FINISHED'}


class Export(bpy.types.Operator, ExportHelper):
    bl_idname = 'velthrain.export'
    bl_label = 'Export proposal'
    filename_ext = '.json'
    palette_only: bpy.props.BoolProperty(default=False, options={'HIDDEN', 'SKIP_SAVE'})
    filter_glob: bpy.props.StringProperty(default='*.json', options={'HIDDEN'})

    def execute(self, context):
        try:
            export(context.scene, Path(self.filepath), self.palette_only)
        except (ValueError, OSError, KeyError, subprocess.SubprocessError) as exc:
            self.report({'ERROR'}, str(exc))
            return {'CANCELLED'}
        self.report({'INFO'}, 'Colour proposal saved' if self.palette_only else 'Value proposal saved')
        return {'FINISHED'}


class VisualSetting(bpy.types.PropertyGroup):
    @property
    def value(self):
        return self['control']

    @value.setter
    def value(self, v):
        self['control'] = float(v)


class VisualSwatch(bpy.types.PropertyGroup):
    offset: bpy.props.IntProperty()
    original: bpy.props.StringProperty()
    rgb: bpy.props.FloatVectorProperty(size=3, subtype='COLOR_GAMMA', min=0, max=1)


class LoadColors(bpy.types.Operator):
    bl_idname = 'velthrain.colors'
    bl_label = 'Load selected colours'

    def execute(self, context):
        scene = context.scene
        try:
            if palette_edits(scene):
                raise ValueError('Export pending colours, then discard and reset before switching files')
            load_colors(scene, scene.vt_file, node('--palette', scene.vt_file))
        except (ValueError, OSError, subprocess.SubprocessError) as exc:
            self.report({'ERROR'}, str(exc))
            return {'CANCELLED'}
        return {'FINISHED'}


def clear_study(scene):
    # Only retire IDs created by our previous import. Preserve other scenes,
    # unrelated objects and data which the artist has linked elsewhere.
    token = scene.get('vt_import', '')
    for obj in list(scene.objects):
        if (token and obj.get('vt_study') == token and len(obj.users_scene) == 1
                and len(obj.users_collection) == 1 and not obj.use_fake_user):
            bpy.data.objects.remove(obj, do_unlink=True)
    for pool in (bpy.data.meshes, bpy.data.armatures, bpy.data.materials, bpy.data.actions):
        for item in list(pool):
            if token and item.get('vt_study') == token and not item.users:
                pool.remove(item)
    for obj in scene.objects:
        if obj.get('vt_pilot'):
            obj.hide_set(False)
    scene.render.fps = 24
    scene.frame_end = 96
    scene.frame_set(0)
    scene['vt_study_title'] = ''


def motion_field(scene):
    if scene.vt_target in COMBATANTS:
        return 'vt_combat'
    if scene.vt_target in RESIDENTS:
        return 'vt_resident'
    if scene.vt_target in ('stag', 'doe', 'white', 'wagon'):
        return 'vt_travel'
    if scene.vt_target == 'mage':
        return 'vt_motion'
    return None


def study(scene, *, project=None):
    field = motion_field(scene)
    motion = getattr(scene, field) if field else 'Automatic'
    request = dict(target=scene.vt_target, motion=motion, form=scene.vt_form,
                   armor=scene.vt_armor, weapon=scene.vt_weapon, portrait=scene.vt_portrait,
                   values=settings(scene), palette=palette_edits(scene))
    with tempfile.TemporaryDirectory() as temp:
        path = Path(temp) / 'study.glb'
        if project:
            request.update(values=json.loads((project / 'src/render/visual-values.json').read_bytes()), palette=None)
        result = node(str(path), request=request, tools=project / 'tools' if project else TOOLS)
        clear_study(scene)
        pools = (bpy.data.objects, bpy.data.meshes, bpy.data.armatures, bpy.data.materials, bpy.data.actions)
        scene['vt_import'] = uuid.uuid4().hex
        previous = {item for pool in pools for item in pool}
        scene.render.fps = 30
        scene.frame_end = max(1, result['frames'] - 1)
        try:
            if bpy.ops.import_scene.gltf(filepath=str(path)) != {'FINISHED'}:
                raise ValueError('Preview import failed')
        finally:
            for pool in pools:
                for item in pool:
                    if item not in previous:
                        item['vt_study'] = scene['vt_import']
        for obj in scene.objects:
            if obj.get('vt_pilot'):
                obj.hide_set(True)
        scene['vt_study_title'] = scene.vt_target + ' · ' + (motion if result['animated'] else 'Static')
        scene.frame_set(0)
        return result


class Study(bpy.types.Operator):
    bl_idname = 'velthrain.study'
    bl_label = 'Rebuild study from current values'
    close: bpy.props.BoolProperty(default=False, options={'SKIP_SAVE'})

    def execute(self, context):
        try:
            if self.close:
                clear_study(context.scene)
            else:
                study(context.scene)
        except (ValueError, KeyError, OSError, RuntimeError, subprocess.SubprocessError) as exc:
            self.report({'ERROR'}, str(exc))
            return {'CANCELLED'}
        return {'FINISHED'}


class VELTHRAIN_PT_visuals(bpy.types.Panel):
    bl_label = 'Visual values'
    bl_order = 1
    bl_space_type = 'VIEW_3D'
    bl_region_type = 'UI'
    bl_category = 'Velthrain'

    @classmethod
    def poll(cls, context):
        return 'visual_base' in context.scene

    def draw(self, context):
        ui, scene = self.layout, context.scene
        ui.prop(scene, 'vt_target', text='Study')
        if scene.vt_target == 'mage':
            ui.prop(scene, 'vt_form', text='Form')
            ui.prop(scene, 'vt_portrait')
            ui.prop(scene, 'vt_weapon')
            ui.prop(scene, 'vt_armor')
        field = motion_field(scene)
        if field:
            ui.prop(scene, field, text='Motion')
        ui.operator('velthrain.study')
        if scene.get('vt_study_title'):
            ui.label(text='Last study · ' + scene['vt_study_title'])
            ui.operator('velthrain.study', text='Return to collar and marks').close = True
        ui.separator()
        ui.prop(scene, 'vt_group', text='Controls')
        if scene.vt_group == 'Colours':
            ui.prop(scene, 'vt_file', text='Source')
            ui.operator('velthrain.colors')
            ui.label(text=scene['vt_file'].split('/')[-1])
            ui.prop(scene, 'vt_filter', text='Find')
            for row in scene.vt_swatches:
                if scene.vt_filter.lower() in (row.name + ' ' + row.original).lower():
                    ui.prop(row, 'rgb', text=row.name)
            ui.operator('velthrain.export', text='Export colour proposal').palette_only = True
        else:
            ui.prop(scene, 'vt_search', text='Find in all groups', icon='VIEWZOOM')
            query = scene.vt_search.strip().lower()
            last = None
            for key, (group, label, _, _) in FIELDS.items():
                if query:
                    if query not in (group + ' ' + label + ' ' + key).lower():
                        continue
                    if group != last:
                        ui.label(text=group)
                elif scene.vt_group != group:
                    continue
                last = group
                if key == 'meridianInlayMetres':
                    ui.prop(scene, 'velthrain_width', slider=True)
                elif key == 'prismBrassRoughness':
                    ui.prop(brass(scene), 'default_value', text=label, slider=True)
                else:
                    ui.prop(scene.vt_fields[key], '["control"]', text=label, slider=True)
            if last is None:
                ui.label(text='Clear the search to see this group')
            ui.operator('velthrain.export', text='Export value proposal').palette_only = False
        for key, change in edits(scene)['changes'].items():
            ui.label(text=f"{key}  {change['from']} → {change['to']}")
        ui.label(text=f"{len((palette_edits(scene) or {}).get('changes', []))} pending colours")
        ui.operator('velthrain.refresh')
        ui.operator('velthrain.refresh', text='Discard and reset').discard = True


def preview():
    # Keep the collar and marks in their own scene alongside transient studies.
    scene = bpy.data.scenes.new('Velthrain · visual values')
    bpy.context.window.scene = scene
    scene.render.fps = 24
    scene.frame_start, scene.frame_end = 0, 96
    bpy.ops.import_scene.gltf(filepath=str(COLLAR))
    collar, = scene.objects
    scene['collar'] = collar.name
    for name, z, width, height, color in [
        ('Bronze', 0.14, 0.87, 0.065, (0.42, 0.17, 0.05, 1)),
        ('Inlay', 0.19, 1, 0.015, (0.25, 0.96, 1, 1)),
    ]:
        material = bpy.data.materials.new(name)
        material.diffuse_color = color
        mesh = bpy.data.meshes.new(name)
        cube = bmesh.new()
        bmesh.ops.create_cube(cube, size=1)
        cube.to_mesh(mesh)
        cube.free()
        mesh.materials.append(material)
        for i in range(12):
            a = i * math.tau / 12
            obj = bpy.data.objects.new(f'{name} {i + 1}', mesh)
            scene.collection.objects.link(obj)
            obj.location = (math.sin(a) * 7.83, -math.cos(a) * 7.83, z)
            obj.rotation_euler.z = a + math.pi / 4
            obj.scale = (width, width, height)
            obj.hide_select = True
            if name == 'Inlay':
                obj['meridian_mark'] = True
    for obj in scene.objects:
        obj['vt_pilot'] = True
    refresh(scene)
    scene.frame_set(0)
    return scene


workshop = runpy.run_path(str(TOOLS / 'blender-workshop.py'), init_globals={'panel': globals()})


def start():
    global COMBATANTS, RESIDENTS
    menu = node('--catalog')
    COMBATANTS, RESIDENTS = set(menu['combatants']), set(menu['residents'])
    for cls in (VisualSetting, VisualSwatch, Refresh, Export, Study, LoadColors, VELTHRAIN_PT_visuals):
        bpy.utils.register_class(cls)
    scene = bpy.types.Scene
    scene.vt_fields = bpy.props.CollectionProperty(type=VisualSetting)
    scene.vt_swatches = bpy.props.CollectionProperty(type=VisualSwatch)
    scene.vt_filter = bpy.props.StringProperty()
    scene.vt_search = bpy.props.StringProperty()
    scene.vt_file = bpy.props.EnumProperty(items=[(f, f[4:], f) for f in menu['files']],
                                           default='src/render/world/interiors.js')
    scene.vt_group = bpy.props.EnumProperty(items=[(g, g, '') for g in GROUPS + ['Colours']])
    scene.vt_target = bpy.props.EnumProperty(items=[(key, name, key) for key, name in menu['targets'].items()])
    scene.vt_motion = bpy.props.EnumProperty(items=[(m, m, '') for m in
        ['Idle', 'Run', 'Talk', 'Jump', 'Hit', 'Fall'] + menu['spells']], default='Fireball')
    scene.vt_combat = bpy.props.EnumProperty(items=[(m, m, '') for m in ['Idle', 'Run', 'Attack', 'Hit', 'Fall']])
    scene.vt_resident = bpy.props.EnumProperty(items=[(m, m, '') for m in ['Idle', 'Talk']])
    scene.vt_travel = bpy.props.EnumProperty(items=[(m, m, '') for m in ['Idle', 'Run']])
    scene.vt_form = bpy.props.EnumProperty(items=[(race + body, race + ' · ' + body, '')
        for race in ('Human', 'Elf', 'Dwarf') for body in ('Woman', 'Man')])
    scene.vt_weapon = bpy.props.IntProperty(name='Weapon', min=0, max=7)
    scene.vt_armor = bpy.props.IntProperty(name='Armor', min=0, max=7)
    scene.vt_portrait = bpy.props.BoolProperty(name='Portrait detail')
    low, high = sync['LIMITS']['meridianInlayMetres']
    bpy.types.Scene.velthrain_width = bpy.props.FloatProperty(
        name='Inlay width (m)', min=low, max=high, precision=3, update=resize)
    direct['register']()
    direct['character']['register'](RESIDENTS)
    workshop['register']()
    return preview()


if __name__ == '__main__':
    start()
