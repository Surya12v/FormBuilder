import { theme as antdThemeApi } from 'antd';

/**
 * WorkSphere design tokens (copied from the HRMS): the ONLY place in the app where design values are written
 * (colours, type scale, layout sizes, radii, motion). See ./README.md for "where to change what".
 *
 * Every other file uses them dynamically:
 * - CSS / inline styles: `var(--ee-<role>)`, e.g. `var(--ee-surface)`, `var(--ee-fs-page-title)`, `var(--ee-space-4)`.
 * - JS that needs a real value (charts, canvas, calendar props): `useThemeColors()` from ThemeProvider,
 *   or the exported `motion`, `iconSize`, `layout` objects below.
 * - antd components: themed automatically by ThemeProvider (appThemeFor reads this file).
 * `npm run check:colors` fails the build check if a colour literal appears anywhere else.
 *
 * Each colour role exists in both palettes with the same key. CSS variable name = `--ee-` + kebab(key)
 * (primaryHover → --ee-primary-hover, chart3 → --ee-chart3).
 *
 * PALETTE (owner's image: Navy #1F2A44, Warm Beige #E8DCC8, Soft Gold #C6A75E). Derivation:
 * - Navy is the ink. Light: sidebar + primary buttons use navy itself; text is navy darkened to #1A2238
 *   (headings/body), with muted/subtle steps pulled towards a blue-grey so they stay in the family.
 * - Beige gives every neutral. Light: canvas #F6F1E7 (beige lightened ~70%), sunken wells/chips #EDE5D3, borders
 *   #E3D8C3 and #CFC1A5 (the source beige darkened), cards #FFFDF9 (a warm white, so text on cards contrasts most).
 * - Gold is the accent: indicators, KPI underlines, status dots, focus. Gold never carries text on beige/white
 *   (2.05:1). It sits as a fill with navy text on top (onAccent on accent 6.2:1) or on navy (7.7:1).
 *   `accentStrong` (#8C6F2A, gold darkened) exists for 3:1 non-text UI on light surfaces (focus ring).
 * - Dark theme: canvas is a deeper navy (#161E34), cards are the source navy (#1F2A44), raised/hover steps are
 *   lighter; beige becomes the text tone (#EFE6D4), primary buttons are beige with navy text, gold stays the accent.
 * - Status colours are muted so they sit with the warm palette: forest green, ochre, brick red, slate blue.
 * WCAG AA, computed (relative luminance): body text on every surface >= 4.79:1 in light (lowest: textSubtle on
 * canvasSunken) and >= 4.64:1 in dark (lowest: textSubtle on primarySubtle). Status text on its tint >= 5.27:1.
 * Adjusted after computing: textSubtle (#64748B → #5B6377 in light so hints stay >= 4.5 on beige), warning
 * (→ #80540F), dark info (→ #9DB4E0). Known limit: gold as a UI boundary on light surfaces is 1.8–2.3:1 by nature
 * of the brand colour, so the active nav item is shown by a gold bar PLUS a filled state, never gold alone.
 */

