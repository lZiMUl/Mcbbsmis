import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import ConfigPanel from '../src/components/ConfigPanel';

describe('ConfigPanel', (): void => {
  it('should render the configuration form shell', (): void => {
    const html: string = renderToStaticMarkup(createElement(ConfigPanel));

    expect(html).toContain('Mcbbsmis');
    expect(html).toContain('action="/api/save"');
    expect(html).toContain('name="host"');
  });
});
