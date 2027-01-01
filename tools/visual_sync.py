"""Offline authoring only. Review a proposal, then repeat with --apply to accept it."""
import argparse
import hashlib
import json
import math
import os
from pathlib import Path
import tempfile

SOURCE = Path(__file__).resolve().parents[1] / 'src/render/visual-values.json'
FIELDS = json.loads(Path(__file__).with_name('visual-ranges.json').read_text(encoding='utf8'))
LIMITS = {key: (low, high) for key, (_, _, low, high) in FIELDS.items()}
FORMAT = 'velthrain.visuals/2'


def unique(pairs):
    result = {}
    for key, value in pairs:
        if key in result:
            raise ValueError(f'Duplicate field: {key}')
        result[key] = value
    return result


def decode(raw):
    if len(raw) > 65536:
        raise ValueError('Expected a small visual record')
    return json.loads(raw, object_pairs_hook=unique)


def validate(values):
    if not isinstance(values, dict) or values.keys() != LIMITS.keys():
        raise ValueError('Missing or unknown visual field. Refresh the source and preview.')
    for key, (low, high) in LIMITS.items():
        v = values[key]
        if (type(v) not in (int, float) or not low <= v <= high or
                not math.isfinite(v) or round(v, 3) != v):
            raise ValueError(f'{key} must be {low} to {high}, at most three decimals')
    return values


def read_source():
    return validate(decode(SOURCE.read_bytes()))


def revision(values):
    # Ignore JSON whitespace, key order and equivalent 1 vs 1.0.
    data = json.dumps({k: round(v * 1000) for k, v in values.items()}, sort_keys=True)
    return hashlib.sha256(data.encode()).hexdigest()


def proposal(base, edited):
    validate(base)
    validate(edited)
    changes = {k: {'from': base[k], 'to': edited[k]} for k in LIMITS if base[k] != edited[k]}
    return {'format': FORMAT, 'base': revision(base), 'changes': changes}


def review(current, request):
    validate(current)
    if (not isinstance(request, dict) or request.keys() != {'format', 'base', 'changes'}
            or request['format'] != FORMAT or not isinstance(request['changes'], dict)):
        raise ValueError('Unknown visual proposal format')
    before, after = current.copy(), current.copy()
    for key, pair in request['changes'].items():
        if key not in LIMITS or not isinstance(pair, dict) or pair.keys() != {'from', 'to'}:
            raise ValueError(f'Unsupported change: {key}')
        before[key], after[key] = pair['from'], pair['to']
    validate(before)
    validate(after)
    if revision(before) != request['base'] or current not in (before, after):
        raise ValueError('Stale proposal. Refresh before reapplying changes.')
    return after


def apply(request, write=False):
    # Serialize CLI writers, then recheck the original bytes before replacement.
    # An external text editor does not participate in this lock.
    lock = SOURCE.with_suffix('.lock')
    if write:
        lock.touch(exist_ok=False)
    try:
        raw = SOURCE.read_bytes()
        current = validate(decode(raw))
        result = review(current, request)
        if write and current != result:
            with tempfile.TemporaryDirectory(dir=SOURCE.parent) as temp:
                staged = Path(temp) / SOURCE.name
                staged.write_text(json.dumps(result, indent=2) + '\n', encoding='utf8')
                if SOURCE.is_symlink() or SOURCE.read_bytes() != raw:
                    raise ValueError('Source changed during review. Refresh first.')
                os.replace(staged, SOURCE)
        return proposal(current, result)['changes']
    finally:
        if write:
            lock.unlink()


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('proposal', type=Path)
    parser.add_argument('--apply', action='store_true')
    args = parser.parse_args()
    try:
        changes = apply(decode(args.proposal.read_bytes()), args.apply)
    except (ValueError, OSError) as exc:
        parser.error(str(exc))
    print('Applied' if args.apply else 'Preview', changes or 'No changes')
