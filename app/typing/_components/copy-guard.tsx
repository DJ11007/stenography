"use client";
import { useEffect } from "react";

// Copy protection for the student section (A2, owner, 5 Dec 2026): typing passages, Word/Excel question papers,
// solutions and results cannot be selected, copied, cut, dragged or right-clicked. Typing boxes, form fields and the
// Word editor's own page (contenteditable) keep working as before -- including copy / paste inside the document,
// which some Word questions need. The Excel sheet copies through its own clipboard, not these events.
// (A phone photo can't be stopped; this only makes copying hard. The name watermark shows whose copy a photo is.)
export function isEditableTarget(target: EventTarget | null) {
  const element = target instanceof Element ? target : target instanceof Node ? target.parentElement : null;
  return Boolean(element?.closest('input, textarea, select, [contenteditable=""], [contenteditable="true"], [contenteditable="plaintext-only"]'));
}

export function CopyGuard() {
  useEffect(() => {
    document.body.classList.add("sc-protect");
    const block = (event: Event) => { if (!isEditableTarget(event.target)) event.preventDefault(); };
    // Ctrl+C / Ctrl+X outside a field copies nothing (the copy event's target is where the selection is).
    document.addEventListener("copy", block, true);
    document.addEventListener("cut", block, true);
    document.addEventListener("contextmenu", block, true);
    document.addEventListener("dragstart", block, true);
    document.addEventListener("selectstart", block, true);
    return () => {
      document.body.classList.remove("sc-protect");
      document.removeEventListener("copy", block, true);
      document.removeEventListener("cut", block, true);
      document.removeEventListener("contextmenu", block, true);
      document.removeEventListener("dragstart", block, true);
      document.removeEventListener("selectstart", block, true);
    };
  }, []);
  return null;
}
