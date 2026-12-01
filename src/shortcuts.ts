export function isCreateTaskShortcut(event: KeyboardEvent): boolean {
  if (event.target instanceof Element &&
      event.target.closest('input, textarea, select, [contenteditable]:not([contenteditable="false"])')) {
    return false;
  }

  return event.key === "n" &&
    !event.metaKey &&
    !event.ctrlKey &&
    !event.altKey &&
    !event.shiftKey &&
    !event.defaultPrevented &&
    !event.isComposing &&
    !event.repeat;
}

export function isSearchShortcut(event: KeyboardEvent): boolean {
  if (event.target instanceof Element &&
      event.target.closest('input, textarea, select, [contenteditable]:not([contenteditable="false"])')) {
    return false;
  }

  return event.key === "/" &&
    !event.metaKey &&
    !event.ctrlKey &&
    !event.altKey &&
    !event.shiftKey &&
    !event.defaultPrevented &&
    !event.isComposing &&
    !event.repeat;
}

export function isBackShortcut(event: KeyboardEvent): boolean {
  return event.key === "Escape" &&
    !event.metaKey &&
    !event.ctrlKey &&
    !event.altKey &&
    !event.shiftKey &&
    !event.defaultPrevented &&
    !event.isComposing &&
    !event.repeat;
}

export function isSaveShortcut(event: KeyboardEvent): boolean {
  return event.key === "Enter" &&
    (event.metaKey || event.ctrlKey) &&
    !event.altKey &&
    !event.shiftKey &&
    !event.defaultPrevented &&
    !event.isComposing &&
    !event.repeat;
}
