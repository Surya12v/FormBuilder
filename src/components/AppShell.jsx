'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Avatar, Button, Drawer, Dropdown } from 'antd';
import BrandLogo from '../shared/brand/BrandLogo';
import { Icon } from '../shared/icons';
import { useTheme } from '../shared/theme/ThemeProvider';
import { useSession } from '../lib/session';
import './shell.css';

function NavLinks({ onNavigate }) {
  const pathname = usePathname();
  const { forms, formsError } = useSession();
  const tables = forms.filter((f) => f.tableName);
  const homeActive = pathname === '/' || pathname.startsWith('/forms');
  return (
    <nav className="ws-nav__list" aria-label="Main">
      <Link href="/" onClick={onNavigate} className={`ws-nav__item${homeActive ? ' is-active' : ''}`} aria-current={homeActive ? 'page' : undefined}>
        <Icon name="form" size={18} />
        <span className="ws-nav-text">Forms</span>
      </Link>
      <div className="ws-nav__label">Tables</div>
      {tables.map((f) => {
        const href = `/t/${f.tableName}`;
        const active = pathname === href || pathname.startsWith(`${href}/`);
        return (
          <Link key={f._id} href={href} onClick={onNavigate} className={`ws-nav__item${active ? ' is-active' : ''}`} aria-current={active ? 'page' : undefined}>
            <Icon name="table" size={18} />
            <span className="ws-nav-text">{f.tableDisplayName || f.tableName}</span>
          </Link>
        );
      })}
      {!tables.length && <p className="ws-nav__empty">{formsError ? 'Tables could not be loaded.' : 'No forms yet.'}</p>}
    </nav>
  );
}

function UserMenu() {
  const { identity, ctx, signOut } = useSession();
  const { mode, setMode } = useTheme();
  const themes = [['light', 'Light'], ['dark', 'Dark'], ['system', 'System']];
  const items = [
    { key: 'who', label: identity?.email || '', disabled: true },
    { type: 'divider' },
    { key: 'theme', type: 'group', label: 'Theme', children: themes.map(([value, label]) => ({
      key: `theme-${value}`,
      label,
      icon: <Icon name={value} size={16} />,
      extra: mode === value ? <Icon name="check" size={14} /> : null,
      onClick: () => setMode(value),
    })) },
    { type: 'divider' },
    { key: 'out', label: 'Sign out', icon: <Icon name="logout" size={16} />, onClick: signOut },
  ];
  return (
    <Dropdown menu={{ items }} trigger={['click']} placement="bottomRight">
      <button type="button" className="ws-top__user" aria-label="Account menu">
        <Avatar size={32} src={identity?.avatar || undefined} icon={<Icon name="user" size={16} />} />
        <span className="ws-top__who">
          <span className="ws-top__name">{identity?.fullName}</span>
          {ctx?.orgName && <span className="ws-helper">{ctx.orgName}</span>}
        </span>
      </button>
    </Dropdown>
  );
}

export default function AppShell({ children }) {
  const session = useSession();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  if (session.status === 'loading') return <div className="ws-boot" role="status" aria-live="polite">Loading your workspace</div>;

  const bleed = pathname === '/forms/new' || /^\/forms\/[^/]+$/.test(pathname);

  return (
    <div className="ws-app">
      <aside className="ws-nav" aria-label="Navigation">
        <div className="ws-nav__brand"><BrandLogo tone="light" size={30} /></div>
        <NavLinks />
      </aside>
      <div className="ws-app__body">
        <header className="ws-top">
          <Button className="ws-top__menu" type="text" aria-label="Open navigation" icon={<Icon name="menu" size={20} />} onClick={() => setOpen(true)} />
          <span className="ws-top__spacer" />
          <UserMenu />
        </header>
        <main className={`ws-main${bleed ? ' ws-main--bleed' : ''}`}>{children}</main>
      </div>
      <Drawer placement="left" width={264} open={open} onClose={() => setOpen(false)} closable={false} styles={{ body: { padding: 0 }, header: { display: 'none' } }} rootClassName="ws-nav-drawer">
        <div className="ws-nav ws-nav--drawer">
          <div className="ws-nav__brand"><BrandLogo tone="light" size={30} /></div>
          <NavLinks onNavigate={() => setOpen(false)} />
        </div>
      </Drawer>
    </div>
  );
}