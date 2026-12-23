import { useEffect } from 'react';

/**
 * Keeps keyboard focus inside an open dialog.
 * Moves focus to its first control on open, wraps Tab at both ends, and returns focus to where it was on close.
 *
 * @param {React.RefObject<HTMLElement>} dialogRef - The dialog element
 * @param {boolean} isOpen - Whether the dialog is open
 */
export function useDialogFocus(dialogRef, isOpen) {
  useEffect(() => {
    if (!isOpen || !dialogRef.current) return;

    const dialog = dialogRef.current;
    const previouslyFocused = document.activeElement;
    const getControls = () => dialog.querySelectorAll('a[href], button:not([disabled])');

    getControls()[0]?.focus({ preventScroll: true });

    const handleTab = (e) => {
      if (e.key !== 'Tab') return;

      const controls = getControls();
      if (controls.length === 0) return;

      const first = controls[0];
      const last = controls[controls.length - 1];
      const isOutside = !dialog.contains(document.activeElement);

      if (e.shiftKey && (isOutside || document.activeElement === first)) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && (isOutside || document.activeElement === last)) {
        e.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', handleTab);
    return () => {
      document.removeEventListener('keydown', handleTab);
      previouslyFocused?.focus?.({ preventScroll: true });
    };
  }, [dialogRef, isOpen]);
}

export default useDialogFocus;
