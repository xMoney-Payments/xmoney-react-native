import {Platform} from 'react-native';
import type {
  Appearance,
  ColorSchemePreference,
  SubmitButtonType,
  ThemeColor,
  ValidationMode,
  WalletButtonType,
} from '@xmoney/react-native';

export type DemoOption<T extends string = string> = {
  label: string;
  value: T;
};

export type IntegrationMode = 'sheet' | 'wallet' | 'embedded';

export const playgroundLocaleOptions: DemoOption[] = [
  {label: 'English', value: 'en-US'},
  {label: 'Greek', value: 'el-GR'},
  {label: 'Romanian', value: 'ro-RO'},
  {label: 'Bulgarian', value: 'bg-BG'},
  {label: 'Hungarian', value: 'hu-HU'},
  {label: 'Polish', value: 'pl-PL'},
];

export const playgroundColorSchemeOptions: DemoOption<ColorSchemePreference>[] =
  [
    {label: 'Auto', value: 'automatic'},
    {label: 'Light', value: 'light'},
    {label: 'Dark', value: 'dark'},
  ];

export const playgroundButtonTypeOptions: DemoOption<SubmitButtonType>[] = [
  {label: 'Pay', value: 'pay'},
  {label: 'Book', value: 'book'},
  {label: 'Buy', value: 'buy'},
  {label: 'Checkout', value: 'checkout'},
  {label: 'Donate', value: 'donate'},
  {label: 'Order', value: 'order'},
  {label: 'Subscribe', value: 'subscribe'},
  {label: 'Top up', value: 'topUp'},
  {label: 'Deposit', value: 'deposit'},
];

export const playgroundValidationOptions: DemoOption<ValidationMode>[] = [
  {label: 'On touched', value: 'onTouched'},
  {label: 'On change', value: 'onChange'},
  {label: 'On blur', value: 'onBlur'},
  {label: 'On submit', value: 'onSubmit'},
];

export const playgroundGroupingOptions: DemoOption<'condensed' | 'spaced'>[] = [
  {label: 'Condensed', value: 'condensed'},
  {label: 'Spaced', value: 'spaced'},
];

export type PlaygroundWalletColor =
  | 'auto'
  | 'black'
  | 'white'
  | 'white-outline';

const walletColorBase: DemoOption<PlaygroundWalletColor>[] = [
  {label: 'Auto', value: 'auto'},
  {label: 'Black', value: 'black'},
  {label: 'White', value: 'white'},
];

export const playgroundWalletColorOptions: DemoOption<PlaygroundWalletColor>[] =
  Platform.OS === 'ios'
    ? [...walletColorBase, {label: 'White outline', value: 'white-outline'}]
    : walletColorBase;

export const playgroundWalletTypeOptions: DemoOption<WalletButtonType>[] = [
  {label: 'Pay', value: 'pay'},
  {label: 'Plain', value: 'plain'},
  {label: 'Buy', value: 'buy'},
  {label: 'Book', value: 'book'},
  {label: 'Checkout', value: 'checkout'},
  {label: 'Donate', value: 'donate'},
  {label: 'Order', value: 'order'},
  {label: 'Subscribe', value: 'subscribe'},
];

export const playgroundFontFamilyOptions: DemoOption[] =
  Platform.OS === 'android'
    ? [
        {label: 'Default (Roobert)', value: ''},
        {label: 'Sans serif', value: 'sans-serif'},
        {label: 'Sans serif medium', value: 'sans-serif-medium'},
        {label: 'Sans serif light', value: 'sans-serif-light'},
        {label: 'Serif', value: 'serif'},
        {label: 'Monospace', value: 'monospace'},
        {label: 'Casual', value: 'casual'},
        {label: 'Cursive', value: 'cursive'},
      ]
    : [
        {label: 'Default (Roobert)', value: ''},
        {label: 'Georgia', value: 'Georgia'},
        {label: 'Courier New', value: 'Courier New'},
        {label: 'Avenir Next', value: 'Avenir Next'},
        {label: 'Helvetica Neue', value: 'Helvetica Neue'},
      ];

/** iOS standalone buttons are 56pt (radius 28). Android Google Pay is 52dp (radius 26), slider to 32. */
export const walletRadiusRange =
  Platform.OS === 'android'
    ? {min: 0, max: 32, initial: 26}
    : {min: 0, max: 28, initial: 28};

