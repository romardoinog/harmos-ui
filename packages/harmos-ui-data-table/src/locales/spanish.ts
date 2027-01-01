import createFormulaErrorText from "../labels/create-formula-error-text";
import createNumberTexts from "../labels/create-number-texts";
import { type DataTableLabels } from "../types/labels";

const { formatNumber, formatCount } = createNumberTexts("es");

/** The names of the result types of a computed column. The text of a formula error shows them too. */
const COLUMN_TYPES = {
  number: "Número",
  string: "Texto",
  boolean: "Sí o no",
  date: "Fecha",
  dateTime: "Fecha y hora",
};

/** The Spanish texts of a `DataTable`, for its prop `localeText`. */
const spanish: DataTableLabels = {
  // The frame, the footer and the selection
  clearValue: "Borrar",
  previousPage: "Página anterior",
  nextPage: "Página siguiente",
  rowsPerPage: "Filas por página",
  allRowsPerPage: "Todas",
  selectRow: "Seleccionar fila",
  unselectRow: "Deseleccionar fila",
  selectAllRows: "Seleccionar todas las filas",
  unselectAllRows: "Deseleccionar todas las filas",
  selectionColumn: "Selección",
  displayedRows({ from, to, count, estimated }) {
    const range = `${formatNumber(from)}–${formatNumber(to)}`;
    if (count >= 0) return `${range} de ${formatNumber(count)}`;
    if (estimated != null && estimated > to) {
      return `${range} de aproximadamente ${formatNumber(estimated)}`;
    }
    return `${range} de más de ${formatNumber(to)}`;
  },
  totalRows: (count) =>
    formatCount(count, {
      one: "# fila",
      many: "# de filas",
      other: "# filas",
    }),
  selectedRows: (count) =>
    formatCount(count, {
      one: "# fila seleccionada",
      many: "# de filas seleccionadas",
      other: "# filas seleccionadas",
    }),
  sortedBy(title, direction) {
    if (direction == null) return `Sin ordenar por ${title}`;
    return direction === "asc"
      ? `Ordenado por ${title}, ascendente`
      : `Ordenado por ${title}, descendente`;
  },
  formatNumber,

  // The column titles and their menus
  columnMenu: (title) => `Menú de la columna ${title}`,
  previousColumns: "Columnas anteriores",
  nextColumns: "Columnas siguientes",
  sortAndColumns: "Orden y columnas",
  sortRows: "Ordenar",
  sortAscending: "Orden ascendente",
  sortDescending: "Orden descendente",
  unsort: "Quitar orden",
  pinToStart: "Fijar al inicio",
  pinToEnd: "Fijar al final",
  unpin: "Dejar de fijar",
  filterColumn: "Filtrar",
  hideColumn: "Ocultar columna",
  manageColumns: "Administrar columnas",
  autosizeColumn: "Ajustar ancho automáticamente",
  groupBy: (title) => `Agrupar por ${title}`,
  stopGroupingBy: (title) => `Dejar de agrupar por ${title}`,
  aggregation: "Resumen",
  noAggregation: "Ninguno",
  addComputedColumn: "Añadir columna calculada",
  editComputedColumn: "Editar columna calculada",
  deleteComputedColumn: "Eliminar columna calculada",
  activeFilters: (count) =>
    formatCount(count, {
      one: "# filtro activo",
      many: "# de filtros activos",
      other: "# filtros activos",
    }),
  sortPosition: (position) => `Nivel de orden ${formatNumber(position)}`,
  computedColumnMark: "Columna calculada",
  computedColumnProblem: (problem) =>
    `Columna calculada con un problema: ${problem}`,
  formulaErrorText: createFormulaErrorText(COLUMN_TYPES, {
    noCell: "No hay ninguna celda en esta posición.",
    rangeOutside: "El rango se sale de la tabla.",
    noColumnAt: "No hay ninguna columna en esta posición.",
    noColumn: "No hay ninguna columna {field}.",
    noRow: "No hay ninguna fila {id}.",
    ownCell: "La fórmula lee su propia celda.",
    readsItself: "La fórmula se lee a sí misma.",
    otherRow: "La fórmula solo puede leer su propia fila.",
    lostReference: "La fórmula perdió una referencia.",
    openQuote: "A un texto le falta la comilla de cierre.",
    manyColumns: "{text} abarca más de una columna.",
    unknownCharacter: "La fórmula no reconoce «{character}».",
    incomplete: "La fórmula no está completa.",
    mistakeAt: "La fórmula tiene un error en el carácter {position}.",
    endsEarly: "La fórmula termina antes de tiempo.",
    formattedNeedsCell: "FORMATTED necesita una referencia a una sola celda.",
    tooManyLevels: "La fórmula tiene demasiados niveles.",
    noEqualsSign: "Una fórmula empieza por =.",
    noFunction: "No hay ninguna función {functionName}.",
    wrongArgumentCount:
      "{functionName} tiene un número incorrecto de argumentos.",
    noRangeArgument: "{functionName} no admite un rango.",
    rangeAsValue:
      "Un rango solo se puede usar en una función que admita rangos, por ejemplo SUM.",
    notNumber: "«{value}» no es un número.",
    notBoolean: "«{value}» no es TRUE ni FALSE.",
    resultNotNumber: "El resultado no es un número.",
    resultNotType: "El resultado no es de tipo «{type}».",
    divideByZero: "La fórmula divide por 0.",
    noNumbers: "No hay ningún número para calcular el promedio.",
    zeroNegativePower: "0 no tiene potencia negativa.",
    negativeCount: "La cantidad es menor que 0.",
    textTooLong: "El texto tiene más de {max} caracteres.",
    fieldShape:
      "El campo necesita letras, dígitos o _, sin un dígito al principio.",
    fieldTaken: "La tabla ya tiene una columna {field}.",
    fieldIsCell: "{field} es el nombre de una celda.",
  }),
  resizeColumn: (title) => `Cambiar el ancho de ${title}`,
  columnResized: (title, width) =>
    `Ancho de ${title}: ${formatCount(width, { one: "# píxel", other: "# píxeles" })}`,
  columnMoved: (title, position, count) =>
    `Columna ${title} movida a la posición ${formatNumber(position)} de ${formatNumber(count)}`,
  columnMoveRejected: (title) =>
    `La columna ${title} no se puede mover a ese lugar`,
  headerFilter: (title) => `Filtrar ${title}`,
  headerFilterOperator: (title) => `Operador de ${title}`,
  clearHeaderFilter: (title) => `Borrar el filtro de ${title}`,

  // The rows, the groups and the states without rows
  loading: "Cargando",
  noColumns: "No hay columnas",
  showColumns: "Administrar columnas",
  noRows: "No hay filas",
  noResults: "Ninguna fila coincide con la búsqueda o los filtros.",
  emptyPivot:
    "Añade campos a las filas, las columnas y los valores para ver una tabla dinámica.",
  loadError: "No se pudieron cargar las filas.",
  retry: "Reintentar",
  expandDetails: "Mostrar detalles",
  collapseDetails: "Ocultar detalles",
  detailColumn: "Detalles",
  expandGroup: "Mostrar las filas del grupo",
  collapseGroup: "Ocultar las filas del grupo",
  groupColumn: "Grupo",
  total: "Total",
  moveRow: "Mover fila",
  moveRowKeys: "Arrastra la fila o pulsa Alt y una tecla de flecha",
  reorderColumn: "Mover",
  rowMoved: (position, count) =>
    `Fila movida a la posición ${formatNumber(position)} de ${formatNumber(count)}`,
  rowNotMoved: "La fila no se puede mover a ese lugar",
  rowMoveCanceled: "Movimiento cancelado",
  yes: "Sí",
  no: "No",
  moreActions: "Más acciones",
  showFullText: "Mostrar el texto completo",
  moreValues: (count) => `+${formatNumber(count)}`,
  showAllValues: "Mostrar todos los valores",

  // The editors, the formulas and the computed columns
  editCell: (title) => `Editar ${title}`,
  emptyOption: "Sin valor",
  noOptions: "No hay opciones",
  openOptions: "Abrir",
  checkingValue: "Comprobando el valor",
  savingValue: "Guardando el cambio",
  unfitValue: "Este texto no es válido para la columna.",
  fillHandle: "Rellenar las celdas junto a la selección",
  formulaBar: "Fórmula",
  formulaBarHint: "Elige una celda",
  cellName: (title, row) => `${title}, fila ${formatNumber(row)}`,
  formulaResult: "Resultado:",
  formulaSuggestions: "Sugerencias",
  newComputedColumn: "Nueva columna calculada",
  computedColumn: "Editar columna calculada",
  computedColumnTitle: "Título",
  computedColumnFormula: "Fórmula",
  computedColumnType: "Tipo",
  computedColumnDescription: "Descripción",
  computedColumnLocked: "Esta columna está bloqueada.",
  computedColumnTypes: COLUMN_TYPES,
  numberStyle: "Formato de número",
  numberStyles: {
    decimal: "Normal",
    currency: "Moneda",
    percent: "Porcentaje",
  },
  currencyCode: "Código de moneda",
  currencyCodeHint: "Tres letras, por ejemplo EUR.",
  minimumDecimals: "Mínimo de decimales",
  maximumDecimals: "Máximo de decimales",
  wrongDecimals: "Usa 0 o más, y un máximo que no sea menor que el mínimo.",
  groupDigits: "Separar los miles",
  insertField: "Insertar campo",
  insertFunction: "Insertar función",
  save: "Guardar",
  cancel: "Cancelar",

  // The toolbar and the panels
  search: "Buscar",
  clearSearch: "Borrar búsqueda",
  columns: "Columnas",
  filters: "Filtros",
  pivot: "Tabla dinámica",
  export: "Exportar",
  exportCsv: "Descargar como CSV",
  exportExcel: "Descargar como Excel",
  exportPrint: "Imprimir",
  exportLoadedCsv: "Descargar las filas cargadas como CSV",
  exportLoadedExcel: "Descargar las filas cargadas como Excel",
  exportLoadedPrint: "Imprimir las filas cargadas",
  exportFailed: "No se pudo exportar",
  openFailed: "No se pudo abrir. Inténtalo de nuevo.",
  density: "Densidad",
  densities: {
    compact: "Compacta",
    standard: "Estándar",
    comfortable: "Amplia",
  },
  undo: "Deshacer",
  redo: "Rehacer",
  filterCount: (count) =>
    formatCount(count, {
      one: "# filtro",
      many: "# de filtros",
      other: "# filtros",
    }),
  ignoredFilters: (count) =>
    formatCount(count, {
      one: "La tabla dinámica ignora # filtro",
      many: "La tabla dinámica ignora # de filtros",
      other: "La tabla dinámica ignora # filtros",
    }),
  resultCount(shown, total) {
    const rows = formatCount(total, {
      one: "# fila",
      many: "# de filas",
      other: "# filas",
    });
    return `${formatNumber(shown)} de ${rows}`;
  },
  closeSearch: "Cerrar búsqueda",
  searchColumns: "Buscar columnas",
  showAllColumns: "Mostrar u ocultar todas",
  resetColumns: "Restablecer",
  noMatchingColumns: "Ninguna columna coincide.",
  movePanelColumn: (title) => `Mover ${title}`,
  movePanelColumnHint:
    "Pulsa la flecha hacia arriba o hacia abajo para mover la columna.",
  addFilter: "Añadir filtro",
  removeAllFilters: "Quitar todos",
  removeFilter: "Quitar filtro",
  filterColumnField: "Columna",
  filterOperator: "Operador",
  filterValue: "Valor",
  filterLogic: "Combinar filtros",
  and: "Y",
  or: "O",
  anyValue: "Cualquiera",
  typeToAddValue: "Pulsa Intro para añadir el valor.",
  removeValue: (value) => `Quitar ${value}`,
  operators: {
    contains: "contiene",
    doesNotContain: "no contiene",
    equals: "es igual a",
    doesNotEqual: "no es igual a",
    startsWith: "empieza por",
    endsWith: "termina en",
    isEmpty: "está vacío",
    isNotEmpty: "no está vacío",
    isAnyOf: "es cualquiera de",
    is: "es",
    not: "no es",
    after: "es posterior a",
    onOrAfter: "es igual o posterior a",
    before: "es anterior a",
    onOrBefore: "es igual o anterior a",
    "=": "=",
    "!=": "≠",
    ">": ">",
    ">=": "≥",
    "<": "<",
    "<=": "≤",
  },
  aggregationFunctions: {
    sum: "Suma",
    avg: "Promedio",
    min: "Mínimo",
    max: "Máximo",
    size: "Recuento",
    "size(true)": "Recuento de sí",
    "size(false)": "Recuento de no",
  },
  usePivot: "Mostrar como tabla dinámica",
  pivotFields: "Campos",
  pivotRows: "Filas",
  pivotColumns: "Columnas",
  pivotValues: "Valores",
  searchFields: "Buscar campos",
  noMatchingFields: "Ningún campo coincide.",
  emptyPivotArea: "Sin campos",
  pivotFieldMenu: (title) => `Menú del campo ${title}`,
  addToRows: "Añadir a filas",
  addToColumns: "Añadir a columnas",
  addToValues: "Añadir a valores",
  moveUp: "Subir",
  moveDown: "Bajar",
  removeField: "Quitar",
  usePivotField: (title) => `Usar ${title}`,
  pivotFunction: (title) => `Resumen de ${title}`,
  pivotFieldMoved: (title, area, position) =>
    `Campo ${title} movido a ${area}, posición ${formatNumber(position)}`,
  pivotFieldRemoved: (title) => `Campo ${title} quitado`,
};

export default spanish;