const light = {
  // brand
  primary: '#1F2A44', // Navy: primary buttons, links, selected
  primaryHover: '#2C3A5C',
  primaryActive: '#162036',
  primarySubtle: '#F1E9D8', // selected rows, active tabs, icon chips (beige)
  onPrimary: '#FFFFFF', // text/icons on a primary fill
  glow: '#C6A75E', // active indicators on dark (ink) surfaces: soft gold
  accent: '#C6A75E', // Soft Gold: fills, indicators, KPI underline
  accentStrong: '#8C6F2A', // gold darkened for 3:1 non-text UI on light surfaces
  accentSubtle: '#F3EAD0', // gold tint behind highlighted chips
  onAccent: '#1F2A44', // navy text on a gold fill

  // neutrals (warm beige + navy ink)
  ink: '#1F2A44', // navy: sidebar, brand tile, dark hero tiles (dark in both themes)
  onInk: '#F5EFE3', // text on ink
  onInkMuted: '#B9BFCE',
  onInkBorder: 'rgba(232, 220, 200, 0.14)', // hairlines on the ink sidebar
  onInkHover: 'rgba(232, 220, 200, 0.08)', // hover fill on ink
  onInkActive: 'rgba(232, 220, 200, 0.14)', // selected fill on ink
  text: '#1A2238', // body text and headings
  textMuted: '#434C63', // secondary text
  textSubtle: '#5B6377', // hints, placeholders, helper text
  textInverse: '#FFFFFF', // text on dark/strong status fills
  border: '#E3D8C3',
  borderStrong: '#CFC1A5',
  surface: '#FFFDF9', // cards, panels, tables
  surfaceRaised: '#FFFEFB', // popovers, dropdowns, modals
  surfaceHover: '#F8F2E6', // row / item hover
  canvas: '#F6F1E7', // page background
  canvasSunken: '#EDE5D3', // wells, chips, builder canvas

  // status
  success: '#2D6A45',
  successSubtle: '#E5F0E4',
  warning: '#80540F',
  warningSubtle: '#F7EACB',
  danger: '#A5312C',
  dangerSubtle: '#F8E4DF',
  info: '#2F4A7A',
  infoSubtle: '#E4E9F2',

  // effects
  overlay: 'rgba(26, 34, 56, 0.45)', // modal / drawer mask
  shadow: 'rgba(26, 34, 56, 0.08)', // box-shadow colour
  shadowStrong: 'rgba(26, 34, 56, 0.16)',
  focusRing: 'rgba(140, 111, 42, 0.40)',
  shimmer: 'rgba(255, 253, 249, 0.65)', // skeleton highlight

  // categorical data colours (charts, calendar events, avatars, tags), in order
  chart1: '#2F4A7A',
  chart2: '#3A8680',
  chart3: '#C6A75E',
  chart4: '#B5483F',
  chart5: '#7A5C9E',
  chart6: '#4E8B5A',
  chart7: '#C4772F',
  chart8: '#5E87A8',
};

const dark = {
  primary: '#E8DCC8', // beige fill with navy text
  primaryHover: '#F2E9D8',
  primaryActive: '#D8CAB0',
  primarySubtle: '#2F3C5F',
  onPrimary: '#1F2A44',
  glow: '#C6A75E',
  accent: '#C6A75E',
  accentStrong: '#C6A75E',
  accentSubtle: '#3A3A3E',
  onAccent: '#1F2A44',

  ink: '#111829',
  onInk: '#F2EBDD',
  onInkMuted: '#A9B0C2',
  onInkBorder: 'rgba(232, 220, 200, 0.12)',
  onInkHover: 'rgba(232, 220, 200, 0.07)',
  onInkActive: 'rgba(232, 220, 200, 0.12)',
  text: '#EFE6D4',
  textMuted: '#CBC2B0',
  textSubtle: '#A7A9B3',
  textInverse: '#1F2A44',
  border: '#33405F',
  borderStrong: '#44527A',
  surface: '#1F2A44',
  surfaceRaised: '#293557',
  surfaceHover: '#27335A',
  canvas: '#161E34',
  canvasSunken: '#111829',

  success: '#7CC495',
  successSubtle: '#1F3B35',
  warning: '#E3B861',
  warningSubtle: '#3D3524',
  danger: '#F09A90',
  dangerSubtle: '#442A32',
  info: '#9DB4E0',
  infoSubtle: '#2A3B63',

  overlay: 'rgba(10, 14, 26, 0.65)',
  shadow: 'rgba(5, 8, 18, 0.35)',
  shadowStrong: 'rgba(5, 8, 18, 0.55)',
  focusRing: 'rgba(198, 167, 94, 0.45)',
  shimmer: 'rgba(232, 220, 200, 0.07)',

  chart1: '#9DB4E0',
  chart2: '#5FC2B8',
  chart3: '#C6A75E',
  chart4: '#E07F74',
  chart5: '#B79BDD',
  chart6: '#7CC495',
  chart7: '#E39A5A',
  chart8: '#7FB0D1',
};

export const palettes = { light, dark };
export const paletteFor = (mode) => (mode === 'dark' ? dark : light);

/** Light palette, kept for the few callers that need a fixed brand value (e.g. BrandLogo, PWA assets). */
export const color = light;
export const darkColor = dark;

/** Number of categorical colours; use `var(--ee-chart${(i % CHART_COLORS) + 1})`. */
export const CHART_COLORS = 8;

/**
 * Type system (owner's spec):
 * - display: Plus Jakarta Sans 600/700 for headings and KPI figures.
 * - family: Inter 400/500/600 for UI, navigation, forms and tables.
 * - mono: JetBrains Mono, only for keys/codes and the legacy `.ws-eyebrow` label.
 * - brand: Plus Jakarta Sans for the WorkSphere wordmark.
 * Font files are bundled locally (@fontsource) and imported in app/layout.js.
 */
