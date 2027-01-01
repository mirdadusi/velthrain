"""Character scenes use the original bind mesh and the Workshop proposal contract."""
import json
import math
import re

import bpy
import bmesh
from mathutils import Vector

# Loaded by blender-direct.py with the existing bind importer.
require = editor['require']
families = ('actions', 'expressions', 'equipment')
bones = ['hips', 'spine', 'head'] + [name + str(side) for side in (-1, 1)
         for name in ('leg', 'knee', 'foot', 'arm', 'elbow', 'hand')]
expressions = ('Speech', 'Blink', 'Cast')


def action_name(home):
    role = home.vt_target
    if role == 'mage':
        motion = home.vt_motion
    elif role in ('knight', 'archer', 'warden'):
        motion = home.vt_combat
    elif role in residents:
        role, motion = 'resident', home.vt_resident
    else:
        return None
    if motion == 'Fall':
        return None
    return role + '-' + ('Frost' if motion == 'Frost nova' else motion)


def name_for(home, family):
    if family == 'actions':
        name = action_name(home)
        require(name, 'Choose a compatible rig and motion')
        return name
    require(home.vt_target == 'mage', 'Select Mage')
    if family == 'expressions':
        return 'Mage face'
    return 'staff' + str(home.vt_weapon) if home.vt_socket == 'staff' else 'badge' + str(home.vt_armor)


def select(obj):
    bpy.ops.object.select_all(action='DESELECT')
    obj.hide_select = False
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj


def begin(scene, data, selection, family, name):
    models = editor['open_mesh'](scene, data, selection)
    obj = next(iter(models.values()))[0]
    rig = obj.parent
    signature = obj['vt_rig']
    layers = data['art'][family]
    if family == 'expressions':
        name = next(k for k in models if k.startswith('mageHead-'))
    saved = layers.get(name)
    if saved and family != 'expressions':
        require(saved['rig'] == signature, 'Incompatible rig. Review the saved character entry.')
    for model in models.values():
        model[0].hide_select = True
    if family == 'expressions':
        meta = models[name]
        obj = meta[0]
        if saved:
            require(saved['base'] == meta[-1], 'The face pattern changed')
        select(obj)
        obj.shape_key_add(name='Basis', from_mix=False)
        indices = {index: v for v, index in enumerate(meta[2])}
        for label in expressions:
            shape = obj.shape_key_add(name=label, from_mix=False)
            for i, x, y, z in (saved or {}).get('keys', {}).get(label, []):
                shape.data[indices[i]].co += Vector((x, -z, y))
        obj.active_shape_key_index = 1
        return {name: (meta, selection, [v.co.copy() for v in obj.data.vertices])}
    if family == 'actions':
        select(rig)
        rig.animation_data_clear()
        rig.data.pose_position = 'POSE'
        rig.show_in_front = True
        rig.data.display_type = 'STICK'
        scene.frame_start, scene.frame_end = 0, 100
        for pb in rig.pose.bones:
            pb.location = (0, 0, 0)
            pb.scale = (1, 1, 1)
            pb.rotation_mode = 'XYZ'
            pb.rotation_euler = (0, 0, 0)
            pb.lock_location = pb.lock_scale = (True, True, True)
            pb.bone.hide = pb.name not in bones
        for bone in bones:
            pb = rig.pose.bones[bone]
            # Each control's local axes must match the game before transferring Euler keys.
            m = pb.bone.matrix_local
            require(min(m[0][0], m[2][1], -m[1][2]) > 0.99999, 'Unexpected bind axes · ' + bone)
            pb.keyframe_insert(data_path='rotation_euler', frame=0)
            pb.keyframe_insert(data_path='rotation_euler', frame=100)
        rig.animation_data.action.name = 'Velthrain · ' + name
        tracks = {(b, axis): keys for b, axis, keys in (saved or {}).get('tracks', [])}
        for fc, bone, axis in channels(rig):
            keys = tracks.get((bone, axis))
            if keys:
                fc.keyframe_points.clear()
                fc.keyframe_points.add(len(keys))
                for p, k in zip(fc.keyframe_points, keys):
                    p.co = k[:2]
                    p.interpolation = k[6]
                    p.handle_left_type = p.handle_right_type = 'FREE'
                    p.handle_left, p.handle_right = k[2:4], k[4:6]
                fc.update()
        scene.frame_set(50)
        return {name: (rig, signature, next(iter(models.values())))}
    for model in models.values():
        model[0].display_type = 'WIRE'
    staff = name.startswith('staff')
    mesh = bpy.data.meshes.new(name)
    piece = bpy.data.objects.new(name, mesh)
    scene.collection.objects.link(piece)
    piece.parent = rig
    origin = Vector((0.346, -0.078, 1.009) if staff else (0, 0, 1.22))
    piece.location = origin
    if saved:
        indices = saved['indices']
        mesh.from_pydata([(x, -z, y) for x, y, z in saved['points']], [],
                         [indices[i:i+3] for i in range(0, len(indices), 3)])
    else:
        bm = bmesh.new()
        if staff:
            bmesh.ops.create_cone(bm, cap_ends=True, segments=20, radius1=0.034, radius2=0.05, depth=2.14)
            offset = Vector((0, -0.022, 0.025))
        else:
            bmesh.ops.create_icosphere(bm, subdivisions=2, radius=0.065)
            offset = Vector((0, -0.25, 0.37))
        bmesh.ops.translate(bm, vec=offset, verts=list(bm.verts))
        bm.to_mesh(mesh)
        bm.free()
    select(piece)
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    inputs = material_inputs(mat)
    inputs['Base Color'].default_value = (*(saved or {}).get('tint', [0.7, 0.38, 0.11]), 1)
    inputs['Metallic'].default_value = (saved or {}).get('metal', 0.45)
    mesh.materials.append(mat)
    return {name: (piece, origin, rig, signature, staff, {})}


