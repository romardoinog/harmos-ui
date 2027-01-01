import createFormulaErrorText from "../labels/create-formula-error-text";
import createNumberTexts from "../labels/create-number-texts";
import { type DataTableLabels } from "../types/labels";

const { formatNumber, formatCount } = createNumberTexts("de");

/** The names of the result types of a computed column. The text of a formula error shows them too. */
const COLUMN_TYPES = {
  number: "Zahl",
  string: "Text",
  boolean: "Ja oder Nein",
  date: "Datum",
  dateTime: "Datum und Uhrzeit",
};

/** The German texts of a `DataTable`, for its prop `localeText`. */
const german: DataTableLabels = {
  // The frame, the footer and the selection
  clearValue: "Leeren",
  previousPage: "Vorherige Seite",
  nextPage: "Nächste Seite",
  rowsPerPage: "Zeilen pro Seite",
  allRowsPerPage: "Alle",
  selectRow: "Zeile auswählen",
  unselectRow: "Auswahl der Zeile aufheben",
  selectAllRows: "Alle Zeilen auswählen",
  unselectAllRows: "Auswahl aller Zeilen aufheben",
  selectionColumn: "Auswahl",
  displayedRows({ from, to, count, estimated }) {
    const range = `${formatNumber(from)}–${formatNumber(to)}`;
    if (count >= 0) return `${range} von ${formatNumber(count)}`;
    if (estimated != null && estimated > to) {
      return `${range} von etwa ${formatNumber(estimated)}`;
    }
    return `${range} von mehr als ${formatNumber(to)}`;
  },
  totalRows: (count) =>
    formatCount(count, { one: "# Zeile", other: "# Zeilen" }),
  selectedRows: (count) =>
    formatCount(count, {
      one: "# Zeile ausgewählt",
      other: "# Zeilen ausgewählt",
    }),
  sortedBy(title, direction) {
    if (direction == null) return `Nicht nach „${title}“ sortiert`;
    return direction === "asc"
      ? `Nach „${title}“ aufsteigend sortiert`
      : `Nach „${title}“ absteigend sortiert`;
  },
  formatNumber,

  // The column titles and their menus
  columnMenu: (title) => `Spaltenmenü für „${title}“`,
  previousColumns: "Vorherige Spalten",
  nextColumns: "Nächste Spalten",
  sortAndColumns: "Sortierung und Spalten",
  sortRows: "Sortieren",
  sortAscending: "Aufsteigend sortieren",
  sortDescending: "Absteigend sortieren",
  unsort: "Sortierung aufheben",
  pinToStart: "Am Anfang fixieren",
  pinToEnd: "Am Ende fixieren",
  unpin: "Fixierung aufheben",
  filterColumn: "Filtern",
  hideColumn: "Spalte ausblenden",
  manageColumns: "Spalten verwalten",
  autosizeColumn: "Breite automatisch anpassen",
  groupBy: (title) => `Nach „${title}“ gruppieren`,
  stopGroupingBy: (title) => `Gruppierung nach „${title}“ aufheben`,
  aggregation: "Zusammenfassung",
  noAggregation: "Keine",
  addComputedColumn: "Berechnete Spalte hinzufügen",
  editComputedColumn: "Berechnete Spalte bearbeiten",
  deleteComputedColumn: "Berechnete Spalte löschen",
  activeFilters: (count) =>
    formatCount(count, { one: "# aktiver Filter", other: "# aktive Filter" }),
  sortPosition: (position) => `Sortierebene ${formatNumber(position)}`,
  computedColumnMark: "Berechnete Spalte",
  computedColumnProblem: (problem) =>
    `Berechnete Spalte mit einem Problem: ${problem}`,
  formulaErrorText: createFormulaErrorText(COLUMN_TYPES, {
    noCell: "An dieser Position gibt es keine Zelle.",
    rangeOutside: "Der Bereich geht über die Tabelle hinaus.",
    noColumnAt: "An dieser Position gibt es keine Spalte.",
    noColumn: "Es gibt keine Spalte {field}.",
    noRow: "Es gibt keine Zeile {id}.",
    ownCell: "Die Formel liest ihre eigene Zelle.",
    readsItself: "Die Formel liest sich selbst.",
    otherRow: "Die Formel kann nur ihre eigene Zeile lesen.",
    lostReference: "Die Formel hat einen Bezug verloren.",
    openQuote: "Bei einem Text fehlt das schließende Anführungszeichen.",
    manyColumns: "{text} umfasst mehr als eine Spalte.",
    unknownCharacter: "Die Formel kennt „{character}“ nicht.",
    incomplete: "Die Formel ist nicht vollständig.",
    mistakeAt: "Die Formel hat einen Fehler bei Zeichen {position}.",
    endsEarly: "Die Formel endet zu früh.",
    formattedNeedsCell:
      "FORMATTED braucht einen Bezug auf eine einzelne Zelle.",
    tooManyLevels: "Die Formel hat zu viele Ebenen.",
    noEqualsSign: "Eine Formel beginnt mit =.",
    noFunction: "Es gibt keine Funktion {functionName}.",
    wrongArgumentCount:
      "{functionName} hat eine falsche Anzahl von Argumenten.",
    noRangeArgument: "{functionName} nimmt keinen Bereich an.",
    rangeAsValue:
      "Ein Bereich passt nur in eine Funktion, die einen Bereich annimmt, zum Beispiel SUM.",
    notNumber: "„{value}“ ist keine Zahl.",
    notBoolean: "„{value}“ ist weder TRUE noch FALSE.",
    resultNotNumber: "Das Ergebnis ist keine Zahl.",
    resultNotType: "Das Ergebnis hat nicht den Typ „{type}“.",
    divideByZero: "Die Formel teilt durch 0.",
    noNumbers: "Es gibt keine Zahl für den Durchschnitt.",
    zeroNegativePower: "0 hat keine negative Potenz.",
    negativeCount: "Die Anzahl ist kleiner als 0.",
    textTooLong: "Der Text ist länger als {max} Zeichen.",
    fieldShape:
      "Das Feld braucht Buchstaben, Ziffern oder _, und am Anfang darf keine Ziffer stehen.",
    fieldTaken: "Die Tabelle hat bereits eine Spalte {field}.",
    fieldIsCell: "{field} ist der Name einer Zelle.",
  }),
  resizeColumn: (title) => `Breite von „${title}“ ändern`,
  columnResized: (title, width) =>
    `„${title}“ ist ${formatNumber(width)} Pixel breit`,
  columnMoved: (title, position, count) =>
    `„${title}“ auf Position ${formatNumber(position)} von ${formatNumber(count)} verschoben`,
  columnMoveRejected: (title) =>
    `„${title}“ kann nicht dorthin verschoben werden`,
  headerFilter: (title) => `„${title}“ filtern`,
  headerFilterOperator: (title) => `Operator für „${title}“`,
  clearHeaderFilter: (title) => `Filter für „${title}“ löschen`,

  // The rows, the groups and the states without rows
  loading: "Wird geladen",
  noColumns: "Keine Spalten",
  showColumns: "Spalten verwalten",
  noRows: "Keine Zeilen",
  noResults: "Keine Zeile passt zur Suche oder zu den Filtern.",
  emptyPivot:
    "Fügen Sie Felder zu Zeilen, Spalten und Werten hinzu, um eine Pivot-Tabelle zu sehen.",
  loadError: "Die Zeilen konnten nicht geladen werden.",
  retry: "Erneut versuchen",
  expandDetails: "Details anzeigen",
  collapseDetails: "Details ausblenden",
  detailColumn: "Details",
  expandGroup: "Untergeordnete Zeilen anzeigen",
  collapseGroup: "Untergeordnete Zeilen ausblenden",
  groupColumn: "Gruppe",
  total: "Gesamt",
  moveRow: "Zeile verschieben",
  moveRowKeys: "Ziehen Sie die Zeile oder drücken Sie Alt und eine Pfeiltaste",
  reorderColumn: "Verschieben",
  rowMoved: (position, count) =>
    `Zeile auf Position ${formatNumber(position)} von ${formatNumber(count)} verschoben`,
  rowNotMoved: "Die Zeile kann nicht dorthin verschoben werden",
  rowMoveCanceled: "Verschieben abgebrochen",
  yes: "Ja",
  no: "Nein",
  moreActions: "Weitere Aktionen",
  showFullText: "Ganzen Text anzeigen",
  moreValues: (count) => `+${formatNumber(count)}`,
  showAllValues: "Alle Werte anzeigen",

  // The editors, the formulas and the computed columns
  editCell: (title) => `„${title}“ bearbeiten`,
  emptyOption: "Keine Angabe",
  noOptions: "Keine Optionen",
  openOptions: "Öffnen",
  checkingValue: "Wert wird geprüft",
  savingValue: "Änderung wird gespeichert",
  unfitValue: "Dieser Text passt nicht zur Spalte.",
  fillHandle: "Zellen neben der Auswahl ausfüllen",
  formulaBar: "Formel",
  formulaBarHint: "Zelle auswählen",
  cellName: (title, row) => `${title}, Zeile ${formatNumber(row)}`,
  formulaResult: "Ergebnis:",
  formulaSuggestions: "Vorschläge",
  newComputedColumn: "Neue berechnete Spalte",
  computedColumn: "Berechnete Spalte bearbeiten",
  computedColumnTitle: "Titel",
  computedColumnFormula: "Formel",
  computedColumnType: "Typ",
  computedColumnDescription: "Beschreibung",
  computedColumnLocked: "Diese Spalte ist gesperrt.",
  computedColumnTypes: COLUMN_TYPES,
  numberStyle: "Zahlenformat",
  numberStyles: {
    decimal: "Standard",
    currency: "Währung",
    percent: "Prozent",
  },
  currencyCode: "Währungscode",
  currencyCodeHint: "Drei Buchstaben, zum Beispiel EUR.",
  minimumDecimals: "Nachkommastellen (min.)",
  maximumDecimals: "Nachkommastellen (max.)",
  wrongDecimals:
    "Geben Sie 0 oder mehr ein. Das Maximum darf nicht kleiner als das Minimum sein.",
  groupDigits: "Tausendertrennzeichen",
  insertField: "Feld einfügen",
  insertFunction: "Funktion einfügen",
  save: "Speichern",
  cancel: "Abbrechen",

  // The toolbar and the panels
  search: "Suchen",
  clearSearch: "Suche löschen",
  columns: "Spalten",
  filters: "Filter",
  pivot: "Pivot",
  export: "Exportieren",
  exportCsv: "Als CSV herunterladen",
  exportExcel: "Als Excel herunterladen",
  exportPrint: "Drucken",
  exportLoadedCsv: "Geladene Zeilen als CSV herunterladen",
  exportLoadedExcel: "Geladene Zeilen als Excel herunterladen",
  exportLoadedPrint: "Geladene Zeilen drucken",
  exportFailed: "Der Export ist fehlgeschlagen",
  openFailed: "Öffnen fehlgeschlagen. Bitte erneut versuchen.",
  density: "Zeilenabstand",
  densities: {
    compact: "Kompakt",
    standard: "Standard",
    comfortable: "Großzügig",
  },
  undo: "Rückgängig",
  redo: "Wiederholen",
  filterCount: (count) => `${formatNumber(count)} Filter`,
  ignoredFilters: (count) =>
    `Die Pivot-Tabelle ignoriert ${formatNumber(count)} Filter`,
  resultCount(shown, total) {
    const rows = formatCount(total, { one: "# Zeile", other: "# Zeilen" });
    return `${formatNumber(shown)} von ${rows}`;
  },
  closeSearch: "Suche schließen",
  searchColumns: "Spalten suchen",
  showAllColumns: "Alle ein- oder ausblenden",
  resetColumns: "Zurücksetzen",
  noMatchingColumns: "Keine passenden Spalten.",
  movePanelColumn: (title) => `„${title}“ verschieben`,
  movePanelColumnHint:
    "Drücken Sie die Pfeiltaste nach oben oder unten, um die Spalte zu verschieben.",
  addFilter: "Filter hinzufügen",
  removeAllFilters: "Alle entfernen",
  removeFilter: "Filter entfernen",
  filterColumnField: "Spalte",
  filterOperator: "Operator",
  filterValue: "Wert",
  filterLogic: "Filter verknüpfen",
  and: "Und",
  or: "Oder",
  anyValue: "Beliebig",
  typeToAddValue: "Drücken Sie die Eingabetaste, um den Wert hinzuzufügen.",
  removeValue: (value) => `„${value}“ entfernen`,
  operators: {
    contains: "enthält",
    doesNotContain: "enthält nicht",
    equals: "ist gleich",
    doesNotEqual: "ist ungleich",
    startsWith: "beginnt mit",
    endsWith: "endet mit",
    isEmpty: "ist leer",
    isNotEmpty: "ist nicht leer",
    isAnyOf: "ist einer von",
    is: "ist",
    not: "ist nicht",
    after: "ist nach",
    onOrAfter: "ist am oder nach",
    before: "ist vor",
    onOrBefore: "ist am oder vor",
    "=": "=",
    "!=": "≠",
    ">": ">",
    ">=": "≥",
    "<": "<",
    "<=": "≤",
  },
  aggregationFunctions: {
    sum: "Summe",
    avg: "Durchschnitt",
    min: "Minimum",
    max: "Maximum",
    size: "Anzahl",
    "size(true)": "Anzahl Ja",
    "size(false)": "Anzahl Nein",
  },
  usePivot: "Als Pivot-Tabelle anzeigen",
  pivotFields: "Felder",
  pivotRows: "Zeilen",
  pivotColumns: "Spalten",
  pivotValues: "Werte",
  searchFields: "Felder suchen",
  noMatchingFields: "Keine passenden Felder.",
  emptyPivotArea: "Keine Felder",
  pivotFieldMenu: (title) => `Feldmenü für „${title}“`,
  addToRows: "Zu Zeilen hinzufügen",
  addToColumns: "Zu Spalten hinzufügen",
  addToValues: "Zu Werten hinzufügen",
  moveUp: "Nach oben",
  moveDown: "Nach unten",
  removeField: "Entfernen",
  usePivotField: (title) => `„${title}“ verwenden`,
  pivotFunction: (title) => `Zusammenfassung von „${title}“`,
  pivotFieldMoved: (title, area, position) =>
    `„${title}“ verschoben: ${area}, Position ${formatNumber(position)}`,
  pivotFieldRemoved: (title) => `„${title}“ entfernt`,
};

export default german;
