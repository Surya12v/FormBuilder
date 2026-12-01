/* Help → Keyboard shortcuts. */
import { Modal } from 'antd';

const SHORTCUTS = [
  { group: 'Form', items: [['Save', 'Ctrl+S'], ['Keyboard shortcuts', 'Ctrl+/']] },
  { group: 'Editing', items: [['Undo', 'Ctrl+Z'], ['Redo', 'Ctrl+Shift+Z or Ctrl+Y'], ['Duplicate the selected field', 'Ctrl+D'], ['Delete the selected field', 'Delete'], ['Clear the selection', 'Esc']] },
  { group: 'View', items: [['Zoom in', 'Ctrl+='], ['Zoom out', 'Ctrl+-'], ['Actual size (100%)', 'Ctrl+0'], ['Fit to width', 'Shift+1'], ['Zoom around the pointer', 'Ctrl+scroll or pinch'], ['Move around the page', 'Scroll, drag empty space, or hold Space and drag']] },
];

export default function ShortcutsModal({ open, onClose }) {
  return (
    <Modal open={open} onCancel={onClose} footer={null} title="Keyboard shortcuts" width={520} centered destroyOnHidden>
      <div className="ws-fb-keys">
        {SHORTCUTS.map((g) => (
          <section key={g.group}>
            <div className="ws-fb-subhead">{g.group}</div>
            <dl>
              {g.items.map(([what, keys]) => (
                <div key={what} className="ws-fb-keys__row">
                  <dt>{what}</dt>
                  <dd><kbd>{keys}</kbd></dd>
                </div>
              ))}
            </dl>
          </section>
        ))}
        <p className="ws-fb-keys__note">On a Mac, use ⌘ instead of Ctrl.</p>
      </div>
    </Modal>
  );
}
