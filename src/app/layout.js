import { AntdRegistry } from '@ant-design/nextjs-registry';
import '@fontsource-variable/inter';
import '@fontsource-variable/jetbrains-mono';
import '@fontsource-variable/plus-jakarta-sans';
import { cssVariablesFor } from '../shared/theme/tokens';
import { ThemeProvider } from '../shared/theme/ThemeProvider';
import '../shared/theme/typography.css';
import './globals.css';

export const metadata = {
  icons: { icon: [{ url: '/favicon.ico', type: 'image/svg+xml' }] },
  title: 'WorkSphere Form Builder',
  description: 'Design a form, then use it to enter and list records.',
};

const block = (selector, vars) => `${selector}{${Object.entries(vars).map(([k, v]) => `${k}:${v}`).join(';')}}`;

// light on :root, dark under [data-theme="dark"]; generated from tokens.js so no colour is written here
const THEME_CSS = `${block(':root', cssVariablesFor('light'))}${block(':root[data-theme="dark"]', cssVariablesFor('dark'))}`;

// runs before first paint so a saved Dark / System choice does not flash light
const THEME_SCRIPT = `try{var m=localStorage.getItem('ws-theme');var d=m==='dark'||(m==='system'&&window.matchMedia('(prefers-color-scheme: dark)').matches);var r=document.documentElement;if(d){r.dataset.theme='dark';r.style.colorScheme='dark';}}catch(e){}`;

export default function RootLayout({ children }) {
  return (
    <html lang="en" data-theme="light" suppressHydrationWarning>
      <head>
        <style dangerouslySetInnerHTML={{ __html: THEME_CSS }} />
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body>
        <AntdRegistry>
          <ThemeProvider>{children}</ThemeProvider>
        </AntdRegistry>
      </body>
    </html>
  );
}
