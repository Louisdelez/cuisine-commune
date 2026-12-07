#!/usr/bin/env python3
"""Intègre une collection d’illustrations générées (une image originale par recette).

Même méthode que la collection japonaise : recadrage centré 4:3, WebP 160/480/960
(qualité 82/86/89), nom d’actif `<recette>-<12 premiers caractères du SHA-256 source>`,
index compact (rust/coeur/donnees/images/illustrations/<pays>.json) et manifeste public de
provenance. Ensuite : rust/appli/build.sh, et le pays publie dans le fil dès que ses 800 recettes ont une image.

Usage :
  python3 scripts/build-recipe-illustrations.py <pays, ex. fr> <dossier des états JSON> <collection> <description>

Chaque état JSON doit contenir : recipeId, title, master (PNG source), sha256, generator,
prompt, generatedAt (le prompt va dans output/imagegen/prompts/<code>.json, privé). Le script refuse toute source absente, altérée ou partagée.
"""
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import datetime
import hashlib
import json
import subprocess
import sys

PROJECT = Path(__file__).resolve().parent.parent
SIZES = [(160, 120, 82), (480, 360, 86), (960, 720, 89)]
# Pays possibles : ceux du catalogue (rust/coeur/donnees/pays.json), code en minuscules.
PAYS = {c.lower() for c in json.loads((PROJECT / 'rust/coeur/donnees/pays.json').read_text())['ordre']}


def sha256(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def convert(job):
    source, output, size, height, quality = job
    output.parent.mkdir(parents=True, exist_ok=True)
    subprocess.run(['magick', '-limit', 'thread', '1', str(source), '-auto-orient', '-resize', f'{size}x{height}^',
                    '-gravity', 'center', '-extent', f'{size}x{height}', '-strip', '-quality', str(quality), str(output)],
                   check=True, stdout=subprocess.DEVNULL)
    return output


def main():
    code, state_dir, collection, description = sys.argv[1:5]
    assert code in PAYS, f'pays inconnu : {code} (attendu : {sorted(PAYS)})'
    rows = sorted((json.loads(p.read_text()) for p in Path(state_dir).glob('*.json')), key=lambda r: r['recipeId'])
    assert len(rows) == 800, f'{len(rows)} états au lieu de 800'
    assert len({r['recipeId'] for r in rows}) == 800 and len({r['sha256'] for r in rows}) == 800, 'recette ou source dupliquée'
    public = PROJECT / 'public/recipe-illustrations' / code
    jobs, items = [], {}
    for row in rows:
        source = Path(row['master'])
        assert source.is_file() and sha256(source) == row['sha256'], f'source absente ou altérée : {row["recipeId"]}'
        asset = f'{row["recipeId"]}-{row["sha256"][:12]}'
        for size, height, quality in SIZES:
            jobs.append((source, public / str(size) / f'{asset}.webp', size, height, quality))
        items[row['recipeId']] = {'row': row, 'asset': asset}
    for size, _, _ in SIZES:
        directory = public / str(size)
        if directory.exists():
            expected = {f'{item["asset"]}.webp' for item in items.values()}
            stale = [p for p in directory.glob('*.webp') if p.name not in expected]
            assert not stale, f'fichiers inattendus dans {directory} : {[p.name for p in stale[:3]]}'
    with ThreadPoolExecutor(4) as pool:
        list(pool.map(convert, jobs))

    compact = {'version': 1, 'expectedCount': 800, 'count': 800, 'generator': 'Imagegen', 'collection': collection, 'illustrations': {}}
    full_items = {}
    prompts = {}
    for recipe_id, item in items.items():
        row, asset = item['row'], item['asset']
        files = {}
        for size, _, _ in SIZES:
            path = public / str(size) / f'{asset}.webp'
            files[str(size)] = {'path': str(path.relative_to(PROJECT)), 'bytes': path.stat().st_size, 'sha256': sha256(path)}
        compact['illustrations'][recipe_id] = {'assetId': asset, 'title': row['title'], 'sha256': row['sha256'], 'generatedAt': row['generatedAt']}
        full_items[recipe_id] = {'recipeId': recipe_id, 'title': row['title'], 'assetId': asset, 'sha256': row['sha256'],
                                 'generatedAt': row['generatedAt'], 'generator': row['generator'], 'files': files}
        prompts[recipe_id] = row['prompt']
    full = {**compact, 'generatedAt': datetime.datetime.now(datetime.timezone.utc).isoformat(), 'description': description, 'items': full_items}
    # Index lu par le fabricant du catalogue (rust/coeur), qui en tire la table des images.
    (PROJECT / f'rust/coeur/donnees/images/illustrations/{code}.json').write_text(json.dumps(compact, ensure_ascii=False, separators=(',', ':')) + '\n')
    (public / 'manifest.json').write_text(json.dumps(full, ensure_ascii=False, indent=2) + '\n')
    # Textes de génération : fichier privé (output/ est ignoré par Git), jamais dans le manifeste public.
    private = PROJECT / 'output' / 'imagegen' / 'prompts'
    private.mkdir(parents=True, exist_ok=True)
    (private / f'{code}.json').write_text(json.dumps({'collection': collection, 'count': len(prompts), 'prompts': prompts}, ensure_ascii=False, indent=2) + '\n')
    print(json.dumps({'collection': collection, 'illustrations': len(items), 'webp': len(jobs)}))


if __name__ == '__main__':
    main()
