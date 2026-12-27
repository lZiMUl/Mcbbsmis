import { createElement, isValidElement } from 'react';
import type { ChangeEvent, ReactElement, ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

import CrossPlatformCard from '../src/components/configuration/crossPlatformCard';
import type { IConfig } from '../src/interfaces/IConfig';
import type { ICrossPlatformCardProps } from '../src/interfaces/ICrossPlatformCardProps';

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
      resourcePack: false,
      geyser: true,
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

function createTranslate(): (key: string) => string {
  return vi.fn((key: string): string => `[${key}]`);
}

describe('CrossPlatformCard', (): void => {
  it('should render unchecked boxes when config is null', (): void => {
    const translate: (key: string) => string = createTranslate();
    const onToggleFeature =
      vi.fn<(feature: keyof IConfig['options'], checked: boolean) => void>();
    const props: ICrossPlatformCardProps = {
      config: null,
      translate,
      onToggleFeature
    };
    const tree: ReactNode = CrossPlatformCard(props);
    const html: string = renderToStaticMarkup(
      createElement(CrossPlatformCard, props)
    );

    expect(html).toContain('🧩 [cross-platform]');
    expect(html).toContain('id="geyser"');
    expect(html).toContain('id="floodgate"');
    expect(translate).toHaveBeenCalledWith('cross-platform');
    expect(translate).toHaveBeenCalledWith('geyser');
    expect(translate).toHaveBeenCalledWith('floodgate');
    expect(findInput(tree, 'geyser').props.checked).toBe(false);
    expect(findInput(tree, 'floodgate').props.checked).toBe(false);

    const geyserOnChange = findInput(tree, 'geyser').props.onChange as (
      event: ChangeEvent<HTMLInputElement>
    ) => void;
    geyserOnChange({
      target: { checked: true }
    } as unknown as ChangeEvent<HTMLInputElement>);
    expect(onToggleFeature).toHaveBeenCalledWith('geyser', true);

    const floodgateOnChange = findInput(tree, 'floodgate').props.onChange as (
      event: ChangeEvent<HTMLInputElement>
    ) => void;
    floodgateOnChange({
      target: { checked: false }
    } as unknown as ChangeEvent<HTMLInputElement>);
    expect(onToggleFeature).toHaveBeenCalledWith('floodgate', false);
  });

  it('should reflect config options and toggle features', (): void => {
    const config: IConfig = createConfig();
    const onToggleFeature =
      vi.fn<(feature: keyof IConfig['options'], checked: boolean) => void>();
    const tree: ReactNode = CrossPlatformCard({
      config,
      translate: createTranslate(),
      onToggleFeature
    });

    expect(findInput(tree, 'geyser').props.checked).toBe(true);
    expect(findInput(tree, 'floodgate').props.checked).toBe(false);

    const geyserOnChange = findInput(tree, 'geyser').props.onChange as (
      event: ChangeEvent<HTMLInputElement>
    ) => void;
    geyserOnChange({
      target: { checked: false }
    } as unknown as ChangeEvent<HTMLInputElement>);
    expect(onToggleFeature).toHaveBeenLastCalledWith('geyser', false);

    const floodgateOnChange = findInput(tree, 'floodgate').props.onChange as (
      event: ChangeEvent<HTMLInputElement>
    ) => void;
    floodgateOnChange({
      target: { checked: true }
    } as unknown as ChangeEvent<HTMLInputElement>);
    expect(onToggleFeature).toHaveBeenLastCalledWith('floodgate', true);
  });
});
