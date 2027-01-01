"""Local editing scenes for Velthrain. The only output is a reviewed JSON proposal."""
from array import array
import hashlib
import json
import math
import runpy
from pathlib import Path
import shutil
import subprocess
import tempfile
import uuid

import bpy
from bpy_extras.io_utils import ExportHelper

TOOLS = Path(__file__).resolve().parent
SURFACES = ('stone', 'wood', 'roof', 'plaster', 'tile', 'cobble', 'cloth', 'banner', 'metal', 'dark', 'actorCloth')
SPELLS = ('Bolt', 'Fireball', 'Frost nova', 'Blink', 'Tempest')
DEFAULT_KEYS = [[49, 0, 49, 0, 55.166667, 0, 'BEZIER'],
                [67.5, 1, 61.333333, 1, 77, 1, 'BEZIER'],
                [96, 0, 86.5, 0, 96, 0, 'BEZIER']]
SESSIONS = {}


def run(script, option, request=None):
    cmd = [shutil.which('node') or 'node', str(TOOLS / script), str(option)]
    result = subprocess.run(cmd, input=json.dumps(request), capture_output=True, text=True,
                            encoding='utf8', cwd=TOOLS.parent, timeout=90)
    if result.returncode:
        lines = [line for line in result.stderr.splitlines() if 'Error:' in line]
        raise ValueError(lines[-1] if lines else result.stderr[:250])
    return result.stdout


def require(ok, message):
    if not ok:
        raise ValueError(message)


def fingerprint(obj, face=False):
    mesh = obj.data
    require(obj.type == 'MESH' and (face or not mesh.shape_keys), 'Keep the original mesh without shape keys')
    rig = None
    if obj.vertex_groups:
        require(len(obj.modifiers) == 1 and obj.modifiers[0].type == 'ARMATURE', 'Keep the armature modifier')
        rig = obj.modifiers[0].object
        require(rig and rig == obj.parent, 'Keep the original rig parent')
    else:
        require(not obj.modifiers, 'Apply no modifiers to a static batch')
    h = hashlib.sha256()
    for coll, name, width, dtype in ((mesh.loops, 'vertex_index', 1, 'i'), (mesh.edges, 'vertices', 2, 'i'),
                                    (mesh.polygons, 'loop_start', 1, 'i'),
                                    (mesh.attributes['_VT_INDEX'].data, 'value', 1, 'f')):
        buf = array(dtype, [0]) * (width * len(coll))
        coll.foreach_get(name, buf)
        h.update(buf)
    for bone in rig.data.bones if rig else ():
        h.update(str((bone.name, bone.parent and bone.parent.name, [tuple(r) for r in bone.matrix_local])).encode())
    h.update(str(([g.name for g in obj.vertex_groups], [tuple(r) for r in obj.matrix_basis])).encode())
    return h.digest()


def point(v):
    x, y, z = v.co
    return (x, z, -y)


def weights(v, joints):
    return tuple(sorted((joints[g.group], g.weight) for g in v.groups if g.weight > 0))


def read_mesh(obj, binding, patch):
    names = binding['bones']
    ids = obj.data.attributes['_VT_INDEX'].data
    indices = [int(x.value) for x in ids]
    require(sorted(indices + binding['unused']) == list(range(binding['count'])), 'Importer changed the vertex IDs')
    require(math.dist(point(obj.data.vertices[indices.index(binding['firstId'])]), binding['first']) < 1e-5,
            'Unsupported bind conversion')
    groups = [g.name for g in obj.vertex_groups]
    require(set(groups) == set(names), 'Missing or renamed vertex group')
    joints = [names.index(g) for g in groups]
    baseline = [(point(v), weights(v, joints)) for v in obj.data.vertices]
    incoming = {}
    if patch:
        require(patch['base'] == binding['base'], 'Generator changed. Review the saved mesh patch.')
        incoming = {row[0]: row for row in patch['rows']}
    for v, idx in zip(obj.data.vertices, indices):
        if idx not in incoming:
            continue
        _, pos, paint = incoming[idx]
        if pos:
            x, y, z = pos
            v.co = x, -z, y
        if paint:
            for g in list(g.group for g in v.groups):
                obj.vertex_groups[g].remove([v.index])
            for bone, amount in paint:
                obj.vertex_groups[names[bone]].add([v.index], amount, 'REPLACE')
    obj.data.update()
    return obj, fingerprint(obj), indices, joints, baseline, binding['base']


