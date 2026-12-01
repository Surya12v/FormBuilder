import { color } from '../../shared/theme/tokens';

/** Favicon: the BrandLogo mark (ink tile, sphere, accent orbit and dot), colours from tokens only. Served as SVG. */
export const dynamic = 'force-static';

const SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 36 36"><rect width="36" height="36" rx="9" fill="${color.ink}"/><circle cx="18" cy="18" r="7.5" fill="${color.surface}"/><ellipse cx="18" cy="18" rx="13" ry="4.6" fill="none" stroke="${color.accent}" stroke-width="2.2" transform="rotate(-24 18 18)"/><circle cx="29.2" cy="13" r="2.3" fill="${color.accent}"/></svg>`;

export function GET() {
  return new Response(SVG, { headers: { 'Content-Type': 'image/svg+xml', 'Cache-Control': 'public, max-age=86400' } });
}
