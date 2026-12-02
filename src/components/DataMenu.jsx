import { useRef } from "react";
import { useAppDispatch, useAppSelector } from "../store/hooks";
import { replaceBoard } from "../store/boardSlice";
import { setNotice } from "../store/uiSlice";
import { selectBoard } from "../store/selectors";
import { exportFileName, parseImport, serializeBoard } from "../lib/exchange";
import { downloadText } from "../lib/download";

const button =
  "rounded border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-blue-600";

/** Export the board to a JSON file, or replace it from a previously exported file. */
export function DataMenu() {
  const dispatch = useAppDispatch();
  const board = useAppSelector(selectBoard);
  const fileRef = useRef(null);

  function handleExport() {
    downloadText(exportFileName(), serializeBoard(board));
  }

  async function handleFile(event) {
    const input = event.target;
    const file = input.files?.[0];
    input.value = "";
    if (!file) return;
    const result = parseImport(await file.text());
    if (!result.ok) {
      dispatch(setNotice(`Import failed. ${result.error}`));
      return;
    }
    const count = Object.keys(result.board.tasks).length;
    if (
      !window.confirm(`Replace your current board with ${count} imported ${count === 1 ? "task" : "tasks"}?`)
    )
      return;
    dispatch(replaceBoard(result.board));
    dispatch(setNotice(null));
  }

  return (
    <>
      <button type="button" className={button} onClick={handleExport}>
        Export
      </button>
      <button type="button" className={button} onClick={() => fileRef.current?.click()}>
        Import
      </button>
      <input
        ref={fileRef}
        type="file"
        accept="application/json,.json"
        className="sr-only"
        tabIndex={-1}
        aria-label="Import board file"
        onChange={handleFile}
      />
    </>
  );
}
