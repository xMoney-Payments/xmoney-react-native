import {
  CUSTOMER_DETAILS_INVALID,
  METHOD_UNAVAILABLE,
  XMoneyPaymentError,
  type Appearance,
  type ColorSchemePreference,
  type PaymentConfig,
  type PaymentResult,
  type WalletAppearance,
} from '@xmoney/react-native';
import {ExampleColors} from './theme/ExampleColors';
import {secrets} from './secrets';

export const SAMPLE_AMOUNT_MINOR = 1999;

/** A newer `updateOrder` replaced this one. The newer call owns the result. */
export function isSupersededUpdate(error: unknown): boolean {
  return (
    error instanceof XMoneyPaymentError &&
    error.code === 'SUPERSEDED_UPDATE_ORDER'
  );
}

export function exampleColorScheme(dark: boolean): ColorSchemePreference {
  return dark ? 'dark' : 'light';
}

export function exampleWalletAppearance(dark: boolean): WalletAppearance {
  return {color: dark ? 'white' : 'black'};
}

export function exampleAppearance(options?: {
  primary?: string;
  primaryDark?: string;
  buttonBackground?: string;
  buttonText?: string;
}): Appearance {
  const primary = options?.primary ?? ExampleColors.purple;
  const primaryDark = options?.primaryDark ?? primary;
  const buttonBackground = options?.buttonBackground ?? primary;
  const buttonText = options?.buttonText ?? '#FFFFFF';
  return {
    brandColor: {light: buttonBackground, dark: buttonBackground},
    accentColor: {light: primary, dark: primaryDark},
    backgroundColor: {light: ExampleColors.lightBg, dark: ExampleColors.darkBg},
    shape: {corners: 24, pillButtons: true},
    overrides: {onBrandColor: buttonText},
  };
}

export function defaultPaymentConfig(options?: {
  dark: boolean;
  appearance?: Appearance;
  applePayEnabled?: boolean;
  googlePayEnabled?: boolean;
  savedCardsEnabled?: boolean;
}): PaymentConfig {
  const dark = options?.dark ?? false;
  const wallet = exampleWalletAppearance(dark);
  return {
    publicKey: secrets.PUBLIC_KEY,
    paymentMethods: {
      applePay: {
        enabled: options?.applePayEnabled ?? true,
        appearance: wallet,
      },
      googlePay: {
        enabled: options?.googlePayEnabled ?? true,
        appearance: wallet,
      },
    },
    card: {
      savedCards: {enabled: options?.savedCardsEnabled ?? true},
    },
    options: {
      appearance: {
        ...(options?.appearance ?? exampleAppearance()),
        colorScheme: exampleColorScheme(dark),
      },
    },
  };
}

export function formatMoney(amountMinor: number, currency = secrets.CURRENCY): string {
  const amount = amountMinor / 100;
  try {
    return new Intl.NumberFormat(undefined, {
      style: 'currency',
      currency: currency.toUpperCase(),
      minimumFractionDigits: amountMinor % 100 === 0 ? 0 : 2,
      maximumFractionDigits: 2,
    }).format(amount);
  } catch {
    return `${amount.toFixed(2)} ${currency}`;
  }
}

/**
 * The native surface has drawn — dismiss the preparing overlay.
 * Availability can arrive while the loader is still running, so it does not
 * reveal the element or wallet button.
 */
export function isNativeBoundEvent(event: {type: string}): boolean {
  return event.type === 'ready';
}

export function bindFailureMessage(result: PaymentResult): string | null {
  if (result.status !== 'failed') {
    return null;
  }
  return result.error.message || result.error.code || 'Checkout failed';
}

const CRYPTO_NOT_ENABLED = 'Crypto payments are not enabled for this site.';
const INVALID_MULTIPART_FIELD = 'Invalid multipart field';

/**
 * The SDK refused before sending anything, so the same intent can be used again.
 * Matches the native example helpers.
 */
function isLocalRefusal(result: PaymentResult): boolean {
  if (result.status !== 'failed') {
    return false;
  }
  const {code, message} = result.error;
  if (code === CUSTOMER_DETAILS_INVALID || code === METHOD_UNAVAILABLE) {
    return true;
  }
  if (code === 'PAYMENT_ERROR' && message === CRYPTO_NOT_ENABLED) {
    return true;
  }
  return message.startsWith(INVALID_MULTIPART_FIELD);
}

/** Complete and processing consume. Failed consumes unless it is a local refusal. Canceled consumes only after pay started. */
export function orderConsumed(
  result: PaymentResult,
  didProcess: boolean
): boolean {
  if (result.status === 'complete' || result.status === 'processing') {
    return true;
  }
  if (result.status === 'failed') {
    return !isLocalRefusal(result);
  }
  return didProcess;
}

export function resultMessage(result: PaymentResult): string {
  if (result.status === 'complete') {
    return result.transaction.id
      ? `Paid · ${result.transaction.id}`
      : 'Payment complete';
  }
  if (result.status === 'processing') {
    return result.transaction.id
      ? `Processing · ${result.transaction.id}`
      : 'Payment processing';
  }
  if (result.status === 'failed') {
    return result.error.message || result.error.code;
  }
  return 'Canceled';
}
