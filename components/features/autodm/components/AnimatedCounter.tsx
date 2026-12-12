"use client";

import { useEffect, useRef, useState } from "react";

interface AnimatedCounterProps {
  value: number;
  durationMs?: number;
  className?: string;
  format?: boolean;
}

/**
 * Smoothly counts up from 0 to the live numeric target on mount / reload,
 * and eases between updates if metrics load asynchronously.
 */
export function AnimatedCounter({
  value,
  durationMs = 850,
  className,
  format = true,
}: AnimatedCounterProps) {
  const target = Math.max(0, Math.round(Number(value) || 0));
  const [displayValue, setDisplayValue] = useState(0);
  const currentRef = useRef(0);

  useEffect(() => {
    const startVal = currentRef.current;
    if (startVal === target) return;

    if (
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
    ) {
      currentRef.current = target;
      setDisplayValue(target);
      return;
    }

    let rafId = 0;
    const startTime = performance.now();

    const step = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / durationMs);
      // Cubic ease-out for crisp deceleration into the final number
      const eased = 1 - Math.pow(1 - progress, 3);
      const nextVal = Math.round(startVal + (target - startVal) * eased);

      if (nextVal !== currentRef.current) {
        currentRef.current = nextVal;
        setDisplayValue(nextVal);
      }

      if (progress < 1) {
        rafId = requestAnimationFrame(step);
      } else {
        currentRef.current = target;
        setDisplayValue(target);
      }
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [target, durationMs]);

  const formatted = format ? displayValue.toLocaleString("en-IN") : String(displayValue);
  return <span className={className}>{formatted}</span>;
}
