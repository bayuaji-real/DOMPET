"use client";

import * as React from "react";

/**
 * Tinggi bagian layar yang tertutup keyboard HP (px). 0 saat keyboard tertutup.
 * iOS Safari tidak mengecilkan layout saat keyboard muncul, jadi elemen `fixed bottom-0`
 * tertutup keyboard. Nilai ini dipakai sebagai `bottom` supaya isian naik tepat di atas keyboard.
 */
export function useKeyboardInset(active = true): number {
  const [inset, setInset] = React.useState(0);
  React.useEffect(() => {
    if (!active) return;
    const vv = window.visualViewport;
    if (!vv) return;
    const update = () => {
      const covered = window.innerHeight - vv.height - vv.offsetTop;
      setInset(covered > 60 ? Math.round(covered) : 0);
    };
    vv.addEventListener("resize", update);
    vv.addEventListener("scroll", update);
    update();
    return () => {
      vv.removeEventListener("resize", update);
      vv.removeEventListener("scroll", update);
    };
  }, [active]);
  return active ? inset : 0;
}
