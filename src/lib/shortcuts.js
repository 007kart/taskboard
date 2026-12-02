/** True when the key press happened while the user is typing in a field. */
export function isTypingTarget(target) {
  if (!(target instanceof HTMLElement)) return false;
  return target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName);
}

/**
 * Maps a key press to a board shortcut, or null. Shortcuts never fire while typing in a field,
 * with a modifier held, or while a dialog is open.
 */
export function shortcutFor(event, { dialogOpen }) {
  if (dialogOpen || event.ctrlKey || event.metaKey || event.altKey) return null;
  if (isTypingTarget(event.target)) return null;
  if (event.key === "n") return "new-task";
  if (event.key === "/") return "focus-search";
  return null;
}