def mesh_rows(data):
    obj, topology, indices, joints, baseline, base = data
    require(fingerprint(obj) == topology and len(obj.data.vertices) == len(indices),
            'Topology, transforms, rig or groups changed. Only bind positions and weights are supported.')
    rows = []
    for v, idx, (old, paint) in zip(obj.data.vertices, indices, baseline):
        pos, current = point(v), weights(v, joints)
        moved = pos != old
        if not moved and current == paint:
            continue
        require(math.dist(old, pos) <= 0.08, f'Vertex {idx} moved more than 8 cm')
        changed = None
        if current != paint:
            require(1 <= len(current) <= 3 and abs(sum(w for _, w in current) - 1) < 1e-6,
                    f'Normalize vertex {idx} and limit it to three influences')
            changed = [[i, round(w, 8)] for i, w in current]
        rows.append([idx, [round(c, 7) for c in pos] if moved else None, changed])
    return sorted(rows)


def open_mesh(scene, data, selection):
    request = dict(selection, direct=True, motion='Idle', values=data['values'])
    with tempfile.TemporaryDirectory() as tmp:
        path = Path(tmp) / 'bind.glb'
        bindings = json.loads(run('visual-preview.mjs', path, request))['bindings']
        require(bindings, 'This subject uses a different mesh builder. Try a mage or a named resident.')
        require(bpy.ops.import_scene.gltf(filepath=str(path)) == {'FINISHED'}, 'Bind import failed')
    meshes = {}
    for obj in scene.objects:
        if obj.type != 'MESH' or '_VT_PATTERN' not in obj.data.attributes:
            if obj.type == 'MESH':
                obj.hide_select = True
                obj.name = 'Reference · ' + obj.name
            continue
        key = list(bindings)[int(obj.data.attributes['_VT_PATTERN'].data[0].value) - 1]
        obj.name = key
        obj['vt_rig'] = bindings[key].get('rig') or ''
        obj.show_all_edges = True
        if bindings[key]['bones']:
            obj.parent.data.pose_position = 'REST'
        meshes[key] = read_mesh(obj, bindings[key], data['art']['meshes'].get(key))
    require(meshes.keys() == bindings.keys(), 'Incomplete bind mesh import')
    bpy.ops.object.select_all(action='DESELECT')
    active = next(iter(meshes.values()))[0]
    active.select_set(True)
    bpy.context.view_layer.objects.active = active
    return meshes


def open_curve(keys):
    bpy.ops.object.empty_add(type='PLAIN_AXES')
    obj = bpy.context.object
    obj.name = 'Wrist recovery · 0 to 100 percent'
    for k in keys:
        obj.location.z = k[1]
        obj.keyframe_insert(data_path='location', index=2, frame=k[0])
    curve = fcurve(obj)
    for p, k in zip(curve.keyframe_points, keys):
        p.interpolation = k[6]
        p.handle_left_type = p.handle_right_type = 'FREE'
        p.handle_left = k[2:4]
        p.handle_right = k[4:6]
    curve.update()
    return obj


def fcurve(obj):
    anim = obj.animation_data
    require(anim and anim.action and len(anim.action.layers) == 1 and not anim.drivers and not anim.nla_tracks,
            'Keep one unmodified recovery action')
    strips = anim.action.layers[0].strips
    require(len(strips) == 1, 'Use one recovery strip')
    channels = strips[0].channelbag(anim.action_slot).fcurves
    require(len(channels) == 1 and channels[0].data_path == 'location' and channels[0].array_index == 2
            and not channels[0].modifiers and not channels[0].mute, 'Edit the Z curve only, without modifiers')
    return channels[0]


