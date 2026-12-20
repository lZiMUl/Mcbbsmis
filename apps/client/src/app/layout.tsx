import type { Metadata } from 'next';
import type { ReactNode } from 'react';

import type { IRootLayoutProps } from '../interfaces/IRootLayoutProps';
import '../scss/index.scss';

export const metadata: Metadata = {
  title: 'Mcbbsmis Config Panel',
  description: 'Mcbbsmis configuration panel'
};

export default function RootLayout({ children }: IRootLayoutProps): ReactNode {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
