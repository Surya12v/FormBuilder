/**
 * WorkSphere skeleton kit: placeholders that keep the final layout's shape
 * while data loads (no spinners, no layout shift).
 *
 * Motion (CLAUDE.md): the shimmer is a translateX sweep on a pseudo-element
 * (GPU only); it is removed under prefers-reduced-motion.
 *
 *   <Bone w={120} h={12} />                 one block
 *   <TableSkeleton rows={8} columns={6} />  data tables
 *   <FormSkeleton fields={8} columns={2} /> forms
 *   <CardGridSkeleton count={6} />          card/tile grids
 *   <ListSkeleton rows={5} avatar />        lists, feeds
 *   <DetailSkeleton />                      record / profile pages
 *   <DashboardSkeleton />                   chart dashboards
 *   <PageSkeleton variant="table" />        full page: title + body
 *   <ShellSkeleton />                       app boot (sidebar + top bar + page)
 */
import React from 'react';
import './Skeletons.css';

const px = (v) => (typeof v === 'number' ? `${v}px` : v);

/** One placeholder block. */
export const Bone = ({ w = '100%', h = 12, r, circle = false, className = '', style }) => (
  <span
    className={`ws-bone${circle ? ' ws-bone--circle' : ''} ${className}`}
    style={{ width: px(w), height: px(circle ? w : h), borderRadius: r != null ? px(r) : undefined, ...style }}
    aria-hidden
  />
);

/** Wrapper that announces loading to assistive tech once. */
export const SkeletonFrame = ({ label = 'Loading', className = '', children, style }) => (
  <div className={`ws-skel ${className}`} role="status" aria-busy="true" aria-live="polite" style={style}>
    <span className="ws-skel__sr">{label}…</span>
    {children}
  </div>
);

// Deterministic widths so placeholders look like real text, not identical bars.
const WIDTHS = ['72%', '48%', '86%', '60%', '38%', '66%', '54%', '80%'];
const w = (i, offset = 0) => WIDTHS[(i + offset) % WIDTHS.length];

export const TableSkeleton = ({ rows = 8, columns = 6, toolbar = true, label = 'Loading table' }) => (
  <SkeletonFrame label={label} className="ws-skel-table">
    {toolbar && (
      <div className="ws-skel-table__toolbar">
        <Bone w={220} h={32} r={8} />
        <span className="ws-skel-table__spacer" />
        <Bone w={88} h={32} r={8} />
        <Bone w={32} h={32} r={8} />
      </div>
    )}
    <div className="ws-skel-table__grid" style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}>
      {Array.from({ length: columns }).map((_, c) => (
        <div key={`h${c}`} className="ws-skel-table__head"><Bone w={w(c, 3)} h={10} /></div>
      ))}
      {Array.from({ length: rows }).map((_, r) =>
        Array.from({ length: columns }).map((__, c) => (
          <div key={`${r}-${c}`} className="ws-skel-table__cell"><Bone w={w(r + c)} h={12} /></div>
        )),
      )}
    </div>
  </SkeletonFrame>
);

export const FormSkeleton = ({ fields = 8, columns = 2, actions = true, label = 'Loading form' }) => (
  <SkeletonFrame label={label} className="ws-skel-form">
    <div className="ws-skel-form__grid" style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}>
      {Array.from({ length: fields }).map((_, i) => (
        <div key={i} className="ws-skel-form__field">
          <Bone w={w(i, 2)} h={10} style={{ maxWidth: 160 }} />
          <Bone h={36} r={8} />
        </div>
      ))}
    </div>
    {actions && (
      <div className="ws-skel-form__actions">
        <Bone w={88} h={36} r={8} />
        <Bone w={120} h={36} r={8} />
      </div>
    )}
  </SkeletonFrame>
);

