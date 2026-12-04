# xMoney Payments — React Native SDK

React Native SDK for [xMoney](https://xmoney.com) checkout. Three surfaces, one `PaymentConfig`, one `PaymentResult`. Card data never crosses the JavaScript bridge.

| Surface           | API                                              | Use when                                                |
| ----------------- | ------------------------------------------------ | ------------------------------------------------------- |
| **Payment Sheet** | `PaymentSheet`, `usePaymentSheet`                | Drop-in bottom sheet. SDK owns the UI and the Pay button. |
| **Payment Element** | `<PaymentElement />`                           | Card, saved cards, and wallet **in your layout**.       |
| **Apple Pay**     | `ApplePay`, `<ApplePayButton />` (iOS)           | Standalone wallet button or `present()`.                |
| **Google Pay**    | `GooglePay`, `<GooglePayButton />` (Android)     | Standalone wallet button or `present()`.                |

## Requirements

- React Native >= 0.76, with the New Architecture or legacy architecture
- iOS 15.0+
- Android `minSdk` 23

Legacy-architecture support applies to React Native 0.76–0.81 and will be removed in a future major release. React Native 0.82 and newer always use the New Architecture.

## Installation

Latest release: **`1.2.0`**

```bash
npm install @xmoney/react-native
```

**iOS** — autolinking installs this package through CocoaPods. The xMoney iOS SDK itself is a Swift package (`xmoney-ios` 1.2.0), added to the pod during `pod install`. CocoaPods Trunk no longer accepts new SDK versions. There is no separate `XMoneyPaymentSheet` pod to declare.

```bash
cd ios && pod install
```

On Xcode 15, close and reopen the workspace after the first install so the Swift package resolves. If static linking reports a missing Swift package, set `USE_FRAMEWORKS=dynamic` and run `pod install` again.

**Android** — autolinking registers the native module. Rebuild the app after install.

Put only a **publishable** `publicKey` (`pk_test_…` / `pk_live_…`) in the app. Create orders on **your server**. Never ship a secret API key.

### Expo

Add the config plugin in `app.json`:

```json
{
  "plugins": [
    [
      "@xmoney/react-native",
      {
        "merchantIdentifier": "merchant.com.example",
        "enableGooglePay": true
      }
    ]
  ]
}
```

## Checkout flow

1. Your backend creates an order and returns `payload` + `checksum`.
2. The app builds a `PaymentIntent` from those two values.
3. You present Sheet, mount Element, or show a wallet button.
4. The SDK fetches the session token, collects payment, and runs 3DS if needed.
5. You handle `PaymentResult`. Session tokens are never passed by the merchant.

```ts
const intent = {
  orderPayload: payloadFromYourServer,
  orderChecksum: checksumFromYourServer,
};
```

## Payment result

Every surface delivers the same shape:

```ts
type PaymentResult =
  | { status: 'complete'; transaction: Transaction }
  | { status: 'failed'; error: { code: string; message: string } }
  | { status: 'canceled' }
  | { status: 'processing'; transaction: Transaction };
```

`failed` messages are SDK-authored. Do not display raw server bodies.

`processing` means a crypto transfer is already on-chain and waiting for confirmation. The order is consumed. Do not offer a retry. Poll the transaction from your backend, or wait for the payment webhook. `transaction.cryptoTransactionStatus` is `requires_payment_method`, `requires_confirmation`, `requires_action`, `processing`, `succeeded`, or `canceled` when the API sends it.

`CUSTOMER_DETAILS_INVALID` means required shopper details were missing or invalid. The order is not consumed, so the shopper can correct them and pay again. Match the code. The message is `Customer details are incomplete`. Android `METHOD_UNAVAILABLE` means the method does not apply to this site or order (for example crypto on a verify-card order). The order is not consumed. iOS reports that crypto refusal as `PAYMENT_ERROR` with the message `Crypto payments are not enabled for this site.` A failure whose message starts with `Invalid multipart field` is also refused before any request. The order is not consumed. Other `PAYMENT_ERROR` results still consume the order.

Interim events (`ready`, `processing`, `updateFailed`) are optional and do not replace the result callback. `ready` fires once per mounted surface, after the form has drawn or, for a wallet button, after the mount order is bound and the button has drawn. A failed first load does not emit `ready` — end merchant loading on a `failed` result as well. `processing` is an in-flight charge only. `updateOrder` does not emit `ready` or `processing`.

`updateFailed` means a later order bind failed after one was already bound. Pay stays locked on the previous order. Show the error and call `updateOrder` again. `onResult` is not called for that failure.

`updateOrder` during a charge throws `PAYMENT_IN_PROGRESS` (`Payment in progress`) when the intent differs from the one being charged. The same intent is a no-op. A newer `updateOrder` rejects the previous call with `SUPERSEDED_UPDATE_ORDER`.

## Order lifecycle

Order checksums are **one-shot**. After a consumed result the bound order cannot be charged again.

| Outcome                                              | Consumes order? | What you do                               |
| ---------------------------------------------------- | --------------- | ----------------------------------------- |
| `complete`                                           | Yes             | New `PaymentIntent` for another payment   |
| `processing` (crypto, waiting for confirmation)      | Yes             | Poll your backend. Do not retry           |
| `failed` `CUSTOMER_DETAILS_INVALID`                  | No              | Correct the details. Same intent          |
| `failed` `METHOD_UNAVAILABLE`                        | No              | Same intent                               |
| `failed` `PAYMENT_ERROR` `Crypto payments are not enabled for this site.` | No | Same intent |
| `failed` message starts with `Invalid multipart field` | No | Same intent |
| any other `failed`                                   | Yes             | New `PaymentIntent`                       |
| `canceled` **after** pay / 3DS started               | Yes             | New `PaymentIntent`                       |
| Sheet closed **before** pay (header, drag, scrim)    | No              | Present the **same** intent again         |
| Wallet dismissed **before** authorization            | No              | Present / tap again with the **same** intent |

Embedded and wallet buttons stay mounted after a consumed result; Pay / wallet disable (`isOrderConsumed`). Unmount them, or pass a **new** `intent`.

Payment Sheet dismisses on terminal results (including post-submit cancel). Present again with a new intent.

Use `onEvent` `processing` (or `isOrderConsumed` on Element / wallet buttons) to tell pre-pay cancel apart from post-submit cancel.

## Payment Sheet

SDK owns the full checkout UI, including the Pay button (`card.submitButton.visible` is ignored).

**Hook**

```tsx
import { usePaymentSheet } from '@xmoney/react-native';

function CheckoutButton() {
  const { init, present, loading } = usePaymentSheet();

  const onPay = async () => {
    await init({
      publicKey: 'pk_test_…',
      paymentMethods: { applePay: { enabled: true }, googlePay: { enabled: true } },
      card: { savedCards: { enabled: true } },
    });

    const result = await present(
      intent,
      (event) => {
        if (event.type === 'ready') { /* hide merchant loading */ }
      },
    );

    if (result.status === 'complete') {
      console.log(result.transaction);
    }
  };

  return <Button title="Pay" onPress={onPay} disabled={loading} />;
}
```

**Imperative**

```ts
import { PaymentSheet } from '@xmoney/react-native';

await PaymentSheet.init({ publicKey: 'pk_test_…' });
const result = await PaymentSheet.present(intent);
PaymentSheet.dismiss(); // optional; idle close still cancels
```

While idle, the sheet can be dragged closed. Drag, X, and scrim lock while a charge is in flight. A second `present()` while idle replaces the open sheet (the first promise resolves `{ status: 'canceled' }`); while a charge is in flight the second `present()` returns `{ status: 'canceled' }` without opening another sheet.

Copy-paste sample: [`PaymentSheetSample.tsx`](example/src/samples/PaymentSheetSample.tsx)

## Payment Element

Same form as the sheet, without the bottom-sheet chrome. Mount it in your layout. Embedded does not add outer content padding or a page fill — the host background shows through; supply your own page spacing. Keep merchant loading until `onEvent` `ready`.

```tsx
import { PaymentElement } from '@xmoney/react-native';

<PaymentElement
  configuration={{
    publicKey: 'pk_test_…',
    paymentMethods: { applePay: { enabled: true }, googlePay: { enabled: true } },
  }}
  intent={intent}
  onEvent={(event) => {
    if (event.type === 'ready') { /* hide merchant loading */ }
    if (event.type === 'availability') {
      /* isOrderConsumed / isInteractionEnabled */
    }
  }}
  onResult={(result) => {
    if (result.status === 'complete') console.log(result.transaction);
  }}
/>
```

After `complete` / `failed` / post-submit `canceled`, hide the element (or pass a new `intent`). Pre-pay cancel does not consume — keep it mounted.

### Update the order

`ref.updateOrder` (or changing the `intent` prop) rebinds a signed `PaymentIntent` you already have. Pay stays enabled while your server creates that order. Pay, `confirm()`, and wallet buttons are disabled once the bind starts (`isInteractionEnabled` is false) until it finishes. A newer `updateOrder` cancels the in-flight one. The Pay button keeps its current title; it does not show “Processing...”. A failed rebind emits `onEvent` `{ type: 'updateFailed', error }` and leaves Pay locked until a later bind succeeds.

```tsx
await elementRef.current?.updateOrder(nextIntent);
```

When the shopper changes the cart, pass a callback to `updateOrder`, the same overload as the native SDKs. Pay locks when the native view receives the call, about one frame after `updateOrder`, and stays locked until the order returned by the callback is bound, including during a debounce. A tap in that window can still charge the previous order. If the callback throws, the previous order stays payable.

```tsx
const next = await elementRef.current?.updateOrder(async ({ isCurrent, signal }) => {
  await new Promise((resolve) => setTimeout(resolve, 300));
  if (!isCurrent()) {
    throw new Error('superseded');
  }
  return createOrderOnYourServer(cartTotal, { signal });
});
setIntent(next);
```

A newer call replaces an in-flight one and rejects with `SUPERSEDED_UPDATE_ORDER`. The callback receives `isCurrent` and an `AbortSignal` that aborts when a newer update starts. Check `isCurrent()` after waiting so the older callback does not call your server, and pass `signal` through to that request. Changing the `intent` prop to a different order supersedes this callback. After the call resolves, set the `intent` prop to the returned order so a later appearance or locale change does not rebind the previous one. On Android, a surface detached from the window rejects an in-flight `updateOrder` with `SUPERSEDED_UPDATE_ORDER`, for example an inactive `react-native-screens` screen. Call `updateOrder` again when the screen is shown.

`ApplePay`, `GooglePay`, `ApplePayButton`, and `GooglePayButton` have the same two `updateOrder` overloads. The wallet locks while your server creates the order, so a fast tap cannot charge the previous one.

Keep the surface mounted; do not unmount the form for a loader. Gate a merchant-owned Pay button with `isInteractionEnabled`.

Copy-paste sample: [`UpdateOrderSample.tsx`](example/src/advanced/UpdateOrderSample.tsx)

### Live appearance

Call `updateAppearance` / `updateLocale` / `updateWalletAppearance` on the ref instead of recreating `configuration` for theme-only changes. `appearance.colorScheme` is part of `updateAppearance`. Changing `publicKey`, `card`, `customerDetails`, or `paymentMethods` prepares the native view again.

Payment Sheet snapshots config at `present()` — pass appearance on `PaymentConfig` and present again to replace an idle sheet.

### Merchant-owned Pay button

Embedded only. Hide the SDK button and call `confirm()` after `ready`:

```tsx
import { PaymentElement, type PaymentElementRef } from '@xmoney/react-native';

const elementRef = useRef<PaymentElementRef>(null);

<PaymentElement
  ref={elementRef}
  configuration={{
    publicKey: 'pk_test_…',
    card: { submitButton: { visible: false } },
  }}
  intent={intent}
  onEvent={(event) => {
    if (event.type === 'ready') { /* enable your Pay button */ }
  }}
  onResult={(result) => { /* PaymentResult */ }}
/>

<Button
  title="Pay"
  onPress={() => elementRef.current?.confirm()}
/>
```

`confirm()` submits the currently selected method (new card or saved card). Wallet buttons still use the native wallet UI. `isInteractionEnabled` is false during `updateOrder` and while a charge is in flight.

Copy-paste sample: [`PaymentElementSample.tsx`](example/src/samples/PaymentElementSample.tsx) · Merchant CTA: [`MerchantPaySample.tsx`](example/src/advanced/MerchantPaySample.tsx)

## Apple Pay

**iOS only.** `ApplePayButton` renders nothing on Android.

```tsx
import { ApplePay, ApplePayButton } from '@xmoney/react-native';

await ApplePay.init({ publicKey: 'pk_test_…' });

const state = await ApplePay.getState();
if (state.isAvailable && state.isReady) {
  const result = await ApplePay.present(intent);
}

ApplePay.dismiss(); // closes PassKit before authorize; no-op during token submit / 3DS

<ApplePayButton
  configuration={{ publicKey: 'pk_test_…' }}
  intent={intent}
  appearance={{ color: 'black', type: 'buy' }}
  onResult={(result) => { /* PaymentResult */ }}
/>
```

`ApplePay.updateOrder` may run **before** `present` to bind the next payable intent. Imperative Apple Pay does not emit `updateFailed` (native `ApplePayEvent` has no such case). A later bind failure rejects `updateOrder`. The Apple Pay button does emit `updateFailed`. After `getState` or wallet-button `onEvent` `availability`, gate your own chrome with `isAvailable`, `isReady`, `isOrderConsumed`, and `isInteractionEnabled`.

Pre-auth dismiss delivers `{ status: 'canceled' }` and does **not** consume. Present or tap again with the same intent.

### Setup

1. Enable Apple Pay: `paymentMethods.applePay.enabled: true`.
2. Create a Merchant ID in [Apple Developer](https://developer.apple.com/account/resources/identifiers/list/merchant).
3. In Xcode: app target → **Signing & Capabilities** → **Apple Pay** → add that Merchant ID (or use the Expo plugin above).
4. The Merchant ID must match xMoney wallet params.
5. Test on a **physical device** with a card in Wallet.

Copy-paste sample: [`WalletPaySample.tsx`](example/src/samples/WalletPaySample.tsx)

## Google Pay

**Android only.** `GooglePayButton` renders nothing on iOS.

```tsx
import { GooglePay, GooglePayButton } from '@xmoney/react-native';

await GooglePay.init({ publicKey: 'pk_test_…' });

const state = await GooglePay.getState(intent);
if (state.isAvailable && state.isReady) {
  const present = GooglePay.present(intent);
  await GooglePay.updateOrder(nextIntent); // while overlay is open
  const result = await present;
}

<GooglePayButton
  configuration={{ publicKey: 'pk_test_…' }}
  intent={intent}
  appearance={{ color: 'black', type: 'buy' }}
  onResult={(result) => { /* PaymentResult */ }}
/>
```

`GooglePay.updateOrder` rebinds the open host — call **after** `present`, while the overlay is still open. `updateOrder(createOrder)` throws `GOOGLE_PAY` (`Google Pay is not presented`) before the callback runs when the overlay is closed. A later bind failure emits `updateFailed` on the `present` listener. A second `present()` while one is in flight returns `{ status: 'canceled' }` — `dismiss()` then `present()` to replace.

Pre-auth dismiss delivers `{ status: 'canceled' }` and does **not** consume. Present or tap again with the same intent.

Copy-paste sample: [`WalletPaySample.tsx`](example/src/samples/WalletPaySample.tsx)

## Configuration

```ts
{
  publicKey: 'pk_test_…',
  paymentMethods: {
    applePay: {
      enabled: true,
      appearance: { color: 'black', radius: 12, type: 'pay' }, // iOS: white-outline, topUp
    },
    googlePay: {
      enabled: true,
      appearance: { color: 'black', radius: 12, type: 'pay' },
    },
    crypto: { enabled: false },
  },
  customerDetails: {
    card: true,
    applePay: true, // iOS
    googlePay: true, // Android
    // fields replaces the account list when set
    defaultValues: { email: 'shopper@example.com' },
  },
  card: {
    savedCards: { enabled: true, optInVisible: true },
    validationMode: 'onTouched',
    inputs: { grouping: 'condensed' },
    submitButton: {
      visible: true, // Embedded only
      type: 'pay',   // book, buy, checkout, donate, …
    },
  },
  options: {
    locale: 'en-US', // UI language + pay-button amount punctuation
    appearance: {
      colorScheme: 'automatic', // light | dark | automatic
      brandColor: '#7c4dff',
      accentColor: { light: '#7c4dff', dark: '#b79bff' },
      backgroundColor: { light: '#ffffff', dark: '#09090b' },
      typography: { fontFamily: 'AvenirNext-Regular' },
      borders: { width: 1 },
      shape: { corners: 16, pillButtons: true },
    },
  },
}
```

**Card validation** (`card.validationMode`, default `onTouched`):

| Mode        | When errors show                                                     |
| ----------- | -------------------------------------------------------------------- |
| `onTouched` | None while first typing; on blur; then live. After Pay, always live. |
| `onChange`  | Live from the first keystroke                                        |
| `onBlur`    | On blur; frozen until the next blur (live after Pay)                 |
| `onSubmit`  | On Pay (then live)                                                   |

Pay uses current field validity. Cardholder name is always collected.

**Appearance** — an empty appearance is the built-in light and dark themes. `colorScheme` chooses `automatic`, `light`, or `dark`. `brandColor`, `accentColor`, `backgroundColor`, and `neutralTint` accept one hex or `{ light, dark }`. `shape.corners` is `sharp` (0), `default` (16), `rounded` (24), or a number from 0 to 24. `shape.pillButtons` defaults to true. `borders.width` is the field stroke, clamped to 0...4. `overrides` paints an exact role (`onBrandColor`, `textColor`, `linkColor`, `borderColor`, `componentColor`, `selectedColor`, `secondaryButtonColor`) without changing the others. On a mounted Element, call ref `updateAppearance` / `updateWalletAppearance`. See [`exampleAppearance()`](example/src/SampleHelpers.ts).

Migrating from 1.1:

| 1.1 | 1.2 |
| --- | --- |
| `options.style` / `updateStyle` | `appearance.colorScheme` (`light`, `dark`, `automatic`) via `updateAppearance` |
| `colors` / `colorsLight` / `colorsDark` | `brandColor`, `accentColor`, `backgroundColor`, `neutralTint`, `overrides` |
| `shapes.borderRadius` | `shape.corners` |
| `shapes.borderWidth` | `borders.width` |
| `primaryButton` | `brandColor`, `shape.pillButtons`, `overrides.onBrandColor` |
| `font.scale` | Removed. The system font scale applies. |
| `font.family` | `typography.fontFamily` |

**Customer details** — `customerDetails.card` collects shopper details before card, saved-card, and crypto pay. `applePay` (iOS) and `googlePay` (Android) ask the wallet for the same sections. Leave `fields` unset to use the account's list. `defaultValues` prefills the card form only.

**Crypto** — `paymentMethods.crypto.enabled`. Off unless set. Continue opens the hosted page. Crypto is offered only for a purchase in auth-and-capture mode. Handle `processing` as described above. A canceled result after the shopper closes the page can still settle if the transfer had already started. Confirm the order from your backend.

**Locale** — `options.locale` sets UI copy and pay-button amount punctuation. Supported languages: `en`, `el`, `ro`, `bg`, `hu`, `pl`. Region tags (`en-US`, `pl-PL`) work; unknown languages fall back to English.

## Card holder verification

Optional pre-pay name check. Requires the site to have name-check validation enabled.

```ts
card: {
  cardHolderVerification: {
    name: { firstName: 'John', lastName: 'Doe' },
    onCardHolderVerification: (result) => result.status === 'Matched',
  },
},
```

Return `true` to continue pay, `false` to block. Sample: [`CardHolderVerificationSample.tsx`](example/src/advanced/CardHolderVerificationSample.tsx)

## Public API

Use only these merchant-facing exports from `@xmoney/react-native`:

| Surface         | Types                                                                 |
| --------------- | --------------------------------------------------------------------- |
| Config / models | `PaymentConfig` and nested options, `PaymentIntent`, `PaymentResult`, `PaymentError`, `Transaction`, `CardHolderVerificationResult`, `UpdateFailedEvent`, `UpdateOrderContext` |
| Payment Sheet   | `PaymentSheet`, `usePaymentSheet`, `PaymentSheetEvent`                |
| Payment Element | `PaymentElement`, `PaymentElementRef` (`confirm`, `updateOrder`, `updateAppearance`, `updateLocale`, `updateWalletAppearance`), `EmbeddedEvent` |
| Apple Pay       | `ApplePay` (`init`, `present`, `updateOrder`, `dismiss`, `getState`), `ApplePayButton`, `ApplePayButtonRef` (`updateOrder`), `WalletPayEvent` |
| Google Pay      | `GooglePay` (`init`, `present`, `updateOrder`, `dismiss`, `getState`), `GooglePayButton`, `GooglePayButtonRef` (`updateOrder`), `WalletPayEvent` |
| Errors          | `XMoneyPaymentError` (`NOT_LINKED` when the native module is missing) |

## PCI scope

Card fields live entirely inside the native SDKs. This wrapper never receives raw PAN / CVV. Merchants should follow xMoney integration guidance and the SAQ attestation provided with native SDK certification.

## Example app

In-repo demo: copy-paste Integrations (Sheet / Element / Apple Pay or Google Pay), Lumen / Hearth / Pulse stores, merchant CTA / `updateOrder` / name-check, and an internal playground. See [`example/README.md`](example/README.md) for how to run it and consumption notes.

The example talks to a demo backend with `API_KEY` in the app. **Do not ship that pattern.** Production apps hold only `publicKey`; your server returns `payload` + `checksum`.

## Support

- Releases: [CHANGELOG.md](CHANGELOG.md)
- Security: [SECURITY.md](SECURITY.md) — report vulnerabilities to **support@xmoney.com**, not a public issue
- License: [MIT](LICENSE)
