import { useState, useEffect, useRef, type RefObject } from "react";

const SCROLL_UP_THRESHOLD = 5;
const HEADER_HEIGHT = 48;

export function useScrollDirection(ref: RefObject<HTMLElement | null>) {
  const [visible, setVisible] = useState(true);
  const lastScrollTop = useRef(0);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const onScroll = () => {
      const st = el.scrollTop;
      if (st <= 0) {
        setVisible(true);
      } else if (st > lastScrollTop.current && st > HEADER_HEIGHT) {
        setVisible(false);
      } else if (lastScrollTop.current - st > SCROLL_UP_THRESHOLD) {
        setVisible(true);
      }
      lastScrollTop.current = st;
    };

    el.addEventListener("scroll", onScroll, { passive: true });
    return () => el.removeEventListener("scroll", onScroll);
  }, [ref]);

  return visible;
}
