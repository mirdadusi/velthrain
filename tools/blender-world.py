"""Direct editing of the world presentation, within the existing Blender Workshop."""
import base64
import json
import math
from pathlib import Path
import struct
import tempfile

import bpy
from mathutils import Vector

run, require = editor['run'], editor['require']
families = ('tiles', 'layouts', 'grounds', 'timelines')
modules = ('stone', 'wood', 'plaster', 'metal', 'roof', 'tile', 'cobble', 'light')
textures = dict(stone='rock_wall_08', wood='wood_planks', roof='grey_roof_tiles',
                plaster='clay_plaster', tile='marble_tiles', cobble='cobblestone_floor_08')
channels = dict(day=('sun', 'sky', 'mist', 'dust'), boss=('orbit', 'distance', 'lift'))
neutral = [[x, 0, x-10, 0, x+10, 0, 'LINEAR'] for x in (0, 50, 100)]


def name_for(home, family):
    name = dict(tiles=home.vt_finish, layouts=home.vt_target, timelines=home.vt_timeline,
                grounds=f'p{home.vt_tile_x}z{home.vt_tile_z}')[family]
    require(family != 'layouts' or name.startswith(('ward', 'hall')), 'Choose an interior or district')
    require(name != 'actorCloth', 'Choose a masonry finish')
    return name


def restore(home, family, name):
    if family == 'grounds':
        home.vt_tile_x, home.vt_tile_z = map(int, name[1:].split('z'))
    if family == 'tiles':
        home.vt_finish = name
    if family == 'timelines':
        home.vt_timeline = name


def mesh(name, points, faces=(), edges=()):
    geo = bpy.data.meshes.new(name)
    geo.from_pydata(points, edges, faces)
    geo.update()
    obj = bpy.data.objects.new(name, geo)
    bpy.context.scene.collection.objects.link(obj)
    return obj


def select(obj):
    bpy.ops.object.select_all(action='DESELECT')
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)


def fixed(obj):
    require(not obj.parent and not obj.modifiers and not obj.constraints and not obj.animation_data
            and not obj.data.shape_keys and obj.matrix_basis.is_identity, 'Keep the editing surface and transforms intact')


def canvas():
    image = bpy.data.images.new('Velthrain · colour', width=64, height=64, alpha=False, float_buffer=True)
    image.colorspace_settings.name = 'Linear Rec.709'
    return image


def linear(v):
    return v / 12.92 if v <= .04045 else ((v + .055) / 1.055) ** 2.4


def srgb(v):
    v = min(1, max(0, v))
    return v * 12.92 if v <= .0031308 else 1.055 * v ** (1 / 2.4) - .055


def open_tile(name, value):
    bpy.ops.mesh.primitive_plane_add(size=2)
    obj = bpy.context.object
    obj.name = name + ' · paint'
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    obj.data.materials.append(mat)
    tree = mat.node_tree
    bsdf = next(n for n in tree.nodes if n.type == 'BSDF_PRINCIPLED')
    output = next(n for n in tree.nodes if n.type == 'OUTPUT_MATERIAL')
    paint = tree.nodes.new('ShaderNodeTexImage')
    paint.location = (-540, 300)
    image = canvas()
    if value and value['pixels']:
        rgb = []
        for (n,) in struct.iter_unpack('<H', base64.b64decode(value['pixels'])):
            rgb.extend([linear((n >> 11) / 31), linear(((n >> 5) & 63) / 63), linear((n & 31) / 31), 1])
        image.pixels[:] = rgb
    elif name in textures:
        src = editor['TOOLS'].parent / 'public/assets' / (textures[name] + '_diff_1k.jpg')
        original = bpy.data.images.load(str(src), check_existing=False)
        try:
            original.scale(64, 64)
            # Byte-buffer pixels in Blender are in the file colour space.
            image.pixels[:] = [linear(v) for v in original.pixels[:]]
        finally:
            bpy.data.images.remove(original)
    else:
        image.pixels[:] = [1.] * 16384
    image.update()
    paint.image = image
    tree.links.new(paint.outputs[0], bsdf.inputs['Base Color'])
    tree.nodes.active = paint
    uv = obj.data.uv_layers.active.data
    unit = [tuple(p.uv) for p in uv]
    if value:
        a, b, c, d, x, y = value['uv']
        for p, (u, v) in zip(uv, unit):
            p.uv = (a*u + b*v + x, c*u + d*v + y)
    if name in textures and not (value and value['pixels']):
        image['stock'] = pack(image)
    return obj, paint, bsdf, output, unit, settings(bsdf)


