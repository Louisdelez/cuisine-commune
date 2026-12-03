import {
  createItalianRecipeCatalog,
  italianFamily,
  italianIngredients,
  italianVariants,
  type ItalianFamily,
  type ItalianRecipe,
} from './italian-dinner-recipes'

const sourceDessertFamilies: ItalianFamily[] = [
  italianFamily({
    key: 'tiramisu', title: 'Tiramisù italien', nativeTitle: 'Tiramisù', region: 'Vénétie et Frioul-Vénétie Julienne', style: 'Entremets au café sans cuisson', category: 'Desserts à la cuillère',
    context: 'Le tiramisù moderne est associé au nord-est de l’Italie; il alterne savoiardi imbibés de café et crème au mascarpone avant un long repos au froid.',
    baseIngredients: italianIngredients(['biscuits savoiardi', 420, 'g'], ['mascarpone', 620, 'g'], ['jaunes d’œufs pasteurisés', 6, 'pièces'], ['sucre', 180, 'g'], ['café espresso', 520, 'ml'], ['cacao non sucré', 45, 'g']),
    technique: 'Fouetter les jaunes pasteurisés avec le sucre, incorporer le mascarpone, imbiber brièvement les biscuits de café froid puis monter des couches sans les tasser.',
    service: 'Réfrigérer au moins six heures, appliquer la finition correspondant à la variante puis servir très frais avec des couches encore nettes.',
    variants: italianVariants(
      ['classico', 'classique au café', 'classico al caffè', 'café espresso', 520, 'ml', undefined, ['café espresso']],
      ['trevigiano', 'à la manière de Trévise', 'alla trevigiana', 'café de moka très corsé', 520, 'ml', undefined, ['café espresso']],
      ['pistacchio', 'à la pistache', 'al pistacchio', 'pistaches', 180],
      ['fragole', 'aux fraises', 'alle fragole', 'fraises', 520, 'g', undefined, ['café espresso', 'cacao non sucré', 'Marsala'], [['jus d’orange', 160, 'ml']], undefined, undefined, 'Fouetter les jaunes pasteurisés avec le sucre, incorporer le mascarpone, puis émincer les fraises; imbiber brièvement les savoiardi de jus d’orange, monter les couches avec les fraises et la crème sans les tasser.'],
      ['limone', 'au citron', 'al limone', 'citron', 3, 'pièces', undefined, ['café espresso', 'cacao non sucré', 'Marsala'], [['limoncello', 80, 'ml']], undefined, undefined, 'Fouetter les jaunes pasteurisés avec le sucre, incorporer le mascarpone, puis préparer un sirop froid avec le jus et le zeste des citrons et le limoncello; imbiber brièvement les savoiardi de ce sirop avant de monter les couches.'],
      ['nocciola', 'aux noisettes du Piémont', 'alla nocciola piemontese', 'noisettes du Piémont', 180],
      ['castagne', 'aux châtaignes', 'alle castagne', 'purée sucrée de châtaignes', 300],
      ['cioccolato', 'au chocolat noir', 'al cioccolato fondente', 'chocolat noir', 220],
      ['amaretto', 'à l’amaretto', 'all’amaretto', 'liqueur amaretto', 80, 'ml'],
      ['arancia', 'à l’orange', 'all’arancia', 'orange', 3, 'pièces'],
    ), prepTime: 34, cookTime: 8, difficulty: 'Intermédiaire', servings: 8, calories: 460, protein: 9, bentoSafe: false, leftoverFriendly: true,
    storage: 'Conserver au réfrigérateur dans un plat couvert pendant deux jours au maximum; ne pas laisser à température ambiante.',
  }),
  italianFamily({
    key: 'cannoli', title: 'Cannoli siciliens', nativeTitle: 'Cannoli siciliani', region: 'Sicile', style: 'Tubes frits farcis de ricotta', category: 'Pâtisseries frites',
    context: 'Les cannoli siciliens associent une coque frite, friable et bullée à une crème de ricotta de brebis sucrée; ils se garnissent au dernier moment.',
    baseIngredients: italianIngredients(['farine de blé', 520, 'g'], ['saindoux', 90, 'g'], ['sucre', 180, 'g'], ['Marsala', 120, 'ml'], ['ricotta de brebis', 720, 'g'], ['chocolat noir', 120, 'g'], ['huile de friture', 1.3, 'l'], ['sel fin', 5, 'g']),
    technique: 'Pétrir la coque, la laisser reposer, l’enrouler finement sur des tubes puis frire; égoutter la ricotta avant de la sucrer et de la tamiser.',
    service: 'Farcir seulement avant le service afin que les coques restent cassantes, puis décorer les extrémités selon la variante.',
    variants: italianVariants(
      ['palermitani', 'de Palerme aux fruits confits', 'palermitani con canditi', 'fruits confits', 180],
      ['pistacchio', 'à la pistache de Bronte', 'al pistacchio di Bronte', 'pistaches de Bronte', 160],
      ['cioccolato', 'au chocolat', 'al cioccolato', 'chocolat noir', 200],
      ['arancia', 'à l’orange confite', 'all’arancia candita', 'orange confite', 160],
      ['ciliegia', 'à la cerise confite', 'alla ciliegia candita', 'cerises confites', 150],
      ['mandorle', 'aux amandes siciliennes', 'alle mandorle siciliane', 'amandes', 160],
      ['limone', 'au citron', 'al limone', 'zeste de citron', 26, 'g'],
      ['caffe', 'au café', 'al caffè', 'café espresso', 85, 'ml'],
      ['nocciola', 'aux noisettes', 'alla nocciola', 'noisettes', 160],
      ['ricotta', 'à la ricotta pure', 'alla ricotta pura', 'ricotta de brebis', 720, 'g', undefined, ['ricotta de brebis', 'chocolat noir']],
    ), prepTime: 58, cookTime: 20, difficulty: 'Intermédiaire', servings: 12, calories: 410, protein: 10, bentoSafe: false,
    storage: 'Conserver séparément les coques sèches et la crème au réfrigérateur; garnir uniquement les pièces qui seront dégustées.',
  }),
  italianFamily({
    key: 'panna-cotta', title: 'Panna cotta piémontaise', nativeTitle: 'Panna cotta piemontese', region: 'Piémont', style: 'Crème prise délicatement', category: 'Entremets frais',
    context: 'La panna cotta, associée au Piémont, est une crème sucrée juste prise par la gélatine; elle doit trembler et fondre sans devenir élastique.',
    baseIngredients: italianIngredients(['crème entière', 900, 'ml'], ['lait entier', 260, 'ml'], ['sucre', 170, 'g'], ['gélatine', 16, 'g'], ['vanille', 2, 'gousses'], ['sel fin', 2, 'g']),
    technique: 'Hydrater la gélatine, chauffer la crème sans la faire bouillir, dissoudre le sucre puis incorporer le gélifiant hors du feu sans créer de bulles.',
    service: 'Laisser prendre au froid au moins quatre heures, démouler brièvement dans l’eau chaude ou servir directement en verrines.',
    variants: italianVariants(
      ['caramello', 'au caramel', 'al caramello', 'caramel blond', 220],
      ['frutti-bosco', 'aux fruits des bois', 'ai frutti di bosco', 'fruits rouges', 420],
      ['caffe', 'au café', 'al caffè', 'café espresso', 140, 'ml'],
      ['pistacchio', 'à la pistache', 'al pistacchio', 'pistaches', 160],
      ['nocciola', 'aux noisettes du Piémont', 'alla nocciola piemontese', 'noisettes du Piémont', 160],
      ['cioccolato', 'au chocolat', 'al cioccolato', 'chocolat noir', 220],
      ['limone', 'au citron', 'al limone', 'citron', 3, 'pièces'],
      ['arancia', 'à l’orange', 'all’arancia', 'orange', 3, 'pièces'],
      ['miele-rosmarino', 'au miel et romarin', 'al miele e rosmarino', 'miel au romarin', 170],
      ['fragole', 'aux fraises', 'alle fragole', 'fraises', 420],
    ), prepTime: 18, cookTime: 12, difficulty: 'Facile', servings: 8, calories: 360, protein: 5, bentoSafe: false,
    storage: 'Conserver les crèmes couvertes au réfrigérateur jusqu’à trois jours et ajouter coulis ou fruits juste avant le service.',
  }),
  italianFamily({
    key: 'sfogliatelle', title: 'Sfogliatelle napolitaines', nativeTitle: 'Sfogliatelle napoletane', region: 'Naples et Campanie', style: 'Pâtisserie feuilletée à la ricotta', category: 'Viennoiseries régionales',
    context: 'À Naples, la sfogliatella riccia déploie de nombreuses lamelles croustillantes autour d’une farce de semoule, ricotta et agrumes; la frolla utilise une pâte sablée.',
    baseIngredients: italianIngredients(['farine de blé', 620, 'g'], ['saindoux', 190, 'g'], ['semoule de blé dur', 180, 'g'], ['ricotta', 520, 'g'], ['œufs', 3, 'pièces'], ['sucre', 220, 'g'], ['orange confite', 130, 'g'], ['cannelle', 5, 'g']),
    technique: 'Étirer la pâte très finement, l’enduire de matière grasse, rouler serré puis découper et ouvrir chaque spirale avant de garnir.',
    service: 'Cuire jusqu’à ce que toutes les lamelles soient dorées, laisser tiédir puis poudrer de sucre glace.',
    variants: italianVariants(
      ['riccia', 'riccia classique', 'riccia classica', 'ricotta', 260],
      ['frolla', 'frolla à pâte sablée', 'frolla di pasta frolla', 'pâte sablée', 360],
      ['santa-rosa', 'Santa Rosa à la crème et cerises', 'Santa Rosa con crema e amarene', 'crème pâtissière et cerises amarena', 360],
      ['limone', 'au citron de Sorrente', 'al limone di Sorrento', 'citron de Sorrente', 3, 'pièces'],
      ['arancia', 'à l’orange confite', 'all’arancia candita', 'orange confite', 180],
      ['pistacchio', 'à la pistache', 'al pistacchio', 'pistaches', 160],
      ['cioccolato', 'au chocolat', 'al cioccolato', 'chocolat noir', 180],
      ['nocciola', 'aux noisettes', 'alla nocciola', 'noisettes', 160],
      ['fichi', 'aux figues', 'ai fichi', 'figues sèches', 200],
      ['pere', 'aux poires et cannelle', 'alle pere e cannella', 'poires', 340],
    ), prepTime: 70, cookTime: 32, difficulty: 'Intermédiaire', servings: 12, calories: 390, protein: 8, bentoSafe: true,
  }),
  italianFamily({
    key: 'baba', title: 'Babà napolitain', nativeTitle: 'Babà napoletano', region: 'Naples et Campanie', style: 'Brioche imbibée au rhum', category: 'Gâteaux levés imbibés',
    context: 'Adopté et transformé par la pâtisserie napolitaine, le babà possède une mie extrêmement élastique capable d’absorber un sirop parfumé sans s’effondrer.',
    baseIngredients: italianIngredients(['farine de blé', 520, 'g'], ['œufs', 7, 'pièces'], ['beurre', 170, 'g'], ['levure boulangère', 16, 'g'], ['sucre', 420, 'g'], ['rhum brun', 260, 'ml'], ['eau', 850, 'ml'], ['sel fin', 7, 'g']),
    technique: 'Pétrir longuement la pâte très riche jusqu’à élasticité, laisser lever dans les moules, cuire puis immerger les babà encore tièdes dans le sirop.',
    service: 'Égoutter sans presser, lustrer au sirop et garnir au dernier moment; servir frais mais non glacé.',
    variants: italianVariants(
      ['rum', 'classique au rhum', 'classico al rum', 'rhum brun', 260, 'ml', undefined, ['rhum brun']],
      ['limoncello', 'au limoncello', 'al limoncello', 'limoncello', 260, 'ml', undefined, ['rhum brun']],
      ['crema', 'à la crème pâtissière', 'con crema pasticcera', 'crème pâtissière', 420],
      ['frutta', 'aux fruits frais', 'con frutta fresca', 'fruits frais', 460],
      ['cioccolato', 'au chocolat', 'al cioccolato', 'chocolat noir', 220],
      ['pistacchio', 'à la pistache', 'al pistacchio', 'pistaches', 170],
      ['caffe', 'au café', 'al caffè', 'café espresso', 160, 'ml'],
      ['arancia', 'à l’orange', 'all’arancia', 'orange', 3, 'pièces'],
      ['mignon', 'mignons au rhum brun', 'mignon napoletano al rum', 'beurre fondu pour ramequins', 35, 'g', undefined, [], [], undefined, 'Égoutter les petits babà sans les presser, les lustrer au sirop puis les servir entiers, frais mais non glacés.'],
      ['amarena', 'aux cerises amarena', 'alle amarene', 'cerises amarena', 260],
    ), prepTime: 55, cookTime: 28, difficulty: 'Intermédiaire', servings: 12, calories: 420, protein: 8, bentoSafe: false,
    storage: 'Réfrigérer les babà imbibés deux jours dans une boîte fermée et ajouter crème ou fruits seulement avant dégustation.',
  }),
  italianFamily({
    key: 'pastiera', title: 'Pastiera napolitaine', nativeTitle: 'Pastiera napoletana', region: 'Naples et Campanie', style: 'Tarte de Pâques au blé et ricotta', category: 'Tartes régionales',
    context: 'La pastiera de Naples est liée à Pâques; une pâte sablée enferme blé cuit, ricotta, œufs, agrumes confits et eau de fleur d’oranger.',
    baseIngredients: italianIngredients(['farine de blé', 540, 'g'], ['beurre', 220, 'g'], ['œufs', 7, 'pièces'], ['ricotta', 620, 'g'], ['blé cuit', 520, 'g'], ['lait entier', 420, 'ml'], ['sucre', 420, 'g'], ['orange confite', 140, 'g'], ['eau de fleur d’oranger', 45, 'ml'], ['sucre glace', 45, 'g']),
    technique: 'Préparer une pâte sablée reposée et foncer le moule, cuire le blé avec le lait, lisser la ricotta puis réunir la farce sans incorporer trop d’air; remplir le fond, poser les bandes de pâte et cuire au four jusqu’à ce que la pastiera soit prise et dorée.',
    service: 'Laisser refroidir puis maturer une journée avant de poudrer de sucre glace et de découper en parts régulières.',
    variants: italianVariants(
      ['classica', 'napolitaine classique', 'napoletana classica', 'blé cuit', 520, 'g', undefined, ['blé cuit']],
      ['millefiori', 'à l’eau millefiori', 'all’acqua millefiori', 'eau millefiori', 38, 'ml'],
      ['cedro', 'au cédrat confit', 'al cedro candito', 'cédrat confit', 150],
      ['cioccolato', 'au chocolat', 'al cioccolato', 'chocolat noir', 200],
      ['mandorle', 'aux amandes', 'alle mandorle', 'amandes', 160],
      ['pistacchio', 'à la pistache', 'al pistacchio', 'pistaches', 160],
      ['grano-antico', 'au blé ancien', 'al grano antico', 'blé ancien cuit', 520, 'g', undefined, ['blé cuit']],
      ['riso', 'au riz', 'di riso', 'riz rond cuit', 440, 'g', undefined, ['blé cuit']],
      ['limoncello', 'au limoncello', 'al limoncello', 'limoncello', 90, 'ml'],
      ['monoporzione', 'en portions individuelles', 'monoporzione', 'beurre fondu pour ramequins', 35, 'g', undefined, [], [], undefined, 'Laisser refroidir puis maturer les pastiere individuelles une journée avant de les démouler et de les poudrer légèrement de sucre glace.'],
    ), prepTime: 60, cookTime: 70, difficulty: 'Intermédiaire', servings: 12, calories: 430, protein: 10, bentoSafe: true,
  }),
  italianFamily({
    key: 'cassata', title: 'Cassata sicilienne', nativeTitle: 'Cassata siciliana', region: 'Palerme et Sicile', style: 'Gâteau de ricotta et pâte d’amande', category: 'Gâteaux de fête',
    context: 'La cassata palermitaine assemble génoise, ricotta de brebis sucrée, chocolat, pâte d’amande et fruits confits dans un décor spectaculaire.',
    baseIngredients: italianIngredients(['génoise à la farine de blé et aux œufs', 620, 'g'], ['ricotta de brebis', 720, 'g'], ['sucre', 420, 'g'], ['pâte d’amande', 360, 'g'], ['chocolat noir', 140, 'g'], ['fruits confits', 320, 'g'], ['liqueur Maraschino', 80, 'ml'], ['fondant blanc pour glaçage', 320, 'g']),
    technique: 'Égoutter la ricotta, la tamiser avec le sucre, chemiser le moule de génoise et pâte d’amande puis presser légèrement avant un long repos au froid.',
    service: 'Démouler froide, assouplir doucement le fondant blanc, l’étaler en une couche fine sur toute la cassata puis disposer les fruits confits de façon symétrique avant de découper avec un couteau chaud.',
    variants: italianVariants(
      ['palermitana', 'palermitaine classique', 'palermitana classica', 'fruits confits siciliens', 260],
      ['messinese', 'de Messine au chocolat', 'messinese al cioccolato', 'chocolat noir', 240],
      ['pistacchio', 'à la pistache de Bronte', 'al pistacchio di Bronte', 'pistaches de Bronte', 180],
      ['arancia', 'à l’orange confite', 'all’arancia candita', 'orange confite', 200],
      ['limone', 'au citron', 'al limone', 'citron', 3, 'pièces'],
      ['fragole', 'aux fraises', 'alle fragole', 'fraises', 420],
      ['mandorle', 'aux amandes d’Avola', 'alle mandorle di Avola', 'amandes d’Avola', 180],
      ['caffe', 'au café', 'al caffè', 'café espresso', 120, 'ml'],
      ['monoporzioni', 'en portions individuelles', 'in monoporzioni', 'mini-génoises à la farine de blé et aux œufs', 620, 'g', undefined, ['génoise à la farine de blé et aux œufs'], [], undefined, 'Démouler chaque cassata froide, la glacer finement et poser quelques fruits confits avant de la servir entière en portion individuelle.', 'Égoutter la ricotta, la tamiser avec le sucre et y incorporer le chocolat noir; imbiber les mini-génoises de liqueur Maraschino, chemiser de petits moules avec celles-ci et la pâte d’amande, répartir la farce puis presser légèrement et laisser prendre longuement au froid.'],
      ['amarena', 'aux cerises amarena', 'alle amarene', 'cerises amarena', 220],
    ), prepTime: 75, cookTime: 30, difficulty: 'Intermédiaire', budget: 'Généreux', servings: 12, calories: 520, protein: 11, bentoSafe: false,
    storage: 'Conserver la cassata couverte au réfrigérateur pendant deux jours et la sortir quinze minutes avant de la servir.',
  }),
  italianFamily({
    key: 'seadas', title: 'Seadas sardes', nativeTitle: 'Seadas sarde', region: 'Sardaigne', style: 'Beignets de fromage au miel', category: 'Desserts frits régionaux',
    context: 'Les seadas, ou sebadas, enferment un fromage sarde frais parfumé au citron dans une pâte fine, puis sont frites et nappées de miel.',
    baseIngredients: italianIngredients(['semoule fine de blé dur', 520, 'g'], ['eau', 240, 'ml'], ['saindoux', 95, 'g'], ['fromage pecorino frais', 520, 'g'], ['citron', 2, 'pièces'], ['miel', 320, 'g'], ['huile de friture', 1.2, 'l'], ['sel fin', 6, 'g']),
    technique: 'Pétrir une pâte ferme, enfermer le fromage fondu et parfumé entre deux disques, sceller sans air puis frire rapidement, ou cuire au four pour la variante qui le précise.',
    service: 'Napper de miel pendant que les seadas sont encore chaudes et servir aussitôt pour conserver le fromage filant.',
    variants: italianVariants(
      ['corbezzolo', 'au miel d’arbousier', 'al miele di corbezzolo', 'miel d’arbousier', 320, 'g', undefined, ['miel']],
      ['castagno', 'au miel de châtaignier', 'al miele di castagno', 'miel de châtaignier', 320, 'g', undefined, ['miel']],
      ['arancio', 'au miel d’oranger', 'al miele d’arancio', 'miel d’oranger', 320, 'g', undefined, ['miel']],
      ['pecorino', 'au pecorino sardo frais', 'al pecorino sardo fresco', 'pecorino sardo frais', 520, 'g', undefined, ['fromage pecorino frais']],
      ['menta', 'à la menthe', 'alla menta', 'menthe fraîche', 24, 'g'],
      ['zafferano', 'au safran sarde', 'allo zafferano sardo', 'safran', 0.7, 'g'],
      ['noci', 'aux noix', 'alle noci', 'noix', 140],
      ['limone', 'au citron', 'al limone', 'zeste de citron', 30, 'g'],
      ['forno', 'cuites au four', 'cotte al forno', 'huile d’olive', 45, 'ml', undefined, ['huile de friture']],
      ['piccole', 'en petit format', 'seadas piccole', 'miel sarde', 320, 'g', undefined, ['miel'], [], undefined, 'Napper les petites seadas de miel sarde dès leur égouttage et les servir entières pendant que le fromage reste filant.'],
    ), prepTime: 45, cookTime: 16, difficulty: 'Intermédiaire', servings: 10, calories: 430, protein: 12, bentoSafe: false,
  }),
  italianFamily({
    key: 'bonet', title: 'Bonet piémontais', nativeTitle: 'Bonet piemontese', region: 'Piémont', style: 'Flan au cacao et amaretti', category: 'Crèmes renversées',
    context: 'Le bonet du Piémont est un flan cuit au bain-marie, parfumé au cacao, amaretti et rhum, puis renversé sur son caramel.',
    baseIngredients: italianIngredients(['lait entier', 900, 'ml'], ['œufs', 7, 'pièces'], ['biscuits amaretti aux amandes', 260, 'g'], ['cacao non sucré', 65, 'g'], ['sucre', 300, 'g'], ['rhum brun', 80, 'ml'], ['caramel blond', 220, 'g']),
    technique: 'Infuser le lait, mélanger sans faire mousser, verser sur le caramel puis cuire doucement au bain-marie jusqu’à un centre encore tremblant.',
    service: 'Réfrigérer une nuit, chauffer légèrement le fond du moule puis retourner sur un plat creux pour conserver tout le caramel.',
    variants: italianVariants(
      ['langhe', 'à la grappa des Langhe', 'alla grappa delle Langhe', 'grappa de Nebbiolo', 80, 'ml', undefined, ['rhum brun']],
      ['nocciole', 'aux noisettes du Piémont', 'alle nocciole piemontesi', 'noisettes du Piémont', 180],
      ['caffe', 'au café', 'al caffè', 'café espresso', 130, 'ml'],
      ['cioccolato', 'au chocolat noir', 'al cioccolato fondente', 'chocolat noir', 200],
      ['amaretti', 'aux amaretti généreux', 'agli amaretti', 'biscuits amaretti', 180],
      ['rum', 'au rhum', 'al rum', 'rhum brun', 90, 'ml', undefined, ['rhum brun']],
      ['arancia', 'à l’orange', 'all’arancia', 'orange', 3, 'pièces'],
      ['castagne', 'aux châtaignes', 'alle castagne', 'purée sucrée de châtaignes', 280],
      ['vaniglia', 'à la vanille', 'alla vaniglia', 'vanille', 2, 'gousses'],
      ['monoporzione', 'en portions individuelles', 'monoporzione', 'beurre pour ramequins', 25, 'g', undefined, [], [], undefined, 'Réfrigérer les ramequins une nuit, tremper brièvement leur fond dans l’eau chaude puis démouler chaque bonet sur une petite assiette avec son caramel.', 'Beurrer de petits ramequins et y répartir le caramel; infuser le lait, émietter les amaretti, mélanger doucement les œufs, le sucre, le cacao, le rhum et les biscuits puis incorporer le lait sans faire mousser; verser dans les ramequins et cuire au bain-marie jusqu’à un centre encore légèrement tremblant.'],
    ), prepTime: 24, cookTime: 52, difficulty: 'Facile', servings: 10, calories: 370, protein: 9, bentoSafe: false,
  }),
  italianFamily({
    key: 'cantucci', title: 'Cantucci de Toscane', nativeTitle: 'Cantucci toscani', region: 'Prato et Toscane', style: 'Biscuits cuits deux fois', category: 'Biscuits secs régionaux',
    context: 'Les cantucci de Prato sont des biscuits aux amandes façonnés en pains, tranchés après une première cuisson puis séchés une seconde fois; ils accompagnent souvent le Vin Santo.',
    baseIngredients: italianIngredients(['farine de blé', 620, 'g'], ['sucre', 340, 'g'], ['œufs', 5, 'pièces'], ['amandes entières', 320, 'g'], ['levure chimique', 8, 'g'], ['zeste de citron', 20, 'g'], ['sel fin', 4, 'g']),
    technique: 'Former des pains étroits sans trop travailler la pâte, cuire une première fois, trancher encore tiède puis sécher les biscuits sur les deux faces.',
    service: 'Laisser refroidir complètement avant le service; le biscuit doit être sec, net et non brûlé, avec une coupe régulière.',
    variants: italianVariants(
      ['prato', 'classiques de Prato', 'classici di Prato', 'amandes entières', 320, 'g', undefined, ['amandes entières']],
      ['pistacchi', 'aux pistaches', 'ai pistacchi', 'pistaches', 220],
      ['nocciole', 'aux noisettes', 'alle nocciole', 'noisettes', 220],
      ['cioccolato', 'au chocolat', 'al cioccolato', 'chocolat noir', 220],
      ['arancia', 'à l’orange', 'all’arancia', 'zeste d’orange', 28, 'g'],
      ['anice', 'à l’anis', 'all’anice', 'graines d’anis', 22, 'g'],
      ['fichi-noci', 'aux figues et noix', 'ai fichi e noci', 'figues sèches et noix', 300],
      ['vin-santo', 'au Vin Santo', 'al Vin Santo', 'Vin Santo', 100, 'ml'],
      ['castagne', 'à la farine de châtaigne', 'alla farina di castagne', 'farine de châtaigne', 220, 'g', undefined, ['farine de blé'], [['farine de blé', 400, 'g']]],
      ['cacao', 'au cacao', 'al cacao', 'cacao non sucré', 65, 'g'],
    ), prepTime: 28, cookTime: 38, difficulty: 'Facile', servings: 12, calories: 350, protein: 8, bentoSafe: true,
    storage: 'Conserver jusqu’à trois semaines dans une boîte métallique parfaitement sèche, à l’abri de l’humidité.',
  }),
]

