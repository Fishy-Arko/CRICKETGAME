/**
 * Subtle mobile haptic vibration helper (safe no-op on desktop / unsupported browsers).
 */
export function triggerHaptic(kind = 'tap') {
  try {
    if (typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') return;
    if (kind === 'six') navigator.vibrate([28, 30, 55]);
    else if (kind === 'four') navigator.vibrate([22, 20, 28]);
    else if (kind === 'wicket') navigator.vibrate([70, 40, 70]);
    else if (kind === 'window') navigator.vibrate([90, 35, 90, 35, 110]);
    else if (kind === 'teacher') navigator.vibrate([120, 50, 120]);
    else if (kind === 'coin') navigator.vibrate([18, 25, 18, 25, 30]);
    else if (kind === 'crack') navigator.vibrate(20);
    else navigator.vibrate(12);
  } catch {}
}
