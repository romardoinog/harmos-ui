import { type Table } from "../../../core/table";
import { ROOT_ROW_ID, type RowId } from "../../rows/types";
import { type ServerBranch } from "../types";
import { type BranchRequest } from "./apply-response";
import { type AnswerSource } from "./create-branch-loader";
import getRenderedRanges from "./get-rendered-ranges";
import { getRequestSize, isLazy, type RowRange } from "./get-request-params";

const DEFAULT_THROTTLE_MS = 500;

/** Loads the rows of a list without pages while a person scrolls. */
export interface LazyLoading {
  /** Loads the skeleton rows in view, at most once per `lazyLoadingRequestThrottleMs`. */
  loadSkeletons: () => void;
  /**
   * Call it before a request, and call the result after the answer is in the table. The skeletons
   * that the answer leaves ask again only after their range loses a row. They stop if the server
   * then gives the same rows as before.
   */
  watchRequest: (request: BranchRequest) => (source: AnswerSource) => void;
  /** Loads the skeletons in view, also the ones of a range that the server has answered before. */
  reloadSkeletons: () => void;
  /** Loads the next rows while their number is unknown. Runs when the end of the rows is near. */
  reachEnd: (params: { visibleRowsCount: number }) => void;
  /** Takes over a number of rows that the app changed. */
  syncRowCount: () => void;
  stop: () => void;
}

interface LazyActions {
  /** Adds the rows of a range to the loaded ones. */
  loadRange: (
    parentId: RowId,
    range: RowRange,
    skipCache: boolean,
  ) => Promise<void>;
  /** Loads the list again from its start. */
  reload: () => void;
}

function countLoadedRows({ rowIds }: ServerBranch) {
  let count = rowIds.length;
  while (count > 0 && rowIds[count - 1] == null) count--;
  return count;
}

/** Makes the list longer or shorter. Null holds the place of each row that is not loaded yet. */
function resizeList(table: Table, branch: ServerBranch, rowCount: number) {
  const rowIds: Array<RowId | null> = [];
  for (let index = 0; index < rowCount; index++) {
    rowIds.push(branch.rowIds[index] ?? null);
  }
  const { getState, setState } = table.store;
  const nextBranches = new Map(getState().serverBranches);
  nextBranches.set(ROOT_ROW_ID, { rowIds, rowCount });
  setState({ serverBranches: nextBranches });
}

/** The ids of a range, with null for a skeleton. */
type RangeIds = ReadonlyArray<RowId | null>;

/** What the last answer for a range left in the table. */
interface RangeAnswer {
  start: number;
  ids: RangeIds;
  /** The range had lost a row, and the server gave the same ids as before. */
  isRepeated: boolean;
}

function readRange(
  table: Table,
  parentId: RowId,
  { start, end }: RowRange,
): RangeIds {
  const { serverBranches, rowsById } = table.store.getState();
  const ids = (serverBranches?.get(parentId)?.rowIds ?? []).slice(
    start,
    end + 1,
  );
  for (let i = 0, len = ids.length; i < len; i++) {
    const id = ids[i] ?? null;
    if (id != null && !rowsById.has(id)) ids[i] = null;
  }
  return ids;
}

/** Whether the places that an answer and a range both cover still hold the ids of the answer. */
function isAnswerShown(answer: RangeAnswer, start: number, ids: RangeIds) {
  const first = Math.max(answer.start, start);
  const end = Math.min(answer.start + answer.ids.length, start + ids.length);
  for (let place = first; place < end; place++) {
    if (answer.ids[place - answer.start] !== ids[place - start]) return false;
  }
  return true;
}

/** Whether a range lost a row that any of the answers gave it, also an answer for other places. */
function hasLostRow(
  answers: Iterable<RangeAnswer>,
  start: number,
  ids: RangeIds,
) {
  for (const answer of answers) {
    if (!isAnswerShown(answer, start, ids)) return true;
  }
  return false;
}

/** Names a range by the places that exist, because a request can go past the end of the list. */
function getRangeKey(start: number, ids: RangeIds) {
  return `${start}+${ids.length}`;
}

/** Remembers the last answer for each range, by the parent of the rows. */
function createRangeAnswers(table: Table) {
  const answersByParent = new Map<RowId, Map<string, RangeAnswer>>();

  /** Lets every range of a parent load again. The top level holds all the other parents. */
  function forget(parentId: RowId) {
    if (parentId === ROOT_ROW_ID) answersByParent.clear();
    else answersByParent.delete(parentId);
  }

  function compare(parentId: RowId, range: RowRange) {
    const ids = readRange(table, parentId, range);
    const key = getRangeKey(range.start, ids);
    const answers = answersByParent.get(parentId) ?? null;
    const answer = answers?.get(key) ?? null;
    return {
      ids,
      key,
      /** Null if the range has no answer yet. */
      hasChanged:
        answer == null ? null : !isAnswerShown(answer, range.start, ids),
      isRepeated: answer?.isRepeated === true,
      isCacheOld: hasLostRow(answers?.values() ?? [], range.start, ids),
    };
  }

  /** Stores what an answer left. `hadLostRow` says how the range was before the request. */
  function note(
    { parentId, params, isFill }: BranchRequest,
    source: AnswerSource,
    hadLostRow: boolean,
  ) {
    // The list starts again, for example with another sort.
    if (!isFill) forget(parentId);
    const { ids, key, hasChanged } = compare(parentId, params);
    // A range that lost nothing gets the same rows also from a server whose rows move, and the
    // cache knows nothing about a move. So neither of them says that another request is useless.
    const isRepeated =
      hadLostRow && source === "server" && hasChanged === false;
    const answers =
      answersByParent.get(parentId) ?? new Map<string, RangeAnswer>();
    answers.set(key, { start: params.start, ids, isRepeated });
    answersByParent.set(parentId, answers);
  }

  return {
    forget,
    compare,
    watchRequest(request: BranchRequest) {
      const hadLostRow =
        isLazy(table) &&
        compare(request.parentId, request.params).hasChanged === true;
      return (source: AnswerSource) => {
        if (isLazy(table)) note(request, source, hadLostRow);
      };
    },
  };
}

