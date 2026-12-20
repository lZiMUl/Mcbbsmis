import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

vi.mock('../src/scss/index.scss', (): Record<string, never> => ({}));

import RootLayout, { metadata } from '../src/app/layout';

describe('RootLayout', (): void => {
  it('should expose the config panel metadata', (): void => {
    expect(metadata).toEqual({
      title: 'Mcbbsmis Config Panel',
      description: 'Mcbbsmis configuration panel'
    });
  });

  it('should render the html shell with children inside the body', (): void => {
    const html: string = renderToStaticMarkup(
      createElement(RootLayout, {
        children: createElement('main', null, 'content')
      })
    );

    expect(html).toBe(
      '<html lang="en"><head></head><body><main>content</main></body></html>'
    );
  });
});