export const CardGridSkeleton = ({ count = 6, minWidth = 240, height = 120, label = 'Loading' }) => (
  <SkeletonFrame label={label}>
    <div className="ws-skel-cards" style={{ gridTemplateColumns: `repeat(auto-fill, minmax(${minWidth}px, 1fr))` }}>
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="ws-skel-card" style={{ minHeight: height }}>
          <div className="ws-skel-row">
            <Bone w={36} h={36} r={8} />
            <div className="ws-skel-stack">
              <Bone w={w(i)} h={12} />
              <Bone w={w(i, 4)} h={10} />
            </div>
          </div>
          <Bone w={w(i, 1)} h={10} />
        </div>
      ))}
    </div>
  </SkeletonFrame>
);

export const ListSkeleton = ({ rows = 5, avatar = false, label = 'Loading' }) => (
  <SkeletonFrame label={label} className="ws-skel-list">
    {Array.from({ length: rows }).map((_, i) => (
      <div key={i} className="ws-skel-list__row">
        {avatar && <Bone w={32} circle />}
        <div className="ws-skel-stack">
          <Bone w={w(i)} h={12} />
          <Bone w={w(i, 3)} h={10} />
        </div>
      </div>
    ))}
  </SkeletonFrame>
);

export const DetailSkeleton = ({ label = 'Loading details' }) => (
  <SkeletonFrame label={label} className="ws-skel-detail">
    <div className="ws-skel-row">
      <Bone w={64} circle />
      <div className="ws-skel-stack">
        <Bone w={200} h={16} />
        <Bone w={140} h={10} />
      </div>
    </div>
    <div className="ws-skel-detail__grid">
      {Array.from({ length: 8 }).map((_, i) => (
        <div key={i} className="ws-skel-stack">
          <Bone w={90} h={10} />
          <Bone w={w(i)} h={12} />
        </div>
      ))}
    </div>
  </SkeletonFrame>
);

export const DashboardSkeleton = ({ charts = 4, label = 'Loading dashboard' }) => (
  <SkeletonFrame label={label}>
    <div className="ws-skel-cards" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', marginBottom: 12 }}>
      {Array.from({ length: 4 }).map((_, i) => (
        <div key={i} className="ws-skel-card">
          <Bone w={90} h={10} />
          <Bone w={60} h={24} />
        </div>
      ))}
    </div>
    <div className="ws-skel-cards" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(360px, 1fr))' }}>
      {Array.from({ length: charts }).map((_, i) => (
        <div key={i} className="ws-skel-card" style={{ minHeight: 260 }}>
          <Bone w={140} h={12} />
          <div className="ws-skel-bars">
            {[62, 88, 45, 70, 96, 54, 78].map((hgt, b) => <Bone key={b} w="100%" h={`${hgt}%`} r={4} />)}
          </div>
        </div>
      ))}
    </div>
  </SkeletonFrame>
);

/** Full page: title block + body of the given kind. */
export const PageSkeleton = ({ variant = 'table', label }) => {
  const Body = {
    table: TableSkeleton,
    form: FormSkeleton,
    cards: CardGridSkeleton,
    list: ListSkeleton,
    detail: DetailSkeleton,
    dashboard: DashboardSkeleton,
  }[variant] || TableSkeleton;
  return (
    <div className="ws-skel-page">
      <div className="ws-skel-page__title">
        <Bone w={220} h={20} />
        <Bone w={320} h={10} />
      </div>
      <Body label={label} />
    </div>
  );
};

/** App boot: sidebar + top bar + page, shown before the shell can render. */
export const ShellSkeleton = () => (
  <div className="ws-skel-shell" role="status" aria-busy="true">
    <span className="ws-skel__sr">Loading WorkSphere…</span>
    <aside className="ws-skel-shell__side">
      <Bone w={36} h={36} r={9} className="ws-bone--dark" />
      {Array.from({ length: 7 }).map((_, i) => <Bone key={i} w={36} h={36} r={9} className="ws-bone--dark" />)}
    </aside>
    <div className="ws-skel-shell__main">
      <div className="ws-skel-shell__top">
        <span />
        <Bone w={420} h={34} r={17} />
        <Bone w={34} circle />
      </div>
      <div className="ws-skel-shell__page">
        <PageSkeleton variant="cards" />
      </div>
    </div>
  </div>
);

export default PageSkeleton;
