// Auto scroll for the Learn typing boxes: keeps the current letter about one third down its own scroll box.
// The old smooth scrollIntoView restarted on every key press, so in fast typing it never caught up and students had to
// use the scroll bar. This sets the box's scrollTop directly (instant) and never moves the whole page.
export function keepCaretInView(caret: HTMLElement | null) {
  if (!caret) return;
  let box = caret.parentElement;
  while (box && !(box.scrollHeight > box.clientHeight + 1 && /(auto|scroll)/.test(getComputedStyle(box).overflowY))) box = box.parentElement;
  if (!box || box === document.body || box === document.documentElement) return;
  const caretTop = caret.getBoundingClientRect().top - box.getBoundingClientRect().top + box.scrollTop;
  const lineHeight = caret.getBoundingClientRect().height || 24;
  const visibleTop = box.scrollTop;
  const visibleBottom = visibleTop + box.clientHeight;
  // Only move when the letter is outside the middle part of the box, so the text does not jump on every key.
  if (caretTop < visibleTop + lineHeight || caretTop + lineHeight * 2 > visibleBottom) {
    box.scrollTop = Math.max(0, caretTop - box.clientHeight / 3);
  }
}
