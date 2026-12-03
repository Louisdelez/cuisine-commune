import type { CountryCode } from '../types'

export interface CountryMetadata {
  code: CountryCode
  name: string
  adjective: string
  language: 'ja' | 'th' | 'zh' | 'ko' | 'ar' | 'it' | 'hi' | 'pt' | 'ru' | 'he' | 'fr' | 'de' | 'el' | 'sv' | 'nb' | 'nl' | 'es' | 'uk' | 'en' | 'vi' | 'ne'
  recipeCount: number
  brand: {
    mark: string
    subtitle: string
  }
  greetings: {
    morning: string
    daytime: string
    evening: string
  }
  home: {
    breakfastTitle: string
    snackEyebrow: string
    dessertTitle: string
  }
  catalog: {
    eyebrow: string
    description: string
  }
  detail: {
    culturalMark: string
    culturalEyebrow: string
  }
  profile: {
    approachTitle: string
    approachDescription: string
    sourceLabel: string
    sourceUrl: string
  }
  shoppingMark: string
}

export const countryCodes = ['JP', 'TH', 'CN', 'KR', 'DZ', 'IT', 'IN', 'BR', 'RU', 'IL', 'FR', 'CH', 'DE', 'GR', 'PT', 'SE', 'NO', 'BE', 'ES', 'UA', 'GB', 'MA', 'US', 'CA', 'AU', 'VN', 'MX', 'BO', 'NP'] as const satisfies readonly CountryCode[]

