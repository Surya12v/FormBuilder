'use client';
/**
 * WorkSphere icons: Hugeicons, free Stroke Rounded (owner's choice, 2026-11-23).
 *
 * One meaning, one icon. Use the semantic map, e.g. <Icon name="delete" />. Only fall back to
 * importing straight from '@hugeicons/core-free-icons' for a one-off glyph, and then add it here
 * if a second place needs it.
 *
 * Every export name below was checked against node_modules/@hugeicons/core-free-icons
 * (dist/types/index.d.ts). Never add a name without grepping it there first: a wrong name breaks
 * the build.
 * Sizes: 16 inline / buttons, 18 nav and toolbar, 20–24 illustrative. Stroke stays at 1.5.
 * size="1em" follows the surrounding font-size (what antd icons did).
 */
import { forwardRef } from 'react';
import { HugeiconsIcon } from '@hugeicons/react';
import {
  Add01Icon,
  Alert02Icon,
  ArrowDown01Icon,
  ArrowLeft01Icon,
  ArrowLeft02Icon,
  ArrowRight01Icon,
  ArrowUp01Icon,
  Cancel01Icon,
  CancelCircleIcon,
  CheckmarkCircle02Icon,
  ComputerIcon,
  Copy01Icon,
  CustomFieldIcon,
  Database01Icon,
  Delete02Icon,
  DragDropVerticalIcon,
  FileEmpty02Icon,
  FilterIcon,
  FitToScreenIcon,
  FloppyDiskIcon,
  FlowConnectionIcon,
  FormIcon,
  HelpCircleIcon,
  Home01Icon,
  InformationCircleIcon,
  Key01Icon,
  KeyboardIcon,
  Link01Icon,
  Loading03Icon,
  Logout01Icon,
  Menu01Icon,
  MinusSignIcon,
  Moon02Icon,
  MoreVerticalIcon,
  PencilEdit02Icon,
  PencilRulerIcon,
  PercentIcon,
  Redo02Icon,
  Search01Icon,
  SectionIcon,
  Select01Icon,
  Settings02Icon,
  SourceCodeIcon,
  SquareLock02Icon,
  Sun03Icon,
  TableIcon,
  TablePropertiesIcon,
  Tick02Icon,
  Undo02Icon,
  Upload04Icon,
  UserIcon,
  ViewIcon,
  WorkflowSquare10Icon,
  ZoomInIcon,
  ZoomOutIcon,
} from '@hugeicons/core-free-icons';
import './icons.css';

export const ICONS = {
  add: Add01Icon,
  delete: Delete02Icon,
  duplicate: Copy01Icon,
  edit: PencilEdit02Icon,
  save: FloppyDiskIcon,
  close: Cancel01Icon,
  settings: Settings02Icon,
  minus: MinusSignIcon,
  search: Search01Icon,
  filter: FilterIcon,
  upload: Upload04Icon,
  link: Link01Icon,
  undo: Undo02Icon,
  redo: Redo02Icon,
  zoomIn: ZoomInIcon,
  zoomOut: ZoomOutIcon,
  dragHandle: DragDropVerticalIcon,
  view: ViewIcon,
  lock: SquareLock02Icon,
  key: Key01Icon,
  logout: Logout01Icon,
  loading: Loading03Icon,
  back: ArrowLeft02Icon,
  chevronDown: ArrowDown01Icon,
  chevronLeft: ArrowLeft01Icon,
  chevronRight: ArrowRight01Icon,
  arrowUp: ArrowUp01Icon,
  arrowDown: ArrowDown01Icon,
  menu: Menu01Icon,
  moreVertical: MoreVerticalIcon,
  home: Home01Icon,
  info: InformationCircleIcon,
  help: HelpCircleIcon,
  warning: Alert02Icon,
  error: CancelCircleIcon,
  success: CheckmarkCircle02Icon,
  check: Tick02Icon,
  user: UserIcon,
  percent: PercentIcon,
  table: TableIcon,
  data: Database01Icon,
  code: SourceCodeIcon,
  file: FileEmpty02Icon,
  form: FormIcon,
  fields: CustomFieldIcon,
  properties: TablePropertiesIcon,
  section: SectionIcon,
  select: Select01Icon,
  rule: PencilRulerIcon,
  keyboard: KeyboardIcon,
  fitToScreen: FitToScreenIcon,
  workflow: WorkflowSquare10Icon,
  connection: FlowConnectionIcon,
  light: Sun03Icon,
  dark: Moon02Icon,
  system: ComputerIcon,
};

/**
 * <Icon name="delete" /> or <Icon icon={SomeHugeicon} />.
 * Decorative by default (aria-hidden). Pass `label` when the icon is the only content of a control.
 * `spin` rotates it continuously (loading states); reduced motion is respected in icons.css.
 */
export const Icon = forwardRef(function Icon({ name, icon, size = 16, label, spin, className, ...rest }, ref) {
  const data = icon || ICONS[name];
  if (!data) return null;
  const cls = ['ee-icon', spin ? 'ee-icon--spin' : '', className || ''].filter(Boolean).join(' ');
  return (
    <HugeiconsIcon
      icon={data}
      size={size}
      aria-hidden={label ? undefined : true}
      aria-label={label}
      role={label ? 'img' : undefined}
      className={cls}
      ref={ref}
      {...rest}
    />
  );
});

export { HugeiconsIcon };