def settings(bsdf):
    return (editor['unsupported'](bsdf), bsdf.inputs['Roughness'].default_value,
            bsdf.inputs['Metallic'].default_value)


def tile(item):
    obj, paint, bsdf, output, unit, initial = item
    fixed(obj)
    require(settings(bsdf) == initial and not paint.mute and not bsdf.mute and not output.mute,
            'Use Edit shader nodes for other material controls')
    require(len(obj.data.polygons) == 1 and len(obj.data.uv_layers) == 1 and
            [tuple(p.co) for p in obj.data.vertices] == [(-1., -1., 0.), (1., -1., 0.), (-1., 1., 0.), (1., 1., 0.)],
            'Keep the single original plane and UV layer')
    require(obj.active_material.node_tree == bsdf.id_data and output.is_active_output and
            output.inputs[0].is_linked and output.inputs[0].links[0].from_node == bsdf and
            bsdf.inputs[0].is_linked and bsdf.inputs[0].links[0].from_socket == paint.outputs[0] and
            not paint.inputs[0].is_linked and paint.extension == 'REPEAT' and paint.projection == 'FLAT' and
            not any(i.is_linked for i in list(bsdf.inputs)[1:]), 'Bake Base Color first. Keep other channels in Edit shader nodes.')
    image = paint.image
    require(image and tuple(image.size) == (64, 64) and image.is_float and image.source == 'GENERATED',
            'Paint the 64×64 canvas or bake the graph first')
    pixels = pack(image)
    if pixels == image.get('stock'):
        pixels = None
    corners = {p: v.uv.copy() for p, v in zip(unit, obj.data.uv_layers.active.data, strict=True)}
    origin = corners[0, 0]
    a, b = corners[1, 0] - origin, corners[0, 1] - origin
    require((corners[1, 1] - origin - a - b).length < .00001, 'Use one affine UV transform')
    return dict(pixels=pixels, uv=[round(v, 5) for v in (a.x, b.x, a.y, b.y, *origin)])


def pack(image):
    data = image.pixels[:]
    require(all(math.isfinite(v) for v in data), 'Invalid paint values')
    pixels = bytearray()
    for i in range(0, len(data), 4):
        n = round(srgb(data[i])*31) << 11 | round(srgb(data[i+1])*63) << 5 | round(srgb(data[i+2])*31)
        pixels.extend(struct.pack('<H', n))
    return base64.b64encode(pixels).decode()


def bake(item):
    obj, paint, bsdf, output, unit, _ = item
    fixed(obj)
    select(obj)
    tree = bsdf.id_data
    color = bsdf.inputs[0]
    require(obj.active_material.node_tree == tree and color.is_linked and output.inputs[0].is_linked and output.inputs[0].links[0].from_node == bsdf,
            'Connect a colour network to Principled Base Color')
    require(len(tree.nodes) <= 64 and all(n.type in {
        'BSDF_PRINCIPLED', 'OUTPUT_MATERIAL', 'TEX_IMAGE', 'TEX_COORD', 'UVMAP', 'MAPPING', 'TEX_CHECKER',
        'TEX_NOISE', 'TEX_VORONOI', 'TEX_BRICK', 'TEX_GRADIENT', 'TEX_WAVE', 'VALTORGB', 'MATH', 'VECTOR_MATH',
        'MIX_RGB', 'MIX', 'VALUE', 'RGB', 'HUE_SAT', 'BRIGHTCONTRAST', 'INVERT', 'REROUTE'} for n in tree.nodes),
        'Use local colour, texture, vector and math nodes only')
    scene = bpy.context.scene
    uv = obj.data.uv_layers.active.data
    previous = [tuple(p.uv) for p in uv]
    engine = scene.render.engine
    target = tree.nodes.new('ShaderNodeTexImage')
    emit = tree.nodes.new('ShaderNodeEmission')
    target.image = canvas()
    try:
        # Bake without the final UV transform. It is applied exactly once in the renderer.
        for point, xy in zip(uv, unit, strict=True):
            point.uv = xy
        tree.links.new(color.links[0].from_socket, emit.inputs[0])
        tree.links.new(emit.outputs[0], output.inputs[0])
        tree.nodes.active = target
        scene.render.engine = 'CYCLES'
        scene.cycles.device = 'CPU'
        scene.cycles.samples = 1
        require(bpy.ops.object.bake(type='EMIT', margin=0, use_clear=True) == {'FINISHED'}, 'Colour bake failed')
        paint.image = target.image
        for link in list(paint.inputs[0].links):
            tree.links.remove(link)
        tree.links.new(paint.outputs[0], color)
    finally:
        scene.render.engine = engine
        for point, xy in zip(uv, previous):
            point.uv = xy
        tree.links.new(bsdf.outputs[0], output.inputs[0])
        tree.nodes.remove(emit)
        tree.nodes.remove(target)
        tree.nodes.active = paint


