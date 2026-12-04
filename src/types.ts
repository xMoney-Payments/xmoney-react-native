/**
 * Public configuration and result types. Mirrors native `PaymentConfig`,
 * `PaymentIntent`, and `PaymentResult` from xmoney-ios / xmoney-android.
 */

/**
 * When card-field errors become visible. Native default is `'onTouched'`.
 *
 * - `'onTouched'`: no error while first typing a field; show on that field’s blur; then live
 * - `'onChange'`: live from the first keystroke
 * - `'onBlur'`: show on that field’s blur; frozen until the next blur (or Pay)
 * - `'onSubmit'`: no field errors until Pay; then live
 */
export type ValidationMode = 'onSubmit' | 'onChange' | 'onBlur' | 'onTouched';

export type SubmitButtonType =
  | 'book'
  | 'buy'
  | 'checkout'
  | 'donate'
  | 'order'
  | 'pay'
  | 'subscribe'
  | 'topUp'
  | 'deposit';

export type CardGrouping = 'condensed' | 'spaced';

/** Native `CardHolderMatchStatus` raw values. */
export type CardHolderMatchStatus =
  | 'Matched'
  | 'NotMatched'
  | 'NotVerified'
  | 'PartialMatched'
  | 'NotSupported';

/** Native `CardHolderVerificationResult`. */
export interface CardHolderVerificationResult {
  status: CardHolderMatchStatus;
  firstNameStatus?: CardHolderMatchStatus;
  middleNameStatus?: CardHolderMatchStatus;
  lastNameStatus?: CardHolderMatchStatus;
}

/** Shared wallet button colors (`PKPaymentButton` / Google `PayButton`). */
export type WalletButtonColor = 'white' | 'black';

/** Apple Pay also supports `PKPaymentButtonStyle.whiteOutline`. */
export type ApplePayButtonColor = WalletButtonColor | 'white-outline';

export type GooglePayButtonColor = WalletButtonColor;

/** Labels shared by Apple Pay and Google Pay buttons. */
export type WalletButtonType =
  | 'plain'
  | 'pay'
  | 'buy'
  | 'book'
  | 'checkout'
  | 'donate'
  | 'order'
  | 'subscribe';

/** Apple Pay also supports `PKPaymentButtonType.topUp`. */
export type ApplePayButtonType = WalletButtonType | 'topUp';

export type GooglePayButtonType = WalletButtonType;

/** Native `PaymentSheetEvent`. */
export type PaymentSheetEvent =
  | { type: 'ready' }
  | { type: 'processing'; isProcessing: boolean };

/** Binding a new order failed after one was already bound. Pay stays locked until a later update succeeds. */
export type UpdateFailedEvent = {
  type: 'updateFailed';
  error: PaymentError;
};

/** Native `ApplePayEvent` — ready / processing only. */
export type ApplePayEvent = PaymentSheetEvent;
/** Native `GooglePayEvent` — ready / processing, plus a later bind failure. */
export type GooglePayEvent = PaymentSheetEvent | UpdateFailedEvent;

export type AvailabilityEvent = {
  type: 'availability';
  isAvailable: boolean;
  isReady: boolean;
  isOrderConsumed: boolean;
  isInteractionEnabled: boolean;
};

/** Native property snapshot (`isOrderConsumed`, wallet readiness). */
export type WalletState = Omit<AvailabilityEvent, 'type'>;

/**
 * Payment Element consume / interact flags. Not PassKit or Play Wallet —
 * do not hide the card form on these.
 */
export type EmbeddedAvailabilityEvent = {
  type: 'availability';
  isOrderConsumed: boolean;
  isInteractionEnabled: boolean;
};

/** Embedded native `EmbeddedEvent` plus RN `availability` for property flags. */
export type EmbeddedEvent =
  | PaymentSheetEvent
  | EmbeddedAvailabilityEvent
  | UpdateFailedEvent;
export type WalletPayEvent =
  | PaymentSheetEvent
  | AvailabilityEvent
  | UpdateFailedEvent;

/** Host color scheme. `automatic` follows the system setting. */
export type ColorSchemePreference = 'automatic' | 'light' | 'dark';

/**
 * One color, or a light/dark pair. `#RRGGBB` or `#AARRGGBB`.
 * A string paints the same color in both schemes.
 */
export type ThemeColor = string | { light: string; dark: string };

/** Corner scale 0...24, or a named stop. `sharp` is 0, `default` is 16, `rounded` is 24. */
export type Corners = 'sharp' | 'default' | 'rounded' | number;

/** Exact semantic colors. Each one replaces only the role it names. */
export interface AppearanceOverrides {
  onBrandColor?: ThemeColor;
  textColor?: ThemeColor;
  linkColor?: ThemeColor;
  borderColor?: ThemeColor;
  componentColor?: ThemeColor;
  selectedColor?: ThemeColor;
  secondaryButtonColor?: ThemeColor;
}

/**
 * Merchant theme. An empty value is the built-in light and dark themes.
 * Native `Appearance.from` reads these keys.
 */
export interface Appearance {
  colorScheme?: ColorSchemePreference;
  brandColor?: ThemeColor;
  accentColor?: ThemeColor;
  backgroundColor?: ThemeColor;
  neutralTint?: ThemeColor;
  overrides?: AppearanceOverrides;
  typography?: { fontFamily?: string };
  /** Idle field stroke, in points, clamped to 0...4. */
  borders?: { width?: number };
  shape?: {
    corners?: Corners;
    /** Pay button shape. Default true (pill). */
    pillButtons?: boolean;
  };
}