function loadRenderedSkeletons(
  table: Table,
  { loadRange }: LazyActions,
  answers: ReturnType<typeof createRangeAnswers>,
) {
  const { getState } = table.store;
  // Without a size, every row is in the render range. That would load the whole table.
  if (getState().viewportHeight === 0) return;
  const ranges = getRenderedRanges(table, { onlySkeletons: true });
  for (const [parentId, range] of ranges) {
    // The answer of the running request looks for skeletons again.
    if (getState().loadingBranches.has(parentId)) continue;
    const { hasChanged, isRepeated, isCacheOld } = answers.compare(
      parentId,
      range,
    );
    // The server can count more rows than it has, and would give the same answer without end. Two
    // ranges that share a row take it from each other, and the repeated answer ends that.
    if (hasChanged === false || isRepeated) continue;
    // The cache still has the rows from before another range took one of them.
    void loadRange(parentId, range, isCacheOld);
  }
}

/** Creates what loads the skeletons in view, at most once per `lazyLoadingRequestThrottleMs`. */
function createSkeletonLoader(
  table: Table,
  actions: LazyActions,
  answers: ReturnType<typeof createRangeAnswers>,
) {
  let timer: ReturnType<typeof setTimeout> | null = null;
  let isWaiting = false;

  function loadSkeletons() {
    if (!isLazy(table)) return;
    if (timer != null) {
      isWaiting = true;
      return;
    }
    const { lazyLoadingRequestThrottleMs } = table.store.getProps();
    timer = setTimeout(() => {
      timer = null;
      if (!isWaiting) return;
      isWaiting = false;
      loadSkeletons();
    }, lazyLoadingRequestThrottleMs ?? DEFAULT_THROTTLE_MS);
    loadRenderedSkeletons(table, actions, answers);
  }

  return {
    loadSkeletons,
    stop() {
      if (timer != null) clearTimeout(timer);
      timer = null;
      isWaiting = false;
    },
  };
}

/** Loads the rows after the last one, if their number is unknown and none of them loads now. */
function loadNext(table: Table, { loadRange }: LazyActions) {
  const { serverBranches, loadingBranches } = table.store.getState();
  const branch = serverBranches?.get(ROOT_ROW_ID) ?? null;
  if (!isLazy(table) || branch == null || branch.rowCount !== -1) return;
  if (loadingBranches.has(ROOT_ROW_ID)) return;
  const start = branch.rowIds.length;
  const end = start + getRequestSize(table) - 1;
  void loadRange(ROOT_ROW_ID, { start, end }, false);
}

/** Creates the lazy loading, which does nothing without `lazyLoading`. */
export default function createLazyLoading(
  table: Table,
  actions: LazyActions,
): LazyLoading {
  const { getState, getProps } = table.store;
  let lastRowCount = -1;
  /** The number of rows whose end came into view. Null after more rows arrived. */
  let endCount: number | null = null;
  const answers = createRangeAnswers(table);
  const { loadSkeletons, stop } = createSkeletonLoader(table, actions, answers);

  function noteEnd({ parentId, isFill }: BranchRequest) {
    if (parentId !== ROOT_ROW_ID) return;
    if (table.selectors.pageRowIds().length !== endCount) endCount = null;
    // The view reports each number of rows once. A new list can have as many rows as the old one,
    // so its end would never be reported.
    else if (!isFill) loadNext(table, actions);
  }

  return {
    loadSkeletons,
    stop,
    watchRequest(request) {
      const noteAnswer = answers.watchRequest(request);
      return (source) => {
        noteAnswer(source);
        noteEnd(request);
      };
    },
    reloadSkeletons() {
      answers.forget(ROOT_ROW_ID);
      loadSkeletons();
    },
    reachEnd({ visibleRowsCount }) {
      endCount = visibleRowsCount;
      loadNext(table, actions);
    },
    syncRowCount() {
      const rowCount = getProps().rowCount ?? getState().rowCount ?? -1;
      if (rowCount === lastRowCount) return;
      lastRowCount = rowCount;
      const branch = getState().serverBranches?.get(ROOT_ROW_ID) ?? null;
      if (!isLazy(table) || branch == null) return;
      if (branch.rowCount === rowCount) return;
      if (rowCount < countLoadedRows(branch)) {
        actions.reload();
        return;
      }
      // The places at the end can be new, also if the list had this length before.
      answers.forget(ROOT_ROW_ID);
      resizeList(table, branch, rowCount);
      loadSkeletons();
    },
  };
}
