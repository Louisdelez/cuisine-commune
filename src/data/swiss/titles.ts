/**
 * Noms d’usage pour les variantes suisses dont « nom du plat + libellé » sonnerait faux.
 * Clé : `<famille>/<variante>`. Chaque clé est vérifiée au build.
 */
export const swissTitleOverrides: Readonly<Record<string, string>> = {
  'geschnetzeltes/porc': 'Émincé de porc à la zurichoise',
  'geschnetzeltes/poulet': 'Émincé de poulet à la zurichoise',
  'geschnetzeltes/boeuf': 'Émincé de bœuf à la zurichoise',
  'geschnetzeltes/vegetarien': 'Émincé végétarien à la zurichoise',
  'ghackets-hoernli/lentilles': 'Cornettes aux lentilles façon Ghackets',
  'ghackets-hoernli/melange': 'Cornettes à la viande hachée de bœuf et de porc',
  'polenta-brasato/abbrustolita': 'Polenta grillée et ragoût braisé',
  'polenta-brasato/coniglio': 'Polenta et lapin braisé',
  'polenta-brasato/vitello': 'Polenta et veau braisé',
  'polenta-brasato/ossibuchi': 'Polenta et ossobuco de veau',
  'polenta-brasato/funghi': 'Polenta et ragoût de champignons des bois',
  'polenta-gorgonzola/gorgonzola': 'Polenta au Gorgonzola fondant',
  'felchen/muellerin': 'Féra du lac meunière',
  'felchen/papillote': 'Féra du lac en papillote aux légumes',
  'gschwellti/alpes': 'Pommes de terre en robe des champs et plateau de fromages des Alpes',
  'gschwellti/sere-herbes': 'Pommes de terre en robe des champs au séré aux herbes',
  'gschwellti/tilsiter-appenzeller': 'Pommes de terre en robe des champs, Tilsiter et Appenzeller',
  'gschwellti/gruyere-vacherin': 'Pommes de terre en robe des champs, Gruyère et Vacherin',
  'gschwellti/tete-de-moine': 'Pommes de terre en robe des champs et rosettes de Tête de Moine',
  'gschwellti/sbrinz-beurre-herbes': 'Pommes de terre en robe des champs, Sbrinz et beurre aux herbes',
  'gschwellti/fromage-frais-radis': 'Pommes de terre en robe des champs au fromage frais et aux radis',
  'gschwellti/mont-dor': 'Pommes de terre en robe des champs au Vacherin Mont-d’Or chaud',
  'gschwellti/cervelas': 'Pommes de terre en robe des champs, cervelas et Emmentaler',
  'gschwellti/chevre-noix': 'Pommes de terre en robe des champs au fromage de chèvre et aux noix',
}
