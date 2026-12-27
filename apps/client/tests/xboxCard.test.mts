import { createElement, isValidElement } from 'react';
import type { ChangeEvent, ReactElement, ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

import XboxCard from '../src/components/configuration/xboxCard';
import type { IConfig } from '../src/interfaces/IConfig';
import type { IXboxCardProps } from '../src/interfaces/IXboxCardProps';
import type { TToggleFeature } from '../src/types/TToggleFeature';
import type { TTranslate } from '../src/types/TTranslate';
import type { TUpdateConfig } from '../src/types/TUpdateConfig';

type TTestElement = ReactElement<{
  children?: ReactNode;
  [key: string]: unknown;
}>;

function findElements(
  node: ReactNode,
  predicate: (element: TTestElement) => boolean
): TTestElement[] {
  const matches: TTestElement[] = [];
  const visit = (value: ReactNode): void => {
    if (Array.isArray(value)) {
      for (const child of value as ReactNode[]) {
        visit(child);
      }
      return;
    }
    if (!isValidElement(value)) {
      return;
    }
    const element: TTestElement = value as unknown as TTestElement;
    if (predicate(element)) {
      matches.push(element);
    }
    visit(element.props.children);
  };
  visit(node);
  return matches;
}

function findInput(node: ReactNode, name: string): TTestElement {
  const inputs: TTestElement[] = findElements(
    node,
    (element: TTestElement): boolean =>
      element.type === 'input' && element.props.name === name
  );
  const input: TTestElement | undefined = inputs.at(0);
  if (input === undefined) {
    throw new Error(`Input not found: ${name}`);
  }
  return input;
}

function createConfig(): IConfig {
  return {
    host: '127.0.0.1',
    port: 8080,
    language: 'en_US',
    identifier: 'A',
    options: {
      join: false,
      follow: false,
      share: false,
      view: false,
      online: false,
      like: false,
      danmaku: false,
      gift: false,
      resourcePack: true,
      geyser: false,
      floodgate: false
    },
    bilibili: {
      roomid: 12345,
      userid: 0,
      username: 'alice'
    },
    xbox: {
      username: 'xbob'
    }
  };
}

function createTranslate(): TTranslate {
  return vi.fn((key: string): string => `[${key}]`);
}

describe('XboxCard', (): void => {
  it('should render empty fields when config is null', (): void => {
    const translate: TTranslate = createTranslate();
    const onUpdateConfig = vi.fn<TUpdateConfig>();
    const onToggleFeature = vi.fn<TToggleFeature>();
    const props: IXboxCardProps = {
      config: null,
      translate,
      onUpdateConfig,
      onToggleFeature
    };
    const tree: ReactNode = XboxCard(props);
    const html: string = renderToStaticMarkup(createElement(XboxCard, props));

    expect(html).toContain('🎮 Xbox');
    expect(html).toContain('id="xbox_username-input"');
    expect(html).toContain('placeholder="Xbox username"');
    expect(html).toContain('id="resourcePackSupport"');
    expect(html).toContain('id="resourcePack"');
    expect(translate).toHaveBeenCalledWith('xbox-username');
    expect(translate).toHaveBeenCalledWith('resourcePack');
    expect(findInput(tree, 'username_xbox').props.value).toBe('');
    expect(findInput(tree, 'resourcePack').props.checked).toBe(false);

    const usernameOnChange = findInput(tree, 'username_xbox').props
      .onChange as (event: ChangeEvent<HTMLInputElement>) => void;
    usernameOnChange({
      target: { value: 'newxbox' }
    } as unknown as ChangeEvent<HTMLInputElement>);
    expect(onUpdateConfig).toHaveBeenCalledWith({
      xbox: { username: 'newxbox' }
    });

    const resourcePackOnChange = findInput(tree, 'resourcePack').props
      .onChange as (event: ChangeEvent<HTMLInputElement>) => void;
    resourcePackOnChange({
      target: { checked: true }
    } as unknown as ChangeEvent<HTMLInputElement>);
    expect(onToggleFeature).toHaveBeenCalledWith('resourcePack', true);
  });

  it('should reflect configured xbox username and resource pack option', (): void => {
    const config: IConfig = createConfig();
    const onUpdateConfig = vi.fn<TUpdateConfig>();
    const onToggleFeature = vi.fn<TToggleFeature>();
    const tree: ReactNode = XboxCard({
      config,
      translate: createTranslate(),
      onUpdateConfig,
      onToggleFeature
    });

    expect(findInput(tree, 'username_xbox').props.value).toBe('xbob');
    expect(findInput(tree, 'resourcePack').props.checked).toBe(true);

    const usernameOnChange = findInput(tree, 'username_xbox').props
      .onChange as (event: ChangeEvent<HTMLInputElement>) => void;
    usernameOnChange({
      target: { value: 'alicebox' }
    } as unknown as ChangeEvent<HTMLInputElement>);
    expect(onUpdateConfig).toHaveBeenLastCalledWith({
      xbox: { username: 'alicebox' }
    });

    const resourcePackOnChange = findInput(tree, 'resourcePack').props
      .onChange as (event: ChangeEvent<HTMLInputElement>) => void;
    resourcePackOnChange({
      target: { checked: false }
    } as unknown as ChangeEvent<HTMLInputElement>);
    expect(onToggleFeature).toHaveBeenLastCalledWith('resourcePack', false);
  });
});
