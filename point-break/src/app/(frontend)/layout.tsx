import React from 'react';
import './styles.css';

export const metadata = {
  title: 'Point Break — Admin',
};

export default function PayloadLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="no">
      <body>
        <div id="payload-admin-root" suppressHydrationWarning />
        {children}
      </body>
    </html>
  );
}
