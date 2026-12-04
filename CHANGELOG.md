# Changelog

All notable changes to the xMoney React Native SDK are documented here.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versioning follows [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [1.2.0] - 2026-12-04

Pins native SDKs to Swift package `xmoney-ios` **1.2.0** and Maven `com.xmoney:*` **1.2.0**.

CocoaPods Trunk stopped accepting new versions on 2026-12-02, so the iOS SDK is no longer a CocoaPods dependency. `pod install` adds the Swift package to this pod. There is no `XMoneyPaymentSheet` pod to declare.

### Breaking changes

- `AppearanceConfig`, `AppearanceColors`, `PrimaryButtonConfig`, `options.style`, and `PaymentElementRef.updateStyle` are removed.
- Appearance is `Appearance`: `colorScheme`, `brandColor`, `accentColor`, `backgroundColor`, `neutralTint`, `overrides`, `typography.fontFamily`, `borders.width`, and `shape` (`corners`, `pillButtons`).
- `PaymentResult` has `{ status: 'processing'; transaction }`. Add it to any exhaustive check.
- `customerDetails` and `paymentMethods.crypto` are new configuration. Changing them prepares the native view again.

### Migration

| 1.1 | 1.2 |
| --- | --- |
| `options.style` / `updateStyle('alwaysDark')` | `appearance.colorScheme: 'dark'` and `updateAppearance` |
| `colors` / `colorsLight` / `colorsDark` | `brandColor`, `accentColor`, `backgroundColor`, `neutralTint`, `overrides` |
| `shapes.borderRadius` | `shape.corners` (`sharp`, `default`, `rounded`, or 0...24) |
| `shapes.borderWidth` | `borders.width` |
| `primaryButton` | `brandColor`, `shape.pillButtons`, `overrides.onBrandColor` |
| `font.scale` | Removed. The system font scale applies. |
| `font.family` | `typography.fontFamily` |

Handle `processing`: the crypto transfer is on-chain and waiting for confirmation. The order is consumed. Do not offer a retry. Poll the transaction from your backend, or wait for the webhook. `transaction.cryptoTransactionStatus` is set for crypto payments.

Handle `CUSTOMER_DETAILS_INVALID`: the order is not consumed. Match the code. The message is `Customer details are incomplete`. Android `METHOD_UNAVAILABLE` is a method that does not apply to this site or order. The order is not consumed. iOS reports that crypto refusal as `PAYMENT_ERROR` with the message `Crypto payments are not enabled for this site.` A failure whose message starts with `Invalid multipart field` is also refused before any request. The order is not consumed. Other `PAYMENT_ERROR` results still consume the order.

### Added

- `PaymentConfig.customerDetails` (`card`, `applePay`, `googlePay`, `fields`, `defaultValues`).
- `PaymentConfig.paymentMethods.crypto`.
- `PaymentResult` status `processing` and `Transaction.cryptoTransactionStatus`.

## [1.1.1] - 2026-11-18

Pins native SDKs to CocoaPods `XMoneyPaymentSheet` **1.1.1** and Maven `com.xmoney:*` **1.1.0**.

### Fixed

- iOS codegen no longer skips the package when it is installed from npm. `exports` now includes `./package.json`, so `XMoneyPaymentSheetSpec` is generated and `XMoneyPaymentSheet.mm` compiles.
- Metro resolves the package to the TypeScript sources through a `react-native` export condition, so `@react-native/babel-plugin-codegen` reads the typed specs instead of failing with "Could not find component config for native component".
- iOS apps with their own asset catalog no longer fail with "Multiple commands produce Assets.car". `XMoneyPaymentSheet` 1.1.1 ships its assets in resource bundles.
- iOS release builds no longer crash with `SIGABRT` in the Swift concurrency runtime while the payment sheet loads.
- iOS: the Mastercard logo in the "Use other card" row keeps its own height, the payment form no longer logs Auto Layout conflicts on first layout, and the Roobert fonts no longer log "GSFont: file already registered".

## [1.1.0] - 2026-10-16

Pins native SDKs to CocoaPods `XMoneyPaymentSheet` **1.1.0** and Maven `com.xmoney:*` **1.1.0**.

### Added

- Support for the React Native legacy architecture (`newArchEnabled=false`) on React Native 0.76–0.81.
- `updateFailed` on Payment Element, wallet buttons, and imperative Google Pay when binding a new order fails after one was already bound. Pay stays locked on the previous order until a later bind succeeds.
- `PAYMENT_IN_PROGRESS` when `updateOrder` asks for a different order during a charge.
- `updateOrder(createOrder)` on Payment Element, wallet button refs, and imperative `ApplePay` / `GooglePay`. The callback receives `{ isCurrent, signal }`. Pay locks when the native view receives the call, about one frame after `updateOrder`, and stays locked until the new order is bound, including during a debounce. If creation throws, the previous order stays payable. A newer call rejects the previous one with `SUPERSEDED_UPDATE_ORDER`. A prop change to a different intent supersedes an in-flight `updateOrder(createOrder)`.
- Android keeps a single in-flight order update per surface, and a missing activity settles `updateOrder` with `NOT_INITIALIZED` instead of leaving the promise pending.
- Imperative Apple Pay maps a cancelled `updateOrder` to `SUPERSEDED_UPDATE_ORDER`.

### Changed

- `ready` fires once per mounted surface, after the form or wallet button first draws. `updateOrder` does not emit it.
- Wallet `updateOrder` no longer emits `processing`. Gate controls with `isInteractionEnabled`.
- The Apple Pay button binds an `intent` prop change made during a charge once the charge ends, as on Android.
- The native form is prepared once, after the host view has a width, so the checkout loader does not restart when layout arrives.
- Apple Pay `ready` waits until the mount order is bound and the button has drawn. A failed mount bind is a `failed` result. A later bind failure is `updateFailed`. Imperative Apple Pay does not emit `updateFailed`; that event is not part of native `ApplePayEvent`. Imperative Google Pay does.

### Breaking

Shipped in step with native xMoney iOS and Android 1.1.0, which made the same behavior changes in their 1.1.0 releases.

- `ready` is no longer sent when the first load fails. End merchant loading on a `failed` result as well as `ready`.
- `availability` is not emitted until `ready`.
- A failed wallet rebind is `updateFailed`. It does not call `onResult`.

### Migration

- End merchant loading on a `failed` result as well as `ready`.
- Handle `updateFailed` by telling the shopper and calling `updateOrder` again.
- Keep order-creation endpoints idempotent. A newer `updateOrder` cancels the previous one. Check `isCurrent()` and pass `signal` from the `updateOrder(createOrder)` callback.
- After `updateOrder(createOrder)` resolves, set the `intent` prop to the returned order.

## [1.0.0] - 2026-09-08

First stable release (`@xmoney/react-native` on npm).

Pins native SDKs to CocoaPods `XMoneyPaymentSheet` **1.0.0** and Maven `com.xmoney:*` **1.0.0**.

### Changed

- Example app Android/iOS bundle IDs use `com.xmoney.reactnative.example` so it can install alongside native SDK demos.

## [0.0.1] - 2026-09-02

First public release (`@xmoney/react-native` on npm).

Thin wrapper over CocoaPods `XMoneyPaymentSheet` **0.0.3** and Maven `com.xmoney:*` **0.0.3**. React Native New Architecture only (`react-native` >= 0.76).

### Added

- `PaymentSheet.init` / `present` / `dismiss` and `usePaymentSheet`
- `<PaymentElement />` with ref `confirm`, `updateOrder`, `updateAppearance`, `updateLocale`, `updateStyle`, and `updateWalletAppearance`
- `<ApplePayButton />` / `<GooglePayButton />` and imperative `ApplePay` / `GooglePay` (`init`, `present`, `dismiss`, `updateOrder`, `getState`)
- `card.cardHolderVerification` with JS `onCardHolderVerification` over the event bridge
- Expo config plugin (Apple Pay merchant ID, Google Pay meta-data)
- In-repo example app (Integrations, Lumen / Hearth / Pulse, Advanced, Playground)
