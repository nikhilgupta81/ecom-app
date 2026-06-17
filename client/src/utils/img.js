// ============================================================
// img.js — Graceful image fallback
// ============================================================
// If a product image URL fails to load (dead link, offline, etc.)
// we swap in a clean inline SVG placeholder instead of the browser's
// broken-image icon. Attach via:  <img onError={onImgError} ... />
// ============================================================
const placeholderSvg = `
<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400" viewBox="0 0 400 400">
  <rect width="400" height="400" fill="#eef1f4"/>
  <g stroke="#b8c0cc" stroke-width="6" fill="none">
    <rect x="135" y="140" width="130" height="110" rx="10"/>
    <circle cx="172" cy="178" r="13"/>
  </g>
  <path d="M150 250 L190 205 L222 238 L250 212 L255 250 Z" fill="#b8c0cc"/>
  <text x="200" y="300" font-family="Segoe UI, sans-serif" font-size="17" fill="#9aa6b2" text-anchor="middle">Image unavailable</text>
</svg>`;

export const FALLBACK_IMG = `data:image/svg+xml,${encodeURIComponent(placeholderSvg)}`;

export const onImgError = (e) => {
  if (e.target.src !== FALLBACK_IMG) e.target.src = FALLBACK_IMG;
};