def curve_keys(obj):
    return [[round(x, 6) for x in (*p.co, *p.handle_left, *p.handle_right)] + [p.interpolation]
            for p in fcurve(obj).keyframe_points]


def open_shader(key, graph, values):
    bpy.ops.mesh.primitive_uv_sphere_add()
    obj = bpy.context.object
    obj.name = 'Finish · ' + key
    mat = bpy.data.materials.new(obj.name)
    mat.use_nodes = True
    obj.data.materials.append(mat)
    tree = mat.node_tree
    bsdf = next(n for n in tree.nodes if n.type == 'BSDF_PRINCIPLED')
    defaults = {'tint': [1, 1, 1], 'roughness': values.get(key + 'Roughness', 0.88),
                'metallic': values['metalReflectance'] if key == 'metal' else 0}
    def connect(expr, socket, x, y):
        if isinstance(expr, (float, int)):
            socket.default_value = expr
            return
        if expr[0] == 'VALUE':
            node = tree.nodes.new('ShaderNodeValue')
            out = node.outputs[0]
            out.default_value = expr[1]
        elif expr == 'FACING':
            node = tree.nodes.new('ShaderNodeLayerWeight')
            node.inputs['Blend'].default_value = 0.5
            out = node.outputs['Facing']
        else:
            node = tree.nodes.new('ShaderNodeMath')
            node.operation = expr[0]
            connect(expr[1], node.inputs[0], x-230, y+150)
            connect(expr[2], node.inputs[1], x-230, y-150)
            out = node.outputs[0]
        node.location = (x, y)
        tree.links.new(out, socket)
    bsdf.inputs['Base Color'].default_value = [*graph.get('tint', defaults['tint']), 1]
    for k, y in [('roughness', 450), ('metallic', -350)]:
        connect(graph.get(k, defaults[k]), bsdf.inputs[k.title()], -530, y)
    return mat, defaults, unsupported(bsdf)


def unsupported(bsdf):
    result = []
    for socket in bsdf.inputs:
        if socket.name in ('Base Color', 'Roughness', 'Metallic') or not hasattr(socket, 'default_value'):
            continue
        v = socket.default_value
        result.append(tuple(v) if hasattr(v, '__iter__') or hasattr(v, '__len__') else v)
    return result


def scalar(socket, depth=0):
    require(depth <= 5, 'Shader expression is too deep')
    if not socket.is_linked:
        return round(socket.default_value, 5)
    link, = socket.links
    node = link.from_node
    require(not node.mute, 'Remove muted nodes')
    if node.type == 'VALUE':
        return ['VALUE', round(link.from_socket.default_value, 5)]
    if node.type == 'LAYER_WEIGHT':
        require(link.from_socket.name == 'Facing' and not any(i.is_linked for i in node.inputs)
                and node.inputs['Blend'].default_value == 0.5, 'Use Facing with Blend 0.5 and the default normal')
        return 'FACING'
    require(node.type == 'MATH' and not node.use_clamp, 'Use Math, Value or Layer Weight → Facing')
    return [node.operation, scalar(node.inputs[0], depth+1), scalar(node.inputs[1], depth+1)]


def shader_graph(value):
    mat, defaults, other = value
    tree = mat.node_tree
    require(tree and not tree.animation_data, 'Use a static material')
    output, = [n for n in tree.nodes if n.type == 'OUTPUT_MATERIAL' and n.is_active_output]
    bsdf = output.inputs['Surface'].links[0].from_node
    require(bsdf.type == 'BSDF_PRINCIPLED' and not bsdf.mute, 'Keep the Principled BSDF connected to Surface')
    require(all(i.name in ('Metallic', 'Roughness') or not i.is_linked for i in bsdf.inputs)
            and all(i.name == 'Surface' or not i.is_linked for i in output.inputs), 'Unsupported socket connection')
    require(unsupported(bsdf) == other and bsdf.inputs['Base Color'].default_value[3] == 1,
            'Only Base Color RGB, Roughness and Metallic can be exported')
    tint = [round(x, 5) for x in bsdf.inputs['Base Color'].default_value[:3]]
    graph = dict(tint=tint, roughness=scalar(bsdf.inputs['Roughness']), metallic=scalar(bsdf.inputs['Metallic']))
    return {k: v for k, v in graph.items() if v != defaults[k]}