export interface SavedCardsConfig {
  enabled?: boolean;
  optInVisible?: boolean;
}

export interface CardHolderName {
  firstName: string;
  middleName?: string;
  lastName: string;
}

/** Native `CardHolderVerification` — name plus a synchronous accept callback. */
export interface CardHolderVerification {
  name: CardHolderName;
  /** Native `(result) -> Bool`. RN waits until this returns. Default when omitted is reject (`false`). */
  onCardHolderVerification: (
    result: CardHolderVerificationResult
  ) => boolean;
}

export interface CardInputsConfig {
  grouping?: CardGrouping;
}

export interface SubmitButtonConfig {
  /** Embedded only. Payment Sheet always shows the SDK Pay button. */
  visible?: boolean;
  type?: SubmitButtonType;
}

export interface CardConfig {
  savedCards?: SavedCardsConfig;
  cardHolderVerification?: CardHolderVerification;
  inputs?: CardInputsConfig;
  /** Native default `'onTouched'`. See {@link ValidationMode}. */
  validationMode?: ValidationMode;
  submitButton?: SubmitButtonConfig;
}

/** Shared wallet-button fields used by both native buttons. */
export interface WalletAppearance {
  color?: WalletButtonColor;
  radius?: number;
  type?: WalletButtonType;
}

export interface ApplePayAppearance {
  color?: ApplePayButtonColor;
  radius?: number;
  type?: ApplePayButtonType;
}

export interface GooglePayAppearance {
  color?: GooglePayButtonColor;
  radius?: number;
  type?: GooglePayButtonType;
}

export interface ApplePayConfig {
  enabled?: boolean;
  appearance?: ApplePayAppearance;
}

export interface GooglePayConfig {
  enabled?: boolean;
  appearance?: GooglePayAppearance;
}

/** Shows "Pay with crypto". Continue opens the hosted crypto page. Off unless enabled. */
export interface CryptoConfig {
  enabled?: boolean;
}

export interface PaymentMethodsConfig {
  applePay?: ApplePayConfig;
  googlePay?: GooglePayConfig;
  crypto?: CryptoConfig;
}

/**
 * Which payment methods collect shopper details.
 * The field list comes from the account, unless `fields` is set.
 * That override replaces the server list. `defaultValues` prefills the card form only.
 */
export interface CustomerDetailsFields {
  fullName?: boolean;
  email?: boolean;
  phone?: boolean;
  address?: boolean;
}

export interface CustomerDetailsDefaults {
  fullName?: string;
  email?: string;
  phone?: string;
  country?: string;
  region?: string;
  city?: string;
  postalCode?: string;
  address?: string;
}

export interface CustomerDetailsConfig {
  /** Collect details before card, saved-card, and crypto pay. */
  card?: boolean;
  /** iOS. Apple Pay asks Wallet for the same sections. */
  applePay?: boolean;
  /** Android. Google Pay requests the billing contact. */
  googlePay?: boolean;
  /** Replaces the account field list when set. A flag left off is not collected. */
  fields?: CustomerDetailsFields;
  /** Prefills the card form. Wallets do not use these values. */
  defaultValues?: CustomerDetailsDefaults;
}

export interface OptionsConfig {
  locale?: string;
  appearance?: Appearance;
}

/** Native `PaymentConfig`. Environment is inferred from `publicKey`. */
export interface PaymentConfig {
  publicKey: string;
  card?: CardConfig;
  paymentMethods?: PaymentMethodsConfig;
  customerDetails?: CustomerDetailsConfig;
  options?: OptionsConfig;
}

/** Native `PaymentIntent`. Produced by the merchant backend. */
export interface PaymentIntent {
  orderPayload: string;
  orderChecksum: string;
}

/**
 * Passed into `updateOrder(createOrder)`. `isCurrent` is false once a newer
 * update replaces this callback. `signal` aborts at the same time.
 */
export type UpdateOrderContext = {
  isCurrent: () => boolean;
  signal: AbortSignal;
};

export interface TransactionCustomer {
  id?: string;
  siteId?: string;
  identifier?: string;
  firstName?: string;
  lastName?: string;
  country?: string;
  state?: string;
  city?: string;
  zipCode?: string;
  address?: string;
  phone?: string;
  email?: string;
  isWhitelisted?: boolean;
  isWhitelistedUntil?: string;
  creationDate?: string;
  creationTimestamp?: number;
}

/**
 * Status of the provider payment behind a crypto transaction.
 * Native raw values. Omitted when the API leaves it out or sends an unknown value.
 */
export type TransactionCryptoStatus =
  | 'requires_payment_method'
  | 'requires_confirmation'
  | 'requires_action'
  | 'processing'
  | 'succeeded'
  | 'canceled';

export interface Transaction {
  id?: string;
  status?: string;
  amount?: string;
  currencyKey?: string;
  amountInEuro?: string;
  externalOrderId?: string;
  description?: string;
  customerData?: TransactionCustomer;
  /** Set for crypto payments only. */
  cryptoTransactionStatus?: TransactionCryptoStatus;
}

export type PaymentStatus = 'complete' | 'failed' | 'canceled' | 'processing';

export interface PaymentError {
  code: string;
  message: string;
}

/** Native sealed `PaymentResult` as a JS discriminated union. */
export type PaymentResult =
  | { status: 'complete'; transaction: Transaction }
  | { status: 'failed'; error: PaymentError }
  | { status: 'canceled' }
  | { status: 'processing'; transaction: Transaction };
