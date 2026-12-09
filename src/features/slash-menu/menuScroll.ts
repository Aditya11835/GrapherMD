// Scrolls the slash menu just enough to show the selected row, with a very short ease. Each new
// target starts from the current position, so held or rapid arrow keys never queue animations.

const SCROLL_DURATION_MS = 90;

export interface ScrollAnimation {
  frameId: number;
}

function scrollTopToReveal(listElement: HTMLElement, rowElement: HTMLElement): number | null {
  const listPadding = parseFloat(getComputedStyle(listElement).paddingTop) || 0;
  const rowTop = rowElement.offsetTop - listPadding;
  const rowBottom = rowElement.offsetTop + rowElement.offsetHeight + listPadding;
  if (rowTop < listElement.scrollTop) return rowTop;
  if (rowBottom > listElement.scrollTop + listElement.clientHeight) return rowBottom - listElement.clientHeight;
  return null;
}

const easeOutCubic = (progress: number) => 1 - (1 - progress) ** 3;

export function revealRow(listElement: HTMLElement, rowElement: HTMLElement, animation: ScrollAnimation): void {
  const targetScrollTop = scrollTopToReveal(listElement, rowElement);
  if (targetScrollTop === null) return;
  cancelAnimationFrame(animation.frameId);
  const startScrollTop = listElement.scrollTop;
  const startTime = performance.now();
  const step = (now: number) => {
    const progress = Math.min(1, (now - startTime) / SCROLL_DURATION_MS);
    listElement.scrollTop = startScrollTop + (targetScrollTop - startScrollTop) * easeOutCubic(progress);
    if (progress < 1) animation.frameId = requestAnimationFrame(step);
  };
  animation.frameId = requestAnimationFrame(step);
}
