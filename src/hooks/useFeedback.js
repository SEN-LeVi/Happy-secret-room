import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Small hook for showing a temporary feedback message.
 * show('success', 'Saved!') displays it; it hides itself after `duration` ms.
 * The timer is cleared on unmount so no state update happens on a dead screen.
 */
export default function useFeedback(duration = 3500) {
  const [feedback, setFeedback] = useState(null);
  const timer = useRef(null);

  const show = useCallback(
    (type, message) => {
      clearTimeout(timer.current);
      setFeedback({ type, message });
      timer.current = setTimeout(() => setFeedback(null), duration);
    },
    [duration]
  );

  const clear = useCallback(() => {
    clearTimeout(timer.current);
    setFeedback(null);
  }, []);

  useEffect(() => () => clearTimeout(timer.current), []);

  return { feedback, show, clear };
}