export const font = {
  family: "'Inter Variable', 'Segoe UI', system-ui, -apple-system, sans-serif",
  display: "'Plus Jakarta Sans Variable', 'Inter Variable', 'Segoe UI', system-ui, sans-serif",
  mono: "'JetBrains Mono Variable', 'Cascadia Code', Consolas, monospace",
  brand: "'Plus Jakarta Sans Variable', 'Segoe UI', system-ui, sans-serif",
};

/**
 * Type scale → --ee-fs-<name> / --ee-fw-<name> / --ee-ls-<name> / --ee-lh-<name>.
 * The .ws-page-title, .ws-card-title, .ws-kpi, .ws-nav-text, .ws-th, .ws-td, .ws-helper classes in typography.css
 * read ONLY these variables. `body` is the base size for antd and unclassed text.
 */
export const typeScale = {
  pageTitle: { size: '20px', weight: 700, ls: '-0.015em', lh: 1.25 },
  cardTitle: { size: '15px', weight: 600, ls: '-0.01em', lh: 1.3 },
  heading: { size: '26px', weight: 700, ls: '-0.02em', lh: 1.2 }, // page header title in the app frame (--ee-fs-heading ...)
  kpi: { size: '26px', weight: 700, ls: '-0.01em', lh: 1.1 },
  nav: { size: '13.5px', weight: 500, ls: '0', lh: 1.3 },
  th: { size: '11.5px', weight: 600, ls: '0.04em', lh: 1.3 },
  td: { size: '13.5px', weight: 400, ls: '0', lh: 1.4 },
  helper: { size: '12px', weight: 400, ls: '0', lh: 1.4 },
  body: { size: '14px', weight: 400, ls: '0', lh: 1.5715 },
};

/** Layout sizes → --ee-sidebar-w etc. Spacing scale → --ee-space-1..8. */
export const layout = {
  sidebarW: '240px',
  sidebarWCollapsed: '64px',
  topbarH: '56px',
  mobileBarH: '56px',
  tabbarH: '60px',
  pagePad: '20px',
  pagePadMobile: '12px',
  gap: '16px',
  // page container (shared/ui/PageContainer): ordinary pages are centred in this column
  pageMaxW: '1240px', // widest content column
  pagePadX: '28px', // container side padding
  pagePadY: '24px', // container top / bottom padding
  sectionGap: '28px', // space between summary, filters and sections
  subnavW: '220px', // Settings left sub-navigation column
  matrixLabelW: '240px', // Roles permission matrix: first (module) column
  matrixCellW: '88px', // Roles permission matrix: action column
  tileMinW: '260px', // catalogue cards (Settings, Reports, Dashboards) minimum width
  chartMinH: '280px', // dashboard chart card minimum height
  // leave and timesheet pages
  drawerW: '440px', // side drawer for a form (apply for leave)
  gridNameW: '240px', // timesheet grid: project and task column
  gridCellW: '76px', // timesheet grid: one day of hours
  calCellH: '88px', // month calendar: one day cell
  controlH: '32px', // antd controlHeight and the top bar buttons
  navItemH: '36px',
  avatar: '32px',
  kpiBar: '3px', // gold underline thickness on KPI cards
  bar: '3px', // gold active indicator thickness
  // app frame v2 (slim left strip, flyouts, right quick-action strip). Breakpoints stay in CSS: 899px phone, 1100px (strip hidden), 1279px (panel overlays).
  railW: '72px', // left icon strip width
  railLabelFs: '10.5px', // small label under each strip icon
  railItemH: '62px', // one strip entry (icon + label)
  railTile: '36px', // rounded-square highlight behind the strip icon
  flyoutW: '248px', // group flyout beside the strip
  popW: '288px', // avatar / help popovers
  qacW: '56px', // right quick-action strip
  qacPanelW: '360px', // docked quick panel
  qacBtn: '40px', // quick-action icon button
  searchW: '560px', // wide search pill in the top bar
  sheetH: '78vh', // bottom sheet / full-screen palette on phones
  fabSize: '48px', // floating quick-action button on phones
  // directory / list rows (Payslips, My Organization)
  rowAvatar: '40px', // person avatar in a directory row
  panelW: '420px', // person detail panel (right drawer)
};
export const space = ['4px', '8px', '12px', '16px', '20px', '24px', '32px', '40px']; // --ee-space-1..8
export const radius = { sm: 4, md: 6, lg: 10, xl: 14, pill: 999 };
export const z = { topbar: 100, sidebar: 200, drawer: 1000, palette: 2000 };
/** Icon sizes in px, for the `size` prop of <Icon />. */
export const iconSize = { sm: 14, md: 16, nav: 18, lg: 20, xl: 24 };

