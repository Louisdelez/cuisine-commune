import { execFile } from 'node:child_process'
import { mkdtemp, mkdir, readFile, readdir, rename, rm, stat, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { promisify } from 'node:util'
import { createServer } from 'vite'

import { buildCompactPhotoCredits } from './photo-credits-format.mjs'

const execFileAsync = promisify(execFile)
const root = process.cwd()
const packagePath = resolve(root, 'package.json')
await stat(packagePath)

const outputRoot = resolve(root, 'public/recipe-images')
const miniRoot = resolve(outputRoot, '160')
const smallRoot = resolve(outputRoot, '480')
const largeRoot = resolve(outputRoot, '960')
const compactCreditsPath = resolve(root, 'src/data/photo-credits.json')
const publicCreditsPath = resolve(outputRoot, 'credits.json')
const userAgent = 'CuisineCommuneRecipePhotoFetcher/1.0 (local PWA development; Wikimedia Commons attribution preserved)'

function nonNegativeDelay(name, fallback) {
  const value = Number(process.env[name] ?? fallback)
  if (!Number.isFinite(value) || value < 0) {
    throw new Error(`${name} doit être un délai positif ou nul en millisecondes.`)
  }
  return value
}

const apiIntervalMs = nonNegativeDelay('MESHI_PHOTO_API_INTERVAL_MS', 1200)
const downloadIntervalMs = nonNegativeDelay('MESHI_PHOTO_DOWNLOAD_INTERVAL_MS', 3000)
const force = process.argv.includes('--force')
const selectOnly = process.argv.includes('--select-only')
const onlyMissing = process.argv.includes('--only-missing')
const replaceExisting = process.argv.includes('--replace-existing')
if (onlyMissing && replaceExisting) {
  throw new Error('Les modes --only-missing et --replace-existing sont incompatibles.')
}
const tempRoot = await mkdtemp(join(tmpdir(), 'meshi-recipe-photos-'))
const requestedFamilies = new Set(process.argv
  .filter((value) => value.startsWith('--family='))
  .flatMap((value) => value.slice('--family='.length).split(','))
  .map((value) => value.trim())
  .filter(Boolean))
const requestedLimitArgument = process.argv.find((value) => value.startsWith('--limit='))?.split('=')[1]
const requestedLimit = requestedLimitArgument === undefined ? null : Number(requestedLimitArgument)
const transformVersion = 'c4x3-v1'
const expectedCountryCatalog = {
  JP: { recipes: 800, families: 80, recipesPerFamily: 10 },
  TH: { recipes: 800, families: 80, recipesPerFamily: 10 },
  CN: { recipes: 800, families: 80, recipesPerFamily: 10 },
  KR: { recipes: 800, families: 80, recipesPerFamily: 10 },
  DZ: { recipes: 800, families: 80, recipesPerFamily: 10 },
  IT: { recipes: 800, families: 80, recipesPerFamily: 10 },
  IN: { recipes: 800, families: 80, recipesPerFamily: 10 },
  BR: { recipes: 800, families: 80, recipesPerFamily: 10 },
  RU: { recipes: 800, families: 80, recipesPerFamily: 10 },
  IL: { recipes: 800, families: 80, recipesPerFamily: 10 },
}
// Les catalogues français (FR) et suisse (CH) n’utilisent pas de photos Commons : ses images seront
// générées séparément. En attendant, la PWA affiche un emplacement gris uni.
const imagePendingCountries = new Set(['FR', 'CH', 'DE', 'GR', 'PT', 'SE', 'NO', 'BE', 'ES', 'UA', 'GB', 'MA', 'US', 'CA', 'AU', 'VN', 'MX', 'BO', 'NP'])

const familyQueries = {
  // Israël : titres Commons contrôlés visuellement. Lorsqu'aucune source ne
  // certifie la variante exacte, les proxys culinaires sont signalés ici.
  'il-breakfast-shakshuka': [
    'intitle:"Shakshuka 011.jpg"',
    'intitle:"PikiWiki Israel 55709 shakshuka .jpg"',
    'intitle:"Shakshuka (Unsplash).jpg"',
  ],
  'il-breakfast-salad': ['intitle:"Liat Portal for Foodie Disorder - Israeli salad.jpg"'],
  'il-breakfast-jachnun': [
    'intitle:"Jachnun, grated tomato, skhug and a boiled egg.jpg"',
    'intitle:"Jachnun plate.JPG"',
    'intitle:"Jachnun (cropped).jpg"',
  ],
  'il-breakfast-malawach': [
    'intitle:"Liat Portal for Foodie Disorder - Malawach with Boiled Egg.jpg"',
    'intitle:"Malawach.jpg"',
    'intitle:"Malawah.jpg"',
  ],
  'il-breakfast-bourekas': [
    'intitle:"Potato-Bourekas-11-08-2024 - Jerusalem, Israel.jpg"',
    'intitle:"Cheese-Bourekas-11-08-2024 - Jerusalem, Israel.jpg"',
  ],
  'il-breakfast-sabich': [
    'intitle:"Sabich.jpg"',
    'intitle:"Liat Portal for Foodie Disorder - Open sabich (personal variation).jpg"',
    'intitle:"ClyHell6943.JPG"',
  ],
  'il-breakfast-msabbaha': ['intitle:"משוואשה.JPG"'],
  'il-breakfast-labneh': [
    'intitle:"Labneh (9328907408).jpg"',
    'Labneh 9328907408',
    'Labneh 9328907408 yogurt',
  ],
  'il-breakfast-cottage': [
    'intitle:"Liat Portal for Foodie Disorder - Cottage cheese and vegetables on rice cakes.jpg"',
    'intitle:"Liat Portal for Foodie Disorder - Israeli breakfast plate with vegetables, eggs, and cheeses.jpg"',
  ],
  'il-breakfast-kubaneh': [
    'intitle:"Kubaneh bread.jpg"',
    'intitle:"Kubaneh, Sabbath bread.jpg"',
    'intitle:"Yemenite Kubaneh.jpg"',
  ],
  'il-breakfast-lahoh': ['intitle:"LahohS.jpg"'],
  'il-breakfast-jerusalem-kaak': [
    'intitle:"كعك القدس.2.jpg"',
    'intitle:"كعك القـدس.jpg"',
    'intitle:"كعك مدينة القدس.jpg"',
  ],
  'il-breakfast-kuku-sabzi': [
    'intitle:"Kuku Sabzi (Iranian food).jpg"',
    'intitle:"Kookoo-sabzi.jpg"',
    'intitle:"Kuku Sabzi Platter.jpg"',
  ],
  'il-breakfast-ful': [
    'intitle:"Ful medames.jpg"',
    'intitle:"Ful Medames.JPG"',
    'intitle:"Hummus&ful.jpg"',
  ],
  'il-breakfast-eggplant-tahini': [
    'intitle:"Eggplant with tahini salad.JPG"',
    'intitle:"Baba Ghanoush.jpg"',
    'intitle:"Roasted Eggplant Dip 4.jpg"',
  ],
  // Commons ne certifie pas l'emploi de hallah : pain perdu fini équivalent.
  'il-breakfast-challah-toast': [
    'intitle:"Pain perdu1.jpg"',
  ],
  'il-breakfast-granola': [
    'intitle:"Yogurt, fruit, granola bowl (34999358091).jpg"',
    'intitle:"Granola, yogurt, fruit. (16696981528).jpg"',
  ],
  // Les ptitim sont exacts, même si l'œuf de la variante n'est pas visible.
  'il-breakfast-ptitim': [
    'intitle:"Israeli couscous.jpg"',
    'intitle:"Liat Portal for Foodie Disorder - Ptitim with fresh salad.jpg"',
  ],
  // Commons ne documente pas une version israélienne distincte : ces trois
  // bouillies de semoule finies illustrent honnêtement la famille diasporique.
  'il-breakfast-semolina': [
    'intitle:"Krupicová kaše.jpg"',
    'intitle:"Манна каша.jpg"',
    'intitle:"Griessbrei.jpg"',
  ],
  'il-breakfast-avocado': [
    'intitle:"Avocado and Egg Toast (Unsplash).jpg"',
    'intitle:"Smashed Avocado On Toast (with one poached egg) - Jonny\'s 2026-01-06.jpg"',
    'intitle:"Fresh Avocado Toast with Egg.jpg"',
  ],
  'il-lunch-falafel': [
    'intitle:"Falafel in a pita.jpg"',
    'intitle:"Pita felafel.jpg"',
    'intitle:"Falafel in a pita2.jpg"',
  ],
  'il-lunch-sabich': [
    'intitle:"Sabich.jpg"',
    'intitle:"ClyHell6943.JPG"',
    'intitle:"Liat Portal for Foodie Disorder - Open sabich (personal variation).jpg"',
  ],
  'il-lunch-hummus': [
    'intitle:"صحن حمص فلسطيني.jpg"',
    'intitle:"Hummus, tahina, chickpeas, lemon.jpg"',
    'intitle:"Hummus dish on a plate.jpg"',
  ],
  'il-lunch-schnitzel': [
    'intitle:"Israeli schnitzel and pasta.jpg"',
    'intitle:"Liat Portal for Foodie Disorder - Israeli schnitzel and rice.jpg"',
    'intitle:"Liat Portal for Foodie Disorder - Schnitzel Strips with Israeli Salad and Tahini.jpg"',
  ],
  'il-lunch-meorav': [
    'intitle:"Me\'orav Yerushalmi - Jerusalem mixed grill.jpg"',
    'intitle:"Maoravyerushalmi.jpeg"',
    'intitle:"Jerusalemmixedgrillisraeli.jpg"',
  ],
  'il-lunch-shawarma': [
    'intitle:"Shwarma A non-vegetarian option to Falafel, mainly as lunch. Shwarma is small slices of chicken, lamb, or beef, served with pita bread, salad, hummus, tahini sauce, pickles, and chips.jpg"',
    'intitle:"Shawarma in Humous (8046837562).jpg"',
  ],
  'il-lunch-couscous': [
    'intitle:"20200720 174547 Homemade Couscous, Market TLV - King George Tel Aviv anagoria.jpg"',
    'intitle:"Liat Portal for Foodie Disorder - Algerian couscous with vegetable soup and chicken.jpg"',
    'intitle:"Liat Portal for Foodie Disorder - Algerian Couscous with Vegetables.jpg"',
  ],
  'il-lunch-maqluba': [
    'intitle:"طبخة المقلوبة Maqluba.jpg"',
    'intitle:"طبخة المقلوبة Maqluba (cropped).jpg"',
    'intitle:"Maqloba.jpg"',
  ],
  'il-lunch-mujaddara': [
    'intitle:"Mujaddara Palestinian.jpg"',
    'intitle:"Mujaddara.jpg"',
    'intitle:"Liat Portal for Foodie Disorder - Mujaddara.jpg"',
  ],
  'il-lunch-memulaim': [
    'intitle:"Mahshi.jpg"',
    'intitle:"طبخة المحاشي الفلسطينية Mahashi.jpg"',
    'intitle:"Kusa Mahshi a la Toledano.jpg"',
  ],
  'il-lunch-ptitim': [
    'intitle:"Israeli couscous.jpg"',
    'intitle:"Liat Portal for Foodie Disorder - Ptitim with fresh salad.jpg"',
    'intitle:"Liat Portal for Foodie Disorder - Israeli couscous also known as Ptitim or Ben-Gurion rice.jpg"',
  ],
  'il-lunch-chraime': ['intitle:"צלחת חריימה.png"', 'intitle:"Maroccan Fish.jpg"'],
  'il-lunch-kubeh-soup': [
    'intitle:"Red Kubbeh soup with pita, pickled cucumbers and hummus.jpg"',
    'intitle:"Liat Portal for Foodie Disorder - Kubbeh Soup.jpg"',
    'intitle:"Kubbeh Hamusta soup with Mujaddara, Frena. Pickles and Tahini.jpg"',
  ],
  'il-lunch-yemenite-soup': ['intitle:"Yemenite beef leg soup.jpg"'],
  // Proxy honnête : aucun t'bit exact libre, mais le poulet entier farci est
  // visuellement plus fidèle que les biryanis génériques précédemment retenus.
  'il-lunch-tbit': ['intitle:"Stuffed roast chicken.jpg"'],
  'il-lunch-moroccan-fish': [
    'intitle:"Maroccan Fish.jpg"',
    'intitle:"Liat Portal for Foodie Disorder - Moroccan Fish with Chickpeas and Potatoes.jpg"',
    'intitle:"Liat Portal for Foodie Disorder - Moroccan Fish with Paprika, Cumin, and Peppers.jpg"',
  ],
  'il-lunch-freekeh': ['intitle:"Freekeh with roasted vegetables.jpg"'],
  'il-lunch-musakhan': [
    'intitle:"Musakhan served in Jerusalem, Israel.jpg"',
    'intitle:"Mussakhan.jpg"',
    'intitle:"Mushakhan Dish.jpg"',
  ],
  'il-lunch-arayes': ['intitle:"العرايس الفلسطينية.jpg"'],
  'il-lunch-ethiopian-stew': [
    'intitle:"Injera with eight kinds of stew.jpg"',
    'intitle:"Misir Wot and Gomen Besiga - Abyssinia, Brighton.jpg"',
    'intitle:"Injera and doro wat.jpg"',
  ],
  'il-snack-bourekas': [
    'intitle:"Potato-Bourekas-11-08-2024 - Jerusalem, Israel.jpg"',
    'intitle:"Cheese-Bourekas-11-08-2024 - Jerusalem, Israel.jpg"',
  ],
  'il-snack-falafel': ['intitle:"Bowl of falafel.jpg"', 'intitle:"Falafels 2.jpg"', 'intitle:"Falafel 1.JPG"'],
  'il-snack-sabich': ['intitle:"Sabich.jpg"', 'intitle:"Liat Portal for Foodie Disorder - Open sabich (personal variation).jpg"'],
  'il-snack-bagele-jerusalem': [
    'intitle:"Jerusalem - Typical bread photo picture image (9219121213).jpg"',
    'intitle:"كعك القدس.jpg"',
    'intitle:"Arabkaak.jpg"',
  ],
  'il-snack-jachnun': ['intitle:"Jachnun (cropped).jpg"', 'intitle:"Jachnun, grated tomato, skhug and a boiled egg.jpg"', 'intitle:"Jachnun plate.JPG"'],
  'il-snack-malawach': ['intitle:"Malawach.jpg"', 'intitle:"Liat Portal for Foodie Disorder - Malawach with Boiled Egg.jpg"', 'intitle:"Malawah.jpg"'],
  'il-snack-kubbeh-frit': ['intitle:"קובה חתוך לשניים - Kibbeh split in two.jpg"', 'intitle:"كبيبة.jpg"'],
  'il-snack-sambusak': ['intitle:"Sambousek (4009290205).jpg"'],
  'il-snack-latkes': ['intitle:"Kosher Cajun Metairie Louisiana Dec 2018 Latkes 1.jpg"', 'intitle:"00 Potato Latkes.jpg"'],
  'il-snack-arayes': ['intitle:"Arayes leb.jpg"', 'intitle:"عرايس ʿArāyes (Las Siete Orillas project).jpg"'],
  'il-dessert-malabi': ['intitle:"Israeli malabi dessert.jpg"', 'intitle:"Mhallabiyyeh (Arabic milk pudding).jpg"', 'intitle:"Mouhallabié.jpg"'],
  'il-dessert-rugelach': ['intitle:"Freshly baked chocolate rugelach.jpg"', 'intitle:"ChocolateRugelach.JPG"'],
  'il-dessert-krantz': ['intitle:"Chocolate Babka interior.jpg"', 'intitle:"Chocolate Babka - 31706252800.jpg"', 'intitle:"Chocolate babka.jpg"'],
  'il-dessert-halva': ['intitle:"Tahin Halwa.jpg"', 'intitle:"Tahin helva.jpg"', 'intitle:"PistHalva.jpg"'],
  'il-dessert-krembo': ['intitle:"Krembo.JPG"'],
  'il-dessert-sufganiyot': ['intitle:"Classic Hanukkah sufganiyot.JPG"', 'intitle:"Mini sufganiyot.jpg"', 'intitle:"Chocolate-vanilla cream sufganiyot.jpg"'],
  'il-dessert-oznei-haman': ['intitle:"Homemade hamantaschen.jpg"', 'intitle:"Hamentashen with prune and walnut filling.jpg"', 'intitle:"Hamantaschen, strawberry.jpg"'],
  'il-dessert-knafeh': ['intitle:"Knafeh khishnah with cheese of sheep milk.jpg"', 'intitle:"Liat Portal for Foodie Disorder - Homemade knafeh with pistachios.jpg"'],
  'il-dessert-maamoul': ['intitle:"Ma\'amoul Filled with Dates and Nuts.jpg"', 'intitle:"MaamoulCutInHalf.jpg"', 'intitle:"Mamoul biscotti libanesi.jpg"'],
  'il-dessert-lekach': ['intitle:"Honey Cake.jpg"'],
  'il-dinner-meorav-yerushalmi': ['intitle:"Maoravyerushalmi.jpeg"', 'intitle:"Jerusalemmixedgrillisraeli.jpg"', 'intitle:"Meurav yerushalmi food of the gods.jpg"'],
  'il-dinner-schnitzel-poulet': ['intitle:"Israeli schnitzel and pasta.jpg"', 'intitle:"Liat Portal for Foodie Disorder - Israeli schnitzel and rice.jpg"', 'intitle:"Liat Portal for Foodie Disorder - Israeli schnitzel with spaghetti and tomato sauce.jpg"'],
  'il-dinner-ptitim': ['intitle:"Israeli couscous.jpg"', 'intitle:"Liat Portal for Foodie Disorder - Grilled chicken thighs with ptitim and Israeli salad.jpg"', 'intitle:"Liat Portal for Foodie Disorder - Ptitim with fresh salad.jpg"'],
  'il-dinner-kubeh-hamusta': ['intitle:"Kubbeh Hamusta soup with Mujaddara, Frena. Pickles and Tahini.jpg"', 'intitle:"Liat Portal for Foodie Disorder - Kubbeh Soup.jpg"'],
  'il-dinner-marak-teimani': ['intitle:"Yemenite beef leg soup.jpg"'],
  // Commons ne possède pas encore de tbit libre : ce proxy montre
  // honnêtement le même format visuel, un poulet entier farci et rôti.
  'il-dinner-tbit-irakien': ['intitle:"Stuffed roast chicken.jpg"'],
  'il-dinner-hamin': ['intitle:"Liat Portal for Foodie Disorder - Hamin (Cholent) cooked overnight for Shabbat.jpg"', 'intitle:"Chamin.jpg"', 'intitle:"Liat Portal for Foodie Disorder - Moroccan Chamin.jpg"'],
  'il-dinner-chraime': ['intitle:"צלחת חריימה.png"'],
  'il-dinner-dag-marokai': ['intitle:"Maroccan Fish.jpg"', 'intitle:"Liat Portal for Foodie Disorder - Moroccan Fish with Chickpeas and Potatoes.jpg"', 'intitle:"Liat Portal for Foodie Disorder - Moroccan Fish with Paprika, Cumin, and Peppers.jpg"'],
  'il-dinner-gondi': ['intitle:"Gondi with chicken and carrots.jpg"'],
  'il-dinner-sofrito-yerushalmi': ['intitle:"A plate with Sofrito (Sephardic Jewish meat stew).jpg"'],
  'il-dinner-memulaim': ['intitle:"Mahshi.jpg"', 'intitle:"طبخة المحاشي الفلسطينية Mahashi.jpg"', 'intitle:"Kusa Mahshi a la Toledano.jpg"'],
  'il-dinner-couscous-israel': ['intitle:"20200720 174547 Homemade Couscous, Market TLV - King George Tel Aviv anagoria.jpg"', 'intitle:"Liat Portal for Foodie Disorder - Algerian couscous with vegetable soup and chicken.jpg"', 'intitle:"Liat Portal for Foodie Disorder - Algerian Couscous with Vegetables.jpg"'],
  'il-dinner-maqluba-palestinienne': ['intitle:"طبخة المقلوبة Maqluba.jpg"', 'intitle:"طبخة المقلوبة Maqluba (cropped).jpg"', 'intitle:"Maqluba.jpg"'],
  'il-dinner-musakhan-palestinien': ['intitle:"Mussakhan.jpg"', 'intitle:"Musakhan.jpg"', 'intitle:"مسخن فلسطيني- قراوة بني حسان.jpg"'],
  'il-dinner-mujaddara': ['intitle:"Mujaddara Palestinian.jpg"', 'intitle:"Liat Portal for Foodie Disorder - Mujaddara.jpg"', 'intitle:"Liat Portal for Foodie Disorder - Easy lunch with grilled chicken, mujaddara, and Israeli salad.jpg"'],
  'il-dinner-shakshuka-soir': ['intitle:"Shakshuka 011.jpg"', 'intitle:"PikiWiki Israel 55709 shakshuka .jpg"', 'intitle:"Shakshuka (Unsplash).jpg"'],
  'il-dinner-sabich-assiette': ['intitle:"Sabich.jpg"', 'intitle:"Liat Portal for Foodie Disorder - Open sabich (personal variation).jpg"', 'intitle:"Clyhell6948.JPG"'],
  'il-dinner-falafel-houmous': ['intitle:"Palestinianbreakfastfalafel.jpg"', 'intitle:"Falafel with Hummus.jpg"', 'intitle:"95875 jaffa dish of hummus PikiWiki Israel.jpg"'],
  'il-dinner-shawarma': [
    'intitle:"Shwarma A non-vegetarian option to Falafel, mainly as lunch. Shwarma is small slices of chicken, lamb, or beef, served with pita bread, salad, hummus, tahini sauce, pickles, and chips.jpg"',
    'intitle:"Shawarma in Humous (8046837562).jpg"',
  ],
  // Russie : fichiers Commons contrôlés visuellement. Ces titres exacts
  // couvrent les spécialités que la recherche générale ou cyrillique ne
  // retrouve pas de façon fiable; sept proxys de plat fini sont documentés
  // lorsque Commons ne possède pas encore la recette russe exacte.
  'ru-breakfast-blini': ['intitle:"Русские дрожжевые блины 2H1A4371WI.jpg"'],
  'ru-breakfast-oladi': ['intitle:"Oladyi Buckwheat2.jpg"'],
  'ru-breakfast-grechnevaya-kasha': ['intitle:"Гречневая каша.jpg"'],
  'ru-breakfast-gurievskaya-kasha': ['intitle:"Gurievskaya porridge photo 05-2017" filetype:bitmap'],
  'ru-breakfast-mannaya-kasha': ['intitle:"Манна каша - 20250808 182334.jpg"'],
  'ru-breakfast-risovaya-kasha': ['intitle:"Risengroed.jpg"'],
  'ru-breakfast-perlovaya-kasha': ['intitle:"Ohraryynipuuro.jpg"'],
  'ru-breakfast-krupenik': ['intitle:"Pierog gryczany galezowski.jpg"'],
  'ru-breakfast-drachena': ['intitle:"Parmesan souffle omelette - Café des Couleurs 2025-04-03.jpg"'],
  'ru-breakfast-yaichnitsa': ['intitle:"Fried eggs, Rostov-on-Don, Russia.jpg"'],
  'ru-breakfast-buterbrod-seldi': ['intitle:"Herring sandwich - Silakkavoileipä C IMG 2824.JPG"'],
  'ru-breakfast-kalitki': ['intitle:"Национальное карельские блюдо - калитки.jpg"'],
  'ru-breakfast-shangi': ['intitle:"Shangi.JPG"'],
  'ru-breakfast-pirozhki-kapusta': ['intitle:"Pirozki Chervonoarmijsk (2).JPG"'],
  'ru-lunch-rassolnik-leningradskiy': ['intitle:"Рассольник по-ленинградски.JPG"'],
  'ru-lunch-solyanka-myasnaya': ['intitle:"Солянка мясная 01.jpg"'],
  'ru-lunch-okroshka-kvas': ['intitle:"Kvass-okroshka.jpg"'],
  'ru-lunch-botvinya': ['intitle:"Rūgštynių šaltibarščiai.JPG"'],
  'ru-lunch-gribnoy-sup': ['intitle:"Грибной суп.jpg"'],
  'ru-lunch-golubtsy': ['intitle:"Golubtsi in a restaurant.jpg"'],
  'ru-lunch-grechka-kupecheski': ['intitle:"Grechka.jpg"'],
  'ru-lunch-kulebyaka-ryba': ['intitle:"Salmon Kulebyaka (10501122185).jpg"'],
  'ru-lunch-rasstegai': ['intitle:"Russian Rasstegai with Fish.jpg"'],
  'ru-lunch-ryba-marinad': ['intitle:"Ryba po grecku (Poznan) Wigilia 2017.jpg"'],
  'ru-dinner-chtchi': ['intitle:"Щи зимние.jpg"'],
  'ru-dinner-rassolnik': ['intitle:"Rassolnik.jpg"'],
  'ru-dinner-solianka': ['intitle:"Soljanka food 05.jpg"'],
  'ru-dinner-pelmeni-siberiens': ['intitle:"Siberian Pelmeni.png"'],
  'ru-dinner-manty-volga': ['intitle:"Домашние манты 22.05.2021.JPEG"'],
  'ru-dinner-goloubtsy': ['intitle:"Golubtsy kubis gulung 1.jpg"'],
  'ru-dinner-sarrasin-marchand': ['intitle:"Grechka.jpg"'],
  'ru-dinner-gratin-pommes-terre': ['intitle:"Potato casserole.jpg"'],
  'ru-dinner-chou-braise': ['intitle:"Khlebosol 1.jpg"'],
  'ru-dinner-rybnik-pomor': ['intitle:"Fish pie.JPG"'],
  'ru-dinner-macaronis-marine': ['intitle:"Макароны по-флотски.JPG"'],
  'ru-dinner-kotlety-maison': ['intitle:"Котлеты.jpg"'],
  'ru-snack-blini-leves': ['intitle:"Русские дрожжевые блины 2H1A4371WI.jpg"'],
  'ru-snack-bubliki': ['intitle:"Bublik and sushki.jpg"'],
  'ru-snack-zrazy-pomme-terre': ['intitle:"Українські зрази.jpg"'],
  'ru-snack-rasstegai': ['intitle:"Russian Rasstegai with Fish.jpg"'],
  'ru-snack-shangi': ['intitle:"Shangi.JPG"'],
  'ru-snack-kalitki': ['intitle:"Национальное карельские блюдо - калитки.jpg"'],
  'ru-dessert-ptichye-moloko': ['intitle:"Bird\'s milk cake - tort ptichye moloko.jpg"'],
  'ru-dessert-zefir': ['intitle:"Зефир бело-розовый.jpg"'],
  'ru-dessert-pryanik-toula': ['intitle:"Пряник Тульский.jpg"'],
  'ru-dessert-sharlotka': ['intitle:"Шарлотка.JPG"'],
  'ru-dessert-kasha-guryev': ['intitle:"Gurievskaya porridge photo 05-2017" filetype:bitmap'],
  'ru-dessert-kissel': ['intitle:"Plum kissel in a bowl.jpg"'],
  // Fichiers Commons nommés explicitement pour les préparations brésiliennes
  // dont les recherches générales renvoient trop souvent des ingrédients bruts.
  'br-breakfast-tapioca': [
    'intitle:"Tapioca Brasil.jpg"',
    'intitle:"Tapioca com nutella.jpg"',
    'intitle:"Tapioca de trancoso 2.jpg"',
  ],
  'br-breakfast-cuscuz-arroz': [
    'intitle:"Cuscuz nordestino.jpg"',
    'intitle:"Cuscuz nordestino (77719).jpg"',
    'intitle:"Cuscuz nordestino (74307).jpg"',
  ],
  // « Mané pelado » est le nom régional du gâteau brésilien de macaxeira.
  'br-breakfast-bolo-macaxeira': [
    'intitle:"Mané pelado cake.jpg"',
  ],
  'br-breakfast-broa-fuba': [
    'intitle:"Broa de Fubá @ SL Café (6879095574).jpg"',
    'intitle:"Brôa brasileira.JPG"',
    'intitle:"Broinha de fubá.jpg"',
  ],
  'br-breakfast-mingau-fuba': [
    'intitle:"Angu à mineira.jpg"',
  ],
  'br-breakfast-mingau-tapioca': [
    'intitle:"Tapioca Pudding.jpg" "warm coconut milk"',
  ],
  'br-breakfast-macaxeira': [
    'intitle:"Boiled cassava (mandioca) from Ruiz de Montoya, Misiones, Argentina.jpg"',
  ],
  'br-breakfast-inhame': [
    'intitle:"Boiled Yam with Egg Source.jpg"',
    'intitle:"Boiled yam with pepper sauce.jpg"',
    'intitle:"Boiled yam and plantain.jpg"',
  ],
  'br-breakfast-banana-terra': [
    'intitle:"Assis Lima Banana Frita RioBranco AC (25990991657).jpg"',
  ],
  'br-breakfast-crepioca': [
    'intitle:"Tapioca Brasil.jpg"',
    'intitle:"Tapioca com nutella.jpg"',
    'intitle:"Tapioca de trancoso 2.jpg"',
  ],
  'br-breakfast-pamonha-salgada': [
    'intitle:"Pamonha, prato típico da culinária brasileira.jpg"',
    'intitle:"Pamonha, prato típico brasileiro.jpg"',
    'intitle:"Pamonha (unwrapped).jpg"',
  ],
  'br-breakfast-angu-mineiro': [
    'intitle:"Angu à mineira.jpg"',
  ],
  'br-breakfast-acai-tigela': [
    'intitle:"Açai naTigela 1.jpg"',
    'intitle:"Açai naTigela 2.jpg"',
    'intitle:"Açai naTigela 3.jpg"',
  ],
  'br-breakfast-biscoito-polvilho': [
    'intitle:"Biscoito de Polvilho.jpg"',
    'intitle:"Biscoito de Polvilho (20221865753).jpg"',
  ],
  'br-lunch-frango-quiabo': [
    'intitle:"Almoço em Ouro Preto.jpg"',
  ],
  'br-lunch-barreado': [
    'intitle:"Barreado.jpg"',
    'intitle:"Barreado 2.jpg"',
  ],
  'br-lunch-moqueca-baiana': [
    'intitle:"Moqueca de Cação.jpg"',
    'intitle:"Moqueca.jpg"',
    'intitle:"Moqueca Bahiana (232340163).jpeg"',
  ],
  'br-lunch-cuscuz-paulista': [
    'intitle:"Cuscuz paulista.jpg"',
    'intitle:"CuscuzPaulista.jpg"',
    'intitle:"Cuscuz paulista 2.jpg"',
  ],
  'br-lunch-moqueca-capixaba': [
    'intitle:"Moqueca Capixaba na Panela de Barro.jpg"',
  ],
  'br-dinner-moqueca-capixaba': [
    'intitle:"Moqueca Capixaba na Panela de Barro.jpg"',
  ],
  'br-lunch-vatapa-baiano': [
    'intitle:"Vatapá.jpg"',
  ],
  'br-dinner-vatapa-baiano': [
    'intitle:"Vatapá.jpg"',
  ],
  'br-lunch-arroz-cuxa': [
    'intitle:"Arroz de cuxá.jpg"',
  ],
  'br-dinner-arroz-cuxa': [
    'intitle:"Arroz de cuxá.jpg"',
  ],
  'br-lunch-maria-isabel': [
    'intitle:"Maria-Isabel-Piauí.jpg"',
  ],
  'br-dinner-maria-isabel': [
    'intitle:"Maria-Isabel-Piauí.jpg"',
  ],
  // Aucun fichier libre ne documente encore le rubacão sous ce nom. Le baião
  // photographié repose sur la même assiette de riz et haricots et constitue
  // le substitut visuel le plus fidèle disponible sur Commons.
  'br-lunch-rubacao': [
    'intitle:"Baião de dois com linguiça.jpg"',
  ],
  'br-dinner-rubacao-paraibano': [
    'intitle:"Baião de dois com linguiça.jpg"',
  ],
  'br-lunch-pirarucu-casaca': [
    'intitle:"Assis Lima Pirarucu A Casaca RioBranco AC 4 (26992952478).jpg"',
  ],
  'br-dinner-galinhada-goiana': [
    'intitle:"Galinhada com pequi.jpg"',
  ],
  'br-dinner-ensopado-mandioca': [
    'intitle:"Mandioca com carne bovina em Telêmaco Borba.jpg"',
    'intitle:"Vaca atolada (6413068449).jpg"',
  ],
  'br-lunch-escondidinho': [
    'intitle:"Escondidinho de carne seca.jpg"',
  ],
  'br-dinner-escondidinho': [
    'intitle:"Escondidinho de carne seca.jpg"',
  ],
  'br-dinner-bobo-baiano': [
    'intitle:"Bobó de camarão.jpg"',
    'intitle:"Bobo a Dish from Brazil.JPG"',
    'intitle:"Assis Lima Bobo de Camarãol RioBranco (26992971238).jpg"',
  ],
  'br-dinner-caldeirada-amazonica': [
    'intitle:"Caldeirada de tambaqui.jpg"',
    'intitle:"Caldeirada Paraense.jpg"',
    'intitle:"AnaClaudiaJatahy Calderada de Pirarucu Tefe AM (40811631914).jpg"',
  ],
  'br-dinner-tucupi-jambu': [
    'intitle:"Pato no Tucupi (2113297642).jpg"',
    'intitle:"BrunaBrandao Pato no Tucupi Belem PA (26185651117).jpg"',
  ],
  'br-dinner-caruru-baiano': [
    'intitle:"Caruru.jpg"',
  ],
  'br-dinner-virado-paulista': [
    'intitle:"Virado a paulista.jpg"',
  ],
  'br-lunch-pato-tucupi': [
    'intitle:"Pato no Tucupi (2113297642).jpg"',
    'intitle:"BrunaBrandao Pato no Tucupi Belem PA (26185651117).jpg"',
  ],
  'br-lunch-carne-sol-macaxeira': [
    'intitle:"Carne de sol, macaxeira e cebola - Bonsucesso Rio de Janeiro.jpg"',
  ],
  'br-dinner-peixe-na-telha': [
    'intitle:"Flávio André Pintado na Telha sopa Paraguaia Chipa Aquidauana MS (27098058408).jpg"',
  ],
  'br-dinner-baiao-de-dois': [
    'intitle:"Baião de dois.jpg"',
    'intitle:"Baião de dois com pimenta biquinho.jpg"',
    'intitle:"Baião de dois com linguiça.jpg"',
  ],
  'br-snack-bolinho-bacalhau': [
    'intitle:"Bolinho de Bacalhau.jpg"',
    'intitle:"Bolinho de bacalhau da vovó (16079982696).jpg"',
    'intitle:"Bolinhos de bacalhau.jpg"',
  ],
  'br-snack-coxinha': [
    'intitle:"Uma coxinha.jpg"',
    'intitle:"Coxinha!.jpg"',
  ],
  'br-dessert-brigadeiro': [
    'intitle:"BrigadeiroBrazil.jpg"',
    'intitle:"Brigadeiro brasileiro.jpg"',
    'intitle:"Brigadeiros of Brazil.jpg"',
  ],
  'br-dessert-beijinho': [
    'intitle:"Beijinho o Doce Mais Querido.jpg"',
    'intitle:"Docinho de festa.jpg"',
  ],
  'br-dessert-curau': [
    'intitle:"Canjica1.jpg"',
  ],
  'br-dessert-pacoca': [
    'intitle:"Paçoca grande.jpg"',
    'intitle:"Paçoca S (119399301).jpeg"',
    'intitle:"Doce Paçoca.jpg"',
  ],
  'in-breakfast-bedmi-puri': [
    'intitle:"Bedmi Aloo and Nagori Halwa.JPG"',
  ],
  'in-lunch-sambar-sadam': [
    'intitle:"An Aesthtic Rice with Dal sambar.jpg"',
    'intitle:"Rice with Onion Sambar in stainless steel lunch plate.jpg"',
    'intitle:"Lunch In Progress - Rice mixed with onion sambar.jpg"',
  ],
  'in-lunch-assamese-khar': [
    'intitle:"Khar of Assam.jpg"',
  ],
  'in-dinner-makhani-delhi': [
    'intitle:"Chicken makhani.jpg"',
    'intitle:"Murgh Makhani (Butter Chicken) 2 (8925280003).jpg"',
    'intitle:"Murgh Makhani (Butter Chicken) (8039245631).jpg"',
  ],
  'in-dinner-meen-molee': [
    'intitle:"Fish Moilee"',
    'intitle:"Fish moilee moily molee"',
  ],
  'in-dinner-salan-hyderabad': [
    'intitle:"Mirchi ka salan"',
    'intitle:"Hyderabadi Hari Mirchi Ka Salan"',
    'intitle:"Baghare Baingan"',
  ],
  'in-dinner-sambar-tamil': [
    'intitle:"Kerala Sambar.jpg"',
    'intitle:"Sambar 4.jpg"',
    'intitle:"Lady\'s finger Sambar for lunch.jpg"',
  ],
  'in-dinner-gongura-andhra': [
    'intitle:"Guntur Gongura Tomato Curry FoodBells of WELLBELLS Guntur Andhra.jpg"',
    'intitle:"Steamed Rice with Gongura chicken.jpg"',
    'intitle:"Gongura recipe.jpg"',
  ],
  'in-dessert-sandesh': [
    'intitle:"Bengali Sweet dish (Sandesh).JPG"',
    'intitle:"Sandesh or Sondesh.jpg"',
    'intitle:"Nolen Gurer Sandesh Kolkata - West Bengal - DSC 0043.jpg"',
  ],
  'in-dessert-kheer': [
    'intitle:"Chahao kheer.jpg"',
    'intitle:"Rice Kheer-Payash, Kolkata - West Bengal - DSC 0017.jpg"',
    'intitle:"Shevaya or Seviyan or Vermicelli Kheer with dryfruits.jpg"',
  ],
  'in-dessert-payasam': [
    'intitle:"Payasam Kheer Indian Sweets.jpg"',
    'intitle:"Rice pudding also called payasam or kheer.jpg"',
    'intitle:"Payasam (17144237492).jpg"',
  ],
  'it-maritozzo': [
    'intitle:"Maritozzo con la panna"',
    'intitle:"Maritozzo da Iginio Massari"',
    'intitle:"Maritozzo da Monopoli"',
  ],
  'it-graffa': ['intitle:"Graffe napoletane"'],
  'it-bombolone': [
    'intitle:"Bombolone.jpg"',
    'intitle:"Bombolone impiattato.jpg"',
  ],
  // Aucun fichier Commons n'est titré exactement en italien. Ces sources
  // libres montrent sans ambiguïté les plats finis correspondants.
  'it-pane-burro-marmellata': [
    'intitle:"A modest breakfast at a London hotel. Toast with strawberry jam"',
  ],
  'it-veneziana': ['intitle:"Veneziana.jpg"'],
  'it-ciambella-romagnola': ['intitle:"Ciambella Romagnola Forli.jpg"'],
  'it-torta-paradiso': ['intitle:"Torta del Paradiso.jpg"'],
  'it-focaccia-genovese': ['intitle:"Focaccia genovese.JPG"'],
  'it-spaghetti-aglio-olio': ['intitle:"Spaghetti aglio olio e peperoncino by matsuyuki retouched"'],
  'it-pasta-pomodoro': ['intitle:"Pasta al pomodoro 2.jpg"'],
  'it-risotto-funghi': ['intitle:"Risotto ai funghi porcini.JPG"'],
  'it-risi-bisi': ['intitle:"Risi e bisi.JPG"'],
  'it-pasta-fagioli': ['intitle:"Pasta e fagioli rapida.jpg"'],
  'it-piadina-romagnola': ['intitle:"Piadina prosciutto e Asiago DOP 2.jpg"'],
  'it-plumcake-yogurt': [
    'intitle:"Healthy Apple-Yoghurt cake.jpg"',
    'intitle:"Healthy Apple-Yoghurt cake - 49859619896.jpg"',
    'intitle:"Earl Grey Tea Greek Yogurt Cake.jpg"',
  ],
  'it-polenta-latte': [
    'intitle:"Morokila Baleike.jpg"',
    'intitle:"Cornmeal mush.jpg"',
  ],
  'it-crostata': [
    'intitle:"Crostata.jpg"',
    'intitle:"Crostata1.jpg"',
    'intitle:"Crostate di vari gusti a Bologna"',
  ],
  'it-dinner-canederli': [
    'intitle:"Speckknödel gemischter Salat"',
  ],
  'it-dinner-ossobuco': ['intitle:"Ossobuco with boiled potatoes.jpg"'],
  'it-dinner-brasato-barolo': [
    'intitle:"Brasato al sugo.JPG"',
    'intitle:"Brasato al barolo 2.jpg"',
  ],
  'it-dinner-frico': ['intitle:"Fricoepolenta.jpg"'],
  'it-dinner-malloreddus': ['intitle:"Sardo Cucina, Fitzrovia, London (5147126888)"'],
  'it-dinner-arrosticini': ['intitle:"Arrosticini 02.jpg"'],
  'it-dinner-pollo-cacciatora': ['intitle:"Chicken cacciatore (cropped).jpg"'],
  'it-dinner-porchetta-ariccia': ['intitle:"Panino con porchetta di Ariccia.jpg"'],
  'it-dinner-peposo-impruneta': ['intitle:"Peposo.jpg"'],
  'it-dinner-caponata': [
    'intitle:"Caponata nissena"',
    'intitle:"Sicilian caponata"',
    'intitle:"Caponata (23791306323)"',
  ],
  'it-snack-arancini': [
    'intitle:"Arancino Siciliano .jpg"',
  ],
  'it-snack-suppli': ['intitle:"Supplì al telefono.jpg"'],
  'it-snack-panzerotti': ['intitle:/^Panzerotti Pugliesi\\.jpg$/'],
  'it-snack-schiacciata': ['intitle:"Focaccia o schiacciata di patate.jpg"'],
  'it-snack-tigelle': ['intitle:"Tigelle of Modena.JPG"'],
  'it-snack-panelle': [
    'intitle:"Panelle in Caltanissetta"',
    'intitle:"Pane e panelle.jpg"',
  ],
  'it-dessert-tiramisu': ['intitle:"Treviso tiramisù.jpg"'],
  'it-dessert-seadas': ['intitle:"SeadasCA.jpg"'],
  'it-dessert-bonet': ['intitle:/^Bonet\\.jpg$/'],
  'it-dessert-cassata': ['intitle:"Cassata siciliana 🇮🇹 Catania.jpg"'],
  'it-dessert-sbrisolona': ['intitle:"Sbrisolona (cropped).jpg"'],
  'jp-ochazuke': ['intitle:ochazuke', 'intitle:chazuke', 'ochazuke'],
  'jp-okayu': ['intitle:"rice porridge" Japanese', 'Japanese rice porridge', 'okayu rice porridge', 'お粥 梅干し'],
  'jp-onigiri-asa': ['onigiri'],
  'jp-tamago-kake-gohan': ['tamago kake gohan', 'Japanese egg rice'],
  'jp-natto-gohan': ['natto rice', 'natto gohan'],
  'jp-asa-misoshiru-set': ['Japanese breakfast miso soup', 'Japanese breakfast'],
  'jp-tamagoyaki-teishoku': ['intitle:tamagoyaki', 'Japanese rolled omelette', 'だし巻き卵', '卵焼き'],
  'jp-shokupan-toast': ['Japanese thick toast', 'Japanese breakfast toast', 'ogura toast', 'shokupan'],
  'jp-asa-donburi': ['donburi Japanese rice bowl'],
  'jp-yaki-onigiri': ['yaki onigiri', 'grilled onigiri'],
  'jp-asa-zosui': ['zosui', 'Japanese rice soup'],
  'jp-mugitoro-gohan': ['麦とろご飯', 'mugitoro gohan', 'barley rice grated yam', 'tororo barley rice'],
  'jp-tofu-asa-bowl': ['tofu donburi', 'Japanese tofu rice bowl', 'tofu ankake don', 'tofu bowl Japanese'],
  'jp-yakizakana-choshoku': ['Japanese grilled fish breakfast', 'yakizakana'],
  'jp-asa-sando': ['Japanese sando sandwich', 'Japanese sandwich'],
  'jp-asa-maze-gohan': ['wakame gohan', 'hijiki gohan', 'gomoku gohan', 'mazegohan Japanese food'],
  'jp-asa-gohan-garniture': ['Japanese rice bowl toppings', 'Japanese rice bowl'],
  'jp-asa-udon': ['intitle:"kake udon"', 'かけうどん', 'udon soup Japanese'],
  'jp-asa-soba': ['hot soba soup Japanese', 'kake soba', 'soba noodle soup'],
  'jp-asa-kobachi-set': ['washoku breakfast set', 'Japanese breakfast set meal tofu', 'Japanese breakfast small dishes', 'Japanese tofu rice breakfast'],
  'jp-hiru-donburi': ['donburi Japanese rice bowl'],
  'jp-kare-raisu': ['Japanese curry rice', 'kare raisu'],
  'jp-yakisoba': ['yakisoba'],
  'jp-yakiudon': ['yaki udon'],
  'jp-chahan': ['chahan Japanese fried rice', 'Japanese fried rice'],
  'jp-omurice': ['omurice'],
  'jp-obento-maison': ['Japanese bento'],
  'jp-zaru-soba-complet': ['zaru soba served', 'cold soba bamboo tray', 'ざるそば', 'zaru soba'],
  'jp-kake-udon': ['intitle:"kake udon"', 'kake udon', 'かけうどん', 'udon broth Japanese'],
  'jp-somen-hiyashi': ['hiyashi somen', 'somen noodles Japanese food', 'そうめん 料理', 'somen summer noodle bowl'],
  'jp-onigirazu': ['intitle:onigirazu', 'intitle:おにぎらず', 'onigirazu rice sandwich', 'Japanese rice sandwich nori'],
  'jp-wafu-pasta': ['wafu mushroom spaghetti', 'mentaiko spaghetti', 'tarako spaghetti', 'shirasu pasta', 'Japanese soy sauce pasta'],
  'jp-doria': ['Japanese rice doria food', 'Japanese doria'],
  'jp-nikomi-udon': ['nikomi udon', 'udon hot pot'],
  'jp-taco-rice': ['Okinawa taco rice', 'taco rice Japanese'],
  'jp-soboro-don': ['tori soboro don', 'soboro rice bowl', 'sanshoku don', 'three color rice bowl Japanese', 'minced chicken rice bowl Japanese'],
  'jp-takikomi-gohan': ['takikomi gohan served', 'takikomi gohan bowl', '炊き込みご飯', 'gomoku gohan', 'kayaku gohan'],
  'jp-hiyashi-chuka': ['hiyashi chuka'],
  'jp-rice-burger': ['Japanese rice burger', 'MOS rice burger', 'rice bun burger', 'rice hamburger Japanese'],
  'jp-soup-curry': ['Japanese soup curry', 'Hokkaido soup curry'],
  'jp-yosenabe': ['intitle:yosenabe', 'nabe Japanese hot pot', 'Japanese mixed hot pot'],
  'jp-chikuzenni': ['筑前煮', 'gameni Japanese', 'Japanese simmered chicken root vegetables', 'nimono chicken vegetables'],
  'jp-teriyaki-tsukune': ['teriyaki tsukune', 'tsukune teriyaki sauce', 'Japanese chicken meatballs', 'tsukune'],
  'jp-shogayaki-patties': ['shogayaki', 'Japanese ginger pork'],
  'jp-hoiru-yaki': ['鮭のホイル焼き', 'ホイル焼き 魚', 'salmon baked in foil', 'fish en papillote'],
  'jp-shioyaki-teishoku': ['shioyaki', 'Japanese grilled fish'],
  'jp-tatsuta-age-sakana': ['deep fried mackerel Japanese', 'fried mackerel Japanese', 'saba tatsuta age', 'Japanese fried fish'],
  'jp-hambagu': ['Japanese hambagu', 'hamburg steak Japanese'],
  'jp-mabo-tofu': ['Japanese mapo tofu', 'mabo dofu'],
  'jp-nikujaga': ['nikujaga'],
  'jp-chanchan-yaki': ['ちゃんちゃん焼き', '鮭 ちゃんちゃん焼き', 'salmon miso cabbage Japanese', 'Hokkaido salmon cabbage'],
  'jp-sukiyaki-fu': ['sukiyaki'],
  'jp-oden': ['oden Japanese food'],
  'jp-gyoza': ['gyoza Japanese'],
  'jp-okonomiyaki': ['okonomiyaki'],
  'jp-tonjiru-teishoku': ['tonjiru', 'pork miso soup Japanese'],
  'jp-nanbanzuke': ['aji nanbanzuke', '南蛮漬け 魚', 'nanban zuke fish', 'Japanese fish escabeche', 'Japanese marinated fried fish'],
  'jp-ankake-don': ['ankake don', 'chukadon', '中華丼', 'ankake rice bowl', 'Japanese rice bowl thick sauce'],
  'jp-yasai-itame': ['野菜炒め', 'yasai itame Japanese', 'Japanese vegetable stir fry'],
  'jp-mushi-yaki': ['intitle:tsukune', 'tsukune Japanese', 'Japanese chicken meatballs'],
  'dz-couscous': [
    'intitle:"Couscous (Algérie, lieu exact non précisé)"',
    'intitle:"Liat Portal for Foodie Disorder - Algerian Couscous with Vegetables"',
    'intitle:"Liat Portal for Foodie Disorder - Algerian couscous with vegetable soup and chicken"',
    'intitle:"Liat Portal for Foodie Disorder - Algerian couscous with seasonal vegetables"',
    'intitle:"Algerian couscous from Kabylia"',
  ],
  'dz-dinner-couscous': [
    'intitle:"Couscous (Algérie, lieu exact non précisé)"',
    'intitle:"Liat Portal for Foodie Disorder - Algerian Couscous with Vegetables"',
    'intitle:"Liat Portal for Foodie Disorder - Algerian couscous with vegetable soup and chicken"',
    'intitle:"Liat Portal for Foodie Disorder - Algerian couscous with seasonal vegetables"',
    'intitle:"Algerian couscous from Kabylia"',
  ],
  'dz-harcha': ['intitle:"Harcha Mbesses galette de semoule algérienne"'],
  'dz-khobz-eddar': ['intitle:"KHOBZ EDDAR (3308926820)"'],
  'dz-baghrir': ['intitle:"Baghrir avec sucre 2"', 'intitle:"Baghrir 1"', 'intitle:"Baghrir avec miel"'],
  'dz-tamina': ['intitle:Tamena'],
  // Rouina est aussi un nom régional de la bsissa. Ces requêtes verrouillent
  // deux plats servis distincts et écartent les étals/sachets de la catégorie.
  'dz-rouina': ['intitle:"Bsissa بسيسة"'],
  'dz-bsissa': ['intitle:"Bssissa.jpg"'],
  // Le cadrage extrait ne montre que l'assida servie, sans table ni décor annexe.
  'dz-assida': ['intitle:"Assida 2 (cropped)"'],
  'dz-chakchouka': ['intitle:"Artisants Algérie 02"'],
  'dz-mhajeb': ['intitle:Mhajeb1', 'intitle:"محاجب"', 'محاجب الجزائر'],
  'dz-snack-mhadjeb': ['intitle:Mhajeb1', 'intitle:"محاجب"', 'محاجب الجزائر'],
  'dz-dinner-mahjouba': ['intitle:Mhajeb1'],
  'dz-rfiss-constantinois': ['intitle:rfiss'],
  'dz-dessert-rfiss-constantinois': ['intitle:rfiss'],
  'dz-hmiss': ['intitle:"Plat de hmiss"', 'intitle:Hmisalgerien', 'intitle:Hmisss'],
  'dz-doubara': ['intitle:DobaraAlgerienne', 'intitle:"Doubara Biskriya"'],
  'dz-dinner-doubara': ['intitle:DobaraAlgerienne', 'intitle:"Doubara Biskriya"'],
  'dz-foul': ['intitle:"Cooked Fava beans"'],
  'dz-mesfouf': ['intitle:"Algerian Masfouf"', 'intitle:Mesfoufalgerien3', 'intitle:Mesfoufalgerien2'],
  'dz-mchewcha': ['intitle:Tahboult 12793095414', 'Tahboult ntmelaline', 'intitle:Tahboult'],
  'dz-rechta': ['intitle:Rechtax', 'intitle:Rechtarouge', 'intitle:Rechtaalgeroise'],
  'dz-dinner-rechta': ['intitle:Rechtax', 'intitle:Rechtarouge', 'intitle:Rechtaalgeroise'],
  'dz-chakhchoukha': ['intitle:"Algerian Chakhchoukha"', 'intitle:Chakhchoukhah', 'intitle:"شخشوخة بسكرية"'],
  'dz-dinner-chakhchoukha': ['intitle:"Algerian Chakhchoukha"', 'intitle:Chakhchoukhah', 'intitle:"شخشوخة بسكرية"'],
  'dz-trida': ['intitle:Trida-Algerienne'],
  'dz-dinner-trida': ['intitle:Trida-Algerienne'],
  'dz-tlitli': ['intitle:Montlitli'],
  'dz-dinner-tlitli': ['intitle:Montlitli'],
  'dz-berkoukes': ['intitle:Berkoukes'],
  'dz-dinner-berkoukes': ['intitle:Berkoukes'],
  'dz-tikourbabine': ['intitle:"Taasbante.JPG"'],
  'dz-dinner-tikourbabine': ['intitle:"Taasbante.JPG"'],
  'dz-chorba-frik': ['intitle:"Chorba frik algerienne"'],
  'dz-dinner-chorba-frik': ['intitle:"Chorba frik algerienne"'],
  'dz-harira-tlemcen': ['intitle:"Harira d\'aflou"', 'intitle:"Harira oranaise"'],
  'dz-dinner-harira': ['intitle:"Harira d\'aflou"', 'intitle:"Harira oranaise"'],
  // Aucune dolma qarnoun algérienne libre n'est indexée : ce plat fini neutre
  // montre clairement des artichauts farcis à la viande.
  'dz-dolma-qarnoun': ['intitle:"Stuffed artichokes" Continentaleurope'],
  // La famille dîner couvre plusieurs légumes : cette dolma de poivron/courge
  // est identifiée explicitement comme plat algérien sur Commons.
  'dz-dinner-dolma': ['intitle:"Dolma felfel ou karaa"'],
  'dz-mtewem': ['intitle:Mtewemalgerois', 'intitle:Mtewemsauce'],
  'dz-dinner-mtewem': ['intitle:Mtewemalgerois', 'intitle:Mtewemsauce'],
  'dz-tajine-zitoune': ['intitle:"Tajine-zitoune-dzairi"', 'intitle:"Tagine aux olives algérien"'],
  'dz-dinner-tajine-zitoune': [
    'intitle:"Tajine-zitoune-dzairi"',
    'intitle:"Tagine aux olives algérien"',
    'intitle:Tajinezitounepoulet',
  ],
  // Aucun kebda mchermla algérien libre n'est indexé : ce proxy culinaire
  // montre un vrai foie d'agneau aux oignons, dressé et prêt à servir.
  'dz-kebda-mchermla': ['intitle:"Lamb\'s fry.jpg"'],
  // La source algérienne montre un plat fini de sardines, sans étape de
  // friture ni papier absorbant.
  'dz-sardines-farcies': ['intitle:"Plats Algeriens (3) Sardines"'],
  // Cette grande assiette finie photographiée à Oran réunit poissons,
  // crevettes et calamars et couvre proprement toutes les variantes de la famille.
  'dz-dinner-hout-dersa': ['intitle:"20180414 122857 HDRORAN"'],
  'dz-zviti': ['intitle:"زفيطي وشخشوخة في مطعم بسطيف"'],
  // Commons n'indexe pas encore le tajine el khoukh : ces galettes de pomme
  // de terre finies, au titre neutre, en montrent proprement l'élément central.
  'dz-tajine-el-khoukh': ['intitle:"Potato Cutlets.JPG"'],
  // Cette yahni algérienne est le plat libre fini le plus proche de la sfiria :
  // boulettes de volaille, sauce claire et dressage domestique algérien.
  'dz-dinner-sfiria': ['intitle:"Yahni algérien.jpg"'],
  // Commons ne propose aucune loubia algérienne. Cette loubia maghrébine
  // partagée montre exactement le ragoût de haricots, viande et persil servi.
  'dz-dinner-loubia': ['intitle:"مرقة لوبيا"'],
  'dz-lham-lahlou': ['intitle:"Lham lahlou algerien"'],
  'dz-dinner-lham-lahlou': ['intitle:"Lham lahlou algerien"'],
  'dz-chtitha-djej': ['intitle:Chtitha1', 'intitle:Chtitha2'],
  // Source exacte de pommes de terre en dersa, servies dans leur sauce.
  'dz-chtitha-batata': ['intitle:"Dersa sauce with potatoes"'],
  'dz-dinner-chtitha': ['intitle:Chtitha1', 'intitle:Chtitha2'],
  'dz-garantita': ['intitle:"Plats Algeriens (4) karantika"'],
  'dz-snack-garantita': ['intitle:"Plats Algeriens (4) karantika"'],
  'dz-dinner-karantika': ['intitle:"Plats Algeriens (4) karantika"'],
  'dz-bourek-annabi': ['intitle:Bourekalgerien', 'intitle:"Bourek algérien"'],
  'dz-snack-bourek': ['intitle:Bourekalgerien', 'intitle:"Bourek algérien"'],
  'dz-snack-coca': ['intitle:"Coca argelina"'],
  'dz-snack-maakouda': ['intitle:Maakouda'],
  'dz-sfenj': [
    'intitle:"Sfenj sprinkled with sugar and served on a plate"',
  ],
  'dz-snack-sfenj': [
    'intitle:"Sfenj sprinkled with sugar and served on a plate"',
  ],
  'dz-snack-baghrir': ['intitle:"Baghrir avec sucre 2"', 'intitle:"Baghrir 1"', 'intitle:"Baghrir avec miel"'],
  'dz-snack-msemen': ['intitle:"Smen msemmen"', 'intitle:Msemmen'],
  'dz-snack-kesra': ['intitle:"Kesra algérienne"'],
  'dz-snack-bradj': ['intitle:"Mbardja patisserie algerienne"', 'intitle:Bradje'],
  'dz-dessert-makroud': [
    'intitle:"Makrout Qalb Elouz Algérien"',
    'intitle:"Makrout prestige gâteau algérien"',
  ],
  'dz-dessert-baklawa': ['intitle:"Algerian Baklawa"'],
  // Commons ne propose pas encore de kalb el louz algérien isolé sans dattes.
  // Ces basboussa/harissa de semoule au sirop sont ses équivalents visuels exacts.
  'dz-dessert-kalb-el-louz': [
    'intitle:"Basboosa.jpg"',
    'intitle:"Basboussa - harisa - بسبوسة photo2"',
  ],
  'dz-dessert-zlabia': ['intitle:زلابيةالجزائر'],
  'dz-dessert-griwech': ['intitle:"Griwech dessert"'],
  'dz-dessert-tcharek': ['intitle:"Tcharek el ariane (algerian pastry)"'],
  'dz-dessert-samsa': ['intitle:"Samsa (gâteau)"'],
  'dz-dessert-tamina': ['intitle:Tamena'],
  // Aucun mhalbi algérien libre n'est indexé sur Commons. Cette mhalabia au
  // titre neutre montre directement la famille de crème lactée servie en coupe.
  'dz-dessert-mhalbi': ['intitle:"Creamy Mhalabia Desserts"'],
}

const negativeContent = /aircraft|airbus|boeing|airport|railway|station|poster|\bfilm\b|movie|cinema|motion picture|actress|actor|television|trailer|starring|novel|album|logo|diagram|illustration|drawing|dessin|sketch|map of|package|packaging|instant noodle|restaurant exterior|storefront|building|street view|street scene|menu board|signage|\btrain\b|\bbus\b|festival|manga|anime|portrait|politician|baseball/i
const negativeTitle = /manufacturer|production|factory|工場|illustration|drawing|painting|render|uncooked|dried .*noodles|ingredients|steps? of cooking|cooking step|preparation step|\bmaking\b|\bshop\b|\bflag\b|\bfor sale\b|food sample|open day|shrine|precinct|itasha|head store|shopping centre|institute of art/i
const countryNegativeTitle = {
  JP: /ochazuke no aji|time service|yakiniku-|parfait sample|poison manju|tokyo - okachimachi|mitarashi dango \(japan\)|cold and hot melonpan|蘇澳羊羹|えがわの水羊かん（えがわ）|tamagoyaki-senbei|instant udon|bouillabaisse|barbecue|biriyani|biryani|meitei|chicken karaage|tartar pumpkin croquettes|rizo de sojo|mask.*somen|somen tchoyi|tsukune-imo|ビビンバ|食べかけ/i,
  TH: /thai(?:land)? food festival poster|instant pad thai|curry paste package/i,
  CN: /chinese new year poster|food festival poster|restaurant menu|instant noodle package|takeaway menu/i,
  KR: /korean food festival poster|restaurant menu|instant noodle package|takeaway menu|k-pop/i,
  DZ: /algerian food festival poster|restaurant menu|instant food package|takeaway menu|moroccan|morocco|tunisian|tunisia|libyan|libya|المغربي|المغربية|التونسي|التونسية|الليبي|الليبية/i,
  IT: /italian food festival poster|restaurant menu|instant food package|takeaway menu|frozen pizza package/i,
  IN: /indian food festival poster|restaurant menu|instant food package|takeaway menu|package|packet|brand logo/i,
  BR: /brazilian food festival poster|restaurant menu|instant food package|takeaway menu|package|packet|brand logo|portuguese restaurant|portugal cuisine/i,
  RU: /russian food festival poster|restaurant menu|instant food package|takeaway menu|package|packet|brand logo|matryoshka|nesting doll|military ration/i,
  IL: /israeli food festival poster|restaurant menu|instant food package|takeaway menu|package|packet|brand logo|military ration|army meal|soldiers?|hostages?|protest|demonstration/i,
}
const acceptedLicense = /^(CC0|Public domain|Public Domain Mark|CC BY(?:-SA)?(?: |$)|Free Art License|FAL(?: |$))/i
const familyNegativeTitle = {
  'jp-oyatsu-manju': /daifuku|food in miyajima|momiji \(24095060587\)/i,
  'jp-dessert-mizu-yokan': /dorayaki|milk yokan/i,
  'jp-dessert-fruit-sando': /fruit sandwiches .* various/i,
  'th-jok': /dim sum steamer|chamchi|millet|texas|boxing day|christmas|loviisa|mixed fruit|โจ๊กหมูสามย่าน/i,
  'th-khao-tom': /fried rice|kaeng pla thu|tom mara/i,
  'th-khai-kratha': /uitsmijter|dal bhat|bread omelette|relleno|mexican|mexicana|ukrainian|meitei|menu|crab|dim sum|foodomelete|^File:Omelette \d|wien|preparación/i,
  'th-moo-ping': /sai krok|pork and beef balls|thai salad|sizzling brownie/i,
  'th-khao-rad-kaeng': /japanese|katsu|pompoko|navy cookbook|korpan|sunoso|mogumogu|rawlab|khao rat restaurant/i,
  'th-khao-pad-chao': /khao rat restaurant/i,
  'th-tom-lueat-mu': /naam ngiao|khao soi|yen tao|boat noodles/i,
  'th-kuai-chap': /^File:Thai rice noodles/i,
  'th-rat-na': /zlatni|plaža|krajobraz|svjetionik|izložba|ofensiva|muzeja|korčuli|batinjani|เส้นทาง|marbel mendoza|ປາຍ|shan noodle/i,
  'th-nam-tok': /น้ำตก|waterfall|iguaz|วัดผาลาด/i,
  'th-bami-haeng': /doughnut|khanom jiin|sushi bar|tom yam boran/i,
  'th-suki-haeng': /suki waterhouse|empty outdoor|ingredients|preparation|pictures of hot pot|image of hot pot|MK Suki Siam Square|DZ3/i,
  'th-khao-yam': /nasi|ulam|yam naem|yam kun|yam mu|khao rat restaurant|khai dao|馬來|naem khluk/i,
  'th-dinner-khao-yam': /nasi|ulam|yam naem|yam kun|yam mu|khao rat restaurant|khai dao|馬來|naem khluk/i,
  'th-pad-pak-ruam': /pineapple fried rice/i,
  'th-hoi-thot': /Thai Charoen Phat Thai/i,
  'th-khao-moo-daeng': /51363015023|51362795506|51342291027/i,
  'th-dinner-pla-thot-khamin': /steamed fish/i,
  'th-snack-khao-tang': /lion|hippopotame|volière|panthère|parc|นกแวน|siripong|เสาชิงช้า/i,
  'th-snack-kluai-khaek': /banana flower|bananas in thailand|fried noodles|lotus of siam|蕉花/i,
  'th-dessert-thap-thim-krop': /coconut ice cream|macaron d'eau|lod chong/i,
  'th-dessert-khanom-chan': /vietnamese|kue lapis|lapis|coconut puddings/i,
  'th-dessert-sangkhaya': /coconut jam/i,
  'th-dessert-ruam-mit': /พระ|buddha|amulet/i,
  'cn-congyou-bing': /sugar onion/i,
  'cn-baozi': /peach steamed bun|narita|vermicelli soup/i,
  'cn-suancai-yu': /self-heating|flowers from/i,
  'cn-shizitou': /hike|trail|stone steps/i,
  'cn-dinner-qingzheng': /salted fish|box rice|minced cake|meatpatty/i,
  'cn-dinner-tongguo-shuanrou': /restaurant|interior|ice cream|shaobing/i,
  'cn-dinner-duojiao-zhengcai': /vessels containing|bowlful|ready to cook/i,
  'cn-dinner-guoqiao-mixian': /restaurant/i,
  'cn-dinner-ningbo-chaoniangao': /chilioil|noodles|dumplings/i,
  'cn-snack-baozi': /nikuman/i,
  'cn-dessert-jiandui': /onde-onde|candy|white sesame seed ball|black sesame (?:seed )?ball|sticks|postres/i,
  'kr-juk': /pat-kal-guksu|noodles/i,
  'kr-nurungji': /nurungji-tang|seafood/i,
  'kr-miyeokguk': /oimiyeoknaengguk|cold cucumber|ramyeon/i,
  'kr-kongnamul-gukbap': /stir fry|naengguk|patbap/i,
  'kr-gyeran-bap': /octodog|bento|tempura shrimp/i,
  'kr-dakgalbi': /chicken feet|dakbal/i,
  'kr-kalguksu': /kaljebi|naeng-kalguksu|cold kalguksu/i,
  'kr-jjajangmyeon': /museum/i,
  'kr-dinner-saengseon-gui': /mu kratha/i,
  'dz-mchewcha': /a la sauce/i,
  'dz-couscous': /tadjine et couscous kabyle|plat traditionel|candy|candies|bonbon|portrait/i,
  'dz-dinner-couscous': /tadjine et couscous kabyle|plat traditionel|candy|candies|bonbon|portrait/i,
  'dz-baghrir': /المغربي|المغربية|morocc|maroc/i,
  'dz-tamina': /snuka|bridge|quadrangle|signature|wwe|wrestl/i,
  'dz-rouina': /02|sachet|packag|étal|jerba|céramique|femme prépare/i,
  'dz-bsissa': /02|sachet|packag|étal|jerba|céramique|femme prépare/i,
  'dz-assida': /tunisian|table|festival|mixing/i,
  'dz-mhajeb': /mhadjeb d.?algérie 09/i,
  'dz-snack-mhadjeb': /mhadjeb d.?algérie 09/i,
  'dz-dinner-mahjouba': /mhadjeb d.?algérie 09|mhadjeb avec la farce|mhadjeb 2/i,
  'dz-chorba-frik': /chourba\.jpe?g/i,
  'dz-dinner-chorba-frik': /chourba\.jpe?g/i,
  'dz-rechta': /tunis/i,
  'dz-dinner-rechta': /tunis/i,
  'dz-tikourbabine': /taasbante de la region de sidi aich/i,
  'dz-dinner-tikourbabine': /taasbante de la region de sidi aich/i,
  'dz-tajine-zitoune': /meatball/i,
  'dz-kebda-mchermla': /arnavut|chicken|rustic|bulgaria|india|japan|germany|england|spain/i,
  'dz-sardines-farcies': /sarde ripiene|frittura|disposizione|teglia|scabetche/i,
  'dz-dinner-hout-dersa': /sarde ripiene|frittura|disposizione|teglia|scabetche/i,
  'dz-tajine-el-khoukh': /potato croquettes 001|meatballtajine|tajine.*olive/i,
  'dz-dinner-sfiria': /baked turkey croquettes|flickr 447643181|meatballtajine|tajine.*olive/i,
  'dz-chtitha-batata': /un plat traditionnel de la région de gardaia|chtitha1|chtitha2|chtitha-algeroise|poulet|chicken/i,
  'dz-dinner-loubia': /morocc|ghana|kuru|polish|tuscan/i,
  'dz-garantita': /calentica oran/i,
  'dz-snack-garantita': /calentica oran/i,
  'dz-dinner-karantika': /calentica oran/i,
  'dz-snack-maakouda': /fassi|maroc/i,
  'dz-sfenj': /plats algeriens \(1\) sfenj|khfaf de kabylie|friture|frying|preparation|cooking/i,
  'dz-snack-sfenj': /plats algeriens \(1\) sfenj|khfaf de kabylie|friture|frying|preparation|cooking/i,
  'dz-snack-msemen': /maroc/i,
  'dz-dessert-makroud': /tunis|morocc|maroc|makrout ellouz/i,
  'dz-dessert-kalb-el-louz': /tunis|morocc|maroc|makrout|date|dattes|trio|baklava|kanafeh|kunafa/i,
  'dz-dessert-zlabia': /tunis|morocc|maroc/i,
  'dz-dessert-tcharek': /tcharek el ariane d.?alger\.png|2\/2/i,
  'dz-dessert-samsa': /tunis|morocc|maroc/i,
  'dz-dessert-tamina': /snuka|bridge|quadrangle|signature|wwe|wrestl/i,
  'it-dessert-bonet': /jordi bonet/i,
  'ru-lunch-grechka-kupecheski': /salnyk/i,
  'ru-dinner-sarrasin-marchand': /salnyk/i,
  'ru-dinner-kotlety-maison': /дрожжевые|куриные/i,
  // Deux fichiers Commons ne diffèrent que par la casse de l'extension : le
  // .jpg montre un enfant, tandis que le .JPG montre uniquement les gâteaux.
  'il-dessert-krembo': /^File:Krembo\.jpg$/,
  'il-dinner-meorav-yerushalmi': /^File:Meorav\.jpg$/i,
  'il-dinner-ptitim': /Ptitim - Ben-Gurion rice\.jpg/i,
  'il-dinner-sabich-assiette': /Sabich1\.jpg|Sabich Square 6\.jpg/i,
}
const familyMinimumDimensions = {
  // La photographie libre exacte de lahoh mesure 750 × 563 px.
  'il-breakfast-lahoh': { width: 700, height: 520 },
  // Commons ne possède que deux photos libres nettes du kuku sabzi fini
  // (500 × 347 et 640 × 480); elles sont préférables à un plat générique.
  'il-breakfast-kuku-sabzi': { width: 500, height: 340 },
  'il-breakfast-bourekas': { width: 500, height: 380 },
  // Deux photos CC0 exactes des bourekas de Jérusalem mesurent 512 px.
  'il-snack-bourekas': { width: 500, height: 380 },
  // Le fichier Commons exactement intitulé « Honey Cake » mesure 640 × 480.
  'il-dessert-lekach': { width: 640, height: 480 },
  // Seule photo libre et explicite du gâteau russe « lait d’oiseau » :
  // 756 × 704, suffisante pour les trois formats WebP de l’application.
  'ru-dessert-ptichye-moloko': { width: 700, height: 600 },
  // Commons ne propose qu'une photographie libre explicitement identifiée
  // comme curau/canjica crémeuse; son 640 × 480 reste adapté aux vignettes.
  'br-dessert-curau': { width: 640, height: 480 },
  // L'unique photo libre précisément légendée « escondidinho de carne seca »
  // mesure 612 × 612, préférable aux homonymes de restaurants ou aux crevettes.
  'br-lunch-escondidinho': { width: 600, height: 600 },
  'br-dinner-escondidinho': { width: 600, height: 600 },
  // L'archive exacte du plat piauiense est panoramique (800 × 389).
  'br-lunch-maria-isabel': { width: 800, height: 380 },
  'br-dinner-maria-isabel': { width: 800, height: 380 },
  // La seule source libre montrant du riz avec un plat au gongura mesure
  // 800 × 480; elle reste bien plus fidèle qu'une photographie de la plante.
  'in-dinner-gongura-andhra': { width: 800, height: 480 },
  // Le recadrage libre montre la sbrisolona seule, sans les emballages de
  // l’étal présent dans l’original; ses 788 × 727 px restent suffisants.
  'it-dessert-sbrisolona': { width: 720, height: 600 },
  // Deux photographies libres décrivent précisément la doubara de Biskra;
  // l'une est limitée à 480 × 720, mais reste préférable à un ragoût générique.
  'dz-doubara': { width: 480, height: 600 },
  'dz-dinner-doubara': { width: 480, height: 600 },
  // Commons ne documente pas encore la variante de Tlemcen, mais propose deux
  // hariras explicitement algériennes d'Aflou et d'Oran, dont une 695 × 599.
  'dz-harira-tlemcen': { width: 640, height: 590 },
  'dz-dinner-harira': { width: 640, height: 590 },
  // Seule photo libre de la coca algérienne : 664 × 415, mais parfaitement
  // identifiée et plus fiable que les nombreuses cocas catalanes homonymes.
  'dz-snack-coca': { width: 640, height: 400 },
  // Source exacte de pommes de terre en dersa : l'original Commons mesure
  // 720 × 744 et reste nettement préférable à une scène de cuisson générique.
  'dz-chtitha-batata': { width: 700, height: 600 },
  // Source algérienne la plus fidèle pour la sfiria : le fichier original
  // dépasse 800 px de large mais sa hauteur est légèrement inférieure à 600.
  'dz-dinner-sfiria': { width: 800, height: 530 },
}
// Les familles ci-dessous disposent d'un petit ensemble de sources auditées.
// Le plafond empêche les requêtes génériques fusionnées depuis le catalogue
// de compléter le pool avec des homonymes ou des plats visuellement trompeurs.
const familyMaximumCandidates = {
  'il-breakfast-shakshuka': 3,
  'il-breakfast-salad': 1,
  'il-breakfast-jachnun': 3,
  'il-breakfast-malawach': 3,
  'il-breakfast-bourekas': 2,
  'il-breakfast-sabich': 3,
  'il-breakfast-msabbaha': 1,
  'il-breakfast-labneh': 1,
  'il-breakfast-cottage': 2,
  'il-breakfast-kubaneh': 3,
  'il-breakfast-lahoh': 1,
  'il-breakfast-jerusalem-kaak': 3,
  'il-breakfast-kuku-sabzi': 3,
  'il-breakfast-ful': 3,
  'il-breakfast-eggplant-tahini': 3,
  'il-breakfast-challah-toast': 1,
  'il-breakfast-granola': 2,
  'il-breakfast-ptitim': 2,
  'il-breakfast-semolina': 3,
  'il-breakfast-avocado': 3,
  'il-lunch-falafel': 3,
  'il-lunch-sabich': 3,
  'il-lunch-hummus': 3,
  'il-lunch-schnitzel': 3,
  'il-lunch-meorav': 3,
  'il-lunch-shawarma': 2,
  'il-lunch-couscous': 3,
  'il-lunch-maqluba': 3,
  'il-lunch-mujaddara': 3,
  'il-lunch-memulaim': 3,
  'il-lunch-ptitim': 3,
  'il-lunch-chraime': 2,
  'il-lunch-kubeh-soup': 3,
  'il-lunch-yemenite-soup': 1,
  'il-lunch-tbit': 1,
  'il-lunch-moroccan-fish': 3,
  'il-lunch-freekeh': 1,
  'il-lunch-musakhan': 3,
  'il-lunch-arayes': 1,
  'il-lunch-ethiopian-stew': 3,
  'il-dinner-meorav-yerushalmi': 3,
  'il-dinner-schnitzel-poulet': 3,
  'il-dinner-ptitim': 3,
  'il-dinner-kubeh-hamusta': 2,
  'il-dinner-marak-teimani': 1,
  'il-dinner-tbit-irakien': 1,
  'il-dinner-hamin': 3,
  'il-dinner-chraime': 1,
  'il-dinner-dag-marokai': 3,
  'il-dinner-gondi': 1,
  'il-dinner-sofrito-yerushalmi': 1,
  'il-dinner-memulaim': 3,
  'il-dinner-couscous-israel': 3,
  'il-dinner-maqluba-palestinienne': 3,
  'il-dinner-musakhan-palestinien': 3,
  'il-dinner-mujaddara': 3,
  'il-dinner-shakshuka-soir': 3,
  'il-dinner-sabich-assiette': 3,
  'il-dinner-falafel-houmous': 3,
  'il-dinner-shawarma': 2,
  'il-snack-bourekas': 2,
  'il-snack-falafel': 3,
  'il-snack-sabich': 2,
  'il-snack-bagele-jerusalem': 3,
  'il-snack-jachnun': 3,
  'il-snack-malawach': 3,
  'il-snack-kubbeh-frit': 2,
  'il-snack-sambusak': 1,
  'il-snack-latkes': 2,
  'il-snack-arayes': 2,
  'il-dessert-malabi': 3,
  'il-dessert-rugelach': 2,
  'il-dessert-krantz': 3,
  'il-dessert-halva': 3,
  'il-dessert-krembo': 1,
  'il-dessert-sufganiyot': 3,
  'il-dessert-oznei-haman': 3,
  'il-dessert-knafeh': 2,
  'il-dessert-maamoul': 3,
  'il-dessert-lekach': 1,
  'br-breakfast-mingau-fuba': 1,
  'br-breakfast-bolo-macaxeira': 1,
  'br-breakfast-mingau-tapioca': 1,
  'br-breakfast-banana-terra': 1,
  'br-breakfast-biscoito-polvilho': 2,
  'br-breakfast-angu-mineiro': 1,
  'br-lunch-frango-quiabo': 1,
  'br-lunch-barreado': 2,
  'br-lunch-moqueca-baiana': 3,
  'br-lunch-moqueca-capixaba': 1,
  'br-dinner-moqueca-capixaba': 1,
  'br-lunch-vatapa-baiano': 1,
  'br-dinner-vatapa-baiano': 1,
  'br-lunch-arroz-cuxa': 1,
  'br-dinner-arroz-cuxa': 1,
  'br-lunch-maria-isabel': 1,
  'br-dinner-maria-isabel': 1,
  'br-lunch-rubacao': 1,
  'br-dinner-rubacao-paraibano': 1,
  'br-lunch-pirarucu-casaca': 1,
  'br-dinner-galinhada-goiana': 1,
  'br-dinner-ensopado-mandioca': 2,
  'br-lunch-escondidinho': 1,
  'br-dinner-escondidinho': 1,
  'br-dinner-caruru-baiano': 1,
  'br-dinner-virado-paulista': 1,
  'br-dinner-tucupi-jambu': 2,
  'br-lunch-pato-tucupi': 2,
  'br-lunch-carne-sol-macaxeira': 1,
  'br-dinner-peixe-na-telha': 1,
  'br-dessert-beijinho': 2,
  'br-dessert-curau': 1,
  'br-snack-coxinha': 2,
  // Ces deux spécialités ont chacune une seule photographie libre explicite.
  // On la partage entre les variantes plutôt que d'introduire un plat générique.
  'in-breakfast-bedmi-puri': 1,
  'in-lunch-assamese-khar': 1,
  'in-dessert-payasam': 1,
  'dz-couscous': 3,
  'dz-dinner-couscous': 3,
  'dz-rouina': 1,
  'dz-bsissa': 1,
  'dz-assida': 1,
  'dz-chakchouka': 1,
  'dz-khobz-eddar': 1,
  'dz-dolma-qarnoun': 1,
  'dz-tikourbabine': 1,
  'dz-dinner-tikourbabine': 1,
  'dz-kebda-mchermla': 1,
  'dz-sardines-farcies': 1,
  'dz-dinner-hout-dersa': 1,
  'dz-tajine-el-khoukh': 1,
  'dz-dinner-sfiria': 1,
  'dz-chtitha-batata': 1,
  'dz-chorba-frik': 1,
  'dz-dinner-chorba-frik': 1,
  'dz-garantita': 1,
  'dz-snack-garantita': 1,
  'dz-dinner-karantika': 1,
  'dz-dinner-mahjouba': 1,
  'dz-sfenj': 1,
  'dz-snack-sfenj': 1,
  'dz-dinner-loubia': 1,
  'dz-dessert-makroud': 2,
  'dz-dessert-kalb-el-louz': 2,
  'dz-dessert-tcharek': 1,
  'dz-dessert-mhalbi': 1,
  // Italie : chaque source ci-dessous a été contrôlée visuellement. Un seul
  // fichier exact évite que la recherche générique réintroduise bâtiments,
  // préparations crues, emballages ou homonymes.
  'it-pane-burro-marmellata': 1,
  'it-bombolone': 2,
  'it-veneziana': 1,
  'it-ciambella-romagnola': 1,
  'it-torta-paradiso': 1,
  'it-focaccia-genovese': 1,
  'it-spaghetti-aglio-olio': 1,
  'it-pasta-pomodoro': 1,
  'it-risotto-funghi': 1,
  'it-risi-bisi': 1,
  'it-pasta-fagioli': 1,
  'it-piadina-romagnola': 1,
  'it-dinner-ossobuco': 1,
  'it-dinner-canederli': 1,
  'it-dinner-frico': 1,
  'it-dinner-malloreddus': 1,
  'it-dinner-arrosticini': 1,
  'it-dinner-pollo-cacciatora': 1,
  'it-dinner-porchetta-ariccia': 1,
  'it-snack-arancini': 1,
  'it-snack-suppli': 1,
  'it-snack-panzerotti': 1,
  'it-snack-schiacciata': 1,
  'it-dessert-tiramisu': 1,
  'it-dessert-seadas': 1,
  'it-dessert-bonet': 1,
  'it-dessert-cassata': 1,
  'it-dessert-sbrisolona': 1,
  // Une source exacte ou un proxy explicitement audité par famille russe rare.
  // Le plafond évite que les recherches de secours ajoutent un homonyme.
  'ru-breakfast-blini': 1,
  'ru-breakfast-oladi': 1,
  'ru-breakfast-grechnevaya-kasha': 1,
  'ru-breakfast-gurievskaya-kasha': 1,
  'ru-breakfast-mannaya-kasha': 1,
  'ru-breakfast-risovaya-kasha': 1,
  'ru-breakfast-perlovaya-kasha': 1,
  'ru-breakfast-krupenik': 1,
  'ru-breakfast-drachena': 1,
  'ru-breakfast-yaichnitsa': 1,
  'ru-breakfast-buterbrod-seldi': 1,
  'ru-breakfast-kalitki': 1,
  'ru-breakfast-shangi': 1,
  'ru-breakfast-pirozhki-kapusta': 1,
  'ru-lunch-rassolnik-leningradskiy': 1,
  'ru-lunch-solyanka-myasnaya': 1,
  'ru-lunch-okroshka-kvas': 1,
  'ru-lunch-botvinya': 1,
  'ru-lunch-gribnoy-sup': 1,
  'ru-lunch-golubtsy': 1,
  'ru-lunch-grechka-kupecheski': 1,
  'ru-lunch-kulebyaka-ryba': 1,
  'ru-lunch-rasstegai': 1,
  'ru-lunch-ryba-marinad': 1,
  'ru-dinner-chtchi': 1,
  'ru-dinner-rassolnik': 1,
  'ru-dinner-solianka': 1,
  'ru-dinner-pelmeni-siberiens': 1,
  'ru-dinner-manty-volga': 1,
  'ru-dinner-goloubtsy': 1,
  'ru-dinner-sarrasin-marchand': 1,
  'ru-dinner-gratin-pommes-terre': 1,
  'ru-dinner-chou-braise': 1,
  'ru-dinner-rybnik-pomor': 1,
  'ru-dinner-macaronis-marine': 1,
  'ru-dinner-kotlety-maison': 1,
  'ru-snack-blini-leves': 1,
  'ru-snack-bubliki': 1,
  'ru-snack-zrazy-pomme-terre': 1,
  'ru-snack-rasstegai': 1,
  'ru-snack-shangi': 1,
  'ru-snack-kalitki': 1,
  'ru-dessert-ptichye-moloko': 1,
  'ru-dessert-zefir': 1,
  'ru-dessert-pryanik-toula': 1,
  'ru-dessert-sharlotka': 1,
  'ru-dessert-kasha-guryev': 1,
  'ru-dessert-kissel': 1,
}
const queryCache = new Map()
const queryCachePath = resolve(tmpdir(), 'meshi-photo-search-cache-v8.json')
const countryPhotoConfig = {
  JP: {
    searchName: 'Japanese',
    stopWords: new Set(['japon', 'japonais', 'japonaise', 'japanese', 'gohan']),
  },
  TH: {
    searchName: 'Thai',
    stopWords: new Set(['thai', 'thailand', 'thailandais', 'thailandaise', 'khao']),
  },
  CN: {
    searchName: 'Chinese',
    stopWords: new Set(['chine', 'chinois', 'chinoise', 'chinese', 'zhongguo', 'mian', 'fan']),
  },
  KR: {
    searchName: 'Korean',
    stopWords: new Set(['coree', 'coreen', 'coreenne', 'korean', 'hanguk', 'bap']),
  },
  DZ: {
    searchName: 'Algerian',
    stopWords: new Set(['algerie', 'algerien', 'algerienne', 'algerian', 'dzair', 'dzayer']),
  },
  IT: {
    searchName: 'Italian',
    stopWords: new Set(['italie', 'italien', 'italienne', 'italia', 'italiano', 'italiana', 'italian']),
  },
  IN: {
    searchName: 'Indian',
    stopWords: new Set(['inde', 'indien', 'indienne', 'india', 'indian', 'bharat', 'desi']),
  },
  BR: {
    searchName: 'Brazilian',
    stopWords: new Set(['bresil', 'bresilien', 'bresilienne', 'brasil', 'brasileiro', 'brasileira', 'brazil', 'brazilian']),
  },
  RU: {
    searchName: 'Russian',
    stopWords: new Set(['russie', 'russe', 'russes', 'rossiya', 'rossiyskiy', 'russia', 'russian']),
  },
  IL: {
    searchName: 'Israeli',
    stopWords: new Set(['israel', 'israeli', 'israelien', 'israelienne', 'yisrael', 'mitbach']),
  },
}
const commonPhotoStopWords = new Set(['avec', 'maison', 'familial', 'familiale', 'family', 'food', 'dish', 'recipe', 'version'])
let lastApiRequestAt = 0
let lastDownloadAt = 0
let downloadGate = Promise.resolve()

const wait = (milliseconds) => new Promise((resolvePromise) => setTimeout(resolvePromise, milliseconds))

function retryAfterMilliseconds(response) {
  const value = response.headers.get('retry-after')?.trim()
  if (!value) return 0
  const seconds = Number(value)
  if (Number.isFinite(seconds) && seconds >= 0) return seconds * 1000
  const retryAt = Date.parse(value)
  return Number.isNaN(retryAt) ? 0 : Math.max(0, retryAt - Date.now())
}

async function throttleDownload() {
  const turn = downloadGate.then(async () => {
    const throttleFor = Math.max(0, downloadIntervalMs - (Date.now() - lastDownloadAt))
    if (throttleFor) await wait(throttleFor)
    lastDownloadAt = Date.now()
  })
  downloadGate = turn.catch(() => undefined)
  await turn
}

try {
  const cachedQueries = JSON.parse(await readFile(queryCachePath, 'utf8'))
  for (const [query, results] of Object.entries(cachedQueries)) queryCache.set(query, results)
} catch {
  // The on-disk cache is optional and is created after the first successful query.
}

function stripHtml(value = '') {
  return String(value)
    .replace(/<br\s*\/?>/gi, ' · ')
    .replace(/<[^>]*>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#0*39;|&apos;/g, "'")
    .replace(/&#x([0-9a-f]+);/gi, (_match, code) => String.fromCodePoint(Number.parseInt(code, 16)))
    .replace(/&#(\d+);/g, (_match, code) => String.fromCodePoint(Number(code)))
    .replace(/\s+/g, ' ')
    .trim()
}

function normalize(value) {
  return String(value)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
}

function normalizeFileTitle(value) {
  return String(value)
    .normalize('NFKC')
    .replace(/^File:/iu, '')
    .replaceAll('_', ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toLocaleLowerCase('en')
}

function recipeTokens(recipe) {
  const config = countryPhotoConfig[recipe.country]
  if (!config) throw new Error(`Pays non pris en charge par le pipeline photo : ${recipe.country}`)
  const variant = recipe.romanizedTitle.split(' — ')[1] ?? ''
  return [...new Set(normalize(`${variant} ${recipe.mainIngredient} ${recipe.title.split(' — ')[1] ?? ''}`).split(' '))]
    .filter((token) => token.length >= 4 && !commonPhotoStopWords.has(token) && !config.stopWords.has(token))
}

async function fetchJson(url, attempt = 1) {
  const throttleFor = Math.max(0, apiIntervalMs - (Date.now() - lastApiRequestAt))
  if (throttleFor) await wait(throttleFor)
  lastApiRequestAt = Date.now()
  let response
  try {
    response = await fetch(url, {
      headers: { 'user-agent': userAgent, accept: 'application/json' },
      signal: AbortSignal.timeout(30_000),
    })
  } catch (error) {
    if (attempt <= 5) {
      await wait(attempt * attempt * 1000)
      return fetchJson(url, attempt + 1)
    }
    throw error
  }
  if ((response.status === 429 || response.status >= 500) && attempt <= 8) {
    const retryAfter = retryAfterMilliseconds(response)
    await wait(Math.min(30_000, Math.max(retryAfter, attempt * attempt * 2000)))
    return fetchJson(url, attempt + 1)
  }
  if (!response.ok) throw new Error(`API ${response.status}: ${url}`)
  const data = await response.json()
  if ((data.error?.code === 'maxlag' || data.error?.code === 'cirrussearch-too-busy-error') && attempt <= 8) {
    await wait(Math.min(30_000, attempt * attempt * 2000))
    return fetchJson(url, attempt + 1)
  }
  if (data.error) throw new Error(`API ${data.error.code ?? 'error'}: ${data.error.info ?? url}`)
  return data
}

async function searchCommons(query) {
  if (queryCache.has(query)) return queryCache.get(query)
  const params = new URLSearchParams({
    action: 'query',
    generator: 'search',
    gsrsearch: `${query} filetype:bitmap`,
    gsrnamespace: '6',
    gsrlimit: '20',
    prop: 'imageinfo|info',
    iiprop: 'url|mime|size|sha1|timestamp|extmetadata',
    iiurlwidth: '1200',
    iiextmetadatafilter: 'Artist|Credit|LicenseShortName|LicenseUrl|UsageTerms|AttributionRequired|ImageDescription|ObjectName|Categories',
    inprop: 'url',
    format: 'json',
    formatversion: '2',
    maxlag: '5',
    origin: '*',
  })
  const data = await fetchJson(`https://commons.wikimedia.org/w/api.php?${params}`)
  const results = (data.query?.pages ?? [])
    .sort((left, right) => (left.index ?? 999) - (right.index ?? 999))
    .map((page, index) => {
      const info = page.imageinfo?.[0]
      const metadata = info?.extmetadata ?? {}
      return {
        index,
        title: page.title,
        pageUrl: page.fullurl,
        downloadUrl: info?.thumburl ?? info?.url,
        originalUrl: info?.url,
        mime: info?.thumbmime ?? info?.mime,
        width: info?.width ?? info?.thumbwidth ?? 0,
        height: info?.height ?? info?.thumbheight ?? 0,
        sha1: info?.sha1,
        timestamp: info?.timestamp,
        author: stripHtml(metadata.Artist?.value || metadata.Credit?.value || 'Contributeur Wikimedia Commons'),
        credit: stripHtml(metadata.Credit?.value || ''),
        license: stripHtml(metadata.LicenseShortName?.value || metadata.UsageTerms?.value || ''),
        licenseUrl: stripHtml(metadata.LicenseUrl?.value || ''),
        description: stripHtml(metadata.ImageDescription?.value || metadata.ObjectName?.value || ''),
        categories: stripHtml(metadata.Categories?.value || ''),
        query,
      }
    })
    .filter((candidate) => candidate.downloadUrl
      && candidate.sha1
      && candidate.width >= 480
      && candidate.height >= 320
      && /image\/(jpeg|png|webp|tiff)/i.test(candidate.mime ?? '')
      && acceptedLicense.test(candidate.license)
      && !negativeTitle.test(candidate.title)
      && !negativeContent.test(`${candidate.title} ${candidate.description} ${candidate.categories}`))
    .map(({ description: _description, categories: _categories, ...candidate }) => candidate)
  queryCache.set(query, results)
  await writeFile(queryCachePath, JSON.stringify(Object.fromEntries(queryCache)))
  return results
}

function scoreCandidate(candidate, recipe) {
  const title = normalize(candidate.title)
  const matches = recipeTokens(recipe).filter((token) => title.includes(token)).length
  const ratio = candidate.width / candidate.height
  return matches * 30 - candidate.index + (ratio >= 1.05 && ratio <= 1.8 ? 5 : 0)
}

async function chooseForFamily(group) {
  const representative = group[0]
  if (group.some((recipe) => recipe.country !== representative.country)) {
    throw new Error(`Une famille photo ne peut pas mélanger plusieurs pays : ${representative.familyKey}`)
  }
  const config = countryPhotoConfig[representative.country]
  if (!config) throw new Error(`Pays non pris en charge par le pipeline photo : ${representative.country}`)
  const primaryQueries = familyQueries[representative.familyKey]
  // Pour Israël, les 80 familles ont été auditées fichier par fichier. Les
  // recherches Commons « intitle » restent floues et peuvent sinon renvoyer
  // un pont nommé Arayes ou une église de Chamín. On n'accepte donc que les
  // titres explicitement listés dans les requêtes exactes.
  const exactAllowedTitles = representative.country === 'IL'
    ? new Set(primaryQueries
      .map((query) => query.match(/^intitle:"(.+)"$/u)?.[1])
      .filter(Boolean)
      .map(normalizeFileTitle))
    : null
  const familyTitleExclusion = familyNegativeTitle[representative.familyKey]
  const countryTitleExclusion = countryNegativeTitle[representative.country]
  const minimumDimensions = familyMinimumDimensions[representative.familyKey] ?? { width: 800, height: 600 }
  const maximumCandidates = familyMaximumCandidates[representative.familyKey] ?? 3
  const pool = []
  const seen = new Set()
  const addResults = (results) => results.forEach((candidate) => {
    if (candidate.width >= minimumDimensions.width
      && candidate.height >= minimumDimensions.height
      && !negativeContent.test(candidate.title)
      && !negativeTitle.test(candidate.title)
      && !(countryTitleExclusion?.test(candidate.title))
      && !(familyTitleExclusion?.test(candidate.title))
      && (!exactAllowedTitles?.size || exactAllowedTitles.has(normalizeFileTitle(candidate.title)))
      && !seen.has(candidate.sha1)) {
      seen.add(candidate.sha1)
      pool.push(candidate)
    }
  })

  for (const query of primaryQueries) {
    addResults(await searchCommons(query))
    if (pool.length >= maximumCandidates) break
  }

  if (!pool.length && (representative.country === 'KR' || representative.country === 'DZ' || representative.country === 'IT' || representative.country === 'IN' || representative.country === 'BR' || representative.country === 'RU' || representative.country === 'IL')) {
    const romanizedFamily = representative.romanizedTitle.split(' — ')[0].trim()
    const compactRomanizedFamily = romanizedFamily.replace(/[-\s]+/g, '')
    const nativeFamily = representative.nativeTitle.split(' · ')[0].trim()
    const canonicalQueries = [
      `intitle:${compactRomanizedFamily}`,
      `intitle:"${romanizedFamily}"`,
      `${romanizedFamily} ${config.searchName} food`,
      nativeFamily,
    ]
    for (const query of canonicalQueries) {
      addResults(await searchCommons(query))
      if (pool.length) break
    }
  }

  if (!pool.length) {
    const broaderQueries = [
      `${representative.mainIngredient} ${config.searchName} dish`,
      `${config.searchName} ${representative.category} food`,
    ]
    for (const query of broaderQueries) {
      addResults(await searchCommons(query))
      if (pool.length) break
    }
  }

  const familyPool = []
  const titlePrefixes = new Set()
  const authorCounts = new Map()
  for (const candidate of pool) {
    const prefix = candidate.title
      .normalize('NFKC')
      .toLowerCase()
      .replace(/\d+/g, '')
      .replace(/[^\p{L}\p{N}]+/gu, ' ')
      .trim()
      .split(' ')
      .slice(0, 5)
      .join(' ')
    const author = normalize(candidate.author)
    if (titlePrefixes.has(prefix) || (authorCounts.get(author) ?? 0) >= 2) continue
    familyPool.push(candidate)
    titlePrefixes.add(prefix)
    authorCounts.set(author, (authorCounts.get(author) ?? 0) + 1)
    if (familyPool.length === maximumCandidates) break
  }
  const selected = []
  for (const recipe of group) {
    if (!familyPool.length) throw new Error(`Aucune photo libre trouvée pour ${recipe.id}`)
    const tokens = recipeTokens(recipe)
    const variantMatches = familyPool.filter((candidate) => {
      const title = normalize(candidate.title)
      return tokens.some((token) => title.includes(token))
    })
    const candidate = variantMatches.length
      ? variantMatches.toSorted((left, right) => scoreCandidate(right, recipe) - scoreCandidate(left, recipe))[0]
      : familyPool[selected.length % familyPool.length]
    selected.push({ recipe, candidate })
  }
  return selected
}

async function download(url, destination, attempt = 1) {
  await throttleDownload()
  let response
  try {
    response = await fetch(url, {
      headers: { 'user-agent': userAgent },
      signal: AbortSignal.timeout(45_000),
    })
  } catch (error) {
    if (attempt <= 8) {
      await wait(Math.min(60_000, attempt * attempt * 1800))
      return download(url, destination, attempt + 1)
    }
    throw error
  }
  if ((response.status === 429 || response.status >= 500) && attempt <= 8) {
    const retryAfter = retryAfterMilliseconds(response)
    await wait(Math.min(60_000, Math.max(retryAfter, attempt * attempt * 3000)))
    return download(url, destination, attempt + 1)
  }
  if (!response.ok) throw new Error(`Téléchargement ${response.status}: ${url}`)
  if (!/^image\//i.test(response.headers.get('content-type') ?? '')) {
    throw new Error(`Type inattendu pour ${url}: ${response.headers.get('content-type') ?? 'absent'}`)
  }
  const bytes = Buffer.from(await response.arrayBuffer())
  if (bytes.length < 1024) throw new Error(`Image anormalement petite (${bytes.length} octets): ${url}`)
  await writeFile(destination, bytes)
}

async function exists(path) {
  try {
    await stat(path)
    return true
  } catch {
    return false
  }
}

function thumbnailDownloadUrl(candidate) {
  const url = new URL('https://commons.wikimedia.org/w/thumb.php')
  url.searchParams.set('f', candidate.title.replace(/^File:/i, ''))
  url.searchParams.set('w', '960')
  return url.toString()
}

async function renderPhoto(selection, index, total) {
  const { candidate } = selection
  const assetId = `${candidate.sha1}-${transformVersion}`
  const miniPath = resolve(miniRoot, `${assetId}.webp`)
  const smallPath = resolve(smallRoot, `${assetId}.webp`)
  const largePath = resolve(largeRoot, `${assetId}.webp`)
  if (!force && await exists(miniPath) && await exists(smallPath) && await exists(largePath)) return
  const sourcePath = resolve(tempRoot, `${candidate.sha1}.source`)
  await download(thumbnailDownloadUrl(candidate), sourcePath)
  await execFileAsync('magick', [sourcePath, '-auto-orient', '-strip', '-resize', '960x720^', '-gravity', 'center', '-extent', '960x720', '-quality', '72', largePath])
  await execFileAsync('magick', [largePath, '-resize', '480x360', '-quality', '68', smallPath])
  await execFileAsync('magick', [smallPath, '-resize', '160x120', '-quality', '65', miniPath])
  await rm(sourcePath, { force: true })
  if ((index + 1) % 20 === 0 || index + 1 === total) console.log(`Photos optimisées : ${index + 1}/${total}`)
}

async function mapLimit(values, concurrency, worker) {
  let cursor = 0
  const runners = Array.from({ length: concurrency }, async () => {
    while (cursor < values.length) {
      const index = cursor
      cursor += 1
      await worker(values[index], index, values.length)
    }
  })
  await Promise.all(runners)
}

async function atomicWrite(path, content) {
  const temporaryPath = `${path}.${process.pid}.${Date.now()}.tmp`
  try {
    await writeFile(temporaryPath, content)
    await rename(temporaryPath, path)
  } finally {
    await rm(temporaryPath, { force: true })
  }
}

async function pruneOrphanedAssets(rootDirectory, expectedFileNames) {
  const entries = await readdir(rootDirectory, { withFileTypes: true })
  await Promise.all(entries
    .filter((entry) => entry.isFile() && entry.name.endsWith('.webp') && !expectedFileNames.has(entry.name))
    .map((entry) => rm(resolve(rootDirectory, entry.name), { force: true })))
}

function assertExplicitFamilyQueries(recipes) {
  const catalogFamilyKeys = new Set(recipes.map((recipe) => recipe.familyKey))
  const missingFamilyKeys = [...catalogFamilyKeys]
    .filter((familyKey) => !Array.isArray(familyQueries[familyKey]) || familyQueries[familyKey].length === 0)
  if (missingFamilyKeys.length) {
    throw new Error(`Requêtes Wikimedia explicites manquantes : ${missingFamilyKeys.join(', ')}`)
  }
  const unknownFamilyKeys = Object.keys(familyQueries).filter((familyKey) => !catalogFamilyKeys.has(familyKey))
  if (unknownFamilyKeys.length) {
    throw new Error(`Requêtes Wikimedia sans famille dans le catalogue : ${unknownFamilyKeys.join(', ')}`)
  }
}

function collectPhotoQueryMaps(value, exportName, maps) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return
  const entries = Object.entries(value)
  if (!entries.length) return
  if (entries.every(([, queries]) => Array.isArray(queries))) {
    maps.push({ exportName, queries: value })
    return
  }
  for (const [key, nestedValue] of entries) {
    collectPhotoQueryMaps(nestedValue, `${exportName}.${key}`, maps)
  }
}

function mergeExportedPhotoQueries(module) {
  const queryMaps = []
  for (const [exportName, value] of Object.entries(module)) {
    if (!/(?:photo.*quer|quer.*photo)/i.test(exportName)) continue
    collectPhotoQueryMaps(value, exportName, queryMaps)
  }
  if (!queryMaps.length) {
    throw new Error('L’agrégateur recipes.ts doit exporter ses maps de requêtes photo.')
  }

  for (const { exportName, queries: queryMap } of queryMaps) {
    for (const [familyKey, queries] of Object.entries(queryMap)) {
      if (!familyKey.trim()
        || !Array.isArray(queries)
        || queries.length === 0
        || queries.some((query) => typeof query !== 'string' || !query.trim())) {
        throw new Error(`Requêtes photo invalides dans ${exportName}, famille ${familyKey}.`)
      }
      familyQueries[familyKey] = [...new Set([...(familyQueries[familyKey] ?? []), ...queries.map((query) => query.trim())])]
    }
  }
}

function assertCatalogShape(recipes) {
  const supportedCountries = Object.keys(expectedCountryCatalog)
  const unknownCountries = [...new Set(recipes.map((recipe) => recipe.country))]
    .filter((country) => !supportedCountries.includes(country))
  if (unknownCountries.length) {
    throw new Error(`Pays inattendus dans le catalogue photo : ${unknownCountries.join(', ')}`)
  }

  for (const [country, expected] of Object.entries(expectedCountryCatalog)) {
    const countryRecipes = recipes.filter((recipe) => recipe.country === country)
    const families = Map.groupBy(countryRecipes, (recipe) => recipe.familyKey)
    if (countryRecipes.length !== expected.recipes) {
      throw new Error(`Le catalogue ${country} doit contenir ${expected.recipes} recettes (reçu : ${countryRecipes.length}).`)
    }
    if (families.size !== expected.families) {
      throw new Error(`Le catalogue ${country} doit contenir ${expected.families} familles (reçu : ${families.size}).`)
    }
    const invalidFamilies = [...families.entries()]
      .filter(([, familyRecipes]) => familyRecipes.length !== expected.recipesPerFamily)
      .map(([familyKey, familyRecipes]) => `${familyKey} (${familyRecipes.length})`)
    if (invalidFamilies.length) {
      throw new Error(`Familles ${country} invalides : ${invalidFamilies.join(', ')}`)
    }
  }
}

function photoFromCandidate(candidate) {
  return {
    title: candidate.title.replace(/^File:/, ''),
    author: stripHtml(candidate.author),
    credit: stripHtml(candidate.credit),
    license: candidate.license,
    licenseUrl: candidate.licenseUrl,
    sourceUrl: candidate.pageUrl,
    originalUrl: candidate.originalUrl,
    query: candidate.query,
    sha1: candidate.sha1,
    sourceTimestamp: candidate.timestamp,
  }
}

try {
  if (requestedLimit !== null && (!Number.isInteger(requestedLimit) || requestedLimit < 1)) {
    throw new Error('La limite doit être un entier positif (--limit=20, par exemple).')
  }
  await mkdir(smallRoot, { recursive: true })
  await mkdir(largeRoot, { recursive: true })
  await mkdir(miniRoot, { recursive: true })
  const vite = await createServer({ root, configFile: false, logLevel: 'silent', server: { middlewareMode: true }, appType: 'custom' })
  let module
  try {
    module = await vite.ssrLoadModule('/src/data/recipes.ts')
  } finally {
    await vite.close()
  }
  mergeExportedPhotoQueries(module)
  const catalogRecipes = module.recipes.filter((recipe) => !imagePendingCountries.has(recipe.country))
  assertCatalogShape(catalogRecipes)
  const catalogRecipeIds = new Set(catalogRecipes.map((recipe) => recipe.id))
  if (catalogRecipeIds.size !== catalogRecipes.length) {
    throw new Error('Le catalogue contient des identifiants de recettes dupliqués.')
  }
  assertExplicitFamilyQueries(catalogRecipes)
  const catalogFamilyKeys = new Set(catalogRecipes.map((recipe) => recipe.familyKey))
  const unknownRequestedFamilies = [...requestedFamilies].filter((familyKey) => !catalogFamilyKeys.has(familyKey))
  if (unknownRequestedFamilies.length) {
    throw new Error(`Familles demandées absentes du catalogue : ${unknownRequestedFamilies.join(', ')}`)
  }
  if (replaceExisting && !requestedFamilies.size) {
    throw new Error('Le mode --replace-existing exige au moins une famille explicite (--family=...).')
  }

  let publishedPhotos = {}
  if (onlyMissing || replaceExisting) {
    let publishedCredits
    try {
      publishedCredits = JSON.parse(await readFile(publicCreditsPath, 'utf8'))
    } catch (error) {
      throw new Error(`Le mode incrémental exige un manifeste public lisible : ${error.message}`)
    }
    publishedPhotos = publishedCredits.photos ?? {}
    const publishedPhotoIds = Object.keys(publishedPhotos)
    if (publishedCredits.count !== publishedPhotoIds.length) {
      throw new Error('Le manifeste publié est incohérent : son compteur ne correspond pas à ses crédits.')
    }
    const unknownPhotoIds = publishedPhotoIds.filter((recipeId) => !catalogRecipeIds.has(recipeId))
    if (unknownPhotoIds.length) {
      throw new Error(`Le manifeste publié contient des recettes absentes du catalogue : ${unknownPhotoIds.join(', ')}`)
    }
  }

  const recipesInRequestedFamilies = requestedFamilies.size
    ? catalogRecipes.filter((recipe) => requestedFamilies.has(recipe.familyKey))
    : catalogRecipes
  const targetRecipes = onlyMissing
    ? recipesInRequestedFamilies.filter((recipe) => !publishedPhotos[recipe.id])
    : recipesInRequestedFamilies
  const recipes = requestedLimit === null
    ? targetRecipes
    : targetRecipes.slice(0, requestedLimit)
  const groups = [...Map.groupBy(recipes, (recipe) => recipe.familyKey).values()]
  const selections = []
  const missingFamilies = []

  for (const [index, group] of groups.entries()) {
    try {
      const chosen = await chooseForFamily(group)
      selections.push(...chosen)
      console.log(`Sélection : ${index + 1}/${groups.length} familles · ${selections.length}/${recipes.length} photos`)
    } catch (error) {
      if (!(error instanceof Error) || !error.message.startsWith('Aucune photo libre trouvée pour ')) throw error
      missingFamilies.push(group[0].familyKey)
      console.error(`Sélection manquante : ${group[0].familyKey} (${index + 1}/${groups.length})`)
    }
  }

  if (missingFamilies.length) {
    throw new Error(`Aucune photo libre trouvée pour ${missingFamilies.length} famille(s) : ${missingFamilies.join(', ')}`)
  }

  if (!selectOnly) {
    const uniqueSelections = [...new Map(selections.map((selection) => [selection.candidate.sha1, selection])).values()]
    await mapLimit(uniqueSelections, 1, renderPhoto)
  }

  const selectedPhotos = Object.fromEntries(selections.map(({ recipe, candidate }) => [
    recipe.id,
    photoFromCandidate(candidate),
  ]))
  const photos = Object.fromEntries(catalogRecipes
    .map((recipe) => [recipe.id, selectedPhotos[recipe.id] ?? publishedPhotos[recipe.id]])
    .filter((entry) => entry[1]))
  const payload = {
    version: 1,
    generatedAt: new Date().toISOString(),
    provider: 'Wikimedia Commons',
    providerUrl: 'https://commons.wikimedia.org/',
    transform: 'Recadrage centré 4:3, redimensionnement et conversion WebP (c4x3-v1)',
    count: Object.keys(photos).length,
    photos,
  }
  const serializedPayload = `${JSON.stringify(payload, null, 2)}\n`
  const photoIds = Object.keys(photos)
  const isCompleteCatalog = photoIds.length === catalogRecipes.length
    && catalogRecipes.every((recipe) => photos[recipe.id])
  if (selectOnly || !isCompleteCatalog) {
    const previewPath = resolve(tmpdir(), 'meshi-photo-selection.json')
    await atomicWrite(previewPath, serializedPayload)
    console.log(`Sélection non publiée : ${previewPath}`)
  } else {
    const uniqueSha1 = [...new Set(Object.values(photos).map((photo) => photo.sha1))]
    const expectedFileNames = new Set(uniqueSha1.map((sha1) => `${sha1}-${transformVersion}.webp`))
    for (const sha1 of uniqueSha1) {
      const assetId = `${sha1}-${transformVersion}`
      if (!await exists(resolve(miniRoot, `${assetId}.webp`))
        || !await exists(resolve(smallRoot, `${assetId}.webp`))
        || !await exists(resolve(largeRoot, `${assetId}.webp`))) {
        throw new Error(`Actif photo manquant avant publication : ${sha1}`)
      }
    }
    const compactPayload = buildCompactPhotoCredits(payload)
    const serializedCompactPayload = `${JSON.stringify(compactPayload, null, 2)}\n`
    await atomicWrite(publicCreditsPath, serializedPayload)
    await atomicWrite(compactCreditsPath, serializedCompactPayload)
    await Promise.all([
      pruneOrphanedAssets(miniRoot, expectedFileNames),
      pruneOrphanedAssets(smallRoot, expectedFileNames),
      pruneOrphanedAssets(largeRoot, expectedFileNames),
    ])
  }
  console.log(`Terminé : ${Object.keys(photos).length}/${catalogRecipes.length} fiches couvertes, ${new Set(Object.values(photos).map((photo) => photo.sha1)).size} sources uniques.`)
} finally {
  await rm(tempRoot, { recursive: true, force: true })
}