const sbrisolonaFamily = italianFamily({
  key: 'sbrisolona', title: 'Sbrisolona de Mantoue', nativeTitle: 'Torta sbrisolona', region: 'Mantoue et Lombardie', style: 'Gâteau friable aux amandes', category: 'Gâteaux secs régionaux',
  context: 'La sbrisolona mantouane doit son nom à ses grosses miettes; farine de maïs, farine de blé, amandes et matière grasse sont assemblées sans former une pâte lisse.',
  baseIngredients: italianIngredients(['farine de maïs fine', 320, 'g'], ['farine de blé', 320, 'g'], ['amandes entières', 260, 'g'], ['sucre', 260, 'g'], ['beurre', 180, 'g'], ['jaunes d’œuf', 3, 'pièces'], ['zeste de citron', 24, 'g'], ['sel fin', 4, 'g']),
  technique: 'Sabler les farines, le sucre et les matières grasses du bout des doigts, répartir de grosses miettes sans les tasser puis cuire jusqu’à une couleur ambrée.',
  service: 'Laisser refroidir complètement, rompre le gâteau à la main plutôt que de chercher des tranches parfaites et servir avec la finition choisie.',
  variants: italianVariants(
    ['mantovana', 'mantouane classique', 'mantovana classica', 'amandes entières', 260, 'g', undefined, ['amandes entières']],
    ['nocciole', 'aux noisettes', 'alle nocciole', 'noisettes', 180],
    ['mais', 'à la farine de maïs généreuse', 'alla farina di mais', 'farine de maïs fine', 180],
    ['limone', 'au citron', 'al limone', 'zeste de citron', 30, 'g'],
    ['grappa', 'à la grappa', 'alla grappa', 'grappa', 75, 'ml'],
    ['cioccolato', 'au chocolat noir', 'al cioccolato fondente', 'chocolat noir', 180],
    ['caffe', 'au café', 'al caffè', 'café moulu', 24, 'g'],
    ['pistacchio', 'à la pistache', 'al pistacchio', 'pistaches', 180],
    ['arancia', 'à l’orange', 'all’arancia', 'zeste d’orange', 30, 'g'],
    ['mignon', 'en petit format', 'in formato mignon', 'sucre glace pour finition', 30, 'g', undefined, [], [], undefined, 'Laisser refroidir les petites sbrisolone dans leurs moules, les démouler sans les briser puis les poudrer légèrement de sucre glace.', 'Sabler les deux farines, le sucre, les amandes entières, le beurre, les jaunes d’œuf, le zeste de citron et le sel du bout des doigts; répartir les grosses miettes dans de petits moules sans les tasser et raccourcir la cuisson en contrôlant leur couleur ambrée.'],
  ), prepTime: 24, cookTime: 42, difficulty: 'Facile', servings: 12, calories: 430, protein: 8, bentoSafe: true,
  storage: 'Conserver jusqu’à dix jours dans une boîte métallique sèche, à température ambiante et à l’abri de l’humidité.',
})

