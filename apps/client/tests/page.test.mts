import { createElement } from 'react';
import type { ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

vi.mock(
  '../src/components/configPanel',
  async (): Promise<{
    default: () => ReactElement;
  }> => {
    const react: typeof import('react') = await import('react');
    return {
      default: function ConfigPanelMock(): ReactElement {
        return react.createElement(
          'div',
          { id: 'config-panel' },
          'ConfigPanel'
        );
      }
    };
  }
);

import HomePage from '../src/app/page';
import ConfigPanel from '../src/components/configPanel';

describe('HomePage', (): void => {
  it('should render the config panel', (): void => {
    const tree: unknown = HomePage();

    expect(tree).toBeTruthy();
    expect((tree as ReactElement).type).toBe(ConfigPanel);

    const html: string = renderToStaticMarkup(createElement(HomePage));
    expect(html).toBe('<div id="config-panel">ConfigPanel</div>');
  });
});
