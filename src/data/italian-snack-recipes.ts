import {
  createItalianRecipeCatalog,
  italianFamily,
  italianIngredients,
  italianVariants,
  type ItalianFamily,
  type ItalianRecipe,
} from './italian-dinner-recipes'

const sourceSnackFamilies: ItalianFamily[] = [
  italianFamily({
    key: 'focaccia', title: 'Focaccia italienne', nativeTitle: 'Focaccia italiana', region: 'Ligurie, Pouilles et Italie du Nord', style: 'Pain plat levé et huilé', category: 'Pains de boulangerie',
    context: 'La focaccia genovese se reconnaît à ses fossettes remplies de saumure et d’huile; Bari, Recco et d’autres villes ont développé leurs propres textures et garnitures.',
    baseIngredients: italianIngredients(['farine de blé', 650, 'g'], ['eau', 410, 'ml'], ['levure boulangère', 8, 'g'], ['huile d’olive', 95, 'ml'], ['sel fin', 12, 'g'], ['sucre', 8, 'g']),
    technique: 'Pétrir jusqu’à une pâte souple, laisser lever, étaler sans chasser tout le gaz puis former les fossettes et verser la saumure huilée avant cuisson.',
    service: 'Découper tiède en rectangles, servir seule ou garnie, avec une mie alvéolée et une surface dorée mais non sèche.',
    variants: italianVariants(
      ['genovese', 'génoise classique', 'genovese classica', 'saumure à l’huile d’olive', 120, 'ml'],
      ['crescenza', 'à la crescenza fondante', 'alla crescenza', 'crescenza', 360],
      ['barese', 'de Bari aux tomates et olives', 'barese con pomodori e olive', 'tomates cerises', 360, 'g', undefined, [], [['olives vertes', 180, 'g']]],
      ['rosmarino', 'au romarin', 'al rosmarino', 'romarin frais', 28, 'g'],
      ['cipolle', 'aux oignons', 'alle cipolle', 'oignons doux', 340],
      ['olive', 'aux olives ligures', 'alle olive liguri', 'olives taggiasche', 190],
      ['patate', 'aux pommes de terre', 'alle patate', 'pommes de terre', 460],
      ['stracchino', 'au stracchino', 'allo stracchino', 'stracchino', 320],
      ['salvia', 'à la sauge', 'alla salvia', 'sauge fraîche', 24, 'g'],
      ['uva', 'aux raisins de vendange', 'all’uva', 'raisins noirs', 420],
    ), prepTime: 28, cookTime: 24, difficulty: 'Intermédiaire', servings: 8, calories: 310, protein: 8, bentoSafe: true,
  }),
  italianFamily({
    key: 'pizza-al-taglio', title: 'Pizza à la coupe', nativeTitle: 'Pizza al taglio', region: 'Rome et Italie urbaine', style: 'Pizza rectangulaire de comptoir', category: 'Pizzas de rue',
    context: 'À Rome, la pizza al taglio cuit sur de grandes plaques, se découpe aux ciseaux et se vend au poids; sa pâte hydratée supporte des garnitures très variées.',
    baseIngredients: italianIngredients(['farine de blé', 700, 'g'], ['eau', 520, 'ml'], ['levure boulangère', 7, 'g'], ['huile d’olive', 70, 'ml'], ['sel fin', 13, 'g'], ['semoule de blé dur', 70, 'g']),
    technique: 'Travailler une pâte très hydratée par rabats, fermenter longuement, étaler délicatement sur plaque huilée puis cuire à chaleur forte.',
    service: 'Couper en rectangles avec des ciseaux, replier éventuellement la part et servir chaude avec une base croustillante et une mie légère.',
    variants: italianVariants(
      ['margherita', 'margherita', 'margherita', 'mozzarella et tomate', 420],
      ['rossa', 'rouge romaine', 'rossa romana', 'sauce tomate', 360],
      ['patate', 'aux pommes de terre', 'con patate', 'pommes de terre', 520],
      ['zucchine', 'aux courgettes et mozzarella', 'con zucchine e mozzarella', 'courgettes', 420, 'g', undefined, [], [['mozzarella', 260, 'g']]],
      ['funghi', 'aux champignons', 'ai funghi', 'champignons', 400],
      ['prosciutto', 'au jambon et champignons', 'prosciutto e funghi', 'jambon cuit', 240, 'g', undefined, [], [['champignons', 300, 'g']]],
      ['mortadella', 'à la mortadelle et pistache', 'mortadella e pistacchio', 'mortadelle', 240, 'g', undefined, [], [['pistaches', 90, 'g']]],
      ['amatriciana', 'façon amatriciana', 'all’amatriciana', 'guanciale', 190, 'g', undefined, [], [['tomates pelées', 360, 'g'], ['pecorino romano', 110, 'g'], ['poivre noir', 6, 'g']]],
      ['marinara', 'marinara à l’ail', 'alla marinara', 'tomates pelées', 380, 'g', undefined, [], [['ail', 24, 'g'], ['origan séché', 10, 'g']]],
      ['quattro-formaggi', 'aux quatre fromages', 'ai quattro formaggi', 'mozzarella', 160, 'g', undefined, [], [['gorgonzola', 90, 'g'], ['fontina', 90, 'g'], ['Parmigiano Reggiano', 80, 'g']]],
    ), prepTime: 35, cookTime: 20, difficulty: 'Intermédiaire', servings: 8, calories: 345, protein: 11, bentoSafe: true,
  }),
  italianFamily({
    key: 'arancini', title: 'Arancini siciliens', nativeTitle: 'Arancini e arancine siciliane', region: 'Sicile', style: 'Croquettes de riz farcies', category: 'Fritures de riz',
    context: 'En Sicile, la forme et le genre du nom changent entre Palerme et Catane; le riz safrané enferme ragù, fromage ou garnitures locales avant panure et friture.',
    baseIngredients: italianIngredients(['riz pour risotto', 620, 'g'], ['bouillon de légumes', 1.3, 'l'], ['safran', 0.7, 'g'], ['œufs', 4, 'pièces'], ['farine de blé', 170, 'g'], ['chapelure de pain', 320, 'g'], ['huile de friture', 1.4, 'l'], ['sel fin', 10, 'g']),
    technique: 'Cuire un riz ferme, refroidir complètement, enfermer la farce sans fissure puis paner et frire jusqu’à une croûte uniforme.',
    service: 'Égoutter sur grille et servir très chaud afin que le cœur reste fondant et que la panure demeure croustillante.',
    variants: italianVariants(
      ['ragu', 'au ragù et petits pois', 'al ragù e piselli', 'bœuf haché', 300, 'g', undefined, [], [['céleri branche', 70, 'g'], ['carottes', 90, 'g'], ['oignons', 100, 'g'], ['tomates concassées', 220, 'g'], ['petits pois', 180, 'g']], 'Faire revenir le bœuf avec le céleri, les carottes et les oignons, ajouter les tomates puis les petits pois, réduire ce ragù jusqu’à une consistance peu humide et le laisser refroidir.'],
      ['burro', 'à la béchamel, au jambon et à la mozzarella', 'al burro', 'jambon cuit et mozzarella', 360, 'g', undefined, [], [['béchamel', 220, 'g']]],
      ['norma', 'alla Norma', 'alla Norma', 'aubergines', 320, 'g', undefined, [], [['tomates concassées', 220, 'g'], ['ricotta salata', 130, 'g'], ['basilic frais', 24, 'g']]],
      ['pistacchio', 'à la pistache de Bronte', 'al pistacchio di Bronte', 'pistaches de Bronte', 120, 'g', undefined, [], [['ricotta', 240, 'g'], ['caciocavallo', 120, 'g']]],
      ['pesce-spada', 'à l’espadon', 'al pesce spada', 'espadon', 360],
      ['spinaci', 'aux épinards et ricotta', 'agli spinaci e ricotta', 'épinards et ricotta', 420],
      ['funghi', 'aux champignons', 'ai funghi', 'champignons', 380],
      ['cacio-pepe', 'au cacio e pepe', 'cacio e pepe', 'pecorino et poivre', 220],
      ['caponata', 'à la caponata', 'alla caponata', 'aubergines', 300, 'g', undefined, [], [['tomates concassées', 180, 'g'], ['céleri branche', 80, 'g'], ['oignons', 80, 'g'], ['olives vertes', 60, 'g'], ['câpres', 25, 'g'], ['vinaigre de vin', 25, 'ml'], ['sucre', 20, 'g'], ['huile d’olive', 45, 'ml']], 'Dorer les aubergines dans une partie de l’huile d’olive; faire fondre les oignons et le céleri dans le reste, ajouter les tomates, les olives et les câpres puis laisser réduire. Dissoudre le sucre dans le vinaigre, verser cet aigre-doux, réunir les aubergines, dessécher la caponata jusqu’à une consistance peu humide puis la refroidir complètement.'],
      ['salsiccia', 'à la saucisse sicilienne', 'alla salsiccia siciliana', 'saucisse sicilienne', 360],
    ), prepTime: 50, cookTime: 24, difficulty: 'Intermédiaire', servings: 10, calories: 390, protein: 12, bentoSafe: true,
  }),
  italianFamily({
    key: 'suppli', title: 'Supplì romains', nativeTitle: 'Supplì romani', region: 'Rome et Latium', style: 'Croquettes de riz filantes', category: 'Cuisine de rue romaine',
    context: 'Le supplì romain est une croquette allongée de riz tomaté avec un cœur de mozzarella; le fil de fromage explique le surnom al telefono.',
    baseIngredients: italianIngredients(['riz Arborio', 580, 'g'], ['tomates pelées', 620, 'g'], ['bouillon de légumes', 1.1, 'l'], ['œufs', 4, 'pièces'], ['mozzarella', 280, 'g'], ['chapelure de pain', 300, 'g'], ['farine de blé', 150, 'g'], ['huile de friture', 1.3, 'l'], ['sel fin', 9, 'g']),
    technique: 'Cuire le riz assez sec, le refroidir, emprisonner la garniture au centre puis paner sans trou et frire à température stable.',
    service: 'Servir immédiatement et ouvrir la première pièce devant les convives pour vérifier le cœur chaud et filant.',
    variants: italianVariants(
      ['telefono', 'al telefono classique', 'al telefono classico', 'mozzarella', 280, 'g', undefined, ['mozzarella']],
      ['ragu', 'au ragù romain', 'al ragù romano', 'bœuf haché', 320, 'g', undefined, [], [['céleri branche', 70, 'g'], ['carottes', 80, 'g'], ['oignons', 100, 'g']], 'Faire revenir le bœuf avec le céleri, les carottes et les oignons jusqu’à cuisson complète, laisser évaporer toute humidité puis refroidir cette garniture avant le façonnage.'],
      ['cacio-pepe', 'cacio e pepe', 'cacio e pepe', 'pecorino romano', 220, 'g', undefined, ['tomates pelées', 'mozzarella'], [['poivre noir', 12, 'g']], undefined, 'Servir immédiatement afin de préserver le cœur crémeux au pecorino et le parfum du poivre fraîchement moulu.'],
      ['amatriciana', 'à l’amatriciana', 'all’amatriciana', 'guanciale', 190, 'g', undefined, [], [['pecorino romano', 120, 'g'], ['poivre noir', 7, 'g']]],
      ['carbonara', 'à la carbonara', 'alla carbonara', 'guanciale', 190, 'g', undefined, ['tomates pelées', 'mozzarella'], [['jaunes d’œuf', 5, 'pièces'], ['pecorino romano', 150, 'g'], ['poivre noir', 10, 'g']], 'Faire rissoler le guanciale jusqu’à ce qu’il soit croustillant. Mélanger séparément les jaunes d’œuf, le pecorino et le poivre, puis réserver cette liaison et le guanciale pour le riz encore tiède.', 'Servir immédiatement afin de garder une farce carbonara crémeuse sans sauce tomate.'],
      ['arrabbiata', 'à l’arrabbiata', 'all’arrabbiata', 'piment rouge frais', 24, 'g', undefined, [], [['ail', 20, 'g'], ['huile d’olive', 40, 'ml']], 'Faire revenir doucement l’ail et le piment rouge frais dans l’huile d’olive sans les brûler, puis laisser refroidir complètement ce condiment.'],
      ['funghi', 'aux champignons', 'ai funghi', 'champignons', 340],
      ['zucchine', 'aux courgettes', 'alle zucchine', 'courgettes', 360],
      ['melanzane', 'aux aubergines', 'alle melanzane', 'aubergines', 380],
      ['rigaglie', 'aux abats de poulet', 'alle rigaglie di pollo', 'abats de poulet', 320],
    ), prepTime: 45, cookTime: 24, difficulty: 'Intermédiaire', servings: 10, calories: 380, protein: 12, bentoSafe: true,
  }),
  italianFamily({
    key: 'panzerotti', title: 'Panzerotti des Pouilles', nativeTitle: 'Panzerotti pugliesi', region: 'Bari et Pouilles', style: 'Chaussons de pâte frits', category: 'Fritures farcies',
    context: 'Le panzerotto pugliese enferme traditionnellement tomate et mozzarella dans une pâte levée demi-lune, frite jusqu’à gonfler et dorer.',
    baseIngredients: italianIngredients(['farine de blé', 680, 'g'], ['eau', 390, 'ml'], ['levure boulangère', 8, 'g'], ['huile d’olive', 55, 'ml'], ['sel fin', 12, 'g'], ['huile de friture', 1.4, 'l']),
    technique: 'Fermenter la pâte, abaisser des disques réguliers, déposer une farce froide et peu humide puis sceller soigneusement avant friture.',
    service: 'Égoutter quelques instants et servir brûlant en prévenant que la garniture intérieure reste très chaude.',
    variants: italianVariants(
      ['pomodoro-mozzarella', 'à la tomate et mozzarella', 'pomodoro e mozzarella', 'tomates et mozzarella', 480],
      ['cipolla-olive', 'aux oignons et olives', 'cipolla e olive', 'oignons et olives', 420],
      ['carne', 'à la viande', 'alla carne', 'bœuf haché', 380],
      ['cime-rapa', 'aux pousses de navet', 'alle cime di rapa', 'pousses de navet', 460],
      ['funghi', 'aux champignons', 'ai funghi', 'champignons', 380],
      ['ricotta-forte', 'à la ricotta forte', 'alla ricotta forte', 'ricotta forte', 180],
      ['tonno-capperi', 'au thon et câpres', 'tonno e capperi', 'thon et câpres', 340],
      ['melanzane', 'aux aubergines', 'alle melanzane', 'aubergines', 420],
      ['spinaci', 'aux épinards', 'agli spinaci', 'épinards et ricotta', 420],
      ['patate', 'aux pommes de terre', 'alle patate', 'pommes de terre et provolone', 460],
    ), prepTime: 42, cookTime: 16, difficulty: 'Intermédiaire', servings: 10, calories: 370, protein: 10, bentoSafe: true,
  }),
  italianFamily({
    key: 'piadina', title: 'Piadina farcie de Romagne', nativeTitle: 'Piadina romagnola farcita', region: 'Romagne et Émilie-Romagne', style: 'Galette cuite sur plaque', category: 'Pains plats garnis',
    context: 'La piadina romagnola est une galette de farine cuite sur testo; épaisseur et matière grasse varient entre Rimini, Ravenne et l’intérieur des terres.',
    baseIngredients: italianIngredients(['farine de blé', 650, 'g'], ['eau tiède', 300, 'ml'], ['saindoux', 95, 'g'], ['bicarbonate alimentaire', 5, 'g'], ['sel fin', 11, 'g'], ['huile d’olive', 35, 'ml']),
    technique: 'Pétrir brièvement, laisser détendre, abaisser des disques puis cuire sur une plaque très chaude en les piquant dès que les bulles apparaissent.',
    service: 'Garnir la piadina encore chaude, la replier et servir immédiatement pour conserver le contraste entre bord grillé et centre souple.',
    variants: italianVariants(
      ['squacquerone', 'au squacquerone et roquette', 'squacquerone e rucola', 'squacquerone et roquette', 340],
      ['prosciutto', 'au jambon de Parme', 'al prosciutto di Parma', 'prosciutto di Parma', 220],
      ['salsiccia', 'à la saucisse et oignons', 'salsiccia e cipolla', 'saucisse et oignons', 400],
      ['erbe', 'aux herbes de Romagne', 'alle erbe romagnole', 'blettes et épinards', 440],
      ['mortadella', 'à la mortadelle et pistache', 'mortadella e pistacchio', 'mortadelle', 230, 'g', undefined, [], [['pistaches', 90, 'g']]],
      ['verdure', 'aux légumes grillés de Romagne', 'alle verdure grigliate romagnole', 'légumes grillés', 480],
      ['tonno', 'au thon et oignon rouge', 'tonno e cipolla rossa', 'thon', 300, 'g', undefined, [], [['oignon rouge', 160, 'g']]],
      ['stracchino', 'au stracchino', 'allo stracchino', 'stracchino', 300],
      ['porchetta', 'à la porchetta', 'alla porchetta', 'porchetta', 280],
      ['fichi', 'aux figues et pecorino', 'fichi e pecorino', 'figues fraîches et pecorino', 340],
    ), prepTime: 25, cookTime: 16, servings: 8, calories: 360, protein: 12, bentoSafe: true,
  }),
  italianFamily({
    key: 'tramezzini', title: 'Tramezzini vénitiens', nativeTitle: 'Tramezzini veneziani', region: 'Venise et Vénétie', style: 'Sandwichs triangulaires moelleux', category: 'Sandwichs de comptoir',
    context: 'Le tramezzino, nommé à Turin puis adopté avec enthousiasme à Venise, utilise un pain de mie sans croûte très garni, maintenu moelleux dans les bars.',
    baseIngredients: italianIngredients(['pain de mie blanc', 720, 'g'], ['mayonnaise aux œufs', 320, 'g'], ['laitue', 180, 'g'], ['huile d’olive', 45, 'ml'], ['jus de citron', 35, 'ml'], ['poivre noir', 4, 'g']),
    technique: 'Retirer les croûtes, étaler une couche fine de mayonnaise jusqu’aux bords, répartir la farce sans tasser puis couvrir pour éviter le dessèchement.',
    service: 'Couper en triangles hauts et généreux, garder au frais sous linge humide puis servir le jour même.',
    variants: italianVariants(
      ['tonno-uovo', 'au thon et œuf', 'tonno e uovo', 'thon à l’huile égoutté et œufs durs', 360],
      ['prosciutto-funghi', 'au jambon et champignons', 'prosciutto e funghi', 'jambon cuit et champignons', 360],
      ['gamberetti', 'aux crevettes en sauce rose', 'gamberetti in salsa rosa', 'crevettes', 340, 'g', undefined, [], [['sauce rose', 180, 'g']]],
      ['pollo', 'au poulet et laitue', 'pollo e lattuga', 'poulet rôti', 340],
      ['pomodoro-mozzarella', 'à la tomate et mozzarella', 'pomodoro e mozzarella', 'tomates et mozzarella', 380],
      ['carciofi', 'aux artichauts', 'ai carciofi', 'cœurs d’artichauts', 340],
      ['salmone', 'au saumon et roquette', 'salmone e rucola', 'saumon fumé', 280, 'g', undefined, [], [['roquette', 100, 'g']]],
      ['uovo-asparagi', 'à l’œuf et asperges', 'uovo e asparagi', 'œufs durs et asperges cuites', 380],
      ['roast-beef', 'au roast-beef et moutarde', 'roast beef e senape', 'roast-beef', 300, 'g', undefined, [], [['moutarde', 70, 'g']]],
      ['verdure', 'aux légumes marinés', 'alle verdure marinate', 'légumes marinés', 420],
    ), prepTime: 22, cookTime: 8, servings: 8, calories: 330, protein: 14, batchable: false, bentoSafe: true, leftoverFriendly: false,
  }),
  italianFamily({
    key: 'farinata', title: 'Farinata ligure', nativeTitle: 'Farinata di ceci', region: 'Ligurie et côte tyrrhénienne', style: 'Fine galette de pois chiches', category: 'Galettes cuites au four',
    context: 'La farinata génoise est une galette très fine de farine de pois chiches, eau et huile, cuite dans un large plat jusqu’à une surface dorée et un cœur souple.',
    baseIngredients: italianIngredients(['farine de pois chiches', 420, 'g'], ['eau', 1.25, 'l'], ['huile d’olive', 120, 'ml'], ['sel fin', 10, 'g'], ['poivre noir', 5, 'g'], ['romarin frais', 18, 'g']),
    technique: 'Hydrater la farine plusieurs heures en écumant, verser une couche fine dans un plat brûlant huilé puis cuire à très haute température.',
    service: 'Découper dès la sortie du four, poudrer de poivre et servir chaude dans du papier comme dans les anciennes sciamadde génoises.',
    variants: italianVariants(
      ['genovese', 'génoise classique', 'genovese classica', 'poivre noir', 8, 'g'],
      ['rosmarino', 'au romarin', 'al rosmarino', 'romarin frais', 28, 'g'],
      ['cipolla', 'aux oignons', 'con cipolla', 'oignons doux', 300],
      ['carciofi', 'aux artichauts', 'ai carciofi', 'artichauts', 360],
      ['zucchine', 'aux courgettes', 'alle zucchine', 'courgettes', 380],
      ['gorgonzola', 'au gorgonzola', 'al gorgonzola', 'gorgonzola', 180],
      ['salsiccia', 'à la saucisse', 'con salsiccia', 'saucisse de porc', 280],
      ['bianchetti', 'aux petits poissons bianchetti', 'con bianchetti', 'petits poissons bianchetti', 280],
      ['salvia', 'à la sauge', 'alla salvia', 'sauge fraîche', 24, 'g'],
      ['olive', 'aux olives taggiasche', 'alle olive taggiasche', 'olives taggiasche', 170],
    ), prepTime: 15, cookTime: 18, servings: 8, calories: 270, protein: 10, bentoSafe: true,
  }),
  italianFamily({
    key: 'olive-ascolane', title: 'Olives farcies d’Ascoli', nativeTitle: 'Olive all’ascolana', region: 'Ascoli Piceno et Marches', style: 'Olives panées et farcies', category: 'Fritures des Marches',
    context: 'Les olive all’ascolana utilisent la grosse oliva ascolana tendre, dénoyautée en spirale puis reconstruite autour d’une farce de viandes avant panure.',
    baseIngredients: italianIngredients(['olives vertes Ascolana Tenera', 720, 'g'], ['farine de blé', 160, 'g'], ['œufs', 4, 'pièces'], ['chapelure de pain', 300, 'g'], ['Parmigiano Reggiano', 100, 'g'], ['huile de friture', 1.3, 'l'], ['noix de muscade', 3, 'g'], ['sel fin', 8, 'g']),
    technique: 'Dénoyauter les olives en spirale, les reformer autour d’une petite quantité de farce puis paner deux fois avant une friture brève.',
    service: 'Égoutter sur grille, saler légèrement et servir brûlant en cornet afin de conserver la panure sèche et le cœur moelleux.',
    variants: italianVariants(
      ['tradizionali', 'traditionnelles aux trois viandes', 'tradizionali alle tre carni', 'bœuf, porc et poulet', 480],
      ['tartufo', 'à la truffe noire', 'al tartufo nero', 'truffe noire', 45, 'g', undefined, [], [['veau haché', 380, 'g']]],
      ['vegetariane', 'végétariennes aux légumes', 'vegetariane alle verdure', 'légumes mijotés', 420],
      ['pesce', 'au poisson de l’Adriatique', 'al pesce adriatico', 'poisson blanc', 380],
      ['formaggio', 'au fromage', 'al formaggio', 'fromage italien affiné', 260],
      ['salsiccia', 'à la saucisse', 'alla salsiccia', 'saucisse de porc', 360],
      ['prosciutto', 'au jambon cru', 'al prosciutto crudo', 'jambon cru (prosciutto)', 280],
      ['funghi', 'aux champignons', 'ai funghi', 'champignons', 340],
      ['limone', 'au zeste de citron', 'al limone', 'zeste de citron', 24, 'g', undefined, [], [['veau haché', 380, 'g']]],
      ['pecorino', 'au pecorino des Marches', 'al pecorino marchigiano', 'pecorino des Marches', 220],
    ), prepTime: 65, cookTime: 18, difficulty: 'Intermédiaire', servings: 10, calories: 410, protein: 16, bentoSafe: true,
  }),
  italianFamily({
    key: 'schiacciata', title: 'Schiacciata toscane', nativeTitle: 'Schiacciata toscana', region: 'Florence et Toscane', style: 'Pain plat pressé et huilé', category: 'Pains plats régionaux',
    context: 'La schiacciata toscane est une pâte levée aplatie du bout des doigts et généreusement huilée; la version con l’uva accompagne traditionnellement les vendanges.',
    baseIngredients: italianIngredients(['farine de blé', 680, 'g'], ['eau', 420, 'ml'], ['levure boulangère', 8, 'g'], ['huile d’olive toscane', 100, 'ml'], ['sel fin', 12, 'g'], ['sucre', 10, 'g']),
    technique: 'Fermenter lentement, presser la pâte sur plaque avec les doigts huilés puis cuire assez vivement pour former une croûte fine autour d’une mie souple.',
    service: 'Découper en carrés encore tièdes et servir nature, farcie ou garnie selon la saison.',
    variants: italianVariants(
      ['olio-sale', 'à l’huile et au sel', 'all’olio e sale', 'huile d’olive toscane', 70, 'ml'],
      ['uva', 'aux raisins de vendange', 'con l’uva', 'raisins noirs', 480],
      ['rosmarino', 'au romarin', 'al rosmarino', 'romarin frais', 28, 'g'],
      ['cipolla', 'aux oignons', 'con cipolla', 'oignons rouges', 340],
      ['pomodoro', 'aux tomates', 'al pomodoro', 'tomates mûres', 420],
      ['patate', 'aux pommes de terre', 'alle patate', 'pommes de terre', 460],
      ['olive', 'aux olives noires', 'alle olive nere', 'olives noires', 180],
      ['zucchine', 'aux courgettes', 'alle zucchine', 'courgettes', 400],
      ['pecorino', 'au pecorino toscan', 'al pecorino toscano', 'pecorino toscan', 220],
      ['prosciutto', 'farcie au jambon cru', 'farcita al prosciutto crudo', 'jambon cru (prosciutto)', 260],
    ), prepTime: 30, cookTime: 23, servings: 8, calories: 315, protein: 8, bentoSafe: true,
  }),
]

