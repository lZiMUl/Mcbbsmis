import type { Metadata } from 'next';
import type { ReactNode } from 'react';

import '../scss/index.scss';

export const metadata: Metadata = {
  title: 'Mcbbsmis Config Panel',
  description: 'Mcbbsmis configuration panel'
};

interface IRootLayoutProps {
  children: ReactNode;
}

export default function RootLayout({ children }: IRootLayoutProps): ReactNode {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