export type CornerChoice = 'sharp' | 'default' | 'rounded';

export const playgroundCornerOptions: DemoOption<CornerChoice>[] = [
  {label: 'Sharp', value: 'sharp'},
  {label: 'Default', value: 'default'},
  {label: 'Rounded', value: 'rounded'},
];

export type AppearancePreset = {
  id: string;
  label: string;
  description: string;
  appearance: Appearance;
};

function preset(
  id: string,
  label: string,
  description: string,
  appearance: Appearance,
): AppearancePreset {
  return {id, label, description, appearance};
}

function pair(light: string, dark: string): ThemeColor {
  return {light, dark};
}

export const appearancePresets: AppearancePreset[] = [
  preset('default', 'xMoney', 'Built-in light and dark', {}),
  preset(
    'sharp_blue',
    'Sharp blue',
    'Square corners, blue brand in both modes',
    {
      brandColor: pair('#1D4ED8', '#436CDF'),
      shape: {corners: 'sharp', pillButtons: false},
    },
  ),
  preset(
    'rounded_teal',
    'Rounded teal',
    'Rounded corners, teal brand in both modes',
    {
      brandColor: pair('#0F766E', '#0F766E'),
      shape: {corners: 'rounded'},
    },
  ),
  preset('yellow', 'Yellow', 'Yellow brand in both modes', {
    brandColor: pair('#FACC15', '#FACC15'),
  }),
  preset(
    'black',
    'Black',
    'Black on a light sheet, white on the lifted black sheet',
    {
      brandColor: pair('#111111', '#FFFFFF'),
      backgroundColor: pair('#F4F4F5', '#000000'),
      neutralTint: pair('#6B7280', '#7B909A'),
    },
  ),
  preset(
    'warm_cream',
    'Warm cream',
    'Terracotta on cream, warm brown in dark',
    {
      brandColor: pair('#B4532A', '#F0B090'),
      backgroundColor: pair('#FBF5EA', '#140E0A'),
      neutralTint: pair('#8A7560', '#CDB59A'),
    },
  ),
];

export function themeColorLight(
  value: ThemeColor | undefined,
): string | undefined {
  if (!value) {
    return undefined;
  }
  return typeof value === 'string' ? value : value.light;
}

/** `#RRGGBB` / `#AARRGGBB`, expanding a 3-digit shorthand. Blank or invalid returns undefined. */
export function normalizeDemoHex(raw: string): string | undefined {
  let value = raw.trim().replace(/^#/, '').toUpperCase();
  if (!value || !/^[0-9A-F]+$/.test(value)) {
    return undefined;
  }
  if (value.length === 3) {
    value = value
      .split('')
      .map(char => char + char)
      .join('');
  }
  if (value.length !== 6 && value.length !== 8) {
    return undefined;
  }
  return `#${value}`;
}

export function brandHex(appearance: Appearance): string {
  const light = themeColorLight(appearance.brandColor);
  return light ? light.toUpperCase() : '';
}

export function withBrand(appearance: Appearance, raw: string): Appearance {
  if (!raw.trim()) {
    const next = {...appearance};
    delete next.brandColor;
    return next;
  }
  const hex = normalizeDemoHex(raw);
  if (!hex) {
    return appearance;
  }
  return {...appearance, brandColor: hex};
}

export function cornerChoice(appearance: Appearance): CornerChoice {
  const value = appearance.shape?.corners;
  if (value === 'sharp' || value === 0) {
    return 'sharp';
  }
  if (value === 'rounded' || value === 24) {
    return 'rounded';
  }
  return 'default';
}

/** Brand mixed over white. Weight matches the native preset swatches (0.18). */
export function mixOverWhite(hex: string, weight: number): string {
  const normalized = normalizeDemoHex(hex);
  if (!normalized) {
    return '#FFFFFF';
  }
  const digits = normalized.slice(1);
  const rgb = digits.length === 8 ? digits.slice(2) : digits;
  const channels = [0, 2, 4].map(index =>
    parseInt(rgb.slice(index, index + 2), 16),
  );
  const mix = (channel: number) =>
    Math.round(channel * weight + 255 * (1 - weight));
  return `#${channels
    .map(channel => mix(channel).toString(16).padStart(2, '0'))
    .join('')
    .toUpperCase()}`;
}