/**
 * Motion (CLAUDE.md): enter decelerates 200–350ms, exit accelerates 150–200ms (always faster),
 * stagger 30–50ms per item capped at 400ms. Defined once here; shared/theme/motion.js re-exports it and
 * the CSS variables --ee-dur-enter / --ee-dur-exit / --ee-ease-enter / --ee-ease-exit are generated from it.
 */
export const motion = {
  enterMs: 260,
  exitMs: 160,
  easeEnter: [0.16, 1, 0.3, 1],
  easeExit: [0.4, 0, 1, 1],
  staggerStepMs: 40,
  staggerCapMs: 400,
  springSnappy: { type: 'spring', stiffness: 450, damping: 32, mass: 1 },
  springModal: { type: 'spring', stiffness: 300, damping: 28, mass: 1 },
  springPlayful: { type: 'spring', stiffness: 350, damping: 18, mass: 0.8 },
};

// primaryHover → primary-hover; chart3 stays chart3 (digits are not word breaks)
const kebab = (key) => key.replace(/([a-z])([A-Z])/g, '$1-$2').toLowerCase();
const px = (v) => parseFloat(v);
const bezier = (c) => `cubic-bezier(${c.join(', ')})`;

/**
 * CSS custom properties for a theme. ThemeProvider writes these onto <html>.
 * Never spread them onto an element as inline style: that would pin the element to one theme.
 */
export const cssVariablesFor = (mode) => {
  const p = paletteFor(mode);
  const vars = {};
  for (const [key, value] of Object.entries(p)) vars[`--ee-${kebab(key)}`] = value;
  vars['--ee-font'] = font.family;
  vars['--ee-font-display'] = font.display;
  vars['--ee-font-mono'] = font.mono;
  for (const [name, t] of Object.entries(typeScale)) {
    const n = kebab(name);
    vars[`--ee-fs-${n}`] = t.size;
    vars[`--ee-fw-${n}`] = String(t.weight);
    vars[`--ee-ls-${n}`] = t.ls;
    vars[`--ee-lh-${n}`] = String(t.lh);
  }
  for (const [name, value] of Object.entries(layout)) vars[`--ee-${kebab(name)}`] = value;
  vars['--ee-sidebar-w'] = layout.sidebarW;
  vars['--ee-sidebar-w-collapsed'] = layout.sidebarWCollapsed;
  space.forEach((v, i) => { vars[`--ee-space-${i + 1}`] = v; });
  for (const [name, v] of Object.entries(radius)) vars[`--ee-radius-${name}`] = `${v}px`;
  vars['--ee-radius'] = `${radius.md}px`;
  vars['--ee-card-border'] = '1px solid var(--ee-border)';
  vars['--ee-shadow-sm'] = '0 1px 2px var(--ee-shadow)';
  vars['--ee-shadow-md'] = '0 8px 24px var(--ee-shadow-strong)';
  for (const [name, v] of Object.entries(z)) vars[`--ee-z-${name}`] = String(v);
  vars['--ee-dur-enter'] = `${motion.enterMs}ms`;
  vars['--ee-dur-exit'] = `${motion.exitMs}ms`;
  vars['--ee-ease-enter'] = bezier(motion.easeEnter);
  vars['--ee-ease-exit'] = bezier(motion.easeExit);
  return vars;
};