const dessertFamilies: ItalianFamily[] = [
  ...sourceDessertFamilies.filter((family) => family.key !== 'sfogliatelle'),
  sbrisolonaFamily,
]

export const italianDessertRecipes: ItalianRecipe[] = createItalianRecipeCatalog(dessertFamilies, {
  start: 701,
  kind: 'dessert',
  mealType: 'dessert',
  role: 'Dessert',
  label: 'dessert italien',
  emoji: '🍰',
})

const photoNoise = '-menu -logo -package -packaging -illustration -drawing -raw -uncooked'
const photoQueries = (...queries: string[]): readonly string[] => queries.map((query) => `${query} ${photoNoise}`)

export const italianDessertPhotoQueries: Record<string, readonly string[]> = {
  'it-dessert-tiramisu': photoQueries('Italian tiramisu slice', 'Treviso tiramisu dessert', 'classic tiramisu mascarpone coffee'),
  'it-dessert-cannoli': photoQueries('Sicilian cannoli ricotta', 'cannoli siciliani pistachio', 'Italian cannoli pastry'),
  'it-dessert-panna-cotta': photoQueries('panna cotta piemontese dessert', 'Italian panna cotta berries', 'panna cotta caramel plated'),
  'it-dessert-baba': photoQueries('baba napoletano rum pastry', 'Neapolitan baba dessert', 'Italian baba al rum'),
  'it-dessert-pastiera': photoQueries('pastiera napoletana Easter cake', 'Neapolitan pastiera slice', 'Italian pastiera ricotta wheat'),
  'it-dessert-cassata': photoQueries('cassata siciliana cake', 'Palermo cassata decorated', 'Italian Sicilian cassata slice'),
  'it-dessert-seadas': photoQueries('seadas sarde honey cheese', 'Sardinian sebadas dessert', 'Italian seadas fried pastry'),
  'it-dessert-bonet': photoQueries('bonet piemontese dessert', 'Piedmont chocolate amaretti flan', 'Italian bonet caramel'),
  'it-dessert-cantucci': photoQueries('cantucci toscani almonds', 'Prato biscotti cantucci Vin Santo', 'Italian cantucci biscuits'),
  'it-dessert-sbrisolona': photoQueries('torta sbrisolona Mantova', 'Italian sbrisolona almond cake', 'Mantuan sbrisolona dessert'),
}

