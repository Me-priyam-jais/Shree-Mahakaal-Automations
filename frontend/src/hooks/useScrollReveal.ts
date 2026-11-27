import { useEffect, type RefObject } from "react";

const REVEAL_SELECTOR = [
  ".page-stack > *",
  ".page-stack .grid > *",
  ".page-stack .detail-grid > *",
  ".page-stack .service-strip > *",
  ".page-stack .catalog-layout > *",
  ".page-stack .checkout-layout > *",
  ".page-stack .account-layout > *",
  ".page-stack .product-hero > *",
].join(", ");

type RevealDirection = "down" | "up";
type RevealSide = "left" | "right";

export default function useScrollReveal(
  rootRef: RefObject<HTMLElement>,
  resetKey: string,
) {
  useEffect(() => {
    const root = rootRef.current;

    if (
      !root ||
      !("IntersectionObserver" in window) ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }

    let lastScrollY = window.scrollY;
    let direction: RevealDirection = "down";
    let targetCount = 0;
    const targetIndexes = new WeakMap<Element, number>();

    const getRevealSide = (
      index: number,
      scrollDirection: RevealDirection,
    ): RevealSide => {
      const startsOnLeft = index % 2 === 0;
      const fromLeft = scrollDirection === "down" ? startsOnLeft : !startsOnLeft;
      return fromLeft ? "left" : "right";
    };

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!(entry.target instanceof HTMLElement)) {
            return;
          }

          const target = entry.target;
          const index = targetIndexes.get(target);

          if (index === undefined) {
            return;
          }

          if (entry.isIntersecting) {
            if (target.dataset.scrollVisible !== "true") {
              target.dataset.scrollFrom = getRevealSide(index, direction);
              target.dataset.scrollVisible = "true";
            }
          } else if (target.dataset.scrollVisible === "true") {
            target.dataset.scrollFrom = getRevealSide(index, direction);
            target.dataset.scrollVisible = "false";
          }
        });
      },
      { threshold: 0.12 },
    );

    const observeTarget = (target: Element) => {
      if (targetIndexes.has(target)) {
        return;
      }

      const index = targetCount++;
      targetIndexes.set(target, index);
      target.setAttribute("data-scroll-from", getRevealSide(index, direction));

      const bounds = target.getBoundingClientRect();
      const initiallyVisible =
        bounds.top < window.innerHeight && bounds.bottom > 0;
      target.setAttribute(
        "data-scroll-visible",
        initiallyVisible ? "true" : "false",
      );
      observer.observe(target);
    };

    const observeNode = (node: Node) => {
      if (!(node instanceof Element)) {
        return;
      }

      if (node.matches(REVEAL_SELECTOR)) {
        observeTarget(node);
      }

      node.querySelectorAll(REVEAL_SELECTOR).forEach(observeTarget);
    };

    root.querySelectorAll(REVEAL_SELECTOR).forEach(observeTarget);

    const mutationObserver = new MutationObserver((records) => {
      records.forEach((record) => {
        record.addedNodes.forEach(observeNode);
      });
    });
    mutationObserver.observe(root, { childList: true, subtree: true });

    const handleScroll = () => {
      const currentScrollY = window.scrollY;
      if (Math.abs(currentScrollY - lastScrollY) > 2) {
        direction = currentScrollY > lastScrollY ? "down" : "up";
        lastScrollY = currentScrollY;
      }
    };

    window.addEventListener("scroll", handleScroll, { passive: true });

    return () => {
      window.removeEventListener("scroll", handleScroll);
      mutationObserver.disconnect();
      observer.disconnect();
    };
  }, [resetKey, rootRef]);
}