world = runpy.run_path(str(TOOLS / 'blender-world.py'), init_globals={'editor': globals()})
character = runpy.run_path(str(TOOLS / 'blender-character.py'), init_globals={'editor': globals()})


def begin(home, family, restored=None):
    require(bpy.context.mode == 'OBJECT', 'Switch to Object Mode first')
    live = {s.get('vt_session') for s in bpy.data.scenes}
    for token in list(SESSIONS):
        if token not in live:
            del SESSIONS[token]
    data = json.loads(run('art-review.mjs', '--state'))
    selection = dict(target=home.vt_target, form=home.vt_form, weapon=home.vt_weapon,
                     armor=home.vt_armor, portrait=home.vt_portrait)
    extension = world if family in world['families'] else character
    extended = family in extension['families']
    name = extension['name_for'](home, family) if extended else {
        'meshes': home.vt_target, 'curves': home.vt_motion, 'shaders': home.vt_finish}[family]
    if family == 'curves':
        require(selection['target'] == 'mage' and name in SPELLS, 'Choose Mage and one spell')
    scene = bpy.data.scenes.new('Edit · ' + name)
    bpy.context.window.scene = scene
    source = data['art'].setdefault(family, {})
    if restored:
        data['art'][family] = {**source, **restored}
    try:
        if extended:
            items = extension['begin'](scene, data, selection, family, name)
        elif family == 'meshes':
            items = open_mesh(scene, data, selection)
        elif family == 'curves':
            key = str(SPELLS.index(name))
            scene.frame_start, scene.frame_end = 0, 100
            items = {key: open_curve(data['art'][family].get(key) or DEFAULT_KEYS)}
            scene.frame_set(68)
        else:
            items = {name: open_shader(name, data['art'][family].get(name) or {}, data['values'])}
        session = dict(scene=scene, home=home, family=family, items=items, selection=selection,
                       source=source, base=data['base'], name=name)
        session['initial'] = capture(session)
        session['revision'] = home.get('vt_revision')
        if restored:
            for key in restored:
                require(key in items, 'Draft subject changed')
                original = source.get(key)
                if family == 'meshes':
                    original = original['rows'] if original else []
                elif extended:
                    pass
                elif family == 'shaders':
                    original = original or {}
                else:
                    original = original or DEFAULT_KEYS
                session['initial'][key] = original
        token = uuid.uuid4().hex
        scene['vt_session'] = token
        SESSIONS[token] = session
        return session
    except Exception:
        bpy.context.window.scene = home
        bpy.data.scenes.remove(scene)
        raise


def capture(session):
    get = dict(meshes=mesh_rows, curves=curve_keys, shaders=shader_graph, actions=character['action'],
               expressions=character['face'], equipment=character['equipment'], **world['readers'])[session['family']]
    return {key: get(value) for key, value in session['items'].items()}


def proposal(session, reset=False, *, batch=False):
    require(bpy.context.mode == 'OBJECT', 'Switch to Object Mode before exporting')
    require(batch or bpy.context.scene == session['scene'], 'Use the original editing scene')
    changes = {}
    family = session['family']
    for key, item in (session['items'] if reset else capture(session)).items():
        if reset:
            if key in session['source']:
                changes[key] = None
            continue
        if item == session['initial'][key]:
            continue
        if family == 'meshes' and item:
            item = dict(subject=session['selection'], base=session['items'][key][-1], rows=item)
        changes[key] = item or None
    if batch and not changes:
        return None
    require(changes, 'No supported changes to export')
    return dict(format='velthrain.direct/1', base=session['base'], changes={family: changes})


