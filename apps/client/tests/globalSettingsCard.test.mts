import { createElement, isValidElement } from 'react';
import type { ChangeEvent, ReactElement, ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

import GlobalSettingsCard from '../src/components/configuration/globalSettingsCard';
import type { IConfig } from '../src/interfaces/IConfig';
import type { IGlobalSettingsCardProps } from '../src/interfaces/IGlobalSettingsCardProps';
import type { ILanguage } from '../src/interfaces/ILanguage';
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

function findByName(node: ReactNode, name: string): TTestElement {
  const elements: TTestElement[] = findElements(
    node,
    (element: TTestElement): boolean =>
      (element.type === 'input' || element.type === 'select') &&
      element.props.name === name
  );
  const element: TTestElement | undefined = elements.at(0);
  if (element === undefined) {
    throw new Error(`Field not found: ${name}`);
  }
  return element;
}

function findById(node: ReactNode, id: string): TTestElement {
  const elements: TTestElement[] = findElements(
    node,
    (element: TTestElement): boolean => element.props.id === id
  );
  const element: TTestElement | undefined = elements.at(0);
  if (element === undefined) {
    throw new Error(`Element not found: ${id}`);
  }
  return element;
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

describe('GlobalSettingsCard', (): void => {
  it('should render empty fields with loading language option when config is null', (): void => {
    const translate: TTranslate = createTranslate();
    const onUpdateConfig = vi.fn<TUpdateConfig>();
    const props: IGlobalSettingsCardProps = {
      config: null,
      languages: [],
      languageError: false,
      translate,
      onUpdateConfig
    };
    const tree: ReactNode = GlobalSettingsCard(props);
    const html: string = renderToStaticMarkup(
      createElement(GlobalSettingsCard, props)
    );

    expect(html).toContain('🌍 [globalSettings]');
    expect(html).toContain('id="host-input"');
    expect(html).toContain('id="port-input"');
    expect(html).toContain('id="language-select"');
    expect(html).toContain('id="identifier-input"');
    expect(findByName(tree, 'identifier').props.maxLength).toBe(1);
    expect(html).toContain('Failed to load languages.');
    expect(translate).toHaveBeenCalledWith('globalSettings');
    expect(translate).toHaveBeenCalledWith('host');
    expect(translate).toHaveBeenCalledWith('port');
    expect(translate).toHaveBeenCalledWith('language');
    expect(translate).toHaveBeenCalledWith('identifier');
    expect(findByName(tree, 'host').props.value).toBe('');
    expect(findByName(tree, 'port').props.value).toBe('');
    expect(findByName(tree, 'language').props.value).toBe('');
    expect(findByName(tree, 'identifier').props.value).toBe('');

    const options: TTestElement[] = findElements(
      tree,
      (element: TTestElement): boolean => element.type === 'option'
    );
    expect(options).toHaveLength(1);
    expect(options[0]?.props.value).toBe('');
    expect(options[0]?.props.children).toBe('Loading...');
    expect(findById(tree, 'lang-error').props.style).toEqual({
      display: 'none'
    });

    const hostOnChange = findByName(tree, 'host').props.onChange as (
      event: ChangeEvent<HTMLInputElement>
    ) => void;
    hostOnChange({
      target: { value: '0.0.0.0' }
    } as unknown as ChangeEvent<HTMLInputElement>);
    expect(onUpdateConfig).toHaveBeenLastCalledWith({ host: '0.0.0.0' });

    const portOnChange = findByName(tree, 'port').props.onChange as (
      event: ChangeEvent<HTMLInputElement>
    ) => void;
    portOnChange({
      target: { value: '8081' }
    } as unknown as ChangeEvent<HTMLInputElement>);
    expect(onUpdateConfig).toHaveBeenLastCalledWith({ port: 8081 });

    const languageOnChange = findByName(tree, 'language').props.onChange as (
      event: ChangeEvent<HTMLSelectElement>
    ) => void;
    languageOnChange({
      target: { value: 'zh_CN' }
    } as unknown as ChangeEvent<HTMLSelectElement>);
    expect(onUpdateConfig).toHaveBeenLastCalledWith({ language: 'zh_CN' });

    const identifierOnChange = findByName(tree, 'identifier').props
      .onChange as (event: ChangeEvent<HTMLInputElement>) => void;
    identifierOnChange({
      target: { value: 'xyz' }
    } as unknown as ChangeEvent<HTMLInputElement>);
    expect(onUpdateConfig).toHaveBeenLastCalledWith({ identifier: 'x' });
  });

  it('should show the select-language option and visible error when language loading failed', (): void => {
    const props: IGlobalSettingsCardProps = {
      config: null,
      languages: [],
      languageError: true,
      translate: createTranslate(),
      onUpdateConfig: vi.fn<TUpdateConfig>()
    };
    const tree: ReactNode = GlobalSettingsCard(props);
    const html: string = renderToStaticMarkup(
      createElement(GlobalSettingsCard, props)
    );
    const options: TTestElement[] = findElements(
      tree,
      (element: TTestElement): boolean => element.type === 'option'
    );

    expect(html).toContain('Select language');
    expect(options).toHaveLength(1);
    expect(options[0]?.props.children).toBe('Select language');
    expect(findById(tree, 'lang-error').props.style).toEqual({
      display: 'block'
    });
  });

  it('should render languages and configured values', (): void => {
    const config: IConfig = createConfig();
    const languages: ILanguage[] = [
      { code: 'en_US', name: 'English' },
      { code: 'zh_CN', name: 'Chinese' }
    ];
    const props: IGlobalSettingsCardProps = {
      config,
      languages,
      languageError: false,
      translate: createTranslate(),
      onUpdateConfig: vi.fn<TUpdateConfig>()
    };
    const tree: ReactNode = GlobalSettingsCard(props);
    const html: string = renderToStaticMarkup(
      createElement(GlobalSettingsCard, props)
    );
    const options: TTestElement[] = findElements(
      tree,
      (element: TTestElement): boolean => element.type === 'option'
    );

    expect(findByName(tree, 'host').props.value).toBe('127.0.0.1');
    expect(findByName(tree, 'port').props.value).toBe(8080);
    expect(findByName(tree, 'language').props.value).toBe('en_US');
    expect(findByName(tree, 'identifier').props.value).toBe('A');
    expect(html).toContain('English (en_US)');
    expect(html).toContain('Chinese (zh_CN)');
    expect(options).toHaveLength(2);
    expect(options[0]?.props.value).toBe('en_US');
    expect(options[0]?.props.children).toBe('English (en_US)');
    expect(options[1]?.props.value).toBe('zh_CN');
    expect(options[1]?.props.children).toBe('Chinese (zh_CN)');
  });
});