def open_ground(name, value):
    data = json.loads(run('world-review.mjs', '--ground', dict(name=name)))
    pos, idx, terrain = data['position'], data['index'], data['terrain']
    origin = pos[0]+12, pos[2]+12
    pts = [(x-origin[0], origin[1]-z, y) for x, y, z in zip(pos[::3], pos[1::3], pos[2::3])]
    faces = list(zip(idx[::3], idx[1::3], idx[2::3]))
    obj = mesh(name + ' · Z only', pts, faces)
    colors = obj.data.color_attributes
    ref = colors.new(name='Reference · road and bank', type='FLOAT_COLOR', domain='POINT')
    for k, p in enumerate(ref.data):
        p.color = (float(terrain[4*k] < 0), .1, float(terrain[4*k+2] < 5), 1)
    mask = colors.new(name='Road · water · cover', type='FLOAT_COLOR', domain='POINT')
    for p in mask.data:
        p.color = (.5, .5, .5, 1)
    colors.active_color = mask
    for k, lift, road, bank, cover in value or []:
        obj.data.vertices[k].co.z += lift
        mask.data[k].color = (.5 + road/1.4, .5 + bank/4, .5 + cover, 1)
    bpy.ops.mesh.primitive_plane_add(size=24, location=(0, 0, -.42))
    water = bpy.context.object
    water.name = 'Reference · waterline'
    water.hide_select = True
    water.hide_render = True
    select(obj)
    return obj, pts, faces, mask.name


def ground(item):
    obj, pts, faces, name = item
    fixed(obj)
    geo = obj.data
    require(len(geo.vertices) == len(pts) and [tuple(p.vertices) for p in geo.polygons] == faces,
            'Keep the terrain grid topology')
    mask = geo.color_attributes[name]
    rows = []
    for k, (p, (x, y, z)) in enumerate(zip(geo.vertices, pts)):
        require(abs(p.co.x-x) < .00001 and abs(p.co.y-y) < .00001, 'Move terrain only on Z')
        r, g, b, _ = mask.data[k].color
        edits = [round(v, 5) for v in (p.co.z-z, (r-.5)*1.4, (g-.5)*4, b-.5)]
        if any(edits):
            rows.append([k, *edits])
    return rows or None


def wire(name, boxes, color):
    points, edges = [], []
    for x, z, w, d, h in boxes:
        i = len(points)
        for level in (.04, h):
            for a, b in ((-1, -1), (-1, 1), (1, 1), (1, -1)):
                points.append((x+a*w, -z+b*d, level))
        for n in range(4):
            m = (n+1) % 4
            edges.extend([(i+n, i+m), (i+n+4, i+m+4), (i+n, i+n+4)])
    obj = mesh(name, points, edges=edges)
    obj.hide_select = obj.hide_render = obj.show_in_front = True
    obj.color = color


def part(row):
    kind, tint, x, y, z, w, h, d, yaw = row
    if kind == 'light':
        bpy.ops.object.light_add(type='POINT')
        obj = bpy.context.object
        obj.data.energy, obj.data.shadow_soft_size = w, h
    else:
        bpy.ops.mesh.primitive_cube_add(size=1)
        obj = bpy.context.object
        obj.scale = w, d, h
        obj.rotation_euler.z = yaw
        obj.lock_rotation = (True, True, False)
    obj.name = 'Module · ' + kind
    obj['vt_part'] = kind
    obj.location = x, -z, y
    obj.color = [linear(((tint >> shift) & 255) / 255) for shift in (16, 8, 0)] + [1]
    if kind == 'light':
        obj.data.color = obj.color[:3]
    return obj


