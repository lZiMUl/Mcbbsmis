import { createElement, isValidElement } from 'react';
import type { ChangeEvent, ReactElement, ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

import BilibiliProfileCard from '../src/components/configuration/bilibiliProfileCard';
import type { IConfig } from '../src/interfaces/IConfig';
import type { IBilibiliProfileCardProps } from '../src/interfaces/IBilibiliProfileCardProps';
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
      resourcePack: false,
      geyser: false,
      floodgate: false
    },
    bilibili: {
      roomid: 12345,
      userid: 67890,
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

describe('BilibiliProfileCard', (): void => {
  it('should render labels and empty fields when config is null', (): void => {
    const translate: TTranslate = createTranslate();
    const onUpdateConfig = vi.fn<TUpdateConfig>();
    const props: IBilibiliProfileCardProps = {
      config: null,
      translate,
      onUpdateConfig
    };
    const tree: ReactNode = BilibiliProfileCard(props);
    const html: string = renderToStaticMarkup(
      createElement(BilibiliProfileCard, props)
    );

    expect(html).toContain('🎬 Bilibili [bilibiliProfile]');
    expect(html).toContain('id="roomid-input"');
    expect(html).toContain('name="roomid"');
    expect(html).toContain('placeholder="Live room ID"');
    expect(html).toContain('id="bili_userid-input"');
    expect(html).toContain('name="userid"');
    expect(html).toContain('placeholder="Bilibili user ID"');
    expect(html).toContain('name="username_bili"');
    expect(translate).toHaveBeenCalledWith('bilibiliProfile');
    expect(translate).toHaveBeenCalledWith('bili-roomid');
    expect(translate).toHaveBeenCalledWith('bili-userid');
    expect(translate).toHaveBeenCalledWith('bili-username');
    expect(findInput(tree, 'roomid').props.value).toBe('');
    expect(findInput(tree, 'userid').props.value).toBe('');
    expect(findInput(tree, 'username_bili').props.value).toBe('');

    const roomidOnChange = findInput(tree, 'roomid').props.onChange as (
      event: ChangeEvent<HTMLInputElement>
    ) => void;
    roomidOnChange({
      target: { value: '5' }
    } as unknown as ChangeEvent<HTMLInputElement>);
    expect(onUpdateConfig).toHaveBeenCalledWith({
      bilibili: { roomid: 5, userid: 0, username: '' }
    });

    const useridOnChange = findInput(tree, 'userid').props.onChange as (
      event: ChangeEvent<HTMLInputElement>
    ) => void;
    useridOnChange({
      target: { value: '321' }
    } as unknown as ChangeEvent<HTMLInputElement>);
    expect(onUpdateConfig).toHaveBeenCalledWith({
      bilibili: { roomid: 0, userid: 321, username: '' }
    });

    const usernameOnChange = findInput(tree, 'username_bili').props
      .onChange as (event: ChangeEvent<HTMLInputElement>) => void;
    usernameOnChange({
      target: { value: 'bob' }
    } as unknown as ChangeEvent<HTMLInputElement>);
    expect(onUpdateConfig).toHaveBeenCalledWith({
      bilibili: { roomid: 0, userid: 0, username: 'bob' }
    });
  });

  it('should render config values and patch bilibili fields', (): void => {
    const config: IConfig = createConfig();
    const onUpdateConfig = vi.fn<TUpdateConfig>();
    const tree: ReactNode = BilibiliProfileCard({
      config,
      translate: createTranslate(),
      onUpdateConfig
    });

    expect(findInput(tree, 'roomid').props.value).toBe(12345);
    expect(findInput(tree, 'userid').props.value).toBe(67890);
    expect(findInput(tree, 'username_bili').props.value).toBe('alice');

    const roomidOnChange = findInput(tree, 'roomid').props.onChange as (
      event: ChangeEvent<HTMLInputElement>
    ) => void;
    roomidOnChange({
      target: { value: '678' }
    } as unknown as ChangeEvent<HTMLInputElement>);
    expect(onUpdateConfig).toHaveBeenLastCalledWith({
      bilibili: { roomid: 678, userid: 67890, username: 'alice' }
    });

    const useridOnChange = findInput(tree, 'userid').props.onChange as (
      event: ChangeEvent<HTMLInputElement>
    ) => void;
    useridOnChange({
      target: { value: '555' }
    } as unknown as ChangeEvent<HTMLInputElement>);
    expect(onUpdateConfig).toHaveBeenLastCalledWith({
      bilibili: { roomid: 12345, userid: 555, username: 'alice' }
    });

    const usernameOnChange = findInput(tree, 'username_bili').props
      .onChange as (event: ChangeEvent<HTMLInputElement>) => void;
    usernameOnChange({
      target: { value: 'carol' }
    } as unknown as ChangeEvent<HTMLInputElement>);
    expect(onUpdateConfig).toHaveBeenLastCalledWith({
      bilibili: { roomid: 12345, userid: 67890, username: 'carol' }
    });
  });
});