const replacementSnackFamilies: ItalianFamily[] = [
  italianFamily({
    key: 'tigelle', title: 'Tigelle de Modène', nativeTitle: 'Tigelle modenesi', region: 'Modène et Émilie-Romagne', style: 'Petits pains cuits sur plaques', category: 'Pains farcis émiliens',
    context: 'Aussi appelées crescentine modenesi, les tigelle sont de petits disques levés cuits dans un moule alvéolé puis ouverts et garnis encore chauds.',
    baseIngredients: italianIngredients(['farine de blé', 680, 'g'], ['eau', 260, 'ml'], ['lait entier', 180, 'ml'], ['saindoux', 80, 'g'], ['levure boulangère', 9, 'g'], ['sel fin', 12, 'g']),
    technique: 'Pétrir jusqu’à souplesse, laisser lever, découper des disques égaux puis cuire entre deux plaques chaudes en les retournant pour marquer les deux faces.',
    service: 'Fendre les tigelle dès la cuisson et les garnir pendant que la mie est chaude, sans écraser leur bord légèrement croustillant.',
    variants: italianVariants(
      ['cunza', 'à la cunza traditionnelle', 'con la cunza tradizionale', 'lardo, ail et romarin', 260],
      ['prosciutto', 'au jambon de Modène', 'al prosciutto di Modena', 'jambon cru de Modène (prosciutto)', 240],
      ['mortadella', 'à la mortadelle de Bologne', 'alla mortadella di Bologna', 'mortadelle de Bologne', 240],
      ['coppa', 'à la coppa de Modène', 'alla coppa di Modena', 'coppa de Modène', 240],
      ['stracchino', 'au stracchino et roquette', 'stracchino e rucola', 'stracchino et roquette', 340],
      ['salsiccia', 'à la saucisse', 'alla salsiccia', 'saucisse de porc', 340],
      ['funghi', 'aux champignons', 'ai funghi', 'champignons poêlés', 360],
      ['verdure', 'aux légumes grillés émiliens', 'alle verdure grigliate emiliane', 'légumes grillés', 420],
      ['parmigiano', 'au Parmigiano et balsamique', 'Parmigiano e balsamico', 'Parmigiano Reggiano et vinaigre balsamique', 260],
      ['confettura', 'à la confiture de cerises', 'alla confettura di ciliegie', 'confiture de cerises', 260],
    ), prepTime: 36, cookTime: 18, difficulty: 'Intermédiaire', servings: 10, calories: 340, protein: 10, bentoSafe: true,
  }),
  italianFamily({
    key: 'panelle', title: 'Panelle de Palerme', nativeTitle: 'Panelle palermitane', region: 'Palerme et Sicile occidentale', style: 'Beignets fins de pois chiches', category: 'Cuisine de rue sicilienne',
    context: 'À Palerme, les panelle sont de fines plaques de farine de pois chiches cuites en bouillie, refroidies, découpées puis frites, souvent servies dans un pain au sésame.',
    baseIngredients: italianIngredients(['farine de pois chiches', 480, 'g'], ['eau', 1.35, 'l'], ['persil plat', 40, 'g'], ['sel fin', 10, 'g'], ['poivre noir', 5, 'g'], ['huile de friture', 1.3, 'l']),
    technique: 'Cuire la farine dans l’eau en remuant jusqu’à épaississement, étaler très finement, laisser raffermir, découper puis frire les panelle jusqu’à ce qu’elles soient uniformément dorées.',
    service: 'Égoutter sur grille, saler légèrement et servir immédiatement, seules ou avec la garniture annoncée.',
    variants: italianVariants(
      ['limone', 'au citron', 'al limone', 'citron', 2, 'pièces'],
      ['prezzemolo', 'au persil généreux', 'al prezzemolo', 'persil plat', 55, 'g'],
      ['finocchietto', 'au fenouil sauvage', 'al finocchietto selvatico', 'fenouil sauvage', 32, 'g'],
      ['sesamo', 'au sésame', 'al sesamo', 'graines de sésame', 90],
      ['mafalda', 'en pain mafalda', 'nel pane mafalda', 'pain mafalda au sésame', 520, 'g', undefined, [], [], undefined, 'Ouvrir le pain mafalda, y glisser les panelle encore brûlantes, refermer sans les écraser puis servir immédiatement.'],
      ['crocchi', 'avec croquettes de pomme de terre', 'con crocchè di patate', 'pommes de terre', 420, 'g', undefined, [], [['caciocavallo', 110, 'g'], ['œufs', 2, 'pièces'], ['chapelure de pain', 110, 'g']], 'Cuire les pommes de terre, les écraser avec le caciocavallo et les œufs, façonner des croquettes, les paner puis les frire jusqu’à cuisson complète; les égoutter avant de préparer les panelle.'],
      ['piccanti', 'au piment', 'piccanti', 'piment rouge', 16, 'g'],
      ['rosmarino', 'au romarin', 'al rosmarino', 'romarin frais', 28, 'g'],
      ['menta', 'à la menthe', 'alla menta', 'menthe fraîche', 28, 'g'],
      ['forno', 'cuites au four', 'cotte al forno', 'huile d’olive', 55, 'ml', undefined, ['huile de friture'], [], undefined, undefined, 'Cuire la farine de pois chiches dans l’eau en remuant jusqu’à épaississement, incorporer tout le persil haché et le poivre, étaler très finement, laisser raffermir puis découper; badigeonner les rectangles d’huile d’olive et les cuire sur une plaque chaude au four jusqu’à des bords secs et dorés.'],
    ), prepTime: 24, cookTime: 22, servings: 10, calories: 270, protein: 9, bentoSafe: true,
  }),
]

