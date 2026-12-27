import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import ConfigPanel from '../src/components/configPanel';

describe('ConfigPanel', (): void => {
  it('should render the configuration form shell', (): void => {
    const html: string = renderToStaticMarkup(createElement(ConfigPanel));

    expect(html).toContain('Mcbbsmis');
    expect(html).toContain('<form');
    expect(html).not.toContain('action="/api/save"');
    expect(html).toContain('name="host"');
    expect(html).toContain('id="save-error"');
    expect(html).toContain('id="save-configuration"');
    expect(html).toContain('type="submit"');
  });
});