export const countries: Record<CountryCode, CountryMetadata> = {
  JP: {
    code: 'JP',
    name: 'Japon',
    adjective: 'japonaise',
    language: 'ja',
    recipeCount: 800,
    brand: {
      mark: 'め',
      subtitle: '毎日のごはん',
    },
    greetings: {
      morning: 'Ohayō',
      daytime: 'Konnichiwa',
      evening: 'Konbanwa',
    },
    home: {
      breakfastTitle: 'Le matin au Japon',
      snackEyebrow: 'Petites faims japonaises',
      dessertTitle: 'Desserts japonais',
    },
    catalog: {
      eyebrow: 'Cuisine japonaise actuelle',
      description: 'Des repas de famille, des bentō, des goûters et des desserts japonais à cuisiner chez vous.',
    },
    detail: {
      culturalMark: '日',
      culturalEyebrow: 'À la maison au Japon',
    },
    profile: {
      approachTitle: 'Le vrai quotidien japonais',
      approachDescription: 'Le catalogue mêle washoku, yōshoku, cuisine chūka adaptée, bentō et repas rapides — comme dans les foyers actuels.',
      sourceLabel: 'Voir l’enquête MAFF 2026 ↗',
      sourceUrl: 'https://www.maff.go.jp/j/syokuiku/ishiki/r08/',
    },
    shoppingMark: '買い物',
  },
  TH: {
    code: 'TH',
    name: 'Thaïlande',
    adjective: 'thaïlandaise',
    language: 'th',
    recipeCount: 800,
    brand: {
      mark: 'อ',
      subtitle: 'อาหารทุกวัน',
    },
    greetings: {
      morning: 'Sawasdee',
      daytime: 'Sawasdee',
      evening: 'Sawasdee',
    },
    home: {
      breakfastTitle: 'Le matin en Thaïlande',
      snackEyebrow: 'Petites faims thaïlandaises',
      dessertTitle: 'Desserts thaïlandais',
    },
    catalog: {
      eyebrow: 'Cuisine thaïlandaise actuelle',
      description: 'Des plats familiaux, des bols, des goûters et des desserts thaïlandais à cuisiner chez vous.',
    },
    detail: {
      culturalMark: 'ท',
      culturalEyebrow: 'À la maison en Thaïlande',
    },
    profile: {
      approachTitle: 'Le vrai quotidien thaïlandais',
      approachDescription: 'Le catalogue traverse les cuisines du Centre, du Nord, de l’Isan et du Sud, des repas familiaux aux plats de rue préparés à la maison.',
      sourceLabel: 'Découvrir la Thaïlande culinaire ↗',
      sourceUrl: 'https://www.tourismthailand.org/',
    },
    shoppingMark: 'ของชำ',
  },
  CN: {
    code: 'CN',
    name: 'Chine',
    adjective: 'chinoise',
    language: 'zh',
    recipeCount: 800,
    brand: {
      mark: '食',
      subtitle: '每日家常菜',
    },
    greetings: {
      morning: 'Zǎoshang hǎo',
      daytime: 'Nǐ hǎo',
      evening: 'Wǎnshang hǎo',
    },
    home: {
      breakfastTitle: 'Le matin en Chine',
      snackEyebrow: 'Petites faims chinoises',
      dessertTitle: 'Desserts chinois',
    },
    catalog: {
      eyebrow: 'Cuisine chinoise actuelle',
      description: 'Des petits-déjeuners, des plats familiaux, des en-cas et des desserts chinois à cuisiner chez vous.',
    },
    detail: {
      culturalMark: '中',
      culturalEyebrow: 'À la maison en Chine',
    },
    profile: {
      approachTitle: 'Le vrai quotidien chinois',
      approachDescription: 'Le catalogue traverse les grandes traditions régionales chinoises, des nouilles et petits-déjeuners du Nord aux riz, soupes, dim sum et plats familiaux du Sud.',
      sourceLabel: 'Découvrir les cuisines chinoises ↗',
      sourceUrl: 'https://www.travelchina.org.cn/en',
    },
    shoppingMark: '采购',
  },
  KR: {
    code: 'KR',
    name: 'Corée du Sud',
    adjective: 'sud-coréenne',
    language: 'ko',
    recipeCount: 800,
    brand: {
      mark: '한',
      subtitle: '매일 집밥',
    },
    greetings: {
      morning: 'Annyeonghaseyo',
      daytime: 'Annyeonghaseyo',
      evening: 'Annyeonghaseyo',
    },
    home: {
      breakfastTitle: 'Le matin en Corée du Sud',
      snackEyebrow: 'Petites faims coréennes',
      dessertTitle: 'Desserts coréens',
    },
    catalog: {
      eyebrow: 'Cuisine sud-coréenne actuelle',
      description: 'Des petits-déjeuners, des repas familiaux, des en-cas et des desserts coréens à cuisiner chez vous.',
    },
    detail: {
      culturalMark: '한',
      culturalEyebrow: 'À la maison en Corée du Sud',
    },
    profile: {
      approachTitle: 'Le vrai quotidien sud-coréen',
      approachDescription: 'Le catalogue réunit riz, soupes, jjigae, banchan, nouilles, grillades, cuisine de rue et douceurs régionales tels qu’ils rythment les tables coréennes actuelles.',
      sourceLabel: 'Découvrir la cuisine coréenne ↗',
      sourceUrl: 'https://english.visitkorea.or.kr/svc/contents/contentsView.do?menuSn=903&vcontsId=229195',
    },
    shoppingMark: '장보기',
  },
  DZ: {
    code: 'DZ',
    name: 'Algérie',
    adjective: 'algérienne',
    language: 'ar',
    recipeCount: 800,
    brand: {
      mark: 'ج',
      subtitle: 'ماكلة الدار',
    },
    greetings: {
      morning: 'Sbah el khir',
      daytime: 'Salam',
      evening: 'Msa el khir',
    },
    home: {
      breakfastTitle: 'Le matin en Algérie',
      snackEyebrow: 'Petites faims algériennes',
      dessertTitle: 'Desserts algériens',
    },
    catalog: {
      eyebrow: 'Cuisine algérienne actuelle',
      description: 'Des petits-déjeuners, des plats familiaux, des en-cas et des desserts algériens à cuisiner chez vous.',
    },
    detail: {
      culturalMark: 'ج',
      culturalEyebrow: 'À la maison en Algérie',
    },
    profile: {
      approachTitle: 'Le vrai quotidien algérien',
      approachDescription: 'Le catalogue traverse le littoral, les Hauts Plateaux, la Kabylie, les Aurès, les oasis et le Sahara, des pains et soupes aux couscous, plats mijotés et douceurs de fête.',
      sourceLabel: 'Découvrir la cuisine algérienne ↗',
      sourceUrl: 'https://www.visitalgeria.dz/fr/culture-history/algerian-cuisine',
    },
    shoppingMark: 'قفة',
  },
  IT: {
    code: 'IT',
    name: 'Italie',
    adjective: 'italienne',
    language: 'it',
    recipeCount: 800,
    brand: {
      mark: 'I',
      subtitle: 'la cucina di ogni giorno',
    },
    greetings: {
      morning: 'Buongiorno',
      daytime: 'Buongiorno',
      evening: 'Buonasera',
    },
    home: {
      breakfastTitle: 'Le matin en Italie',
      snackEyebrow: 'Petites faims italiennes',
      dessertTitle: 'Desserts italiens',
    },
    catalog: {
      eyebrow: 'Cuisine italienne actuelle',
      description: 'Des petits-déjeuners, des plats familiaux, des en-cas et des desserts italiens à cuisiner chez vous.',
    },
    detail: {
      culturalMark: 'IT',
      culturalEyebrow: 'À la maison en Italie',
    },
    profile: {
      approachTitle: 'Le vrai quotidien italien',
      approachDescription: 'Le catalogue traverse les traditions régionales italiennes, des pains et pâtes fraîches aux soupes, risotti, plats familiaux, collations et douceurs de saison.',
      sourceLabel: 'Découvrir la cuisine italienne ↗',
      sourceUrl: 'https://www.italia.it/en/italy/things-to-do/food-and-wine',
    },
    shoppingMark: 'spesa',
  },
  IN: {
    code: 'IN',
    name: 'Inde',
    adjective: 'indienne',
    language: 'hi',
    recipeCount: 800,
    brand: {
      mark: 'भ',
      subtitle: 'हर दिन का खाना',
    },
    greetings: {
      morning: 'Namaste',
      daytime: 'Namaste',
      evening: 'Namaste',
    },
    home: {
      breakfastTitle: 'Le matin en Inde',
      snackEyebrow: 'Petites faims indiennes',
      dessertTitle: 'Desserts indiens',
    },
    catalog: {
      eyebrow: 'Cuisine indienne actuelle',
      description: 'Des petits-déjeuners, des plats familiaux, des en-cas et des desserts indiens à cuisiner chez vous.',
    },
    detail: {
      culturalMark: 'भा',
      culturalEyebrow: 'À la maison en Inde',
    },
    profile: {
      approachTitle: 'Le vrai quotidien indien',
      approachDescription: 'Le catalogue traverse les cuisines régionales du Nord, du Sud, de l’Est, de l’Ouest et du Nord-Est, des pains, riz et dals aux plats familiaux, en-cas et douceurs.',
      sourceLabel: 'Découvrir les cuisines de l’Inde ↗',
      sourceUrl: 'https://www.incredibleindia.gov.in/en/people-and-culture',
    },
    shoppingMark: 'खरीदारी',
  },
  BR: {
    code: 'BR',
    name: 'Brésil',
    adjective: 'brésilienne',
    language: 'pt',
    recipeCount: 800,
    brand: {
      mark: 'B',
      subtitle: 'comida de todo dia',
    },
    greetings: {
      morning: 'Bom dia',
      daytime: 'Olá',
      evening: 'Boa noite',
    },
    home: {
      breakfastTitle: 'Le matin au Brésil',
      snackEyebrow: 'Petites faims brésiliennes',
      dessertTitle: 'Desserts brésiliens',
    },
    catalog: {
      eyebrow: 'Cuisine brésilienne actuelle',
      description: 'Des petits-déjeuners, des plats familiaux, des en-cas et des desserts brésiliens à cuisiner chez vous.',
    },
    detail: {
      culturalMark: 'BR',
      culturalEyebrow: 'À la maison au Brésil',
    },
    profile: {
      approachTitle: 'Le vrai quotidien brésilien',
      approachDescription: 'Le catalogue traverse les traditions du Nord, du Nordeste, du Centre-Ouest, du Sud et du Sudeste, des pains, tapiocas et haricots aux poissons, ragoûts, en-cas et douceurs.',
      sourceLabel: 'Découvrir la gastronomie brésilienne ↗',
      sourceUrl: 'https://www.gov.br/turismo/pt-br/acesso-a-informacao/acoes-e-programas/acoes-programas-e-eventos-encerrados-concluidos/programa-nacional-de-turismo-gastronomico',
    },
    shoppingMark: 'compras',
  },
  RU: {
    code: 'RU',
    name: 'Russie',
    adjective: 'russe',
    language: 'ru',
    recipeCount: 800,
    brand: {
      mark: 'Р',
      subtitle: 'еда на каждый день',
    },
    greetings: {
      morning: 'Dobroye utro',
      daytime: 'Zdravstvuyte',
      evening: 'Dobryy vecher',
    },
    home: {
      breakfastTitle: 'Le matin en Russie',
      snackEyebrow: 'Petites faims russes',
      dessertTitle: 'Desserts russes',
    },
    catalog: {
      eyebrow: 'Cuisine russe actuelle',
      description: 'Des petits-déjeuners, des plats familiaux, des en-cas et des desserts russes à cuisiner chez vous.',
    },
    detail: {
      culturalMark: 'РУ',
      culturalEyebrow: 'À la maison en Russie',
    },
    profile: {
      approachTitle: 'Le vrai quotidien russe',
      approachDescription: 'Le catalogue traverse la Russie centrale, le Nord, la Volga, l’Oural, la Sibérie et l’Extrême-Orient, des kacha et soupes aux pains, poissons, plats mijotés et douceurs.',
      sourceLabel: 'Découvrir les cuisines de Russie ↗',
      sourceUrl: 'https://www.culture.ru/materials/254771/kukhni-rossii-tradicionnye-blyuda-i-ikh-istoriya',
    },
    shoppingMark: 'покупки',
  },
  IL: {
    code: 'IL',
    name: 'Israël',
    adjective: 'israélienne',
    language: 'he',
    recipeCount: 800,
    brand: {
      mark: 'א',
      subtitle: 'אוכל של יום־יום',
    },
    greetings: {
      morning: 'Boker tov',
      daytime: 'Shalom',
      evening: 'Erev tov',
    },
    home: {
      breakfastTitle: 'Le matin en Israël',
      snackEyebrow: 'Petites faims en Israël',
      dessertTitle: 'Desserts en Israël',
    },
    catalog: {
      eyebrow: 'Cuisines d’Israël aujourd’hui',
      description: 'Des petits-déjeuners, repas familiaux, en-cas et desserts cuisinés en Israël, avec leurs origines et traditions partagées.',
    },
    detail: {
      culturalMark: 'א',
      culturalEyebrow: 'Histoires et traditions du plat',
    },
    profile: {
      approachTitle: 'Une cuisine plurielle et quotidienne',
      approachDescription: 'Le catalogue reflète les cuisines juives venues de nombreuses diasporas ainsi que les traditions palestiniennes, arabes et levantines présentes dans le pays, en indiquant leurs origines sans appropriation exclusive.',
      sourceLabel: 'Explorer les archives culinaires israéliennes ↗',
      sourceUrl: 'https://www.nli.org.il/he/discover/israel-culture-and-society/israeli-food',
    },
    shoppingMark: 'קניות',
  },
  FR: {
    code: 'FR',
    name: 'France',
    adjective: 'française',
    language: 'fr',
    recipeCount: 800,
    brand: {
      mark: 'F',
      subtitle: 'la cuisine de tous les jours',
    },
    greetings: {
      morning: 'Bonjour',
      daytime: 'Bonjour',
      evening: 'Bonsoir',
    },
    home: {
      breakfastTitle: 'Le matin en France',
      snackEyebrow: 'Le goûter à la française',
      dessertTitle: 'Desserts français',
    },
    catalog: {
      eyebrow: 'Cuisine française actuelle',
      description: 'Des petits-déjeuners, des plats familiaux, des goûters et des desserts français à cuisiner chez vous.',
    },
    detail: {
      culturalMark: 'FR',
      culturalEyebrow: 'À la maison en France',
    },
    profile: {
      approachTitle: 'Le vrai quotidien français',
      approachDescription: 'Le catalogue réunit la cuisine familiale de toutes les régions, des tartines et viennoiseries du matin aux plats mijotés, gratins, soupes du soir, goûters et desserts de la maison.',
      sourceLabel: 'Le repas gastronomique des Français (UNESCO) ↗',
      sourceUrl: 'https://ich.unesco.org/fr/RL/le-repas-gastronomique-des-francais-00437',
    },
    shoppingMark: 'courses',
  },
  CH: {
    code: 'CH',
    name: 'Suisse',
    adjective: 'suisse',
    language: 'de',
    recipeCount: 800,
    brand: {
      mark: 'CH',
      subtitle: 'Zmorge, Zmittag, Znacht',
    },
    greetings: {
      morning: 'Guete Morge',
      daytime: 'Grüezi',
      evening: 'Guete Abig',
    },
    home: {
      breakfastTitle: 'Le matin en Suisse',
      snackEyebrow: 'Le Zvieri, goûter suisse',
      dessertTitle: 'Desserts suisses',
    },
    catalog: {
      eyebrow: 'Cuisine suisse actuelle',
      description: 'Des petits-déjeuners, des plats familiaux, des goûters et des desserts suisses de toutes les régions linguistiques à cuisiner chez vous.',
    },
    detail: {
      culturalMark: 'CH',
      culturalEyebrow: 'À la maison en Suisse',
    },
    profile: {
      approachTitle: 'Le vrai quotidien suisse',
      approachDescription: 'Le catalogue traverse la Suisse alémanique, romande, italienne et romanche, des tresses et birchermüesli du matin aux rösti, fondues, risottos, soupes de chalet, gâteaux et douceurs du goûter.',
      sourceLabel: 'Découvrir le patrimoine culinaire suisse ↗',
      sourceUrl: 'https://www.patrimoineculinaire.ch/',
    },
    shoppingMark: 'commissions',
  },
  DE: {
    code: 'DE',
    name: 'Allemagne',
    adjective: 'allemande',
    language: 'de',
    recipeCount: 800,
    brand: {
      mark: 'D',
      subtitle: 'Essen für jeden Tag',
    },
    greetings: {
      morning: 'Guten Morgen',
      daytime: 'Guten Tag',
      evening: 'Guten Abend',
    },
    home: {
      breakfastTitle: 'Le matin en Allemagne',
      snackEyebrow: 'Petites faims allemandes',
      dessertTitle: 'Desserts allemands',
    },
    catalog: {
      eyebrow: 'Cuisine allemande actuelle',
      description: 'Des petits-déjeuners, des plats familiaux, des goûters et des desserts du quotidien en Allemagne à cuisiner chez vous.',
    },
    detail: {
      culturalMark: 'DE',
      culturalEyebrow: 'À la maison en Allemagne',
    },
    profile: {
      approachTitle: 'Le vrai quotidien allemand',
      approachDescription: 'Le catalogue traverse la Bavière, la Souabe, la Rhénanie, la Saxe, Berlin et le Nord, du pain et des Brötchen du matin aux plats mijotés, Eintöpfe, Kaffee und Kuchen et desserts de saison.',
      sourceLabel: 'Découvrir la cuisine allemande ↗',
      sourceUrl: 'https://www.germany.travel/en/culinary/culinary.html',
    },
    shoppingMark: 'Einkauf',
  },
  GR: {
    code: 'GR',
    name: 'Grèce',
    adjective: 'grecque',
    language: 'el',
    recipeCount: 800,
    brand: {
      mark: 'Ε',
      subtitle: 'φαγητό κάθε μέρας',
    },
    greetings: {
      morning: 'Kaliméra',
      daytime: 'Yia sas',
      evening: 'Kalispéra',
    },
    home: {
      breakfastTitle: 'Le matin en Grèce',
      snackEyebrow: 'Petites faims grecques',
      dessertTitle: 'Desserts grecs',
    },
    catalog: {
      eyebrow: 'Cuisine grecque actuelle',
      description: 'Des petits-déjeuners, des plats familiaux, des goûters et des desserts du quotidien en Grèce à cuisiner chez vous.',
    },
    detail: {
      culturalMark: 'ΕΛ',
      culturalEyebrow: 'À la maison en Grèce',
    },
    profile: {
      approachTitle: 'Le vrai quotidien grec',
      approachDescription: 'Le catalogue traverse l’Attique, le Péloponnèse, la Crète, les îles, la Macédoine et l’Épire, des petits-déjeuners et tourtes aux ladera, plats au four, poissons, mezzés et douceurs au miel.',
      sourceLabel: 'Découvrir la Grèce gourmande ↗',
      sourceUrl: 'https://www.visitgreece.gr/',
    },
    shoppingMark: 'ψώνια',
  },
  PT: {
    code: 'PT',
    name: 'Portugal',
    adjective: 'portugaise',
    language: 'pt',
    recipeCount: 800,
    brand: {
      mark: 'P',
      subtitle: 'comida de todos os dias',
    },
    greetings: {
      morning: 'Bom dia',
      daytime: 'Boa tarde',
      evening: 'Boa noite',
    },
    home: {
      breakfastTitle: 'Le matin au Portugal',
      snackEyebrow: 'Petites faims portugaises',
      dessertTitle: 'Desserts portugais',
    },
    catalog: {
      eyebrow: 'Cuisine portugaise actuelle',
      description: 'Des petits-déjeuners, des plats familiaux, des goûters et des desserts du quotidien au Portugal à cuisiner chez vous.',
    },
    detail: {
      culturalMark: 'PT',
      culturalEyebrow: 'À la maison au Portugal',
    },
    profile: {
      approachTitle: 'Le vrai quotidien portugais',
      approachDescription: 'Le catalogue traverse le Minho, le Douro, Lisbonne, l’Alentejo, l’Algarve, Madère et les Açores, du café com leite aux sopas, bacalhau, poissons grillés, cozidos et doçaria conventuelle.',
      sourceLabel: 'Découvrir la gastronomie portugaise ↗',
      sourceUrl: 'https://www.visitportugal.com/en/experiencias/gastronomia-e-vinhos',
    },
    shoppingMark: 'compras',
  },
  SE: {
    code: 'SE',
    name: 'Suède',
    adjective: 'suédoise',
    language: 'sv',
    recipeCount: 800,
    brand: {
      mark: 'S',
      subtitle: 'vardagsmat',
    },
    greetings: {
      morning: 'God morgon',
      daytime: 'Hej',
      evening: 'God kväll',
    },
    home: {
      breakfastTitle: 'Le matin en Suède',
      snackEyebrow: 'La fika suédoise',
      dessertTitle: 'Desserts suédois',
    },
    catalog: {
      eyebrow: 'Cuisine suédoise actuelle',
      description: 'Des petits-déjeuners, des plats familiaux, des goûters et des desserts du quotidien en Suède à cuisiner chez vous.',
    },
    detail: {
      culturalMark: 'SE',
      culturalEyebrow: 'À la maison en Suède',
    },
    profile: {
      approachTitle: 'Le vrai quotidien suédois',
      approachDescription: 'Le catalogue réunit le Norrland, le Svealand, le Götaland et la Scanie, des tartines et porridges du matin au husmanskost, aux poissons de la Baltique, à la fika et aux desserts de saison.',
      sourceLabel: 'Découvrir la cuisine suédoise ↗',
      sourceUrl: 'https://visitsweden.com/what-to-do/food-drink/',
    },
    shoppingMark: 'handla',
  },
  NO: {
    code: 'NO',
    name: 'Norvège',
    adjective: 'norvégienne',
    language: 'nb',
    recipeCount: 800,
    brand: {
      mark: 'N',
      subtitle: 'hverdagsmat',
    },
    greetings: {
      morning: 'God morgen',
      daytime: 'Hei',
      evening: 'God kveld',
    },
    home: {
      breakfastTitle: 'Le matin en Norvège',
      snackEyebrow: 'Petites faims norvégiennes',
      dessertTitle: 'Desserts norvégiens',
    },
    catalog: {
      eyebrow: 'Cuisine norvégienne actuelle',
      description: 'Des petits-déjeuners, des plats familiaux, des goûters et des desserts du quotidien en Norvège à cuisiner chez vous.',
    },
    detail: {
      culturalMark: 'NO',
      culturalEyebrow: 'À la maison en Norvège',
    },
    profile: {
      approachTitle: 'Le vrai quotidien norvégien',
      approachDescription: 'Le catalogue traverse l’Østlandet, le Vestlandet, le Trøndelag et le Nord, des tartines ouvertes et brunost aux poissons, ragoûts, gibier, gaufres et desserts aux baies.',
      sourceLabel: 'Découvrir la cuisine norvégienne ↗',
      sourceUrl: 'https://www.visitnorway.com/things-to-do/food-and-drink/',
    },
    shoppingMark: 'handle',
  },
  BE: {
    code: 'BE',
    name: 'Belgique',
    adjective: 'belge',
    language: 'nl',
    recipeCount: 800,
    brand: {
      mark: 'B',
      subtitle: 'dagelijkse kost',
    },
    greetings: {
      morning: 'Goedemorgen',
      daytime: 'Bonjour',
      evening: 'Goedenavond',
    },
    home: {
      breakfastTitle: 'Le matin en Belgique',
      snackEyebrow: 'Le quatre-heures belge',
      dessertTitle: 'Desserts belges',
    },
    catalog: {
      eyebrow: 'Cuisine belge actuelle',
      description: 'Des petits-déjeuners, des plats familiaux, des goûters et des desserts du quotidien en Belgique à cuisiner chez vous.',
    },
    detail: {
      culturalMark: 'BE',
      culturalEyebrow: 'À la maison en Belgique',
    },
    profile: {
      approachTitle: 'Le vrai quotidien belge',
      approachDescription: 'Le catalogue réunit la Flandre, Bruxelles et la Wallonie, des tartines et couques du matin aux stoemps, carbonnades, moules, waterzooi, gaufres et douceurs au spéculoos.',
      sourceLabel: 'Découvrir la Belgique gourmande ↗',
      sourceUrl: 'https://www.visitflanders.com/en/',
    },
    shoppingMark: 'courses',
  },
  ES: {
    code: 'ES',
    name: 'Espagne',
    adjective: 'espagnole',
    language: 'es',
    recipeCount: 800,
    brand: {
      mark: 'E',
      subtitle: 'comida de cada día',
    },
    greetings: {
      morning: 'Buenos días',
      daytime: 'Buenas tardes',
      evening: 'Buenas noches',
    },
    home: {
      breakfastTitle: 'Le matin en Espagne',
      snackEyebrow: 'La merienda espagnole',
      dessertTitle: 'Desserts espagnols',
    },
    catalog: {
      eyebrow: 'Cuisine espagnole actuelle',
      description: 'Des petits-déjeuners, des plats familiaux, des goûters et des desserts du quotidien en Espagne à cuisiner chez vous.',
    },
    detail: {
      culturalMark: 'ES',
      culturalEyebrow: 'À la maison en Espagne',
    },
    profile: {
      approachTitle: 'Le vrai quotidien espagnol',
      approachDescription: 'Le catalogue traverse l’Andalousie, la Catalogne, le Pays basque, la Galice, Valence, la Castille et les îles, des tostadas du matin aux guisos, riz, tortillas, légumineuses, poissons et postres.',
      sourceLabel: 'Découvrir la gastronomie espagnole ↗',
      sourceUrl: 'https://www.spain.info/en/top/gastronomy-spain/',
    },
    shoppingMark: 'compra',
  },
  UA: {
    code: 'UA',
    name: 'Ukraine',
    adjective: 'ukrainienne',
    language: 'uk',
    recipeCount: 800,
    brand: {
      mark: 'У',
      subtitle: 'щоденна їжа',
    },
    greetings: {
      morning: 'Dobryi ranok',
      daytime: 'Dobryi den',
      evening: 'Dobryi vechir',
    },
    home: {
      breakfastTitle: 'Le matin en Ukraine',
      snackEyebrow: 'Petites faims ukrainiennes',
      dessertTitle: 'Desserts ukrainiens',
    },
    catalog: {
      eyebrow: 'Cuisine ukrainienne actuelle',
      description: 'Des petits-déjeuners, des plats familiaux, des goûters et des desserts du quotidien en Ukraine à cuisiner chez vous.',
    },
    detail: {
      culturalMark: 'УК',
      culturalEyebrow: 'À la maison en Ukraine',
    },
    profile: {
      approachTitle: 'Le vrai quotidien ukrainien',
      approachDescription: 'Le catalogue traverse la Galicie, la Podolie, Kyiv, la Poltava, les Carpates et le Sud, des syrnyky et kachas du matin au bortch, varenyky, holubtsi, plats mijotés et douceurs aux fruits.',
      sourceLabel: 'Découvrir la cuisine ukrainienne ↗',
      sourceUrl: 'https://ukraine.ua/',
    },
    shoppingMark: 'pokupky',
  },
  GB: {
    code: 'GB',
    name: 'Royaume-Uni',
    adjective: 'britannique',
    language: 'en',
    recipeCount: 800,
    brand: {
      mark: 'UK',
      subtitle: 'everyday cooking',
    },
    greetings: {
      morning: 'Good morning',
      daytime: 'Hello',
      evening: 'Good evening',
    },
    home: {
      breakfastTitle: 'Le matin au Royaume-Uni',
      snackEyebrow: 'Le tea time britannique',
      dessertTitle: 'Desserts britanniques',
    },
    catalog: {
      eyebrow: 'Cuisine britannique actuelle',
      description: 'Des petits-déjeuners, des plats familiaux, des goûters et des desserts du quotidien au Royaume-Uni à cuisiner chez vous.',
    },
    detail: {
      culturalMark: 'UK',
      culturalEyebrow: 'À la maison au Royaume-Uni',
    },
    profile: {
      approachTitle: 'Le vrai quotidien britannique',
      approachDescription: 'Le catalogue réunit l’Angleterre, l’Écosse, le pays de Galles et l’Irlande du Nord, du breakfast et du porridge aux pies, roasts, soupes, currys britanniques, scones et puddings.',
      sourceLabel: 'Découvrir la cuisine britannique ↗',
      sourceUrl: 'https://www.visitbritain.com/en/things-to-do/food-and-drink',
    },
    shoppingMark: 'shopping',
  },
  MA: {
    code: 'MA',
    name: 'Maroc',
    adjective: 'marocaine',
    language: 'ar',
    recipeCount: 800,
    brand: {
      mark: 'م',
      subtitle: 'ماكلة كل نهار',
    },
    greetings: {
      morning: 'Sbah lkhir',
      daytime: 'Salam',
      evening: 'Msa lkhir',
    },
    home: {
      breakfastTitle: 'Le matin au Maroc',
      snackEyebrow: 'Petites faims marocaines',
      dessertTitle: 'Desserts marocains',
    },
    catalog: {
      eyebrow: 'Cuisine marocaine actuelle',
      description: 'Des petits-déjeuners, des plats familiaux, des goûters et des desserts du quotidien au Maroc à cuisiner chez vous.',
    },
    detail: {
      culturalMark: 'مغ',
      culturalEyebrow: 'À la maison au Maroc',
    },
    profile: {
      approachTitle: 'Le vrai quotidien marocain',
      approachDescription: 'Le catalogue traverse Fès, Marrakech, le Souss, le Rif, l’Atlas et la côte atlantique, des msemen et baghrir du matin aux tajines, couscous du vendredi, harira, poissons et pâtisseries au miel.',
      sourceLabel: 'Découvrir la cuisine marocaine ↗',
      sourceUrl: 'https://www.visitmorocco.com/en/travel-info/gastronomy',
    },
    shoppingMark: 'tqdia',
  },
  US: {
    code: 'US',
    name: 'États-Unis',
    adjective: 'américaine',
    language: 'en',
    recipeCount: 800,
    brand: {
      mark: 'US',
      subtitle: 'everyday cooking',
    },
    greetings: {
      morning: 'Good morning',
      daytime: 'Hello',
      evening: 'Good evening',
    },
    home: {
      breakfastTitle: 'Le matin aux États-Unis',
      snackEyebrow: 'Snacks américains',
      dessertTitle: 'Desserts américains',
    },
    catalog: {
      eyebrow: 'Cuisine américaine actuelle',
      description: 'Des petits-déjeuners, des plats familiaux, des goûters et des desserts du quotidien aux États-Unis à cuisiner chez vous.',
    },
    detail: {
      culturalMark: 'US',
      culturalEyebrow: 'À la maison aux États-Unis',
    },
    profile: {
      approachTitle: 'Le vrai quotidien américain',
      approachDescription: 'Le catalogue traverse la Nouvelle-Angleterre, le Sud, le Midwest, le Texas, le Sud-Ouest et la Californie, des pancakes du matin aux casseroles, chilis, barbecues, soupes, cookies et pies maison.',
      sourceLabel: 'Découvrir les cuisines américaines ↗',
      sourceUrl: 'https://www.gousa.com/',
    },
    shoppingMark: 'groceries',
  },
  CA: {
    code: 'CA',
    name: 'Canada',
    adjective: 'canadienne',
    language: 'en',
    recipeCount: 800,
    brand: {
      mark: 'CA',
      subtitle: 'everyday cooking',
    },
    greetings: {
      morning: 'Good morning',
      daytime: 'Bonjour',
      evening: 'Good evening',
    },
    home: {
      breakfastTitle: 'Le matin au Canada',
      snackEyebrow: 'Petites faims canadiennes',
      dessertTitle: 'Desserts canadiens',
    },
    catalog: {
      eyebrow: 'Cuisine canadienne actuelle',
      description: 'Des petits-déjeuners, des plats familiaux, des goûters et des desserts du quotidien au Canada à cuisiner chez vous.',
    },
    detail: {
      culturalMark: 'CA',
      culturalEyebrow: 'À la maison au Canada',
    },
    profile: {
      approachTitle: 'Le vrai quotidien canadien',
      approachDescription: 'Le catalogue traverse le Québec, l’Ontario, les Prairies, la Colombie-Britannique et les provinces de l’Atlantique, des crêpes au sirop d’érable aux tourtières, pâtés, chaudrées, poissons et carrés maison.',
      sourceLabel: 'Découvrir le Canada gourmand ↗',
      sourceUrl: 'https://travel.destinationcanada.com/',
    },
    shoppingMark: 'épicerie',
  },
  AU: {
    code: 'AU',
    name: 'Australie',
    adjective: 'australienne',
    language: 'en',
    recipeCount: 800,
    brand: {
      mark: 'AU',
      subtitle: 'everyday cooking',
    },
    greetings: {
      morning: 'Good morning',
      daytime: 'G’day',
      evening: 'Good evening',
    },
    home: {
      breakfastTitle: 'Le matin en Australie',
      snackEyebrow: 'Le smoko australien',
      dessertTitle: 'Desserts australiens',
    },
    catalog: {
      eyebrow: 'Cuisine australienne actuelle',
      description: 'Des petits-déjeuners, des plats familiaux, des goûters et des desserts du quotidien en Australie à cuisiner chez vous.',
    },
    detail: {
      culturalMark: 'AU',
      culturalEyebrow: 'À la maison en Australie',
    },
    profile: {
      approachTitle: 'Le vrai quotidien australien',
      approachDescription: 'Le catalogue traverse la Nouvelle-Galles du Sud, le Victoria, le Queensland, l’Australie-Occidentale et la Tasmanie, des toasts du matin aux barbecues, pies, plats familiaux inspirés des diasporas, lamingtons et pavlovas.',
      sourceLabel: 'Découvrir l’Australie gourmande ↗',
      sourceUrl: 'https://www.australia.com/en/things-to-do/food-and-drink.html',
    },
    shoppingMark: 'groceries',
  },
  VN: {
    code: 'VN',
    name: 'Vietnam',
    adjective: 'vietnamienne',
    language: 'vi',
    recipeCount: 800,
    brand: {
      mark: 'V',
      subtitle: 'cơm nhà mỗi ngày',
    },
    greetings: {
      morning: 'Chào buổi sáng',
      daytime: 'Xin chào',
      evening: 'Chào buổi tối',
    },
    home: {
      breakfastTitle: 'Le matin au Vietnam',
      snackEyebrow: 'Petites faims vietnamiennes',
      dessertTitle: 'Desserts vietnamiens',
    },
    catalog: {
      eyebrow: 'Cuisine vietnamienne actuelle',
      description: 'Des petits-déjeuners, des plats familiaux, des goûters et des desserts du quotidien au Vietnam à cuisiner chez vous.',
    },
    detail: {
      culturalMark: 'VN',
      culturalEyebrow: 'À la maison au Vietnam',
    },
    profile: {
      approachTitle: 'Le vrai quotidien vietnamien',
      approachDescription: 'Le catalogue traverse le Nord, le Centre et le Sud du Vietnam, des soupes et xôi du matin au cơm gia đình, kho, canh, rau, nouilles, en-cas de rue et chè.',
      sourceLabel: 'Découvrir la cuisine vietnamienne ↗',
      sourceUrl: 'https://vietnam.travel/things-to-do/vietnamese-food',
    },
    shoppingMark: 'đi chợ',
  },
  MX: {
    code: 'MX',
    name: 'Mexique',
    adjective: 'mexicaine',
    language: 'es',
    recipeCount: 800,
    brand: {
      mark: 'M',
      subtitle: 'comida de todos los días',
    },
    greetings: {
      morning: 'Buenos días',
      daytime: 'Buenas tardes',
      evening: 'Buenas noches',
    },
    home: {
      breakfastTitle: 'Le matin au Mexique',
      snackEyebrow: 'Antojitos mexicains',
      dessertTitle: 'Desserts mexicains',
    },
    catalog: {
      eyebrow: 'Cuisine mexicaine actuelle',
      description: 'Des petits-déjeuners, des plats familiaux, des goûters et des desserts du quotidien au Mexique à cuisiner chez vous.',
    },
    detail: {
      culturalMark: 'MX',
      culturalEyebrow: 'À la maison au Mexique',
    },
    profile: {
      approachTitle: 'Le vrai quotidien mexicain',
      approachDescription: 'Le catalogue traverse le Nord, le Centre, Oaxaca, le Yucatán et la côte, des chilaquiles du matin aux guisados, moles, sopas, tamales, antojitos et postres de la maison.',
      sourceLabel: 'Découvrir la gastronomie mexicaine ↗',
      sourceUrl: 'https://www.visitmexico.com/',
    },
    shoppingMark: 'mandado',
  },
  BO: {
    code: 'BO',
    name: 'Bolivie',
    adjective: 'bolivienne',
    language: 'es',
    recipeCount: 800,
    brand: {
      mark: 'BO',
      subtitle: 'comida de cada día',
    },
    greetings: {
      morning: 'Buenos días',
      daytime: 'Buenas tardes',
      evening: 'Buenas noches',
    },
    home: {
      breakfastTitle: 'Le matin en Bolivie',
      snackEyebrow: 'Petites faims boliviennes',
      dessertTitle: 'Desserts boliviens',
    },
    catalog: {
      eyebrow: 'Cuisine bolivienne actuelle',
      description: 'Des petits-déjeuners, des plats familiaux, des goûters et des desserts du quotidien en Bolivie à cuisiner chez vous.',
    },
    detail: {
      culturalMark: 'BO',
      culturalEyebrow: 'À la maison en Bolivie',
    },
    profile: {
      approachTitle: 'Le vrai quotidien bolivien',
      approachDescription: 'Le catalogue traverse l’Altiplano, les vallées de Cochabamba et Sucre, et les basses terres de Santa Cruz et du Beni, des api et salteñas du matin aux sopas, platos paceños, guisos et douceurs.',
      sourceLabel: 'Découvrir les cuisines de Bolivie ↗',
      sourceUrl: 'https://commons.wikimedia.org/wiki/Category:Cuisine_of_Bolivia',
    },
    shoppingMark: 'mercado',
  },
  NP: {
    code: 'NP',
    name: 'Népal',
    adjective: 'népalaise',
    language: 'ne',
    recipeCount: 800,
    brand: {
      mark: 'न',
      subtitle: 'दैनिक खाना',
    },
    greetings: {
      morning: 'Namaste',
      daytime: 'Namaste',
      evening: 'Namaste',
    },
    home: {
      breakfastTitle: 'Le matin au Népal',
      snackEyebrow: 'Petites faims népalaises',
      dessertTitle: 'Desserts népalais',
    },
    catalog: {
      eyebrow: 'Cuisine népalaise actuelle',
      description: 'Des petits-déjeuners, des plats familiaux, des goûters et des desserts du quotidien au Népal à cuisiner chez vous.',
    },
    detail: {
      culturalMark: 'ने',
      culturalEyebrow: 'À la maison au Népal',
    },
    profile: {
      approachTitle: 'Le vrai quotidien népalais',
      approachDescription: 'Le catalogue traverse la vallée de Katmandou, le Teraï, les collines et l’Himalaya, du thé et des sel roti du matin au dal bhat tarkari, momos, curries, achars, snacks et douceurs.',
      sourceLabel: 'Découvrir le Népal ↗',
      sourceUrl: 'https://ntb.gov.np/',
    },
    shoppingMark: 'किनमेल',
  },
}

export function getCountryMetadata(country: CountryCode | undefined): CountryMetadata {
  return country ? countries[country] : countries.JP
}

export function getCountryGreeting(country: CountryCode, hour: number): string {
  const greetings = countries[country].greetings
  if (hour < 11) return greetings.morning
  if (hour < 18) return greetings.daytime
  return greetings.evening
}
