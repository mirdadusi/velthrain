"""Offline batch review. Build the candidate away from the editor and game tree."""
import base64
from contextlib import contextmanager
import hashlib
import json
import os
from pathlib import Path
import runpy
import shutil
import socket
import subprocess
import tempfile
import time

ROOT = Path(__file__).resolve().parents[1]
SYNC = runpy.run_path(str(ROOT / 'tools/visual_sync.py'))
VALUES = 'src/render/visual-values.json'
ART = 'src/render/art-edits.json'
COLLAR = 'src/expeditions/dhoram/prism-collar.glb'
SCRIPTS = ('art-compiler.mjs', 'art-browser.mjs', 'art-compare.mjs', 'world-review.mjs', 'blender-world.py',
           'character-review.mjs', 'blender-character.py', 'visual_workshop.py', 'blender-workshop.py', 'blender-direct.py', 'blender-visuals.py',
           'art-review.mjs', 'visual-bindings.mjs', 'visual-ranges.json', 'visual-preview.mjs',
           'visual-impact.mjs', 'visual-palette.mjs', 'visual_sync.py', 'check-collar.mjs', 'prism-collar.py')
NODE = shutil.which('node') or 'node'


def require(ok, message):
    if not ok:
        raise ValueError(message)


def encode(data):
    return json.dumps(data, sort_keys=True, allow_nan=False, separators=(',', ':')).encode()


def digest(data):
    return hashlib.sha256(data).hexdigest()


def inputs(root):
    # A conservative fence for generator changes, including transitive helpers.
    paths = [root / 'tools' / name for name in SCRIPTS]
    paths.extend(p for p in (root / 'src').rglob('*') if p.is_file() and p.name != '.DS_Store')
    result = {}
    for p in paths:
        require(p.resolve() == p, 'Unexpected link in workshop input ' + p.name)
        result[p.relative_to(root).as_posix()] = digest(p.read_bytes())
    return result


def same(expected, actual):
    if expected != actual:
        files = sorted(k for k in expected.keys() | actual.keys() if expected.get(k) != actual.get(k))
        raise ValueError('Source changed · ' + ', '.join(files[:3]) + '. Keep the draft and refresh.')


def run(root, command, data=None):
    result = subprocess.run(command, cwd=root, input=encode(data), capture_output=True,
                            timeout=120, env=dict(os.environ, PYTHONDONTWRITEBYTECODE='1'))
    if result.returncode:
        lines = (result.stdout + result.stderr).decode(errors='replace').splitlines()
        errors = [s for s in lines if 'Error:' in s and not s.startswith('    ')]
        raise ValueError((errors or lines or ['Workshop check failed'])[0][:300])
    return result.stdout


def node(root, tool, *args, data=None):
    return run(root, [NODE, 'tools/' + tool, *args], data)


def merge(direct):
    merged = None
    for part in direct:
        require(part.keys() == {'base', 'format', 'changes'} and part['format'] == 'velthrain.direct/1',
                'Unknown direct edit')
        if merged is None:
            merged = dict(base=part['base'], format=part['format'], changes={})
        require(merged['base'] == part['base'], 'Direct scenes use different revisions')
        for category, entries in part['changes'].items():
            group = merged['changes'].setdefault(category, {})
            for key, value in entries.items():
                require(key not in group, f'Two scenes edit {category} · {key}. Include only one.')
                group[key] = value
    return merged


def destinations(draft):
    files = []
    changes = draft['numbers']['changes']
    if changes:
        files.append(VALUES)
    if 'prismBrassRoughness' in changes:
        files.append(COLLAR)
    if draft['direct']:
        files.append(ART)
    if draft['palette']:
        name = draft['palette']['file']
        p = Path(name)
        require(not p.is_absolute() and p.as_posix() == name and '..' not in p.parts
                and p.parts[:2] in [('src', 'render'), ('src', 'client'), ('src', 'expeditions')]
                and p.suffix in ('.js', '.css'), 'Invalid palette path')
        files.append(name)
    return files


def copy_project(folder):
    root = folder.resolve() / 'game'
    (root / 'tools').mkdir(parents=True)
    for name in SCRIPTS:
        shutil.copyfile(ROOT / 'tools' / name, root / 'tools' / name)
    shutil.copytree(ROOT / 'src', root / 'src', symlinks=True)
    (root / 'node_modules').symlink_to(ROOT / 'node_modules', target_is_directory=True)
    return root


