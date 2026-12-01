'use client';
import React from 'react';
import '@fontsource-variable/plus-jakarta-sans';
import { color, font } from '../theme/tokens';

/**
 * WorkSphere brand: mark (sphere crossed by a tilted orbit, with a dot on the orbit)
 * and wordmark.
 *   <BrandLogo />                    mark + wordmark, ink on light
 *   <BrandLogo tone="light" />       for dark / photo backgrounds
 *   <BrandLogo markOnly size={28} /> mark only (collapsed sidebar, favicon-like use)
 * `size` is the mark's height in px; the wordmark scales with it.
 * Keep public/logo.svg in sync with BrandMark (it feeds the favicon and app icons).
 */
export function BrandMark({ size = 32, tone = 'ink', title }) {
  const tile = tone === 'light' ? 'var(--ee-on-ink)' : color.ink;
  const sphere = tone === 'light' ? color.ink : color.surface;
  return (
    <svg width={size} height={size} viewBox="0 0 36 36" role={title ? 'img' : undefined} aria-hidden={title ? undefined : true} aria-label={title}>
      <rect width="36" height="36" rx="9" fill={tile} />
      <circle cx="18" cy="18" r="7.5" fill={sphere} />
      <ellipse cx="18" cy="18" rx="13" ry="4.6" fill="none" stroke="var(--ee-accent)" strokeWidth="2.2" transform="rotate(-24 18 18)" />
      <circle cx="29.2" cy="13" r="2.3" fill="var(--ee-accent)" />
    </svg>
  );
}

export default function BrandLogo({ size = 32, tone = 'ink', markOnly = false, className, style }) {
  if (markOnly) return <BrandMark size={size} tone={tone} title="WorkSphere" />;
  return (
    <span
      className={className}
      style={{ display: 'inline-flex', alignItems: 'center', gap: Math.round(size * 0.34), lineHeight: 1, ...style }}
      aria-label="WorkSphere"
      role="img"
    >
      <BrandMark size={size} tone={tone} />
      <span
        aria-hidden="true"
        style={{
          fontFamily: font.brand,
          fontWeight: 700,
          fontSize: Math.round(size * 0.66),
          letterSpacing: '-0.02em',
          color: tone === 'light' ? 'var(--ee-on-ink)' : color.ink,
        }}
      >
        Work<span style={{ color: tone === 'light' ? 'var(--ee-accent)' : color.accentStrong }}>Sphere</span>
      </span>
    </span>
  );
}