const snackReplacementByKey: Readonly<Record<string, ItalianFamily>> = {
  focaccia: replacementSnackFamilies[0],
  piadina: replacementSnackFamilies[1],
}

const snackFamilies: ItalianFamily[] = sourceSnackFamilies.map((family) => snackReplacementByKey[family.key] ?? family)

export const italianSnackRecipes: ItalianRecipe[] = createItalianRecipeCatalog(snackFamilies, {
  start: 601,
  kind: 'snack',
  mealType: 'snack',
  role: 'Goûter',
  label: 'goûter italien',
  emoji: '🥪',
})

const photoNoise = '-menu -logo -package -packaging -illustration -drawing -raw -uncooked'
const photoQueries = (...queries: string[]): readonly string[] => queries.map((query) => `${query} ${photoNoise}`)

export const italianSnackPhotoQueries: Record<string, readonly string[]> = {
  'it-snack-pizza-al-taglio': photoQueries('Roman pizza al taglio slices', 'pizza al taglio Rome bakery', 'Italian rectangular pizza slices'),
  'it-snack-arancini': photoQueries('Sicilian arancini rice balls', 'arancine Palermo street food', 'arancini al ragu Sicily'),
  'it-snack-suppli': photoQueries('Roman suppli al telefono', 'suppli rice croquettes Rome', 'Italian suppli mozzarella'),
  'it-snack-panzerotti': photoQueries('panzerotti pugliesi fried', 'Bari panzerotto tomato mozzarella', 'Italian fried panzerotti'),
  'it-snack-tramezzini': photoQueries('tramezzini veneziani sandwiches', 'Italian tramezzini triangular', 'Venice bar tramezzini'),
  'it-snack-farinata': photoQueries('farinata di ceci Liguria', 'Genovese chickpea farinata', 'Italian farinata slice'),
  'it-snack-olive-ascolane': photoQueries('olive all ascolana fried', 'Ascoli stuffed olives dish', 'Italian olive ascolane'),
  'it-snack-schiacciata': photoQueries('schiacciata toscana bread', 'schiacciata con l uva Tuscany', 'Italian Tuscan schiacciata'),
  'it-snack-tigelle': photoQueries('tigelle modenesi crescentine', 'Modena tigelle filled bread', 'Italian tigelle platter'),
  'it-snack-panelle': photoQueries('panelle palermitane chickpea fritters', 'Palermo pane e panelle', 'Sicilian panelle street food'),
}