/** App-wide antd theme for a mode. Applied once by ThemeProvider. Reads the same tokens as the CSS variables. */
export const appThemeFor = (mode) => {
  const p = paletteFor(mode);
  return {
    ...(mode === 'dark' ? { algorithm: antdThemeApi.darkAlgorithm } : {}),
    token: {
      colorPrimary: p.primary,
      colorInfo: p.info,
      colorSuccess: p.success,
      colorWarning: p.warning,
      colorError: p.danger,
      colorLink: p.primary,
      colorLinkHover: p.primaryHover,
      colorTextLightSolid: p.onPrimary,
      colorText: p.text,
      colorTextSecondary: p.textMuted,
      colorTextTertiary: p.textSubtle,
      colorTextPlaceholder: p.textSubtle,
      colorBorder: p.borderStrong,
      colorBorderSecondary: p.border,
      colorBgLayout: p.canvas,
      colorBgContainer: p.surface,
      colorBgElevated: p.surfaceRaised,
      colorBgMask: p.overlay,
      controlOutline: p.focusRing,
      // status tints (Tag, Alert, Message) use the palette's subtle roles instead of antd's derived mid-tones
      colorSuccessBg: p.successSubtle,
      colorWarningBg: p.warningSubtle,
      colorErrorBg: p.dangerSubtle,
      colorInfoBg: p.infoSubtle,
      colorFillAlter: p.canvasSunken,
      fontFamily: font.family,
      fontFamilyCode: font.mono,
      fontSize: px(typeScale.body.size),
      borderRadius: radius.md,
      borderRadiusLG: radius.lg,
      borderRadiusSM: radius.sm,
      borderRadiusXS: radius.sm,
      controlHeight: px(layout.controlH),
      motionDurationMid: `${motion.enterMs / 1000}s`,
      motionEaseOut: bezier(motion.easeEnter),
    },
    components: {
      Table: { headerBg: p.canvasSunken, rowHoverBg: p.surfaceHover, rowSelectedBg: p.primarySubtle },
      Layout: {
        bodyBg: p.canvas,
        headerBg: p.surface,
        headerColor: p.text,
        headerHeight: px(layout.topbarH),
        headerPadding: `0 ${layout.pagePad}`,
        siderBg: p.ink,
        triggerBg: p.ink,
        triggerColor: p.onInkMuted,
      },
      Menu: {
        // light menus (dropdowns, context menus)
        itemColor: p.text,
        itemHoverBg: p.surfaceHover,
        itemHoverColor: p.text,
        itemSelectedBg: p.primarySubtle,
        itemSelectedColor: p.text,
        groupTitleColor: p.textSubtle,
        // dark menu = the navigation (navy ink, beige text, gold bar added in AppShell.css)
        darkItemBg: p.ink,
        darkSubMenuItemBg: p.ink,
        darkPopupBg: p.ink,
        darkItemColor: p.onInkMuted,
        darkItemHoverBg: p.onInkHover,
        darkItemHoverColor: p.onInk,
        darkItemSelectedBg: p.onInkActive,
        darkItemSelectedColor: p.onInk,
        darkGroupTitleColor: p.onInkMuted,
        itemHeight: px(layout.navItemH),
        itemMarginInline: px(space[1]),
        itemMarginBlock: px(space[0]) / 2,
        itemBorderRadius: radius.md,
        collapsedIconSize: iconSize.nav,
        iconSize: iconSize.nav,
        fontSize: px(typeScale.nav.size),
        groupTitleFontSize: px(typeScale.th.size),
        groupTitleLineHeight: typeScale.th.lh,
        activeBarBorderWidth: 0,
        itemPaddingInline: px(space[2]),
      },
      Dropdown: { paddingBlock: px(space[0]) },
      Tooltip: { colorBgSpotlight: p.ink, colorTextLightSolid: p.onInk, borderRadius: radius.md },
      Popover: { colorBgElevated: p.surfaceRaised, borderRadiusLG: radius.lg },
      Drawer: { colorBgElevated: p.surfaceRaised },
      Badge: { dotSize: px(space[1]) * 2 },
      Breadcrumb: {
        itemColor: p.textSubtle,
        linkColor: p.textSubtle,
        linkHoverColor: p.text,
        lastItemColor: p.text,
        separatorColor: p.textSubtle,
        fontSize: px(typeScale.helper.size),
      },
    },
  };
};

/** Fuller antd theme (button weight, form spacing) for screens that opt in, e.g. the login page. */
export const formThemeFor = (mode) => {
  const base = appThemeFor(mode);
  const p = paletteFor(mode);
  return {
    ...base,
    token: { ...base.token, controlHeight: 36, motionDurationMid: '0.2s', wireframe: false },
    components: {
      ...base.components,
      Button: { fontWeight: 600, primaryShadow: 'none', defaultShadow: 'none' },
      Input: { activeShadow: `0 0 0 3px ${p.focusRing}` },
      Form: { labelColor: p.text, itemMarginBottom: 20, verticalLabelPadding: '0 0 6px' },
    },
  };
};
