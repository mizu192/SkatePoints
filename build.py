"""Generate a single offline HTML file using only the standard library."""
from pathlib import Path

root = Path(__file__).resolve().parent
html = (root / 'templates/program.html').read_text(encoding='utf8')
for path in (root / 'static').iterdir():
    if path.suffix not in ('.js', '.css'):
        continue
    tag = 'style' if path.suffix == '.css' else 'script'
    src = f'/static/{path.name}'
    ref = f'<link rel="stylesheet" href="{src}">' if tag == 'style' else f'<script src="{src}"></script>'
    html = html.replace(ref, f'<{tag}>{path.read_text(encoding="utf8")}</{tag}>')
(root / 'SkatePoints.html').write_text(html, encoding='utf8')
