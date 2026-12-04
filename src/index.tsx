/**
 * @xmoney/react-native
 *
 * Thin wrapper over xmoney-ios / xmoney-android:
 *  - `PaymentSheet.init` / `present`
 *  - `ApplePay` / `GooglePay` init / present / dismiss
 *  - `<PaymentElement />`
 *  - `<ApplePayButton />` / `<GooglePayButton />`
 *  - `usePaymentSheet()`
 */

export { PaymentSheet } from './PaymentSheet';
export { ApplePay } from './ApplePay';
export { GooglePay } from './GooglePay';
export { usePaymentSheet } from './hooks/usePaymentSheet';
export type { UsePaymentSheet } from './hooks/usePaymentSheet';
export { PaymentElement } from './components/PaymentElement';
export type {
  PaymentElementProps,
  PaymentElementRef,
} from './components/PaymentElement';
export {
  ApplePayButton,
  GooglePayButton,
} from './components/WalletPayButton';
export type {
  ApplePayButtonProps,
  ApplePayButtonRef,
  GooglePayButtonProps,
  GooglePayButtonRef,
  WalletPayButtonRef,
} from './components/WalletPayButton';
export {
  CUSTOMER_DETAILS_INVALID,
  METHOD_UNAVAILABLE,
  XMoneyPaymentError,
} from './errors';

export type {
  Appearance,
  AppearanceOverrides,
  ApplePayConfig,
  ApplePayEvent,
  AvailabilityEvent,
  CardConfig,
  CardGrouping,
  CardHolderName,
  CardHolderVerification,
  CardHolderVerificationResult,
  CardHolderMatchStatus,
  CardInputsConfig,
  ColorSchemePreference,
  Corners,
  CryptoConfig,
  CustomerDetailsConfig,
  CustomerDetailsDefaults,
  CustomerDetailsFields,
  EmbeddedAvailabilityEvent,
  EmbeddedEvent,
  GooglePayConfig,
  GooglePayEvent,
  OptionsConfig,
  PaymentConfig,
  PaymentError,
  PaymentIntent,
  PaymentMethodsConfig,
  PaymentResult,
  PaymentSheetEvent,
  PaymentStatus,
  WalletPayEvent,
  SavedCardsConfig,
  SubmitButtonConfig,
  SubmitButtonType,
  ThemeColor,
  Transaction,
  TransactionCryptoStatus,
  TransactionCustomer,
  UpdateFailedEvent,
  UpdateOrderContext,
  ValidationMode,
  ApplePayAppearance,
  ApplePayButtonColor,
  ApplePayButtonType,
  GooglePayAppearance,
  GooglePayButtonColor,
  GooglePayButtonType,
  WalletAppearance,
  WalletButtonColor,
  WalletButtonType,
  WalletState,
} from './types';
