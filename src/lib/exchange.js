import { parseBoard } from "../store/persistence";

export const EXPORT_APP = "taskboard";
export const EXPORT_VERSION = 1;

/** The JSON text of a downloadable backup: the board plus a little metadata. */
export function serializeBoard(board, now = new Date()) {
  return JSON.stringify(
    { app: EXPORT_APP, version: EXPORT_VERSION, exportedAt: now.toISOString(), board },
    null,
    2,
  );
}

export function exportFileName(now = new Date()) {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `taskboard-${y}-${m}-${d}.json`;
}

/**
 * Reads the text of an imported file. Accepts a TaskBoard export or a bare saved board, and validates
 * it the same way saved data is validated, so a bad file can never put the app into a broken state.
 * Returns { ok: true, board } or { ok: false, error }.
 */
export function parseImport(text) {
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    return { ok: false, error: "That file is not valid JSON." };
  }

  if (data && typeof data === "object" && "app" in data && data.app !== EXPORT_APP) {
    return { ok: false, error: "That file was not exported from TaskBoard." };
  }
  if (data && typeof data === "object" && "version" in data && data.version !== EXPORT_VERSION) {
    return { ok: false, error: "That export is from a newer version of TaskBoard." };
  }

  const board = parseBoard(data && typeof data === "object" && "board" in data ? data.board : data);
  if (!board) return { ok: false, error: "That file does not contain a valid TaskBoard board." };
  return { ok: true, board };
}