def describe(family, item):
    if item is None:
        return 'generator'
    if family == 'tiles':
        if item['pixels'] is None:
            return f"Original colour and normal · UV {item['uv']}"
        return f"64×64 · RGB565 · {digest(item['pixels'].encode())[:8]} · UV {item['uv']}"
    if family == 'grounds':
        return f"{len(item)} points · peak relief {max(abs(row[1]) for row in item):g} m"
    if family == 'layouts':
        return f"{len(item)} parts including {sum(p[0] == 'light' for p in item)} lights"
    if family == 'timelines':
        return ', '.join(f'{name} · {len(keys)} keys' for name, keys in item.items())
    if family == 'actions':
        return f"{len(item['tracks'])} axes · " + ', '.join(sorted({row[0] for row in item['tracks']}))
    if family == 'equipment':
        return f"{len(item['points'])} vertices · {len(item['indices'])//3} / {len(item['low'])//3} triangles · {item['tint']}"
    if family == 'expressions':
        return ', '.join(f'{name} · {len(rows)} vertices' for name, rows in item['keys'].items())
    if family == 'meshes':
        rows = item['rows']
        return f'{sum(r[1] is not None for r in rows)} moved, {sum(r[2] is not None for r in rows)} painted'
    if family == 'curves':
        return f'{len(item)} keys, highest key {max(k[1] for k in item):g}'
    return ', '.join(f'{k} {v}' for k, v in item.items())


def example_change(family, current, item):
    if family in ('grounds', 'layouts', 'timelines'):
        def index(value):
            if family == 'timelines':
                return {(k, r[0]): r[1:] for k, keys in (value or {}).items() for r in keys}
            if family == 'layouts':
                return dict(enumerate(value or [], 1))
            return {r[0]: r[1:] for r in value or []}
        a, b = index(current), index(item)
        for k in sorted(a.keys() | b.keys()):
            if a.get(k) != b.get(k):
                return f"Example · {k} · {a.get(k, 'original')} → {b.get(k, 'original')}"
    if family == 'meshes':
        def index(value):
            return {r[0]: r[1:] for r in value['rows']} if value else {}
        a, b = index(current), index(item)
        changed = [i for i in sorted(a.keys() | b.keys()) if a.get(i) != b.get(i)]
        if changed:
            i = changed[0]
            return f"{len(changed)} changed · vertex {i} · {a.get(i, 'original')} → {b.get(i, 'original')}"
    if family == 'curves' and current and item:
        for i, (a, b) in enumerate(zip(current, item)):
            if a != b:
                return f'Key {i + 1} · {a} → {b}'


def prepare(root, draft, blender):
    require(draft['version'] == 1, 'Unknown workshop version')
    same(draft['inputs'], inputs(root))
    numbers = draft['numbers']
    old = SYNC['decode']((root / VALUES).read_bytes())
    values = SYNC['review'](old, numbers)
    keys = list(numbers['changes'])
    lines = []
    direct = merge(draft['direct'])
    if direct:
        before = json.loads((root / ART).read_bytes())
        path = root.parent / 'edits.json'
        path.write_bytes(encode(direct))
        node(root, 'art-review.mjs', path, '--apply')
        costs = json.loads(node(root, 'art-review.mjs', '--costs'))
        for family, group in direct['changes'].items():
            for name, item in group.items():
                current = before.get(family, {}).get(name)
                label = name if family != 'curves' else ['Bolt', 'Fireball', 'Frost nova', 'Blink', 'Tempest'][int(name)]
                lines.append(f'{family} · {label} · {describe(family, current)} → {describe(family, item)}')
                if item is not None:
                    cost = costs[family + '/' + name]
                    lines.append(f"Budget · {cost['size']}/{cost['limit']} B · "
                                 f"{cost['work']}/{cost['maximum']} {cost['unit']}")
                example = example_change(family, current, item)
                if example:
                    lines.append(example)
                if family == 'meshes':
                    lines.append('All instances sharing this pattern · collision unchanged')
    if draft['palette']:
        path = root.parent / 'colours.json'
        path.write_bytes(encode(draft['palette']))
        node(root, 'visual-palette.mjs', path, '--apply')
        file = draft['palette']['file']
        lines.append(file)
        sites = json.loads(node(root, 'visual-preview.mjs', '--palette', file))['colors']
        labels = {s['at']: f"{s['label']} L{s['line']}" for s in sites}
        for c in draft['palette']['changes']:
            lines.append(f"{labels[c['at']]} · #{c['from']} → #{c['to']}")
    if keys:
        (root / VALUES).write_text(json.dumps(values, indent=2) + '\n', encoding='utf8')
    if 'prismBrassRoughness' in keys:
        candidate = root.parent / 'collar.glb'
        run(root, [blender, '-b', '--factory-startup', '--offline-mode', '--disable-autoexec',
                   '--python-exit-code', '1', '--python', 'tools/prism-collar.py', '--', candidate])
        node(root, 'check-collar.mjs', candidate)
        candidate.replace(root / COLLAR)
        lines.append('Collar rebuilt · motion and both mounts checked')
    # Rebuild the touched patterns against the combined numeric and RGB inputs.
    uses = json.loads(node(root, 'visual-impact.mjs', data=keys))
    for k in keys:
        lines.extend([f"{SYNC['FIELDS'][k][1]} · {old[k]} → {values[k]}", ', '.join(uses[k])])
    return lines


