import { useSyncExternalStore } from "react";

/** Whether clicking an item opens it in a dialog (the default) or as a full page. Kept per browser. */
const KEY = "fynda:open-in-dialog";
const CHANGED = "fynda:open-in-dialog-changed";

export function opensInDialog() {
  try {
    return window.localStorage.getItem(KEY) !== "off";
  } catch {
    return true;
  }
}

export function setOpensInDialog(on: boolean) {
  try {
    window.localStorage.setItem(KEY, on ? "on" : "off");
  } catch {}
  window.dispatchEvent(new Event(CHANGED));
}

function subscribe(listener: () => void) {
  window.addEventListener(CHANGED, listener);
  window.addEventListener("storage", listener);
  return () => {
    window.removeEventListener(CHANGED, listener);
    window.removeEventListener("storage", listener);
  };
}

export function useOpensInDialog() {
  return useSyncExternalStore(subscribe, opensInDialog, () => true);
}
