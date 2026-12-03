import type { CountryCode } from '../types'

export interface CountryMetadata {
  code: CountryCode
  name: string
  adjective: string
  language: 'ja' | 'th' | 'zh' | 'ko' | 'ar' | 'it' | 'hi' | 'pt' | 'ru' | 'he' | 'fr' | 'de'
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

export const countryCodes = ['JP', 'TH', 'CN', 'KR', 'DZ', 'IT', 'IN', 'BR', 'RU', 'IL', 'FR', 'CH'] as const satisfies readonly CountryCode[]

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
