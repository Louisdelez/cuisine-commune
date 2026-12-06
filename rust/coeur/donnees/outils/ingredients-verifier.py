import json, sys, collections, os
r = sys.argv[1]
entree = json.load(open(os.path.join(r, "rust/donnees/ingredients-a-classer.json")))
d = json.load(open(os.path.join(r, "rust/coeur/donnees/ingredients.json")))
ids = ["fruits-legumes","boucherie","poissonnerie","cremerie","fromages","traiteur","boulangerie","epicerie-salee","epicerie-sucree","epices","monde","surgeles","boissons","autres","placard"]
assert d["version"] == 1
assert [x["id"] for x in d["rayons"]] == ids
achats = {"pièce","botte","g","kg","l","paquet","sachet","bouteille","pot","boîte","tablette","barquette","tube","flacon","douzaine","rien"}
cles = {e["cle"] for e in entree["libelles"]}
assert set(d["ingredients"]) == cles and len(d["ingredients"]) == 510, (cles ^ set(d["ingredients"]))
noms = collections.defaultdict(set)
for c, v in d["ingredients"].items():
    assert set(v) == {"nom","rayon","achat"}, c
    assert v["rayon"] in ids, c
    assert v["achat"] in achats, c
    assert (v["rayon"] == "placard") == (v["achat"] == "rien"), c
    if v["rayon"] == "placard":
        assert c.startswith("eau") or c in ("glacons","glace pilee"), c
    assert v["nom"][0].isupper() and v["nom"].strip() == v["nom"], c
    noms[v["nom"]].add((v["rayon"], v["achat"]))
incoh = {n: s for n, s in noms.items() if len(s) > 1}
assert not incoh, incoh
print("OK", len(d["ingredients"]), "clés,", len(noms), "noms distincts")
par = collections.Counter(v["rayon"] for v in d["ingredients"].values())
pn = collections.Counter(next(iter(s))[0] for s in noms.values())
for i in ids: print(f"{i:16} {par[i]:4} libellés  {pn[i]:4} noms")