const dessertIds = italianDessertRecipes.map((recipe) => recipe.id)
const dessertIdentityFields = [
  dessertIds,
  italianDessertRecipes.map((recipe) => recipe.slug),
  italianDessertRecipes.map((recipe) => recipe.title),
  italianDessertRecipes.map((recipe) => recipe.nativeTitle),
  italianDessertRecipes.map((recipe) => recipe.romanizedTitle),
]
const dessertFamilyKeys = new Set(italianDessertRecipes.map((recipe) => recipe.familyKey))

if (dessertFamilies.length !== 10 || dessertFamilies.some((family) => family.variants.length !== 10) || italianDessertRecipes.length !== 100) {
  throw new Error('Le catalogue italien de desserts doit contenir exactement dix familles de dix variantes.')
}
if (!dessertIds.every((id, index) => id.startsWith(`it-${701 + index}-`))
  || dessertIdentityFields.some((values) => new Set(values).size !== 100)) {
  throw new Error('Les desserts italiens doivent utiliser it-701 à it-800 avec cinq champs identitaires uniques.')
}
if (dessertFamilyKeys.size !== 10
  || italianDessertRecipes.some((recipe) => recipe.country !== 'IT' || recipe.role !== 'Dessert'
    || recipe.mealTypes.join('|') !== 'dessert' || !recipe.familyKey.startsWith('it-dessert-')
    || recipe.ingredients.length < 6 || recipe.steps.length < 7 || recipe.dietary.length === 0)) {
  throw new Error('Une recette italienne de dessert ne respecte pas la structure éditoriale attendue.')
}
if (Object.keys(italianDessertPhotoQueries).length !== 10
  || [...dessertFamilyKeys].some((key) => !italianDessertPhotoQueries[key]?.length)) {
  throw new Error('Chaque famille italienne de dessert doit posséder ses requêtes photo explicites.')
}