def open_layout(scene, name, value, selection, data):
    with tempfile.TemporaryDirectory() as tmp:
        path = Path(tmp) / 'reference.glb'
        run('visual-preview.mjs', path, dict(selection, motion='Idle', values=data['values'], layout=True))
        require(bpy.ops.import_scene.gltf(filepath=str(path)) == {'FINISHED'}, 'Room reference failed')
    bpy.ops.object.select_all(action='DESELECT')
    for obj in scene.objects:
        obj.hide_select = True
    guides = json.loads(run('world-review.mjs', '--layout', dict(name=name)))
    wire('Collision bounds', [(o['x'], o['z'], o.get('halfX', 0)+o['r'], o.get('halfZ', 0)+o['r'], 1.4)
                              for o in guides['walls']], (1, .05, .02, 1))
    for label, x, z, r in guides['markers']:
        wire('Guide · ' + label, [(x, z, r, r, 2.4)], (.05, 1, .2, 1))
    for row in value or []:
        part(row)
    scene.cursor.location = (0, 0, 3.5)
    return scene


def layout(scene):
    rows = []
    for obj in scene.objects:
        if 'vt_part' not in obj:
            require(obj.hide_select, 'Use Add at cursor or duplicate a module')
            continue
        kind = obj['vt_part']
        x, y, z = obj.location
        require(not obj.parent and not obj.modifiers and not obj.constraints and not obj.animation_data
                and obj.rotation_mode == 'XYZ' and not any(obj.rotation_euler[:2])
                and not any(obj.delta_location) and not any(obj.delta_rotation_euler)
                and tuple(obj.delta_scale) == (1, 1, 1), 'Use location, dimensions and Z rotation only')
        if kind == 'light':
            require(obj.type == 'LIGHT' and obj.data.type == 'POINT' and not obj.rotation_euler.z
                    and tuple(obj.scale) == (1, 1, 1), 'Keep point lights unscaled and unrotated')
            dims = obj.data.energy, obj.data.shadow_soft_size, 0, 0
            color = obj.data.color
        else:
            require(obj.type == 'MESH' and len(obj.data.polygons) == 6 and
                    {tuple(p.co) for p in obj.data.vertices} ==
                    {(a, b, c) for a in (-.5, .5) for b in (-.5, .5) for c in (-.5, .5)},
                    'Use Object Mode for modules. Keep the unit box mesh.')
            dims = obj.scale.x, obj.scale.z, obj.scale.y, obj.rotation_euler.z
            color = obj.color
        tint = sum(round(srgb(color[i])*255) << shift for i, shift in enumerate((16, 8, 0)))
        rows.append([kind, tint, *[round(v, 5) for v in (x, z, -y, *dims)]])
    return rows or None


def camera_study(scene, items):
    poses = json.loads(run('world-review.mjs', '--camera', dict(name='boss', curves=timeline(items))))
    camera = next((o for o in scene.objects if o.get('vt_guide_camera')), None)
    if not camera:
        bpy.ops.object.camera_add()
        camera = bpy.context.object
        camera.name = 'Reference · Abyss entrance'
        camera['vt_guide_camera'] = True
        camera.hide_select = True
        camera.rotation_mode = 'QUATERNION'
        scene.camera = camera
        scene.render.fps = 25
        wire('Boss focus', [(0, 0, .6, .6, 3.2)], (1, .6, .2, 1))
    frame = scene.frame_current
    for i, (x, y, z, focus) in enumerate(poses):
        camera.location = x, y, z
        camera.rotation_quaternion = (Vector((0, 0, focus)) - camera.location).to_track_quat('-Z', 'Y')
        camera.keyframe_insert(data_path='location', frame=i)
        camera.keyframe_insert(data_path='rotation_quaternion', frame=i)
    scene.frame_set(frame)
    select(items['orbit'])


def open_timeline(scene, name, value):
    scene.frame_start, scene.frame_end = 0, 100
    items = {}
    for i, key in enumerate(channels[name]):
        obj = editor['open_curve']((value or {}).get(key, neutral))
        obj.name = key + ' · Z offset'
        obj.location.x = i * 1.5
        obj.show_name = True
        items[key] = obj
    scene.frame_set(50)
    if name == 'boss':
        camera_study(scene, items)
    return items


def timeline(items):
    values = {}
    for key, obj in items.items():
        keys = editor['curve_keys'](obj)
        if keys != neutral:
            values[key] = keys
    return values or None


readers = dict(tiles=tile, layouts=layout, grounds=ground, timelines=timeline)


