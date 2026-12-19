/**
 * Sends a bucket move. When the server answers that the bucket needs a reason (428), asks for one and
 * sends the move again with it. Plain DOM, so every place that moves things gets the same prompt.
 */
async function requestMove(body: Record<string, unknown>): Promise<Response> {
  const send = (payload: Record<string, unknown>) =>
    fetch("/api/buckets/move", {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
  const res = await send(body);
  if (res.status !== 428) return res;
  const note = await askReason();
  if (note === null) throw new Error("Not moved: No Build needs a reason.");
  return send({ ...body, note });
}

const STYLE = {
  dialog: "margin:auto;width:min(26rem,calc(100vw - 2rem));padding:20px;border-radius:16px;border:1px solid var(--card-border,#ddd);background:var(--card,#fff);color:var(--foreground,#111);box-shadow:0 24px 60px -20px rgba(0,0,0,.35)",
  title: "margin:0 0 4px;font-size:15px;font-weight:700",
  hint: "margin:0 0 12px;font-size:12.5px;color:var(--muted-foreground,var(--muted,#666))",
  field: "display:block;width:100%;box-sizing:border-box;padding:10px 12px;border-radius:10px;border:1px solid var(--card-border,#ddd);background:var(--background,#fff);color:inherit;font:inherit;font-size:13px;resize:vertical",
  row: "display:flex;justify-content:flex-end;gap:8px;margin-top:14px",
  button: "height:34px;padding:0 14px;border-radius:9px;border:1px solid var(--card-border,#ddd);background:transparent;color:inherit;font-size:13px;font-weight:600;cursor:pointer",
  primary: "background:var(--foreground,#111);color:var(--background,#fff);border-color:var(--foreground,#111)",
};

/** The reason typed, or null if the person backed out. */
function askReason(): Promise<string | null> {
  return new Promise((resolve) => {
    const make = <K extends keyof HTMLElementTagNameMap>(tag: K, style: string, text = "") => {
      const element = document.createElement(tag);
      element.style.cssText = style;
      element.textContent = text;
      return element;
    };
    const dialog = make("dialog", STYLE.dialog);
    dialog.setAttribute("aria-label", "Reason for No Build");
    const form = make("form", "margin:0");
    const field = make("textarea", STYLE.field);
    Object.assign(field, { rows: 4, maxLength: 2000, required: true, placeholder: "Reason or comments" });
    field.setAttribute("aria-label", "Reason or comments");
    const cancel = make("button", STYLE.button, "Cancel");
    cancel.type = "button";
    const save = make("button", `${STYLE.button};${STYLE.primary}`, "Save");
    save.type = "submit";
    const row = make("div", STYLE.row);
    row.append(cancel, save);
    form.append(make("h2", STYLE.title, "Why No Build?"), make("p", STYLE.hint, "Saved with this item, only for you."), field, row);
    dialog.append(form);

    const finish = (value: string | null) => {
      dialog.close();
      dialog.remove();
      resolve(value);
    };
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const note = field.value.trim();
      if (note) finish(note);
      else field.focus();
    });
    cancel.addEventListener("click", () => finish(null));
    dialog.addEventListener("cancel", (event) => {
      event.preventDefault();
      finish(null);
    });
    // Keys and clicks stay here, so the window or menu underneath does not close on them.
    for (const type of ["keydown", "click", "pointerdown"]) dialog.addEventListener(type, (event) => event.stopPropagation());
    document.body.append(dialog);
    dialog.showModal();
    field.focus();
  });
}

/** Moves an item between buckets; open pages hear about it so their status stays right. */
export async function postMove(body: Parameters<typeof requestMove>[0]) {
  const res = await requestMove(body);
  if (res.ok) window.dispatchEvent(new Event("fynda:bucket-moved"));
  return res;
}
