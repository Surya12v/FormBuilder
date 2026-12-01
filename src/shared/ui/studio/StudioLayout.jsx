/**
 * Studio layout: app bar / toolbar / [canvas | panels... | rail].
 *
 *   <StudioLayout
 *     appBar={<StudioAppBar .../>}
 *     toolbar={<StudioToolbar .../>}
 *     canvas={<StudioCanvas .../>}
 *     panels={[{ key, label, open, width, node }]}   left to right, between canvas and rail
 *     rail={<StudioRail .../>}
 *     drawer={compact}                               panels open in a bottom drawer instead
 *     onDrawerClose={() => ...}
 *   />
 *
 * Motion: a panel's column appears and disappears instantly (the canvas reflows once, never
 * animates); only the panel content slides in with the modal spring and slides out faster
 * (150ms, accelerate). The column is removed after the exit finishes. Reduced motion: opacity only.
 */
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Drawer } from 'antd';
import { EASE_ENTER, EASE_EXIT, SPRING_MODAL } from '../../theme/motion';

export default function StudioLayout({ appBar, toolbar, canvas, panels = [], rail, drawer = false, onDrawerClose, className = '', style, children }) {
  const reduced = useReducedMotion();
  const shift = reduced ? 0 : 20;
  const drawerPanel = drawer ? panels.find((p) => p.open) : null;

  return (
    <div className={`ws-studio ${drawer ? 'is-drawer ' : ''}${className}`} style={style}>
      {appBar}
      {toolbar && <div className="ws-studio__toolbar-row">{toolbar}</div>}
      <div className="ws-studio__body">
        <div className="ws-studio__main">{canvas}</div>
        {!drawer && panels.map((p) => (
          <AnimatePresence key={p.key} initial={false}>
            {p.open && (
              <aside key={p.key} className="ws-studio__slot" style={{ width: p.width }} aria-label={p.label}>
                <motion.div
                  className="ws-studio__slot-inner"
                  initial={{ opacity: 0, x: shift }}
                  animate={{ opacity: 1, x: 0, transition: { x: SPRING_MODAL, opacity: { duration: 0.22, ease: EASE_ENTER } } }}
                  exit={{ opacity: 0, x: shift, transition: { duration: 0.15, ease: EASE_EXIT } }}
                >
                  {p.node}
                </motion.div>
              </aside>
            )}
          </AnimatePresence>
        ))}
        {rail}
      </div>
      {drawer && (
        <Drawer
          rootClassName="ws-studio-drawer"
          placement="bottom"
          height="72vh"
          open={!!drawerPanel}
          onClose={onDrawerClose}
          closable={false}
          style={style}
        >
          {drawerPanel?.node}
        </Drawer>
      )}
      {children}
    </div>
  );
}
