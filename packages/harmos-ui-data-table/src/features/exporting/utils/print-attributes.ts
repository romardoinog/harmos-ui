/*
 * The marks stand in their own file, because the shell sets them on each table, and the code of the
 * print loads only at the first print.
 */

/** Marks the toolbar of a table, so a print can show a copy of it. */
export const TOOLBAR_ATTRIBUTE = "data-table-toolbar";

/** Marks the footer of a table, so a print can show a copy of it. */
export const FOOTER_ATTRIBUTE = "data-table-footer";