def save(session, path, reset=False):
    require(path.suffix.lower() == '.json' and TOOLS.parent not in path.resolve().parents,
            'Choose a new JSON file outside the project')
    request = proposal(session, reset)
    run('art-review.mjs', '--stdin', request)
    with path.open('x', encoding='utf8') as out:
        json.dump(request, out, indent=2, allow_nan=False)
        out.write('\n')


class Edit(bpy.types.Operator):
    bl_idname = 'velthrain.direct'
    bl_label = 'Open direct editor'
    family: bpy.props.StringProperty()

    def execute(self, context):
        try:
            if self.family == 'return':
                context.window.scene = SESSIONS[context.scene['vt_session']]['home']
            else:
                begin(context.scene, self.family)
            return {'FINISHED'}
        except Exception as error:
            self.report({'ERROR'}, str(error))
            return {'CANCELLED'}


class SaveDirect(bpy.types.Operator, ExportHelper):
    bl_idname = 'velthrain.save_direct'
    bl_label = 'Export direct proposal'
    filename_ext = '.json'
    reset: bpy.props.BoolProperty(default=False, options={'HIDDEN', 'SKIP_SAVE'})

    def execute(self, context):
        try:
            session = SESSIONS[context.scene['vt_session']]
            require(context.scene == session['scene'], 'Use the original editing scene')
            save(session, Path(self.filepath), self.reset)
            self.report({'INFO'}, 'Proposal checked and saved')
            return {'FINISHED'}
        except Exception as error:
            self.report({'ERROR'}, str(error))
            return {'CANCELLED'}


class DirectPanel(bpy.types.Panel):
    bl_label = 'Direct editing'
    bl_order = 0
    bl_idname = 'VELTHRAIN_PT_direct'
    bl_space_type = 'VIEW_3D'
    bl_region_type = 'UI'
    bl_category = 'Velthrain'

    @classmethod
    def poll(cls, context):
        return 'visual_base' in context.scene or context.scene.get('vt_session') in SESSIONS

    def draw(self, context):
        ui, scene = self.layout, context.scene
        session = SESSIONS.get(scene.get('vt_session'))
        if not session:
            ui.label(text='Open from accepted source')
            world['draw'](ui, scene, None)
            character['draw'](ui, scene, None)
            if scene.vt_target == 'props':
                ui.label(text='Use Settlement controls for props')
            else:
                ui.operator('velthrain.direct', text='Edit mesh and skin weights').family = 'meshes'
            if scene.vt_target == 'mage' and scene.vt_motion in SPELLS:
                ui.operator('velthrain.direct', text='Edit wrist recovery curve').family = 'curves'
            ui.prop(scene, 'vt_finish', text='Finish')
            ui.operator('velthrain.direct', text='Edit shader nodes').family = 'shaders'
            return
        ui.label(text=session['name'])
        if session['family'] in world['families']:
            world['draw'](ui, scene, session)
        if session['family'] in character['families']:
            character['draw'](ui, scene, session)
        for line in {
            'meshes': (['Edit Mode or Weight Paint', 'Keep topology and existing bones', '8 cm max · normalize to 3 joints']
                       if any(item[3] for item in session['items'].values())
                       else ['Edit Mode · positions only', 'Keep topology · 8 cm maximum']),
            'curves': ['Graph Editor · Z Location', '49–96% · zero at both ends', 'Linear or Bézier · peak up to 1.25'],
            'shaders': ['Shader Editor · Principled BSDF', 'Tint, Roughness and Metallic', 'Math, Value and Facing'],
        }.get(session['family'], []):
            ui.label(text=line)
        ui.operator('velthrain.save_direct').reset = False
        ui.operator('velthrain.save_direct', text='Propose reset to generator').reset = True
        ui.operator('velthrain.direct', text='Return and keep scene').family = 'return'


def register():
    world['register']()
    bpy.types.Scene.vt_finish = bpy.props.EnumProperty(items=[(s, s, '') for s in SURFACES])
    for cls in (Edit, SaveDirect, DirectPanel):
        bpy.utils.register_class(cls)
