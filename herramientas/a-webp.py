"""python herramientas/a-webp.py <carpeta con png> nombre…  → docs/fotos/nombre.webp (900×900)
Avisa si dos piezas de un puzle se parecen demasiado: con dos trozos de cielo iguales no se sabe cuál es cuál."""
import sys, pathlib, itertools
from PIL import Image, ImageChops, ImageStat
RECORTES = {'molinos': (170, 300, 894, 1024), 'lavanda': (150, 330, 844, 1024), 'playa': (124, 124, 1024, 1024)}
src = pathlib.Path(sys.argv[1]); dst = pathlib.Path(__file__).parent.parent / 'docs' / 'fotos'
for n in sys.argv[2:]:
    im = Image.open(src / f'{n}.png').convert('RGB').crop(RECORTES.get(n, (0, 0, 1024, 1024))).resize((900, 900), Image.LANCZOS)
    im.save(dst / f'{n}.webp', quality=78, method=6)
    p = {}
    for f, c in ((2, 3), (3, 4)):
        t = [im.crop((x * 900 // c, y * 900 // f, (x + 1) * 900 // c, (y + 1) * 900 // f)).resize((24, 32)) for y in range(f) for x in range(c)]
        d, a, b = min((sum(ImageStat.Stat(ImageChops.difference(t[a], t[b])).mean) / 3, a + 1, b + 1) for a, b in itertools.combinations(range(f * c), 2))
        p[f * c] = f'{d:.0f} ({a},{b})'
    print(f'{n:11}', (dst / f'{n}.webp').stat().st_size // 1024, 'KB  diferencia', p)
