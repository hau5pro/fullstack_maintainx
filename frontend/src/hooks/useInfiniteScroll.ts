import { useEffect, useRef } from "react";

/**
 * Calls `onIntersect` once each time the sentinel enters the viewport,
 * throttled by the caller's own loading flag.
 */
export function useInfiniteScroll(
  onIntersect: () => void,
  options: IntersectionObserverInit = { threshold: 0.5, rootMargin: "100px" },
  isActive: boolean = true
) {
  const ref = useRef<HTMLDivElement | null>(null);
  const observerRef = useRef<IntersectionObserver | null>(null);


  useEffect(() => {
    if (!isActive) {
      observerRef.current?.disconnect();
      observerRef.current = null;
      return;
    }

    const observer = new IntersectionObserver((entries) => {
      const first = entries[0];
      if (first.isIntersecting) {
        onIntersect();
      }
    }, options);

    observerRef.current = observer;

    const el = ref.current;
    if (el) observer.observe(el);

    return () => {
      observer.disconnect();
      observerRef.current = null;
    };
  }, [onIntersect, options, isActive]);

  return ref;
}
