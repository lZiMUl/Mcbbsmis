import { createElement, isValidElement } from 'react';
import type { ChangeEvent, ReactElement, ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

import FeatureOptionsCard from '../src/components/configuration/featureOptionsCard';
import type { IConfig } from '../src/interfaces/IConfig';
import type { IFeatureOptionsCardProps } from '../src/interfaces/IFeatureOptionsCardProps';

type TTestElement = ReactElement<{
  children?: ReactNode;
  [key: string]: unknown;
}>;

const FEATURE_KEYS: ReadonlyArray<keyof IConfig['options']> = [
  'join',
  'follow',
  'share',
  'view',
  'online',
  'like',
  'danmaku',
  'gift'
];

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
      join: true,
      follow: false,
      share: true,
      view: false,
      online: true,
      like: false,
      danmaku: true,
      gift: false,
      resourcePack: false,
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

describe('FeatureOptionsCard', (): void => {
  it('should render eight unchecked feature options when config is null', (): void => {
    const translate = vi.fn((key: string): string => `[${key}]`);
    const onToggleFeature =
      vi.fn<(feature: keyof IConfig['options'], checked: boolean) => void>();
    const props: IFeatureOptionsCardProps = {
      config: null,
      translate,
      onToggleFeature
    };
    const tree: ReactNode = FeatureOptionsCard(props);
    const html: string = renderToStaticMarkup(
      createElement(FeatureOptionsCard, props)
    );

    expect(html).toContain('⚙️ [listenToEvents]');
    expect(
      findElements(
        tree,
        (element: TTestElement): boolean => element.type === 'input'
      )
    ).toHaveLength(FEATURE_KEYS.length);

    for (const key of FEATURE_KEYS) {
      expect(html).toContain(`id="${key}"`);
      expect(findInput(tree, key).props.checked).toBe(false);
      expect(translate).toHaveBeenCalledWith(key);

      const onChange = findInput(tree, key).props.onChange as (
        event: ChangeEvent<HTMLInputElement>
      ) => void;
      onChange({
        target: { checked: true }
      } as unknown as ChangeEvent<HTMLInputElement>);
      expect(onToggleFeature).toHaveBeenLastCalledWith(key, true);
    }
  });

  it('should reflect config feature options and toggle features', (): void => {
    const config: IConfig = createConfig();
    const translate: (key: string) => string = vi.fn(
      (key: string): string => `[${key}]`
    );
    const onToggleFeature =
      vi.fn<(feature: keyof IConfig['options'], checked: boolean) => void>();
    const tree: ReactNode = FeatureOptionsCard({
      config,
      translate,
      onToggleFeature
    });

    for (const key of FEATURE_KEYS) {
      expect(findInput(tree, key).props.checked).toBe(config.options[key]);
    }
    expect(
      findElements(
        tree,
        (element: TTestElement): boolean =>
          element.type === 'input' && element.props.name === 'resourcePack'
      )
    ).toHaveLength(0);

    const onChange = findInput(tree, 'danmaku').props.onChange as (
      event: ChangeEvent<HTMLInputElement>
    ) => void;
    onChange({
      target: { checked: false }
    } as unknown as ChangeEvent<HTMLInputElement>);
    expect(onToggleFeature).toHaveBeenLastCalledWith('danmaku', false);
  });
});
