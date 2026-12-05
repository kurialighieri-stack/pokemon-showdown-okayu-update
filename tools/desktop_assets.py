"""Include only the Android sources pinned by shared desktop modules."""
import hashlib
import json


def shared_assets(root):
    sources = set()
    for manifest in (root / 'modules').glob('*/addon.json'):
        module = json.loads(manifest.read_text(encoding='utf-8'))
        for destination, relative in module.get('sharedSources', {}).items():
            source = root / relative
            if not source.resolve().is_relative_to(root.resolve()):
                raise ValueError('Shared asset outside the repository: ' + relative)
            if hashlib.sha256(source.read_bytes()).hexdigest() != module['files'][destination]:
                raise ValueError('Shared asset does not match the module manifest: ' + relative)
            sources.add(source)
    return sources
