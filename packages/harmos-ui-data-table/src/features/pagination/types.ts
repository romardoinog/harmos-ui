/** The current page, from 0, and the number of rows on it. */
export interface PaginationModel {
  page: number;
  /** -1 shows every row. Default 25. */
  pageSize: number;
}

/** What a server knows about the next page if it does not know the number of rows. */
export interface PaginationMeta {
  /** With false, the open page is the last one. */
  hasNextPage?: boolean;
}

/** The props of a `DataTable` about its pages. */
export interface PaginationProps {
  /** With false, every row is in one list. Default true. */
  pagination?: boolean;
  /**
   * The page and its size, if the app keeps them. Change them in `onPaginationModelChange`. The size
   * must be one of `pageSizeOptions`, else the list of sizes shows no choice.
   */
  paginationModel?: PaginationModel;
  /** Runs when the page or its size changes, also if a filter or a sort opens the first page. */
  onPaginationModelChange?(model: PaginationModel): void;
  /** With `server`, `rows` holds only the current page. Default `client`. */
  paginationMode?: "client" | "server";
  /** The page sizes that a person can pick. -1 stands for all rows. Default 10, 25, 50 and 100. */
  pageSizeOptions?: ReadonlyArray<number | { value: number; label: string }>;
  /**
   * Shows as many rows as fit without scrolling, and hides the list of page sizes. The table needs a
   * `height` for it. Every page has the same size, so if the rows have different heights, the first
   * rows of the table decide it. Default false.
   */
  autoPageSize?: boolean;
  /**
   * The number of rows on the server, or -1 if it is unknown. It has no effect without
   * `paginationMode="server"` or a `dataSource`.
   */
  rowCount?: number;
  /** Runs when `setRowCount` or a server gives another number of rows. */
  onRowCountChange?(count: number): void;
  /** Says if there is a next page while the number of rows is unknown. */
  paginationMeta?: PaginationMeta;
  /** Runs when `setPaginationMeta` or a server gives another value. */
  onPaginationMetaChange?(meta: PaginationMeta): void;
  /** Shown in the footer while the real number is unknown. */
  estimatedRowCount?: number;
  /** Takes the whole footer away. Default false. */
  hideFooter?: boolean;
  /** Takes the page size and the page buttons out of the footer. Default false. */
  hideFooterPagination?: boolean;
  /** Takes the number of rows out of the footer. Default false. */
  hideFooterRowCount?: boolean;
}

/** The part of the state about the pages. */
export interface PaginationState {
  paginationModel: PaginationModel;
  /** What `setRowCount` or the data source gave. The prop wins. */
  rowCount: number | null;
  paginationMeta: PaginationMeta;
  /** The page size that fits, for `autoPageSize`. */
  fittingPageSize: number | null;
}

/** The pages part of `initialState`. */
export interface PaginationInitialState {
  pagination?: {
    paginationModel?: Partial<PaginationModel>;
    rowCount?: number;
    meta?: PaginationMeta;
  };
}

/** The methods about the pages. */
export interface PaginationApi {
  /** Returns the open page and its size. */
  getPaginationModel(): PaginationModel;
  /**
   * Opens a page with a size. A page after the last one opens the last one, as soon as the table has
   * a row.
   */
  setPaginationModel(model: PaginationModel): void;
  /** Opens a page, counted from 0. A page after the last one opens the last one. */
  setPage(page: number): void;
  /** Changes the page size. The first row that shows now stays on the open page. */
  setPageSize(pageSize: number): void;
  /**
   * Sets the number of rows on the server, or -1 if it is unknown. If the app sets the `rowCount`
   * prop, only `onRowCountChange` runs.
   */
  setRowCount(count: number): void;
  /** Returns what is known about the next page. */
  getPaginationMeta(): PaginationMeta;
  /**
   * Sets if there is a next page. `hasNextPage: false` counts for the page, sort and filter that
   * show at the call. With server pages, the table takes it back when the rows of another page
   * arrive, unless the app passes `paginationMeta`.
   */
  setPaginationMeta(meta: PaginationMeta): void;
  /**
   * Returns the number of rows over all pages, after the filter. In a table with groups or a tree, it
   * counts only the top level. It returns -1 if the number is unknown.
   */
  getRowCount(): number;
}

/** The events about the pages. */
export interface PaginationEvents {
  /** The page or its size changed. */
  paginationModelChange: PaginationModel;
  /** The table learned something else about the next page. */
  paginationMetaChange: PaginationMeta;
  /** The number of rows on the server changed. */
  rowCountChange: number;
}
