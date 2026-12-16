import { useLayoutEffect } from 'react';
import { holdToasts } from '../platform/toast';

/** While this sheet or dialog is open, toasts wait behind it (they show once it closes), so one never covers its buttons. */
export function useToastHold(active = true) {
  useLayoutEffect(() => (active ? holdToasts() : undefined), [active]);
}