def channels(rig):
    anim = rig.animation_data
    require(anim and anim.action and len(anim.action.layers) == 1 and not anim.drivers and not anim.nla_tracks,
            'Keep a single skeletal action')
    strips = anim.action.layers[0].strips
    require(len(strips) == 1, 'Keep a single action strip')
    for fc in strips[0].channelbag(anim.action_slot).fcurves:
        match = re.fullmatch(r'pose\.bones\["([^"]+)"\]\.rotation_euler', fc.data_path)
        require(match and match[1] in bones and not fc.modifiers and not fc.mute and not fc.sampled_points,
                'Only keyed XYZ rotation channels on the control bones are supported')
        yield fc, match[1], fc.array_index


def action(item):
    rig, signature, meta = item
    require(editor['fingerprint'](meta[0]) == meta[1], 'Keep the original armature')
    tracks = []
    for fc, bone, axis in channels(rig):
        pb = rig.pose.bones[bone]
        require(pb.rotation_mode == 'XYZ' and not pb.constraints, 'Use XYZ rotations without constraints')
        keys = [[round(n, 6) for n in (*p.co, *p.handle_left, *p.handle_right)] + [p.interpolation]
                for p in fc.keyframe_points]
        if any(k[1] or k[3] or k[5] for k in keys):
            tracks.append([bone, axis, keys])
    return dict(rig=signature, tracks=sorted(tracks)) if tracks else None


def face(item):
    meta, selection, original = item
    obj, topology, ids, _, _, base = meta
    require(editor['fingerprint'](obj, face=True) == topology, 'Keep face topology and rig')
    keys = obj.data.shape_keys
    require(keys and keys.use_relative and not keys.animation_data and
            set(keys.key_blocks.keys()) == {'Basis', *expressions}, 'Keep the provided relative shape keys')
    basis = keys.key_blocks['Basis']
    require(all(v.co == ref for v, ref in zip(basis.data, original)), 'Use a named expression, leave Basis unchanged')
    result = {}
    for key in expressions:
        shape = keys.key_blocks[key]
        require(shape.relative_key == basis and not shape.vertex_group and not shape.mute, 'Use the original Basis')
        rows = []
        for i, v, ref in zip(ids, shape.data, original):
            x, y, z = v.co - ref
            delta = [round(n, 6) for n in (x, z, -y)]
            if any(delta):
                rows.append([i, *delta])
        if rows:
            result[key] = sorted(rows)
    return dict(base=base, subject=selection, keys=result) if result else None


def material_inputs(mat):
    bsdf, = [n for n in mat.node_tree.nodes if n.type == 'BSDF_PRINCIPLED']
    require(not any(s.is_linked for s in bsdf.inputs), 'Keep unlinked socket colour and metal inputs')
    return bsdf.inputs


def equipment(item):
    obj, origin, rig, signature, staff, cache = item
    mesh = obj.data
    require(obj.parent == rig and not obj.modifiers and not obj.constraints and not mesh.shape_keys and
            not obj.animation_data and len(mesh.materials) == 1,
            'Keep one rigid socket mesh with one simple material and no modifiers')
    require(4 <= len(mesh.vertices) <= 2048 and len(mesh.loop_triangles) <= 4096, 'Equipment exceeds budget')
    mesh.calc_loop_triangles()
    points = []
    matrix = obj.matrix_basis.copy()
    for v in mesh.vertices:
        x, y, z = matrix @ v.co - origin
        points.append([round(n, 6) for n in (x, z, -y)])
    indices = [i for tri in mesh.loop_triangles for i in tri.vertices]
    if cache.get('points') != points or cache.get('indices') != indices:
        low = json.loads(editor['run']('character-review.mjs', '--reduce', dict(points=points, indices=indices, staff=staff)))
        cache.update(points=points, indices=indices, low=low)
    inputs = material_inputs(mesh.materials[0])
    return dict(rig=signature, **cache, tint=[round(n, 5) for n in inputs['Base Color'].default_value[:3]],
                metal=round(inputs['Metallic'].default_value, 5))


def draw(ui, scene, session):
    if session:
        family = session['family']
        if family == 'equipment':
            obj = next(iter(session['items'].values()))[0]
            ui.label(text='Edit a closed mesh · apply modifiers')
            if obj.data.materials:
                try:
                    inputs = material_inputs(obj.data.materials[0])
                except (ValueError, AttributeError):
                    ui.label(text='Restore the socket material')
                    return
                ui.prop(inputs['Base Color'], 'default_value', text='Tint')
                ui.prop(inputs['Metallic'], 'default_value', text='Metallic')
        elif family == 'actions':
            ui.label(text='Pose Mode · XYZ rotation keys')
            ui.label(text='0–100 · zero at both ends')
            ui.label(text='Action Editor · reuse a compatible action')
        else:
            ui.label(text='Shape Keys · Speech, Blink or Cast')
            ui.label(text='2.5 cm maximum · keep Basis')
        return
    if action_name(scene):
        ui.operator('velthrain.direct', text='Edit skeletal action').family = 'actions'
    if scene.vt_target == 'mage':
        ui.operator('velthrain.direct', text='Edit facial shape keys').family = 'expressions'
        ui.prop(scene, 'vt_socket', text='Socket')
        ui.operator('velthrain.direct', text='Edit socket mesh').family = 'equipment'


def register(names):
    global residents
    residents = names
    bpy.types.Scene.vt_socket = bpy.props.EnumProperty(items=[
        ('staff', 'Replace staff', 'Right hand, selected weapon tier'),
        ('badge', 'Chest badge', 'Spine, selected armour tier')])