const snackIds = italianSnackRecipes.map((recipe) => recipe.id)
const snackIdentityFields = [
  snackIds,
  italianSnackRecipes.map((recipe) => recipe.slug),
  italianSnackRecipes.map((recipe) => recipe.title),
  italianSnackRecipes.map((recipe) => recipe.nativeTitle),
  italianSnackRecipes.map((recipe) => recipe.romanizedTitle),
]
const snackFamilyKeys = new Set(italianSnackRecipes.map((recipe) => recipe.familyKey))

if (snackFamilies.length !== 10 || snackFamilies.some((family) => family.variants.length !== 10) || italianSnackRecipes.length !== 100) {
  throw new Error('Le catalogue italien de goûters doit contenir exactement dix familles de dix variantes.')
}
if (!snackIds.every((id, index) => id.startsWith(`it-${601 + index}-`))
  || snackIdentityFields.some((values) => new Set(values).size !== 100)) {
  throw new Error('Les goûters italiens doivent utiliser it-601 à it-700 avec cinq champs identitaires uniques.')
}
if (snackFamilyKeys.size !== 10
  || italianSnackRecipes.some((recipe) => recipe.country !== 'IT' || recipe.role !== 'Goûter'
    || recipe.mealTypes.join('|') !== 'snack' || !recipe.familyKey.startsWith('it-snack-')
    || recipe.ingredients.length < 6 || recipe.steps.length < 7 || recipe.dietary.length === 0)) {
  throw new Error('Une recette italienne de goûter ne respecte pas la structure éditoriale attendue.')
}
if (Object.keys(italianSnackPhotoQueries).length !== 10
  || [...snackFamilyKeys].some((key) => !italianSnackPhotoQueries[key]?.length)) {
  throw new Error('Chaque famille italienne de goûter doit posséder ses requêtes photo explicites.')
}
