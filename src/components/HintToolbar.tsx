// A row of icon buttons whose names appear as a hint bubble on hover or keyboard focus. The first
// hint fades in after a pause; while the pointer stays on the row, other buttons show theirs at once.

import {
  createContext,
  useCallback,
  useContext,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type ReactNode,
  type Ref,
} from 'react';

// Matches the delay plus duration of the slow fade in components.css.
const SLOW_FADE_TOTAL_MS = 700;
const HINT_GAP = 6;
const VIEWPORT_MARGIN = 8;

interface HintAnchor {
  text: string;
  centerX: number;
  top: number;
}

interface HintControls {
  showHint: (anchorElement: HTMLElement, text: string) => void;
  hideHint: () => void;
}

const HintControlsContext = createContext<HintControls | null>(null);

function useHintPlacement(hintAnchor: HintAnchor | null) {
  const hintRef = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const hintElement = hintRef.current;
    if (!hintElement || !hintAnchor) return;
    const maxLeft = window.innerWidth - hintElement.offsetWidth - VIEWPORT_MARGIN;
    const left = Math.max(VIEWPORT_MARGIN, Math.min(hintAnchor.centerX - hintElement.offsetWidth / 2, maxLeft));
    hintElement.style.left = `${left}px`;
    hintElement.style.top = `${hintAnchor.top}px`;
  }, [hintAnchor]);
  return hintRef;
}

interface HintToolbarProps {
  label: string;
  className?: string;
  children: ReactNode;
}

export function HintToolbar({ label, className, children }: HintToolbarProps) {
  const [hintAnchor, setHintAnchor] = useState<HintAnchor | null>(null);
  const [isHintVisible, setIsHintVisible] = useState(false);
  const [isWarm, setIsWarm] = useState(false);
  const warmUpTimerRef = useRef<number | undefined>(undefined);
  const hintRef = useHintPlacement(hintAnchor);

  const hintControls = useMemo<HintControls>(() => ({
    showHint: (anchorElement, text) => {
      const anchorRect = anchorElement.getBoundingClientRect();
      setHintAnchor({ text, centerX: anchorRect.left + anchorRect.width / 2, top: anchorRect.bottom + HINT_GAP });
      setIsHintVisible(true);
      window.clearTimeout(warmUpTimerRef.current);
      warmUpTimerRef.current = window.setTimeout(() => setIsWarm(true), SLOW_FADE_TOTAL_MS);
    },
    hideHint: () => {
      window.clearTimeout(warmUpTimerRef.current);
      setIsHintVisible(false);
    },
  }), []);

  const coolDown = useCallback(() => {
    hintControls.hideHint();
    setIsWarm(false);
  }, [hintControls]);

  return (
    <HintControlsContext.Provider value={hintControls}>
      <div className={['hint-toolbar', className].filter(Boolean).join(' ')} role="toolbar" aria-label={label} onPointerLeave={coolDown}>
        {children}
      </div>
      <div ref={hintRef} className="hint-toolbar__hint" data-visible={isHintVisible || undefined} data-warm={isWarm || undefined} aria-hidden="true">
        {hintAnchor?.text}
      </div>
    </HintControlsContext.Provider>
  );
}

interface HintButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  hint: string;
  ref?: Ref<HTMLButtonElement>;
}

export function HintButton({ hint, className, onPointerDown, ...buttonProps }: HintButtonProps) {
  const hintControls = useContext(HintControlsContext);
  return (
    <button
      type="button"
      aria-label={hint}
      className={['icon-button', className].filter(Boolean).join(' ')}
      onPointerEnter={(event) => hintControls?.showHint(event.currentTarget, hint)}
      onPointerLeave={() => hintControls?.hideHint()}
      onFocus={(event) => event.currentTarget.matches(':focus-visible') && hintControls?.showHint(event.currentTarget, hint)}
      onBlur={() => hintControls?.hideHint()}
      onPointerDown={(event) => {
        hintControls?.hideHint();
        onPointerDown?.(event);
      }}
      {...buttonProps}
    />
  );
}