def refresh_draft(draft):
    # Reopen a saved draft after unrelated changes, without transferring a
    # previous approval or guessing how to merge changes to the same record.
    current = inputs(ROOT)
    protected = {ART, VALUES, COLLAR, *destinations(draft)}
    protected.update('tools/' + name for name in SCRIPTS)
    same({k: draft['inputs'].get(k) for k in protected}, {k: current.get(k) for k in protected})
    return dict(draft, inputs=current)


def candidate(folder, draft, blender):
    same(draft['inputs'], inputs(ROOT))
    root = copy_project(folder)
    lines = prepare(root, draft, blender)
    after = inputs(root)
    require(set(k for k, v in after.items() if draft['inputs'].get(k) != v) == set(destinations(draft)),
            'Unexpected or empty change in candidate')
    same(draft['inputs'], inputs(ROOT))
    token = digest(encode([draft, after]))
    return root, lines, token


def store(path, data):
    path.parent.mkdir(mode=0o700, parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(dir=path.parent) as tmp:
        staged = Path(tmp) / 'record'
        encoded = encode(data)
        require(len(encoded) <= 16 * 1024 * 1024, 'Oversized workshop record')
        staged.write_bytes(encoded)
        staged.replace(path)


def load(path):
    require(path.stat().st_size <= 16 * 1024 * 1024, 'Oversized workshop record')
    return json.loads(path.read_bytes(), object_pairs_hook=SYNC['unique'])


@contextmanager
def lock(storage):
    storage.mkdir(mode=0o700, parents=True, exist_ok=True)
    guard = storage / 'writing.lock'
    # A terminated Blender must not strand an exclusive-create lock.
    with guard.open('a+b') as handle:
        if os.name == 'posix':
            import fcntl
            fcntl.flock(handle, fcntl.LOCK_EX | fcntl.LOCK_NB)
        else:
            import msvcrt
            handle.seek(0)
            msvcrt.locking(handle.fileno(), msvcrt.LK_NBLCK, 1)
        yield


def replace_checked(name, expected, data):
    path = ROOT / name
    require(path.resolve() == path, 'Invalid workshop destination')
    with tempfile.TemporaryDirectory(dir=path.parent) as tmp:
        staged = Path(tmp) / 'checked'
        staged.write_bytes(data)
        shutil.copymode(path, staged)
        require(path.resolve() == path and path.read_bytes() == expected, 'Changed during acceptance · ' + name)
        staged.replace(path)


def publish(before, after):
    written = []
    try:
        for name in before:
            replace_checked(name, before[name], after[name])
            written.append(name)
    except Exception:
        for name in reversed(written):
            replace_checked(name, after[name], before[name])
        raise


def accept(storage, draft, blender, reviewed):
    with lock(storage), tempfile.TemporaryDirectory() as tmp:
        root, lines, token = candidate(Path(tmp), draft, blender)
        require(lines and token == reviewed, 'Draft changed. Compare and validate again.')
        names = destinations(draft)
        before = {name: (ROOT / name).read_bytes() for name in names}
        after = {name: (root / name).read_bytes() for name in names}
        same(draft['inputs'], inputs(ROOT))
        journal = storage / 'pending.json'
        require(not journal.exists(), 'Recover the interrupted acceptance first')
        record = dict(draft=draft, before={k: base64.b64encode(v).decode() for k, v in before.items()},
                      after={k: digest(v) for k, v in after.items()}, lines=lines)
        history = storage / f'{time.time_ns()}.json'
        store(journal, record)
        publish(before, after)
        journal.replace(history)
        return history


def latest(storage):
    pending = storage / 'pending.json'
    return pending if pending.exists() else max(storage.glob('[0-9]*.json'), default=None)


def rollback(storage, history):
    with lock(storage), tempfile.TemporaryDirectory() as tmp:
        require(history and latest(storage) == history, 'History changed. Review the latest batch again.')
        record = load(history)
        draft = record['draft']
        names = destinations(draft)
        current = inputs(ROOT)
        before, now = {}, {}
        root = copy_project(Path(tmp))
        for name in names:
            before[name] = base64.b64decode(record['before'][name], validate=True)
            now[name] = (ROOT / name).read_bytes()
            allowed = [record['after'][name]]
            if history.name == 'pending.json':
                allowed.append(digest(before[name]))
            require(digest(now[name]) in allowed, 'Later edit protected · ' + name)
            require(digest(before[name]) == draft['inputs'][name], 'Invalid original revision · ' + name)
            (root / name).write_bytes(before[name])
        # Unrelated changes may remain. Validate the combination before publishing.
        if draft['palette']:
            # Recheck the RGB-only difference before using stored drawing text.
            file = draft['palette']['file']
            request = root.parent / 'forward.json'
            request.write_bytes(encode(draft['palette']))
            node(root, 'visual-palette.mjs', request, '--apply')
            require(digest((root / file).read_bytes()) == record['after'][file], 'Invalid palette history')
            (root / file).write_bytes(before[file])
        if COLLAR in names:
            reference = root.parent / 'previous.glb'
            reference.write_bytes(before[COLLAR])
            (root / COLLAR).write_bytes(now[COLLAR])
            node(root, 'check-collar.mjs', reference)
            (root / COLLAR).write_bytes(before[COLLAR])
        SYNC['validate'](SYNC['decode']((root / VALUES).read_bytes()))
        node(root, 'visual-impact.mjs', data=[])
        same(current, inputs(ROOT))
        journal = storage / 'pending.json'
        if journal != history:
            history.rename(journal)
        publish(now, before)
        journal.rename(storage / f'{time.time_ns()}.undone')


def compare_frames(draft, blender, token):
    # The browser only sees the same disposable candidate as the reviewed batch.
    with tempfile.TemporaryDirectory() as tmp:
        root, lines, current = candidate(Path(tmp), draft, blender)
        require(current == token, 'Draft changed. Compare and validate again.')
        for name in ('package.json', 'vite.config.js'):
            shutil.copyfile(ROOT / name, root / name)
        shutil.copytree(ROOT / 'public', root / 'public')
        profiles = json.loads(node(root, 'art-compare.mjs').splitlines()[-1])
        same(draft['inputs'], inputs(ROOT))
        for name, result in profiles.items():
            label = 'Low · mobile emulation' if name == 'low' else 'Ultra · desktop'
            lines.append(f"{label} · source and packed matched")
            for view, stats in result['views'].items():
                lines.append(f"{view} · {stats['changed']} pixels over tolerance · "
                             f"p95 {stats['packedMs'][1]} ms · max {stats['packedMs'][2]} ms · "
                             f"{stats['savedBytes']} buffer bytes saved")
                lines.append(f"  Capture {stats['packedCaptureMs']} ms · initial timestamp age "
                             f"{stats['packedInitialAgeMs']} ms")
        return lines


class Preview:
    """One loopback-only, disposable development world, owned by this Blender."""
    def __init__(self):
        self.temp = self.process = self.url = None

    def stop(self):
        if self.process:
            self.process.stdin.close()
            try:
                self.process.wait(timeout=6)
            except subprocess.TimeoutExpired:
                self.process.kill()
                self.process.wait()
            self.process = self.url = None
        if self.temp:
            self.temp.cleanup()
            self.temp = None

    def launch(self, draft, blender):
        self.stop()
        self.temp = tempfile.TemporaryDirectory()
        try:
            folder = Path(self.temp.name)
            root, _, _ = candidate(folder, draft, blender)
            for name in ('index.html', 'package.json', 'server.js'):
                shutil.copyfile(ROOT / name, root / name)
            shutil.copytree(ROOT / 'public', root / 'public')
            shutil.copyfile(ROOT / 'vite.config.js', root / 'base.config.js')
            # Keep Vite's optimizer out of the shared node_modules cache.
            (root / 'vite.config.js').write_text(
                "import config from './base.config.js'\nexport default { ...config, cacheDir: './.preview-cache' }\n")
            (root / 'preview.mjs').write_text(
                "import './server.js'\nprocess.stdin.resume()\n"
                "process.stdin.on('end', () => process.kill(process.pid, 'SIGTERM'))\n")
            env = {k: v for k, v in os.environ.items() if not k.startswith(('VELTHRAIN_', 'DARK_DANCE_', 'VITE_'))}
            with socket.socket() as sock:
                sock.bind(('127.0.0.1', 0))
                port = sock.getsockname()[1]
            env.update(HOST='127.0.0.1', PORT=str(port), VELTHRAIN_DATA_DIR=str(folder / 'world'))
            log = folder / 'preview.log'
            with log.open('wb') as out:
                self.process = subprocess.Popen([NODE, 'preview.mjs', '--dev'], cwd=root, env=env,
                                                stdin=subprocess.PIPE, stdout=out, stderr=out)
            url = f'http://127.0.0.1:{port}'
            for _ in range(400):
                output = log.read_text(errors='replace')
                if self.process.poll() is not None:
                    raise ValueError('Preview failed · ' + output[:250])
                if 'Velthrain • ' + url in output:
                    self.url = url
                    return url
                time.sleep(0.05)
            raise ValueError('Preview did not start in time')
        except Exception:
            self.stop()
            raise
