/* Properties panel when nothing is selected: a short how-to with a small icon illustration. */
import { Button } from 'antd';
import { Icon } from '../../shared/icons';

export default function PropertiesEmpty({ fieldsOpen, onOpenFields, onFormSettings }) {
  return (
    <div className="ws-fb-start">
      <div className="ws-fb-start__art" aria-hidden>
        <div className="ws-fb-start__sheet">
          <span className="ws-fb-start__line is-short" />
          <span className="ws-fb-start__row"><span className="ws-fb-start__box" /><span className="ws-fb-start__box" /></span>
          <span className="ws-fb-start__row"><span className="ws-fb-start__box is-drop"><Icon name="add" size={14} /></span></span>
        </div>
        <span className="ws-fb-start__chip is-field"><Icon name="fields" size={18} /></span>
        <span className="ws-fb-start__chip is-cursor"><Icon name="select" size={18} /></span>
      </div>
      <h3 className="ws-fb-start__title">Let's get started</h3>
      <p className="ws-fb-start__text">
        Drag a field from the Fields panel onto the form, or select a field to edit it.
        Click the page itself to change form settings.
      </p>
      <div className="ws-fb-start__actions">
        {!fieldsOpen && <Button size="small" icon={<Icon name="fields" size={15} />} onClick={onOpenFields}>Show fields</Button>}
        <Button size="small" icon={<Icon name="settings" size={15} />} onClick={onFormSettings}>Form settings</Button>
      </div>
    </div>
  );
}
