import type { ComponentType, ReactElement } from 'react';

export interface ArgType {
  name?: string;
  description?: string;
  control?: string | { type: string; min?: number; max?: number; step?: number };
  options?: ReadonlyArray<unknown>;
  table?: {
    category?: string;
    defaultValue?: { summary?: string };
    type?: { summary?: string };
  };
}

export type ArgTypes<TArgs = Record<string, unknown>> = {
  [K in keyof TArgs]?: ArgType;
};

export interface Parameters {
  layout?: 'centered' | 'fullscreen' | 'padded';
  docs?: {
    description?: {
      component?: string;
      story?: string;
    };
  };
  [key: string]: unknown;
}

export interface StoryContext<TArgs = Record<string, unknown>> {
  id?: string;
  name?: string;
  title?: string;
  args: TArgs;
  parameters: Parameters;
}

export type StoryFn<TArgs = Record<string, unknown>> = (
  args: TArgs,
  context?: StoryContext<TArgs>
) => ReactElement;

export type Decorator<TArgs = Record<string, unknown>> = (
  Story: StoryFn<TArgs>,
  context: StoryContext<TArgs>
) => ReactElement;

export interface Meta<TComponentOrArgs = Record<string, unknown>> {
  title: string;
  component?: TComponentOrArgs extends ComponentType<infer _P>
    ? TComponentOrArgs
    : ComponentType<Record<string, unknown>>;
  tags?: ReadonlyArray<string>;
  parameters?: Parameters;
  argTypes?: TComponentOrArgs extends ComponentType<infer TProps>
    ? ArgTypes<TProps>
    : ArgTypes<TComponentOrArgs>;
  args?: TComponentOrArgs extends ComponentType<infer TProps>
    ? Partial<TProps>
    : Partial<TComponentOrArgs>;
  decorators?: ReadonlyArray<
    Decorator<TComponentOrArgs extends ComponentType<infer TProps> ? TProps : TComponentOrArgs>
  >;
  render?: StoryFn<
    TComponentOrArgs extends ComponentType<infer TProps> ? TProps : TComponentOrArgs
  >;
}

export interface StoryObj<TMetaOrArgs = Record<string, unknown>> {
  name?: string;
  tags?: ReadonlyArray<string>;
  parameters?: Parameters;
  args?: TMetaOrArgs extends Meta<infer TInner>
    ? TInner extends ComponentType<infer TProps>
      ? Partial<TProps>
      : Partial<TInner>
    : TMetaOrArgs extends ComponentType<infer TProps>
      ? Partial<TProps>
      : Partial<TMetaOrArgs>;
  argTypes?: TMetaOrArgs extends Meta<infer TInner>
    ? TInner extends ComponentType<infer TProps>
      ? ArgTypes<TProps>
      : ArgTypes<TInner>
    : ArgTypes<Record<string, unknown>>;
  decorators?: ReadonlyArray<Decorator<Record<string, unknown>>>;
  render?: (
    args: TMetaOrArgs extends Meta<infer TInner>
      ? TInner extends ComponentType<infer TProps>
        ? TProps
        : TInner
      : TMetaOrArgs extends ComponentType<infer TProps>
        ? TProps
        : TMetaOrArgs
  ) => ReactElement;
}
