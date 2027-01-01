import createFormulaErrorText from "../labels/create-formula-error-text";
import createNumberTexts from "../labels/create-number-texts";
import { type DataTableLabels } from "../types/labels";

const { formatNumber, formatCount } = createNumberTexts("fr");

/** The names of the result types of a computed column. The text of a formula error shows them too. */
const COLUMN_TYPES = {
  number: "Nombre",
  string: "Texte",
  boolean: "Oui ou non",
  date: "Date",
  dateTime: "Date et heure",
};

/** The French texts of a `DataTable`, for its prop `localeText`. */
const french: DataTableLabels = {
  // The frame, the footer and the selection
  clearValue: "Effacer",
  previousPage: "Page précédente",
  nextPage: "Page suivante",
  rowsPerPage: "Lignes par page",
  allRowsPerPage: "Toutes",
  selectRow: "Sélectionner la ligne",
  unselectRow: "Désélectionner la ligne",
  selectAllRows: "Sélectionner toutes les lignes",
  unselectAllRows: "Désélectionner toutes les lignes",
  selectionColumn: "Sélection",
  displayedRows({ from, to, count, estimated }) {
    const range = `${formatNumber(from)}–${formatNumber(to)}`;
    if (count >= 0) return `${range} sur ${formatNumber(count)}`;
    if (estimated != null && estimated > to) {
      return `${range} sur environ ${formatNumber(estimated)}`;
    }
    return `${range} sur plus de ${formatNumber(to)}`;
  },
  totalRows: (count) =>
    formatCount(count, {
      one: "# ligne",
      many: "# de lignes",
      other: "# lignes",
    }),
  selectedRows: (count) =>
    formatCount(count, {
      one: "# ligne sélectionnée",
      many: "# de lignes sélectionnées",
      other: "# lignes sélectionnées",
    }),
  sortedBy(title, direction) {
    if (direction == null) return `Aucun tri par ${title}`;
    return direction === "asc"
      ? `Tri par ${title}, croissant`
      : `Tri par ${title}, décroissant`;
  },
  formatNumber,

  // The column titles and their menus
  columnMenu: (title) => `Menu de la colonne ${title}`,
  previousColumns: "Colonnes précédentes",
  nextColumns: "Colonnes suivantes",
  sortAndColumns: "Tri et colonnes",
  sortRows: "Trier",
  sortAscending: "Tri croissant",
  sortDescending: "Tri décroissant",
  unsort: "Annuler le tri",
  pinToStart: "Épingler au début",
  pinToEnd: "Épingler à la fin",
  unpin: "Désépingler",
  filterColumn: "Filtrer",
  hideColumn: "Masquer la colonne",
  manageColumns: "Gérer les colonnes",
  autosizeColumn: "Ajuster la largeur",
  groupBy: (title) => `Regrouper par ${title}`,
  stopGroupingBy: (title) => `Ne plus regrouper par ${title}`,
  aggregation: "Synthèse",
  noAggregation: "Aucune",
  addComputedColumn: "Ajouter une colonne calculée",
  editComputedColumn: "Modifier la colonne calculée",
  deleteComputedColumn: "Supprimer la colonne calculée",
  activeFilters: (count) =>
    formatCount(count, {
      one: "# filtre actif",
      many: "# de filtres actifs",
      other: "# filtres actifs",
    }),
  sortPosition: (position) => `Niveau de tri ${formatNumber(position)}`,
  computedColumnMark: "Colonne calculée",
  computedColumnProblem: (problem) =>
    `Colonne calculée avec un problème\u00a0: ${problem}`,
  formulaErrorText: createFormulaErrorText(COLUMN_TYPES, {
    noCell: "Il n’y a aucune cellule à cette position.",
    rangeOutside: "La plage sort du tableau.",
    noColumnAt: "Il n’y a aucune colonne à cette position.",
    noColumn: "Il n’y a pas de colonne {field}.",
    noRow: "Il n’y a pas de ligne {id}.",
    ownCell: "La formule lit sa propre cellule.",
    readsItself: "La formule se lit elle-même.",
    otherRow: "La formule ne peut lire que sa propre ligne.",
    lostReference: "La formule a perdu une référence.",
    openQuote: "Il manque le guillemet fermant d’un texte.",
    manyColumns: "{text} couvre plus d’une colonne.",
    unknownCharacter: "La formule ne connaît pas «\u00a0{character}\u00a0».",
    incomplete: "La formule n’est pas complète.",
    mistakeAt: "La formule a une erreur au caractère {position}.",
    endsEarly: "La formule se termine trop tôt.",
    formattedNeedsCell:
      "FORMATTED a besoin d’une référence à une seule cellule.",
    tooManyLevels: "La formule a trop de niveaux.",
    noEqualsSign: "Une formule commence par =.",
    noFunction: "Il n’y a pas de fonction {functionName}.",
    wrongArgumentCount: "{functionName} a un nombre d’arguments incorrect.",
    noRangeArgument: "{functionName} n’accepte pas de plage.",
    rangeAsValue:
      "Une plage ne convient qu’à une fonction qui en accepte une, par exemple SUM.",
    notNumber: "«\u00a0{value}\u00a0» n’est pas un nombre.",
    notBoolean: "«\u00a0{value}\u00a0» n’est ni TRUE ni FALSE.",
    resultNotNumber: "Le résultat n’est pas un nombre.",
    resultNotType: "Le résultat n’est pas de type «\u00a0{type}\u00a0».",
    divideByZero: "La formule divise par 0.",
    noNumbers: "Il n’y a aucun nombre pour calculer la moyenne.",
    zeroNegativePower: "0 n’a pas de puissance négative.",
    negativeCount: "Le nombre est inférieur à 0.",
    textTooLong: "Le texte dépasse {max} caractères.",
    fieldShape:
      "Le champ doit contenir des lettres, des chiffres ou _, sans chiffre au début.",
    fieldTaken: "Le tableau a déjà une colonne {field}.",
    fieldIsCell: "{field} est le nom d’une cellule.",
  }),
  resizeColumn: (title) => `Modifier la largeur de ${title}`,
  columnResized: (title, width) =>
    `Largeur de ${title}\u00a0: ${formatCount(width, { one: "# pixel", other: "# pixels" })}`,
  columnMoved: (title, position, count) =>
    `Colonne ${title} déplacée en position ${formatNumber(position)} sur ${formatNumber(count)}`,
  columnMoveRejected: (title) =>
    `Impossible de déplacer la colonne ${title} à cet endroit`,
  headerFilter: (title) => `Filtrer ${title}`,
  headerFilterOperator: (title) => `Opérateur pour ${title}`,
  clearHeaderFilter: (title) => `Effacer le filtre de ${title}`,

  // The rows, the groups and the states without rows
  loading: "Chargement",
  noColumns: "Aucune colonne",
  showColumns: "Gérer les colonnes",
  noRows: "Aucune ligne",
  noResults: "Aucune ligne ne correspond à la recherche ou aux filtres.",
  emptyPivot:
    "Ajoutez des champs aux lignes, aux colonnes et aux valeurs pour afficher un tableau croisé.",
  loadError: "Impossible de charger les lignes.",
  retry: "Réessayer",
  expandDetails: "Afficher les détails",
  collapseDetails: "Masquer les détails",
  detailColumn: "Détails",
  expandGroup: "Afficher les lignes du groupe",
  collapseGroup: "Masquer les lignes du groupe",
  groupColumn: "Groupe",
  total: "Total",
  moveRow: "Déplacer la ligne",
  moveRowKeys:
    "Faites glisser la ligne, ou appuyez sur Alt et une touche fléchée",
  reorderColumn: "Déplacer",
  rowMoved: (position, count) =>
    `Ligne déplacée en position ${formatNumber(position)} sur ${formatNumber(count)}`,
  rowNotMoved: "Impossible de déplacer la ligne à cet endroit",
  rowMoveCanceled: "Déplacement annulé",
  yes: "Oui",
  no: "Non",
  moreActions: "Plus d’actions",
  showFullText: "Afficher le texte complet",
  moreValues: (count) => `+${formatNumber(count)}`,
  showAllValues: "Afficher toutes les valeurs",

  // The editors, the formulas and the computed columns
  editCell: (title) => `Modifier ${title}`,
  emptyOption: "Aucune valeur",
  noOptions: "Aucune option",
  openOptions: "Ouvrir",
  checkingValue: "Vérification de la valeur",
  savingValue: "Enregistrement de la modification",
  unfitValue: "Ce texte ne convient pas à la colonne.",
  fillHandle: "Remplir les cellules à côté de la sélection",
  formulaBar: "Formule",
  formulaBarHint: "Choisissez une cellule",
  cellName: (title, row) => `${title}, ligne ${formatNumber(row)}`,
  formulaResult: "Résultat\u00a0:",
  formulaSuggestions: "Suggestions",
  newComputedColumn: "Nouvelle colonne calculée",
  computedColumn: "Modifier la colonne calculée",
  computedColumnTitle: "Titre",
  computedColumnFormula: "Formule",
  computedColumnType: "Type",
  computedColumnDescription: "Description",
  computedColumnLocked: "Cette colonne est verrouillée.",
  computedColumnTypes: COLUMN_TYPES,
  numberStyle: "Format de nombre",
  numberStyles: {
    decimal: "Normal",
    currency: "Devise",
    percent: "Pourcentage",
  },
  currencyCode: "Code de la devise",
  currencyCodeHint: "Trois lettres, par exemple EUR.",
  minimumDecimals: "Décimales (minimum)",
  maximumDecimals: "Décimales (maximum)",
  wrongDecimals:
    "Saisissez 0 ou plus, et un maximum qui n’est pas inférieur au minimum.",
  groupDigits: "Séparer les milliers",
  insertField: "Insérer un champ",
  insertFunction: "Insérer une fonction",
  save: "Enregistrer",
  cancel: "Annuler",

  // The toolbar and the panels
  search: "Rechercher",
  clearSearch: "Effacer la recherche",
  columns: "Colonnes",
  filters: "Filtres",
  pivot: "Tableau croisé",
  export: "Exporter",
  exportCsv: "Télécharger en CSV",
  exportExcel: "Télécharger en Excel",
  exportPrint: "Imprimer",
  exportLoadedCsv: "Télécharger les lignes chargées en CSV",
  exportLoadedExcel: "Télécharger les lignes chargées en Excel",
  exportLoadedPrint: "Imprimer les lignes chargées",
  exportFailed: "L’exportation a échoué",
  openFailed: "L’ouverture a échoué. Réessayez.",
  density: "Densité",
  densities: {
    compact: "Compacte",
    standard: "Standard",
    comfortable: "Aérée",
  },
  undo: "Annuler",
  redo: "Rétablir",
  filterCount: (count) =>
    formatCount(count, {
      one: "# filtre",
      many: "# de filtres",
      other: "# filtres",
    }),
  ignoredFilters: (count) =>
    formatCount(count, {
      one: "Le tableau croisé ignore # filtre",
      many: "Le tableau croisé ignore # de filtres",
      other: "Le tableau croisé ignore # filtres",
    }),
  resultCount(shown, total) {
    const rows = formatCount(total, {
      one: "# ligne",
      many: "# de lignes",
      other: "# lignes",
    });
    return `${formatNumber(shown)} sur ${rows}`;
  },
  closeSearch: "Fermer la recherche",
  searchColumns: "Rechercher des colonnes",
  showAllColumns: "Tout afficher ou masquer",
  resetColumns: "Réinitialiser",
  noMatchingColumns: "Aucune colonne ne correspond.",
  movePanelColumn: (title) => `Déplacer ${title}`,
  movePanelColumnHint:
    "Appuyez sur la flèche vers le haut ou vers le bas pour déplacer la colonne.",
  addFilter: "Ajouter un filtre",
  removeAllFilters: "Tout supprimer",
  removeFilter: "Supprimer le filtre",
  filterColumnField: "Colonne",
  filterOperator: "Opérateur",
  filterValue: "Valeur",
  filterLogic: "Combiner les filtres",
  and: "Et",
  or: "Ou",
  anyValue: "Toutes",
  typeToAddValue: "Appuyez sur Entrée pour ajouter la valeur.",
  removeValue: (value) => `Supprimer ${value}`,
  operators: {
    contains: "contient",
    doesNotContain: "ne contient pas",
    equals: "est égal à",
    doesNotEqual: "n’est pas égal à",
    startsWith: "commence par",
    endsWith: "se termine par",
    isEmpty: "est vide",
    isNotEmpty: "n’est pas vide",
    isAnyOf: "fait partie de",
    is: "est",
    not: "n’est pas",
    after: "est après le",
    onOrAfter: "est le ou après le",
    before: "est avant le",
    onOrBefore: "est le ou avant le",
    "=": "=",
    "!=": "≠",
    ">": ">",
    ">=": "≥",
    "<": "<",
    "<=": "≤",
  },
  aggregationFunctions: {
    sum: "Somme",
    avg: "Moyenne",
    min: "Minimum",
    max: "Maximum",
    size: "Nombre",
    "size(true)": "Nombre de oui",
    "size(false)": "Nombre de non",
  },
  usePivot: "Afficher en tableau croisé",
  pivotFields: "Champs",
  pivotRows: "Lignes",
  pivotColumns: "Colonnes",
  pivotValues: "Valeurs",
  searchFields: "Rechercher des champs",
  noMatchingFields: "Aucun champ ne correspond.",
  emptyPivotArea: "Aucun champ",
  pivotFieldMenu: (title) => `Menu du champ ${title}`,
  addToRows: "Ajouter aux lignes",
  addToColumns: "Ajouter aux colonnes",
  addToValues: "Ajouter aux valeurs",
  moveUp: "Monter",
  moveDown: "Descendre",
  removeField: "Supprimer",
  usePivotField: (title) => `Utiliser ${title}`,
  pivotFunction: (title) => `Synthèse de ${title}`,
  pivotFieldMoved: (title, area, position) =>
    `Champ ${title} déplacé\u00a0: ${area}, position ${formatNumber(position)}`,
  pivotFieldRemoved: (title) => `Champ ${title} supprimé`,
};

export default french;