def begin(scene, data, selection, family, name):
    value = data['art'][family].get(name)
    if family == 'layouts':
        item = open_layout(scene, name, value, selection, data)
    elif family == 'grounds':
        item = open_ground(name, value)
    elif family == 'timelines':
        item = open_timeline(scene, name, value)
    else:
        item = open_tile(name, value)
    return {name: item}


class WorldEdit(bpy.types.Operator):
    bl_idname = 'velthrain.world_edit'
    bl_label = 'World editing'
    bl_options = {'UNDO'}
    operation: bpy.props.StringProperty()

    def execute(self, context):
        scene = context.scene
        try:
            require(context.mode == 'OBJECT', 'Return to Object Mode first')
            s = editor['SESSIONS'][scene['vt_session']]
            if self.operation == 'camera' and s['name'] == 'boss':
                camera_study(scene, s['items']['boss'])
            elif self.operation == 'bake' and s['family'] == 'tiles':
                bake(s['items'][s['name']])
            else:
                require(s['family'] == 'layouts', 'Open a layout first')
                x, y, z = scene.cursor.location
                dims = (12, 1, 0) if scene.vt_module == 'light' else (1, .3, .3)
                part((scene.vt_module, 0xffc595, x, z, -y, *dims, 0))
            return {'FINISHED'}
        except Exception as error:
            self.report({'ERROR'}, str(error))
            return {'CANCELLED'}


def register():
    scene = bpy.types.Scene
    scene.vt_tile_x = bpy.props.IntProperty(name='Tile X', min=-18, max=17)
    scene.vt_tile_z = bpy.props.IntProperty(name='Tile Z', min=-18, max=17)
    scene.vt_module = bpy.props.EnumProperty(items=[(m, m.title(), '') for m in modules])
    scene.vt_timeline = bpy.props.EnumProperty(items=[('day', 'Day · sun, sky, mist, dust', ''),
                                                      ('boss', 'Abyss · intro camera', '')])
    bpy.utils.register_class(WorldEdit)


def draw(ui, scene, session):
    if not session:
        box = ui.box()
        box.label(text='World and materials')
        box.prop(scene, 'vt_finish', text='Finish')
        if scene.vt_finish != 'actorCloth':
            box.operator('velthrain.direct', text='Paint or bake tile').family = 'tiles'
        row = box.row(align=True)
        row.prop(scene, 'vt_tile_x')
        row.prop(scene, 'vt_tile_z')
        box.operator('velthrain.direct', text='Sculpt and paint terrain').family = 'grounds'
        box.prop(scene, 'vt_target', text='Study')
        if scene.vt_target.startswith(('hall', 'ward')):
            box.operator('velthrain.direct', text='Edit layout and lamps').family = 'layouts'
        else:
            box.label(text='Choose an interior or district')
        box.prop(scene, 'vt_timeline', text='')
        box.operator('velthrain.direct', text='Edit presentation curves').family = 'timelines'
        return
    family = session['family']
    if family == 'tiles':
        ui.label(text='Paint 64×64 · UV Editor')
        ui.label(text='Or link nodes to Base Color')
        ui.operator('velthrain.world_edit', text='Bake colour · CPU').operation = 'bake'
    if family == 'layouts':
        ui.prop(scene, 'vt_module')
        ui.operator('velthrain.world_edit', text='Add at cursor').operation = 'add'
        obj = bpy.context.object
        if obj and obj.get('vt_part') == 'light':
            ui.prop(obj.data, 'color')
            ui.prop(obj.data, 'energy', text='Power · 1–24')
            ui.prop(obj.data, 'shadow_soft_size', text='Halo · 0.25–2')
        elif obj and obj.get('vt_part'):
            ui.prop(obj, 'color', text='Tint')
        ui.label(text='Move · scale · rotate Z')
        ui.label(text='Keep paths and markers clear')
    if family == 'grounds':
        ui.label(text='Z ±25 mm · leave 2 edge rows')
        ui.label(text='Paint RGB · road, bank, cover')
        ui.label(text='Neutral = 0.5 linear')
    if family == 'timelines':
        ui.label(text='Graph Editor · Z Location')
        ui.label(text='Zero at 0 and 100 · 3–32 keys')
        if session['name'] == 'day':
            ui.label(text='Sun/sky ±20% · mist/dust ±25%')
        else:
            ui.operator('velthrain.world_edit', text='Refresh camera study').operation = 'camera'
            ui.label(text='Orbit ±0.12 rad · lift ±35 cm')
            ui.label(text='Distance ±50 cm · 4 seconds')
