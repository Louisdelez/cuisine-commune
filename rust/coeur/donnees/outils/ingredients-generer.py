import json, os, sys
RAYONS = [("fruits-legumes","Fruits et légumes"),("boucherie","Boucherie et volaille"),("poissonnerie","Poissonnerie"),("cremerie","Crèmerie et œufs"),("fromages","Fromages"),("traiteur","Charcuterie et traiteur"),("boulangerie","Boulangerie"),("epicerie-salee","Épicerie salée"),("epicerie-sucree","Épicerie sucrée"),("epices","Épices et condiments"),("monde","Produits du monde"),("surgeles","Surgelés"),("boissons","Boissons"),("autres","Autres"),("placard","Déjà à la maison")]
TABLE = """
sel fin|Sel fin|epices|paquet
sel|Sel fin|epices|paquet
gros sel|Gros sel|epices|paquet
farine de ble|Farine de blé|epicerie-sucree|paquet
farine|Farine de blé|epicerie-sucree|paquet
farine de ble t55|Farine de blé|epicerie-sucree|paquet
farine de ble t45|Farine de blé|epicerie-sucree|paquet
farine de ble complete|Farine de blé complète|epicerie-sucree|paquet
farine de ble atta|Farine atta|monde|paquet
farine de riz|Farine de riz|epicerie-sucree|paquet
farine de riz gluant|Farine de riz gluant|monde|paquet
farine de seigle|Farine de seigle|epicerie-sucree|paquet
farine de sarrasin|Farine de sarrasin|epicerie-sucree|paquet
farine de mais|Farine de maïs|epicerie-sucree|paquet
farine de pois chiches|Farine de pois chiches|epicerie-sucree|paquet
farine de pois chiches besan|Farine de pois chiches|epicerie-sucree|paquet
beurre doux|Beurre doux|cremerie|g
beurre|Beurre doux|cremerie|g
beurre doux pour graisser|Beurre doux|cremerie|g
beurre doux froid|Beurre doux|cremerie|g
beurre doux fondu|Beurre doux|cremerie|g
beurre doux mou|Beurre doux|cremerie|g
beurre doux pour la poele|Beurre doux|cremerie|g
beurre pour la poele|Beurre doux|cremerie|g
beurre doux pour servir|Beurre doux|cremerie|g
beurre fondu|Beurre doux|cremerie|g
beurre demi-sel|Beurre demi-sel|cremerie|g
beurre clarifie|Beurre clarifié (ghee)|monde|pot
ghee|Beurre clarifié (ghee)|monde|pot
ghee (beurre clarifie)|Beurre clarifié (ghee)|monde|pot
beurre a rotir|Beurre clarifié (ghee)|monde|pot
smen|Smen (beurre fermenté)|monde|pot
saindoux|Saindoux|cremerie|barquette
ail|Ail|fruits-legumes|pièce
gousses d’ail|Ail|fruits-legumes|pièce
oeufs|Œufs|cremerie|douzaine
oeuf|Œufs|cremerie|douzaine
oeuf pour la dorure|Œufs|cremerie|douzaine
oeuf pour dorer|Œufs|cremerie|douzaine
oeuf pour la pate|Œufs|cremerie|douzaine
jaunes d’oeufs|Œufs|cremerie|douzaine
jaune d’oeuf|Œufs|cremerie|douzaine
jaune d’oeuf pour la dorure|Œufs|cremerie|douzaine
jaune d’oeuf pour dorer|Œufs|cremerie|douzaine
blancs d’oeufs|Œufs|cremerie|douzaine
blancs d’oeuf|Œufs|cremerie|douzaine
oeufs durs|Œufs|cremerie|douzaine
lait entier|Lait entier|cremerie|l
lait|Lait entier|cremerie|l
babeurre|Babeurre|cremerie|l
lait concentre sucre|Lait concentré sucré|epicerie-sucree|tube
lait concentre non sucre|Lait concentré non sucré|epicerie-sucree|boîte
lait de coco|Lait de coco|monde|boîte
creme entiere|Crème liquide entière|cremerie|l
creme liquide entiere|Crème liquide entière|cremerie|l
creme liquide|Crème liquide entière|cremerie|l
creme fraiche epaisse|Crème fraîche épaisse|cremerie|pot
creme fraiche|Crème fraîche épaisse|cremerie|pot
creme aigre|Crème aigre (smetana)|cremerie|pot
smetana|Crème aigre (smetana)|cremerie|pot
yaourt nature|Yaourt nature|cremerie|pot
yaourt entier|Yaourt nature|cremerie|pot
yaourt grec|Yaourt grec|cremerie|pot
fromage blanc|Fromage blanc|cremerie|pot
tvorog egoutte|Tvorog (fromage blanc égoutté)|cremerie|pot
levure boulangere fraiche|Levure de boulanger fraîche|cremerie|paquet
levure de boulanger fraiche|Levure de boulanger fraîche|cremerie|paquet
levure fraiche|Levure de boulanger fraîche|cremerie|paquet
levure fraiche de boulanger|Levure de boulanger fraîche|cremerie|paquet
levure boulangere|Levure de boulanger sèche|epicerie-sucree|sachet
levure boulangere seche|Levure de boulanger sèche|epicerie-sucree|sachet
levure seche de boulanger|Levure de boulanger sèche|epicerie-sucree|sachet
levure de boulanger seche|Levure de boulanger sèche|epicerie-sucree|sachet
levure chimique|Levure chimique|epicerie-sucree|sachet
bicarbonate de soude|Bicarbonate alimentaire|epicerie-sucree|boîte
bicarbonate alimentaire|Bicarbonate alimentaire|epicerie-sucree|boîte
pate feuilletee|Pâte feuilletée|cremerie|paquet
pate feuilletee pur beurre|Pâte feuilletée|cremerie|paquet
pate brisee|Pâte brisée|cremerie|paquet
poivre noir|Poivre noir moulu|epices|pot
poivre noir moulu|Poivre noir moulu|epices|pot
poivre noir du moulin|Poivre noir moulu|epices|pot
poivre noir en grains|Poivre noir en grains|epices|pot
poivre blanc|Poivre blanc|epices|pot
poivre du sichuan|Poivre du Sichuan|monde|sachet
eau|Eau|placard|rien
eau tiede|Eau|placard|rien
eau froide|Eau|placard|rien
eau chaude|Eau|placard|rien
eau bouillante|Eau|placard|rien
eau glacee|Eau|placard|rien
eau pour le sirop|Eau|placard|rien
eau pour la pate|Eau|placard|rien
glacons|Glaçons|placard|rien
glace pilee|Glaçons|placard|rien
sucre|Sucre en poudre|epicerie-sucree|paquet
sucre en poudre|Sucre en poudre|epicerie-sucree|paquet
sucre fin|Sucre en poudre|epicerie-sucree|paquet
sucre blanc|Sucre en poudre|epicerie-sucree|paquet
sucre pour le caramel|Sucre en poudre|epicerie-sucree|paquet
sucre pour le sirop|Sucre en poudre|epicerie-sucree|paquet
sucre glace|Sucre glace|epicerie-sucree|paquet
sucre vanille|Sucre vanillé|epicerie-sucree|sachet
cassonade|Sucre roux (cassonade)|epicerie-sucree|paquet
cassonade brune|Sucre roux (cassonade)|epicerie-sucree|paquet
sucre roux|Sucre roux (cassonade)|epicerie-sucree|paquet
sucre brun|Sucre roux (cassonade)|epicerie-sucree|paquet
sucre de canne|Sucre roux (cassonade)|epicerie-sucree|paquet
sucre candi|Sucre candi|epicerie-sucree|paquet
sucre perle|Sucre perlé|epicerie-sucree|paquet
sucre de palme|Sucre de palme|monde|paquet
miel|Miel|epicerie-sucree|pot
miel de fleurs|Miel|epicerie-sucree|pot
miel de thym|Miel de thym|epicerie-sucree|pot
sirop d’erable|Sirop d’érable|epicerie-sucree|bouteille
sirop de riz|Sirop de riz|monde|bouteille
huile d’olive|Huile d’olive|epicerie-salee|bouteille
huile d’olive vierge extra|Huile d’olive|epicerie-salee|bouteille
huile d’olive douce|Huile d’olive|epicerie-salee|bouteille
huile de tournesol|Huile de tournesol|epicerie-salee|bouteille
huile de tournesol pour la friture|Huile de tournesol|epicerie-salee|bouteille
huile de tournesol pour friture|Huile de tournesol|epicerie-salee|bouteille
huile de tournesol pour la poele|Huile de tournesol|epicerie-salee|bouteille
huile neutre|Huile de tournesol|epicerie-salee|bouteille
huile de friture|Huile de tournesol|epicerie-salee|bouteille
huile vegetale|Huile de tournesol|epicerie-salee|bouteille
huile pour la poele|Huile de tournesol|epicerie-salee|bouteille
huile de colza|Huile de colza|epicerie-salee|bouteille
huile de canola|Huile de colza|epicerie-salee|bouteille
huile d’arachide|Huile d’arachide|epicerie-salee|bouteille
huile de coco|Huile de coco|epicerie-salee|pot
huile de sesame|Huile de sésame|monde|bouteille
huile de moutarde|Huile de moutarde|monde|bouteille
huile de riz|Huile de riz|monde|bouteille
huile de dende|Huile de palme rouge (dendê)|monde|bouteille
huile pimentee|Huile pimentée|monde|pot
oignon|Oignons|fruits-legumes|kg
oignons|Oignons|fruits-legumes|kg
oignon jaune|Oignons|fruits-legumes|kg
oignons jaunes|Oignons|fruits-legumes|kg
oignon blanc|Oignons blancs|fruits-legumes|pièce
oignon rouge|Oignons rouges|fruits-legumes|pièce
oignons rouges|Oignons rouges|fruits-legumes|pièce
echalotes|Échalotes|fruits-legumes|pièce
echalote|Échalotes|fruits-legumes|pièce
cebettes|Oignons nouveaux (cébettes)|fruits-legumes|botte
oignons verts|Oignons nouveaux (cébettes)|fruits-legumes|botte
oignons nouveaux|Oignons nouveaux (cébettes)|fruits-legumes|botte
ciboule|Oignons nouveaux (cébettes)|fruits-legumes|botte
ciboules|Oignons nouveaux (cébettes)|fruits-legumes|botte
ciboule fraiche|Oignons nouveaux (cébettes)|fruits-legumes|botte
poireau japonais|Poireau japonais (negi)|fruits-legumes|pièce
poireau|Poireaux|fruits-legumes|pièce
poireaux|Poireaux|fruits-legumes|pièce
tomates|Tomates|fruits-legumes|kg
tomate|Tomates|fruits-legumes|kg
tomates mures|Tomates|fruits-legumes|kg
tomates cerises|Tomates cerises|fruits-legumes|barquette
tomates concassees|Tomates concassées en conserve|epicerie-salee|boîte
tomates concassees en conserve|Tomates concassées en conserve|epicerie-salee|boîte
tomates pelees|Tomates pelées en conserve|epicerie-salee|boîte
concentre de tomate|Concentré de tomate|epicerie-salee|tube
concentre de tomates|Concentré de tomate|epicerie-salee|tube
coulis de tomate|Coulis de tomate|epicerie-salee|pot
sauce tomate|Sauce tomate|epicerie-salee|pot
pommes de terre|Pommes de terre|fruits-legumes|kg
pomme de terre|Pommes de terre|fruits-legumes|kg
pommes de terre farineuses|Pommes de terre farineuses|fruits-legumes|kg
pommes de terre a chair farineuse|Pommes de terre farineuses|fruits-legumes|kg
pommes de terre a chair ferme|Pommes de terre à chair ferme|fruits-legumes|kg
pommes de terre fermes|Pommes de terre à chair ferme|fruits-legumes|kg
pommes de terre nouvelles|Pommes de terre nouvelles|fruits-legumes|kg
pommes de terre grenaille|Pommes de terre grenaille|fruits-legumes|kg
pommes de terre grelots|Pommes de terre grenaille|fruits-legumes|kg
patates douces|Patates douces|fruits-legumes|kg
persil plat|Persil plat|fruits-legumes|botte
persil frais|Persil plat|fruits-legumes|botte
coriandre fraiche|Coriandre fraîche|fruits-legumes|botte
coriandre|Coriandre fraîche|fruits-legumes|botte
aneth frais|Aneth|fruits-legumes|botte
aneth|Aneth|fruits-legumes|botte
ciboulette|Ciboulette|fruits-legumes|botte
ciboulette chinoise|Ciboulette chinoise|fruits-legumes|botte
menthe fraiche|Menthe fraîche|fruits-legumes|botte
basilic frais|Basilic frais|fruits-legumes|botte
basilic thai|Basilic thaï|fruits-legumes|botte
thym|Thym frais|fruits-legumes|botte
thym frais|Thym frais|fruits-legumes|botte
romarin frais|Romarin frais|fruits-legumes|botte
romarin|Romarin frais|fruits-legumes|botte
citronnelle|Citronnelle|fruits-legumes|botte
bouquet garni|Bouquet garni|fruits-legumes|pièce
carottes|Carottes|fruits-legumes|kg
carotte|Carottes|fruits-legumes|kg
concombre|Concombres|fruits-legumes|pièce
concombres|Concombres|fruits-legumes|pièce
gingembre frais|Gingembre frais|fruits-legumes|g
gingembre|Gingembre frais|fruits-legumes|g
citron|Citrons|fruits-legumes|pièce
citrons|Citrons|fruits-legumes|pièce
jus de citron|Citrons|fruits-legumes|pièce
zeste de citron|Citrons|fruits-legumes|pièce
citron non traite|Citrons|fruits-legumes|pièce
citron vert|Citrons verts|fruits-legumes|pièce
citrons verts|Citrons verts|fruits-legumes|pièce
jus de citron vert|Citrons verts|fruits-legumes|pièce
oranges|Oranges|fruits-legumes|pièce
orange non traitee|Oranges|fruits-legumes|pièce
zeste d’orange|Oranges|fruits-legumes|pièce
laitue|Laitue|fruits-legumes|pièce
feuilles de laitue|Laitue|fruits-legumes|pièce
laitue iceberg|Laitue iceberg|fruits-legumes|pièce
laitue romaine|Laitue romaine|fruits-legumes|pièce
poivron rouge|Poivrons rouges|fruits-legumes|pièce
poivrons rouges|Poivrons rouges|fruits-legumes|pièce
poivron vert|Poivrons verts|fruits-legumes|pièce
poivrons verts|Poivrons verts|fruits-legumes|pièce
celeri-branche|Céleri-branche|fruits-legumes|pièce
celeri branche|Céleri-branche|fruits-legumes|pièce
celeri|Céleri-branche|fruits-legumes|pièce
celeri-rave|Céleri-rave|fruits-legumes|pièce
chou blanc|Chou blanc|fruits-legumes|pièce
chou|Chou blanc|fruits-legumes|pièce
chou vert|Chou vert|fruits-legumes|pièce
chou chinois|Chou chinois|fruits-legumes|pièce
chou napa|Chou chinois|fruits-legumes|pièce
chou-fleur|Chou-fleur|fruits-legumes|pièce
brocoli|Brocoli|fruits-legumes|pièce
champignons de paris|Champignons de Paris|fruits-legumes|barquette
champignons bruns|Champignons bruns|fruits-legumes|barquette
courgettes|Courgettes|fruits-legumes|kg
courgette|Courgettes|fruits-legumes|kg
courgette coreenne|Courgette coréenne|fruits-legumes|pièce
aubergines|Aubergines|fruits-legumes|pièce
epinards frais|Épinards frais|fruits-legumes|g
epinards|Épinards frais|fruits-legumes|g
haricots verts|Haricots verts|fruits-legumes|g
haricots longs|Haricots kilomètre|fruits-legumes|g
pousses de soja|Pousses de soja (haricot mungo)|fruits-legumes|barquette
pousses de haricot mungo|Pousses de soja (haricot mungo)|fruits-legumes|barquette
radis blanc|Radis blanc (daikon)|fruits-legumes|pièce
radis daikon|Radis blanc (daikon)|fruits-legumes|pièce
navets|Navets|fruits-legumes|kg
rutabaga|Rutabaga|fruits-legumes|pièce
potiron|Potiron|fruits-legumes|kg
racine de lotus|Racine de lotus|fruits-legumes|g
papaye verte|Papaye verte|fruits-legumes|pièce
piments verts|Piments verts|fruits-legumes|pièce
piment vert|Piments verts|fruits-legumes|pièce
piment rouge|Piments rouges frais|fruits-legumes|pièce
piments oiseaux|Piments oiseaux|fruits-legumes|barquette
piments serrano|Piments serrano|fruits-legumes|pièce
piment locoto|Piment locoto|fruits-legumes|pièce
avocats|Avocats|fruits-legumes|pièce
pommes|Pommes|fruits-legumes|kg
pommes acidulees|Pommes acidulées|fruits-legumes|kg
poires|Poires|fruits-legumes|kg
bananes|Bananes|fruits-legumes|kg
bananes mures|Bananes|fruits-legumes|kg
fraises|Fraises|fruits-legumes|barquette
framboises|Framboises|fruits-legumes|barquette
myrtilles|Myrtilles|fruits-legumes|barquette
rhubarbe|Rhubarbe|fruits-legumes|kg
ananas frais|Ananas|fruits-legumes|pièce
noix de coco fraiche rapee|Noix de coco fraîche|fruits-legumes|pièce
boeuf hache|Bœuf haché|boucherie|g
viande hachee de boeuf|Bœuf haché|boucherie|g
porc hache|Porc haché|boucherie|g
poulet hache|Poulet haché|boucherie|g
paleron de boeuf|Paleron de bœuf|boucherie|g
jarret de boeuf|Jarret de bœuf|boucherie|g
rumsteck de boeuf|Rumsteck de bœuf|boucherie|g
poitrine de porc|Poitrine de porc|boucherie|g
epaule de porc|Épaule de porc|boucherie|g
echine de porc|Échine de porc|boucherie|g
os de porc|Os de porc|boucherie|g
saucisses de porc|Saucisses de porc|boucherie|barquette
epaule d’agneau|Épaule d’agneau|boucherie|g
cuisses de poulet|Cuisses de poulet|boucherie|g
cuisses de poulet desossees|Hauts de cuisse de poulet désossés|boucherie|g
blancs de poulet|Blancs de poulet|boucherie|g
poulet entier|Poulet entier|boucherie|pièce
filets de cabillaud|Filets de cabillaud|poissonnerie|g
filets de poisson blanc|Filets de poisson blanc|poissonnerie|g
filets de lieu noir|Filets de lieu noir|poissonnerie|g
morue dessalee|Morue salée|poissonnerie|g
crevettes decortiquees|Crevettes crues décortiquées|poissonnerie|g
crevettes crues decortiquees|Crevettes crues décortiquées|poissonnerie|g
crevettes|Crevettes crues décortiquées|poissonnerie|g
palourdes|Palourdes|poissonnerie|g
feta|Feta|fromages|paquet
mozzarella|Mozzarella|fromages|g
parmesan|Parmesan|fromages|g
parmesan rape|Parmesan|fromages|g
cheddar rape|Cheddar râpé|fromages|sachet
emmental rape|Emmental râpé|fromages|sachet
fromage rape|Emmental râpé|fromages|sachet
gruyere rape|Gruyère râpé|fromages|sachet
gruyere aop rape|Gruyère râpé|fromages|sachet
fromage kefalotyri rape|Kefalotyri|fromages|g
fromage frais|Fromage frais à tartiner|fromages|pot
fromage frais a tartiner|Fromage frais à tartiner|fromages|pot
fromage frais emiette (queso fresco)|Queso fresco|fromages|g
fromage chihuahua rape|Fromage chihuahua râpé|fromages|g
jambon cuit|Jambon blanc|traiteur|paquet
jambon blanc|Jambon blanc|traiteur|paquet
bacon|Bacon|traiteur|paquet
lardons fumes|Lardons fumés|traiteur|barquette
lard sale|Lard salé|traiteur|g
chourico de porc|Chouriço|traiteur|pièce
saumon fume|Saumon fumé|traiteur|paquet
tofu ferme|Tofu ferme|traiteur|paquet
pain de campagne|Pain de campagne|boulangerie|pièce
pain de campagne rassis|Pain de campagne|boulangerie|pièce
pain de mie|Pain de mie|boulangerie|paquet
pain de mie blanc|Pain de mie|boulangerie|paquet
pain de seigle|Pain de seigle|boulangerie|pièce
pain complet|Pain complet|boulangerie|pièce
pain rassis|Pain blanc|boulangerie|pièce
pain blanc rassis|Pain blanc|boulangerie|pièce
pain gris|Pain gris|boulangerie|pièce
pain marocain (khobz)|Pain marocain (khobz)|boulangerie|pièce
pita de ble|Pains pita|boulangerie|paquet
chapelure|Chapelure|epicerie-salee|paquet
chapelure de pain|Chapelure|epicerie-salee|paquet
riz jasmin|Riz jasmin|epicerie-salee|paquet
riz jasmin cuit|Riz jasmin|epicerie-salee|paquet
riz long|Riz long|epicerie-salee|paquet
riz long grain|Riz long|epicerie-salee|paquet
riz blanc|Riz long|epicerie-salee|paquet
riz rond|Riz rond|epicerie-salee|paquet
riz rond cuit|Riz rond|epicerie-salee|paquet
riz cuit|Riz rond|epicerie-salee|paquet
riz basmati|Riz basmati|epicerie-salee|paquet
riz japonais cuit|Riz japonais (grain rond)|monde|paquet
riz rond coreen|Riz japonais (grain rond)|monde|paquet
riz gluant|Riz gluant|monde|paquet
riz sona masuri|Riz sona masuri|monde|paquet
orge perle|Orge perlé|epicerie-salee|paquet
semoule fine de ble|Semoule fine de blé dur|epicerie-salee|paquet
semoule de ble fine|Semoule fine de blé dur|epicerie-salee|paquet
semoule fine|Semoule fine de blé dur|epicerie-salee|paquet
semoule fine de ble dur|Semoule fine de blé dur|epicerie-salee|paquet
semoule de ble|Semoule fine de blé dur|epicerie-salee|paquet
semoule extra-fine|Semoule fine de blé dur|epicerie-salee|paquet
macaronis|Macaronis|epicerie-salee|paquet
spaghetti|Spaghetti|epicerie-salee|paquet
nouilles aux oeufs|Nouilles aux œufs|epicerie-salee|paquet
pois chiches cuits|Pois chiches en conserve|epicerie-salee|boîte
pois chiches trempes|Pois chiches secs|epicerie-salee|paquet
pois chiches secs|Pois chiches secs|epicerie-salee|paquet
haricots blancs secs|Haricots blancs secs|epicerie-salee|paquet
haricots noirs cuits|Haricots noirs en conserve|epicerie-salee|boîte
lentilles corail|Lentilles corail|epicerie-salee|paquet
mais doux egoutte|Maïs doux en conserve|epicerie-salee|boîte
thon au naturel egoutte|Thon au naturel|epicerie-salee|boîte
olives vertes|Olives vertes dénoyautées|epicerie-salee|pot
olives vertes denoyautees|Olives vertes dénoyautées|epicerie-salee|pot
olives noires|Olives noires|epicerie-salee|pot
betteraves marinees|Betteraves marinées|epicerie-salee|pot
cacahuetes grillees|Cacahuètes grillées|epicerie-salee|sachet
graines de tournesol|Graines de tournesol|epicerie-salee|sachet
graines de lin moulues|Graines de lin moulues|epicerie-salee|sachet
flocons d’avoine|Flocons d’avoine|epicerie-sucree|paquet
fecule de mais|Fécule de maïs|epicerie-sucree|boîte
fecule de pomme de terre|Fécule de pomme de terre|epicerie-sucree|paquet
fecule de tapioca|Fécule de tapioca|monde|paquet
extrait de vanille|Extrait de vanille|epicerie-sucree|flacon
gousse de vanille|Gousses de vanille|epicerie-sucree|tube
vanille|Gousses de vanille|epicerie-sucree|tube
eau de fleur d’oranger|Eau de fleur d’oranger|epicerie-sucree|flacon
chocolat noir|Chocolat noir pâtissier|epicerie-sucree|tablette
chocolat noir patissier|Chocolat noir pâtissier|epicerie-sucree|tablette
pepites de chocolat noir|Pépites de chocolat noir|epicerie-sucree|sachet
cacao en poudre non sucre|Cacao en poudre non sucré|epicerie-sucree|boîte
cacao en poudre|Cacao en poudre non sucré|epicerie-sucree|boîte
cacao non sucre|Cacao en poudre non sucré|epicerie-sucree|boîte
cafe moulu|Café moulu|epicerie-sucree|paquet
raisins secs|Raisins secs|epicerie-sucree|sachet
abricots secs|Abricots secs|epicerie-sucree|sachet
dattes denoyautees|Dattes dénoyautées|epicerie-sucree|paquet
noix de coco rapee|Noix de coco râpée|epicerie-sucree|sachet
cerneaux de noix|Cerneaux de noix|epicerie-sucree|sachet
noix de cajou|Noix de cajou|epicerie-sucree|sachet
pignons de pin|Pignons de pin|epicerie-sucree|sachet
amandes|Amandes|epicerie-sucree|sachet
amandes effilees|Amandes effilées|epicerie-sucree|sachet
amandes mondees|Amandes émondées|epicerie-sucree|sachet
amandes emondees|Amandes émondées|epicerie-sucree|sachet
amandes moulues|Poudre d’amandes|epicerie-sucree|sachet
poudre d’amandes|Poudre d’amandes|epicerie-sucree|sachet
confiture d’airelles|Confiture d’airelles|epicerie-sucree|pot
confiture de fraises|Confiture de fraises|epicerie-sucree|pot
confiture d’abricots|Confiture d’abricots|epicerie-sucree|pot
confiture de framboises|Confiture de framboises|epicerie-sucree|pot
bouillon de legumes|Bouillon de légumes (cubes)|epices|boîte
bouillon de legumes non sale|Bouillon de légumes (cubes)|epices|boîte
bouillon de boeuf|Bouillon de bœuf (cubes)|epices|boîte
bouillon de volaille|Bouillon de volaille (cubes)|epices|boîte
bouillon clair|Bouillon de volaille (cubes)|epices|boîte
fumet de poisson|Fumet de poisson|epices|pot
cumin moulu|Cumin moulu|epices|pot
cumin en poudre|Cumin moulu|epices|pot
graines de cumin|Cumin en graines|epices|pot
cannelle moulue|Cannelle moulue|epices|pot
cannelle|Cannelle moulue|epices|pot
cannelle en baton|Cannelle en bâtons|epices|pot
baton de cannelle|Cannelle en bâtons|epices|pot
gingembre moulu|Gingembre moulu|epices|pot
feuilles de laurier|Laurier|epices|sachet
feuille de laurier|Laurier|epices|sachet
laurier|Laurier|epices|sachet
paprika doux|Paprika doux|epices|pot
paprika|Paprika doux|epices|pot
paprika fume|Paprika fumé|epices|pot
origan seche|Origan séché|epices|pot
thym seche|Thym séché|epices|pot
marjolaine sechee|Marjolaine séchée|epices|pot
noix de muscade rapee|Noix de muscade|epices|pot
noix de muscade|Noix de muscade|epices|pot
curcuma moulu|Curcuma moulu|epices|pot
curcuma|Curcuma moulu|epices|pot
curcuma en poudre|Curcuma moulu|epices|pot
poudre de curcuma|Curcuma moulu|epices|pot
coriandre moulue|Coriandre moulue|epices|pot
graines de coriandre|Graines de coriandre|epices|pot
clous de girofle|Clous de girofle|epices|pot
cardamome verte|Cardamome verte|epices|pot
cardamome moulue|Cardamome moulue|epices|pot
anis etoile|Anis étoilé (badiane)|epices|pot
graines d’anis vert|Anis vert|epices|pot
graines de fenouil|Graines de fenouil|epices|pot
graines de carvi|Carvi|epices|pot
graines de nigelle|Graines de nigelle|epices|pot
graines de fenugrec|Fenugrec|epices|pot
graines de moutarde noire|Graines de moutarde noire|epices|pot
graines de moutarde|Graines de moutarde|epices|pot
graines de sesame|Graines de sésame|epices|sachet
graines de pavot|Graines de pavot|epices|sachet
garam masala|Garam masala|epices|pot
curry en poudre|Curry en poudre|epices|pot
safran|Safran|epices|sachet
piment de la jamaique moulu|Piment de la Jamaïque moulu|epices|pot
piment rouge en poudre|Piment rouge en poudre|epices|pot
piment rouge moulu|Piment rouge en poudre|epices|pot
piments rouges seches|Piments rouges séchés|epices|sachet
piments seches|Piments rouges séchés|epices|sachet
vinaigre de cidre|Vinaigre de cidre|epices|bouteille
vinaigre de vin blanc|Vinaigre de vin blanc|epices|bouteille
vinaigre de vin rouge|Vinaigre de vin rouge|epices|bouteille
vinaigre de vin|Vinaigre de vin rouge|epices|bouteille
vinaigre blanc|Vinaigre blanc|epices|bouteille
moutarde|Moutarde de Dijon|epices|pot
moutarde de dijon|Moutarde de Dijon|epices|pot
moutarde mi-forte|Moutarde mi-forte|epices|pot
moutarde jaune|Moutarde jaune douce|epices|flacon
mayonnaise|Mayonnaise|epices|pot
ketchup|Ketchup|epices|bouteille
capres|Câpres|epices|pot
cornichons|Cornichons|epices|pot
cornichons aigres-doux|Cornichons aigres-doux|epices|pot
sauce soja|Sauce soja|monde|bouteille
sauce soja claire|Sauce soja|monde|bouteille
ganjang|Sauce soja|monde|bouteille
sauce de poisson|Sauce de poisson (nuoc-mâm)|monde|bouteille
sauce poisson|Sauce de poisson (nuoc-mâm)|monde|bouteille
sauce de poisson (nuoc mam)|Sauce de poisson (nuoc-mâm)|monde|bouteille
mirin|Mirin|monde|bouteille
vinaigre de riz|Vinaigre de riz|monde|bouteille
vinaigre noir|Vinaigre noir chinois|monde|bouteille
dashi de kombu|Dashi (bouillon japonais)|monde|sachet
bouillon d’anchois et dasima|Bouillon d’anchois coréen (sachets)|monde|sachet
bouillon d’anchois|Bouillon d’anchois coréen (sachets)|monde|sachet
gochujang|Gochujang|monde|pot
gochugaru|Gochugaru|monde|sachet
doenjang|Doenjang|monde|pot
kimchi|Kimchi|monde|pot
nori|Feuilles de nori|monde|paquet
aburaage|Aburaage|monde|paquet
tahini|Tahini|monde|pot
pate de sesame|Pâte de sésame chinoise|monde|pot
pate de gingembre et ail|Pâte de gingembre et ail|monde|pot
pate de curry rouge|Pâte de curry rouge|monde|pot
tamarin|Pulpe de tamarin|monde|paquet
pulpe de tamarin|Pulpe de tamarin|monde|paquet
crevettes sechees|Crevettes séchées|monde|sachet
champignons noirs seches|Champignons noirs séchés|monde|sachet
vermicelles de riz|Vermicelles de riz|monde|paquet
vermicelles de patate douce|Vermicelles de patate douce|monde|paquet
galettes de riz|Galettes de riz|monde|paquet
feuilles de curry|Feuilles de curry|monde|sachet
feuilles de combava|Feuilles de combava|monde|sachet
feuilles de pandan|Feuilles de pandan|monde|sachet
feuilles de perilla|Feuilles de périlla|monde|sachet
citron confit|Citrons confits|monde|pot
feuilles de brick|Feuilles de brick|monde|paquet
graines de rocou|Graines de rocou (achiote)|monde|sachet
galettes de mais nixtamalise|Tortillas de maïs|monde|paquet
galettes de mais|Tortillas de maïs|monde|paquet
tortillas de ble|Tortillas de blé|monde|paquet
haricots noirs refrits|Haricots noirs refrits|monde|boîte
piments guajillo seches|Piments guajillo séchés|monde|sachet
salsa roja de tomates et piments|Salsa roja|monde|pot
petits pois|Petits pois surgelés|surgeles|sachet
petits pois surgeles|Petits pois surgelés|surgeles|sachet
jus d’orange|Jus d’orange|boissons|bouteille
vin blanc sec|Vin blanc sec|boissons|bouteille
vin rouge|Vin rouge|boissons|bouteille
biere blonde|Bière blonde|boissons|bouteille
kirsch|Kirsch|boissons|bouteille
"""
racine = sys.argv[1]
ingredients = {}
for ligne in TABLE.strip().splitlines():
    cle, nom, rayon, achat = ligne.split("|")
    assert cle not in ingredients, cle
    ingredients[cle] = {"nom": nom, "rayon": rayon, "achat": achat}
entree = json.load(open(os.path.join(racine, "rust/donnees/ingredients-a-classer.json"), encoding="utf-8"))
ordre = [e["cle"] for e in entree["libelles"]]
sortie = {"version": 1, "rayons": [{"id": i, "nom": n} for i, n in RAYONS],
          "ingredients": {c: ingredients[c] for c in ordre}}
os.makedirs(os.path.join(racine, "rust/coeur/donnees"), exist_ok=True)
with open(os.path.join(racine, "rust/coeur/donnees/ingredients.json"), "w", encoding="utf-8") as f:
    json.dump(sortie, f, ensure_ascii=False, indent=1)
    f.write("\n")
print("écrit", len(sortie["ingredients"]))
