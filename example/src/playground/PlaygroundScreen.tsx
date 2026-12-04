import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {
  PanResponder,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import {
  ApplePayButton,
  GooglePayButton,
  PaymentElement,
  usePaymentSheet,
  type Appearance,
  type ColorSchemePreference,
  type ApplePayAppearance,
  type CustomerDetailsDefaults,
  type GooglePayAppearance,
  type PaymentConfig,
  type PaymentElementRef,
  type PaymentIntent,
  type PaymentResult,
  type SubmitButtonType,
} from '@xmoney/react-native';
import {DemoCheckoutBackend} from '../backend/DemoCheckoutBackend';
import {
  bindFailureMessage,
  exampleAppearance,
  exampleColorScheme,
  formatMoney,
  isNativeBoundEvent,
  orderConsumed,
} from '../SampleHelpers';
import {secrets} from '../secrets';
import {ExampleColors} from '../theme/ExampleColors';
import {useExampleTheme} from '../theme/ExampleTheme';
import {
  ExampleButton,
  ExampleLoader,
  ExampleOptionRow,
  ExampleResultPanel,
  ExampleSection,
  ExampleSegmentedRow,
  ExampleStatusChip,
  ExampleSwitchRow,
  ExampleTopBar,
  MerchantReadyGate,
} from '../ui/ExampleComponents';
import {IconMinus, IconPlus} from '../ui/ExampleIcons';
import {
  AppearancePlaygroundScreen,
  PlaygroundPresetSwatches,
} from './AppearancePlaygroundScreen';
import {
  playgroundButtonTypeOptions,
  playgroundColorSchemeOptions,
  playgroundGroupingOptions,
  playgroundLocaleOptions,
  playgroundValidationOptions,
  playgroundWalletColorOptions,
  playgroundWalletTypeOptions,
  walletRadiusRange,
  type AppearancePreset,
  type DemoOption,
  type IntegrationMode,
} from './PlaygroundModels';

const AMOUNT_STEP = 500;
const AMOUNT_MIN = 499;
const PLAYGROUND_AMOUNT_MINOR = 499;

const SAMPLE_CUSTOMER_DEFAULTS: CustomerDetailsDefaults = {
  fullName: 'Jane Doe',
  email: 'jane@example.com',
  phone: '+14155550100',
  country: 'US',
  region: 'CA',
  city: 'San Francisco',
  postalCode: '94105',
  address: '1 Market St',
};

function sheetLabel(type: SubmitButtonType, canceled: boolean): string {
  if (Platform.OS === 'android') {
    switch (type) {
      case 'book':
        return 'Book with xMoney';
      case 'buy':
        return 'Buy with xMoney';
      case 'checkout':
        return 'Checkout with xMoney';
      case 'donate':
        return 'Donate with xMoney';
      case 'order':
        return 'Order with xMoney';
      case 'subscribe':
        return 'Subscribe with xMoney';
      case 'topUp':
        return 'Top up with xMoney';
      case 'deposit':
        return 'Deposit with xMoney';
      default:
        return 'Pay with xMoney';
    }
  }
  return canceled ? 'Continue' : 'Pay';
}

export function PlaygroundScreen({onBack}: {onBack: () => void}) {
  const [screen, setScreen] = useState<'checkout' | 'appearance'>('checkout');
  const [appearance, setAppearance] = useState<Appearance>(() =>
    exampleAppearance(),
  );
  const [fontFamily, setFontFamily] = useState('');
  const [selectedPresetId, setSelectedPresetId] = useState<string | null>(null);
  const [colorScheme, setColorScheme] = useState(
    playgroundColorSchemeOptions[0]!,
  );

  const applyPreset = (preset: AppearancePreset) => {
    setAppearance(preset.appearance);
    setFontFamily(preset.appearance.typography?.fontFamily ?? '');
    setSelectedPresetId(preset.id);
  };

  return (
    <View style={styles.fill}>
      <PlaygroundCheckout
        appearance={appearance}
        fontFamily={fontFamily}
        selectedPresetId={selectedPresetId}
        colorScheme={colorScheme}
        onColorScheme={setColorScheme}
        onSelectPreset={applyPreset}
        onBack={onBack}
        onOpenAppearance={() => setScreen('appearance')}
      />
      {screen === 'appearance' ? (
        <View style={styles.cover}>
          <AppearancePlaygroundScreen
            appearance={appearance}
            fontFamily={fontFamily}
            selectedPresetId={selectedPresetId}
            colorScheme={colorScheme.value}
            onBack={() => setScreen('checkout')}
            onChangeAppearance={setAppearance}
            onChangeFont={setFontFamily}
            onSelectPreset={applyPreset}
          />
        </View>
      ) : null}
    </View>
  );
}

function PlaygroundCheckout({
  appearance,
  fontFamily,
  selectedPresetId,
  colorScheme,
  onColorScheme,
  onSelectPreset,
  onBack,
  onOpenAppearance,
}: {
  appearance: Appearance;
  fontFamily: string;
  selectedPresetId: string | null;
  colorScheme: DemoOption<ColorSchemePreference>;
  onColorScheme: (value: DemoOption<ColorSchemePreference>) => void;
  onSelectPreset: (preset: AppearancePreset) => void;
  onBack: () => void;
  onOpenAppearance: () => void;
}) {
  const {colors, dark} = useExampleTheme();
  const sheet = usePaymentSheet();
  const elementRef = useRef<PaymentElementRef>(null);
  const [locale, setLocale] = useState(playgroundLocaleOptions[0]!);
  const [buttonType, setButtonType] = useState(playgroundButtonTypeOptions[0]!);
  const [validation, setValidation] = useState(playgroundValidationOptions[0]!);
  const [grouping, setGrouping] = useState(playgroundGroupingOptions[0]!);
  const [submitVisible, setSubmitVisible] = useState(true);
  const [walletEnabled, setWalletEnabled] = useState(true);
  const [customerDetailsCard, setCustomerDetailsCard] = useState(false);
  const [customerDetailsWallet, setCustomerDetailsWallet] = useState(false);
  const [fieldsOverride, setFieldsOverride] = useState(false);
  const [fieldFullName, setFieldFullName] = useState(true);
  const [fieldEmail, setFieldEmail] = useState(true);
  const [fieldPhone, setFieldPhone] = useState(false);
  const [fieldAddress, setFieldAddress] = useState(true);
  const [prefill, setPrefill] = useState(false);
  const [prefillDraft, setPrefillDraft] = useState(SAMPLE_CUSTOMER_DEFAULTS);
  const [appliedDefaults, setAppliedDefaults] = useState(
    SAMPLE_CUSTOMER_DEFAULTS,
  );
  const [defaultsRevision, setDefaultsRevision] = useState(0);
  const [crypto, setCrypto] = useState(false);
  const [savedCards, setSavedCards] = useState(true);
  const [optInVisible, setOptInVisible] = useState(true);
  const [nameCheck, setNameCheck] = useState(false);
  const [walletColor, setWalletColor] = useState(
    playgroundWalletColorOptions[0]!,
  );
  const [walletType, setWalletType] = useState(playgroundWalletTypeOptions[0]!);
  const [walletRadius, setWalletRadius] = useState(walletRadiusRange.initial);
  const [mode, setMode] = useState<IntegrationMode>('sheet');
  const [amountMinor, setAmountMinor] = useState(PLAYGROUND_AMOUNT_MINOR);
  const [lastResult, setLastResult] = useState<PaymentResult | null>(null);
  const [intent, setIntent] = useState<PaymentIntent | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [ready, setReady] = useState(false);
  const [consumed, setConsumed] = useState(false);
  const [didProcess, setDidProcess] = useState(false);
  const [session, setSession] = useState(0);

  const resolvedScheme: ColorSchemePreference =
    colorScheme.value === 'automatic'
      ? exampleColorScheme(dark)
      : colorScheme.value;

  const appearanceWithFont = useMemo<Appearance>(() => {
    const withFont = fontFamily
      ? {
          ...appearance,
          typography: {...appearance.typography, fontFamily},
        }
      : appearance;
    return {...withFont, colorScheme: resolvedScheme};
  }, [appearance, fontFamily, resolvedScheme]);

  const applePayAppearance: ApplePayAppearance = useMemo(
    () => ({
      color: walletColor.value === 'auto' ? undefined : walletColor.value,
      type: walletType.value,
      radius: walletRadius,
    }),
    [walletColor.value, walletType.value, walletRadius],
  );

  const googlePayAppearance: GooglePayAppearance = useMemo(
    () => ({
      color:
        walletColor.value === 'black' || walletColor.value === 'white'
          ? walletColor.value
          : walletColor.value === 'white-outline'
          ? 'white'
          : undefined,
      type: walletType.value,
      radius: walletRadius,
    }),
    [walletColor.value, walletType.value, walletRadius],
  );

  const configuration: PaymentConfig = useMemo(
    () => ({
      publicKey: secrets.PUBLIC_KEY,
      paymentMethods: {
        applePay: {
          enabled: walletEnabled,
          appearance: applePayAppearance,
        },
        googlePay: {
          enabled: walletEnabled,
          appearance: googlePayAppearance,
        },
        crypto: {enabled: crypto},
      },
      customerDetails: {
        card: customerDetailsCard,
        applePay: customerDetailsWallet,
        googlePay: customerDetailsWallet,
        fields: fieldsOverride
          ? {
              fullName: fieldFullName,
              email: fieldEmail,
              phone: fieldPhone,
              address: fieldAddress,
            }
          : undefined,
        defaultValues: prefill ? appliedDefaults : undefined,
      },
      card: {
        savedCards: {enabled: savedCards, optInVisible},
        cardHolderVerification: nameCheck
          ? {
              name: {firstName: 'John', lastName: 'Doe'},
              onCardHolderVerification: result => result.status === 'Matched',
            }
          : undefined,
        inputs: {grouping: grouping.value},
        validationMode: validation.value,
        submitButton: {visible: submitVisible, type: buttonType.value},
      },
      options: {
        locale: locale.value,
        appearance: appearanceWithFont,
      },
    }),
    [
      appearanceWithFont,
      applePayAppearance,
      appliedDefaults,
      buttonType.value,
      crypto,
      customerDetailsCard,
      customerDetailsWallet,
      fieldAddress,
      fieldEmail,
      fieldFullName,
      fieldPhone,
      fieldsOverride,
      googlePayAppearance,
      grouping.value,
      locale.value,
      nameCheck,
      optInVisible,
      prefill,
      savedCards,
      submitVisible,
      validation.value,
      walletEnabled,
    ],
  );

  const structuralKey = [
    walletEnabled,
    customerDetailsCard,
    customerDetailsWallet,
    fieldsOverride,
    fieldFullName,
    fieldEmail,
    fieldPhone,
    fieldAddress,
    prefill,
    defaultsRevision,
    prefill ? JSON.stringify(appliedDefaults) : '',
    crypto,
    savedCards,
    optInVisible,
    grouping.value,
    nameCheck,
    buttonType.value,
    validation.value,
    submitVisible,
  ].join('|');

  const resetInline = useCallback(() => {
    setLastResult(null);
    setConsumed(false);
    setReady(false);
    setDidProcess(false);
    setError(null);
    setIntent(null);
  }, []);

  useEffect(() => {
    if (mode === 'sheet') {
      return;
    }
    let cancelled = false;
    resetInline();
    (async () => {
      try {
        const next = await DemoCheckoutBackend.createPaymentIntent({
          amountMinor,
        });
        if (!cancelled) {
          setIntent(next);
        }
      } catch (e) {
        if (!cancelled) {
          setError(e instanceof Error ? e.message : 'Could not create order');
        }
      }
    })();
    return () => {
      cancelled = true;
    };
    // amountMinor is applied in-place below so the Element is not remounted.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, structuralKey, session]);

  useEffect(() => {
    if (mode === 'sheet' || !intent || consumed) {
      return;
    }
    const handle = setTimeout(() => {
      (async () => {
        try {
          const next = await DemoCheckoutBackend.createPaymentIntent({
            amountMinor,
          });
          if (elementRef.current) {
            await elementRef.current.updateOrder(next);
          }
          setIntent(next);
        } catch (e) {
          setError(e instanceof Error ? e.message : 'Could not create order');
        }
      })();
    }, 300);
    return () => clearTimeout(handle);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [amountMinor]);

  useEffect(() => {
    elementRef.current?.updateAppearance(appearanceWithFont);
  }, [appearanceWithFont]);

  useEffect(() => {
    elementRef.current?.updateLocale(locale.value);
  }, [locale.value]);

  const onPresentSheet = async () => {
    setLoading(true);
    setError(null);
    setDidProcess(false);
    try {
      const next =
        intent ??
        (await DemoCheckoutBackend.createPaymentIntent({amountMinor}));
      setIntent(next);
      await sheet.init(configuration);
      let processed = false;
      const result = await sheet.present(next, event => {
        if (event.type === 'ready') {
          setLoading(false);
        }
        if (event.type === 'processing' && event.isProcessing) {
          processed = true;
          setDidProcess(true);
        }
      });
      setLastResult(result);
      setLoading(false);
      const reallyConsumed = orderConsumed(result, processed);
      setConsumed(reallyConsumed);
      if (reallyConsumed) {
        setIntent(null);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not create order');
      setLoading(false);
    }
  };

  const walletLabel = Platform.OS === 'ios' ? 'Apple Pay' : 'Google Pay';
  const sheetConsumed =
    lastResult != null && orderConsumed(lastResult, didProcess);
  const showResult =
    (mode === 'sheet' && sheetConsumed) || (mode !== 'sheet' && consumed);
  const preparingMessage =
    mode === 'wallet'
      ? `Preparing ${walletLabel}…`
      : Platform.OS === 'android'
      ? 'Preparing embedded element…'
      : 'Preparing checkout…';
  const amountLocked = consumed;

  const onInlineEvent = (event: {type: string; isOrderConsumed?: boolean}) => {
    if (isNativeBoundEvent(event)) {
      setReady(true);
    }
    if (event.type === 'availability' && event.isOrderConsumed) {
      setConsumed(true);
    }
  };

  const onInlineResult = (result: PaymentResult) => {
    const bindError = bindFailureMessage(result);
    if (bindError) {
      setError(bindError);
      setReady(true);
    }
    setLastResult(result);
    if (result.status !== 'canceled') {
      setConsumed(true);
    }
  };

  return (
    <View style={[styles.fill, {backgroundColor: colors.bg}]}>
      <ExampleTopBar title="Playground" onBack={onBack} />
      <View style={styles.segmentPad}>
        <ExampleSegmentedRow
          options={[
            {label: 'Sheet', value: 'sheet'},
            {label: walletLabel, value: 'wallet'},
            {label: 'Embedded', value: 'embedded'},
          ]}
          value={mode}
          onChange={setMode}
        />
      </View>
      <ScrollView contentContainerStyle={styles.scroll}>
        <ExampleSection title="Amount">
          <View style={styles.amountRow}>
            <Text style={[styles.amount, {color: colors.text}]}>
              {formatMoney(amountMinor)}
            </Text>
            <View
              style={[styles.amountStepper, {borderColor: colors.hairline}]}>
              <Pressable
                onPress={() =>
                  setAmountMinor(value =>
                    Math.max(AMOUNT_MIN, value - AMOUNT_STEP),
                  )
                }
                disabled={amountLocked || amountMinor <= AMOUNT_MIN}
                style={[
                  styles.amountStep,
                  amountLocked || amountMinor <= AMOUNT_MIN
                    ? styles.stepDisabled
                    : null,
                ]}>
                <IconMinus color={colors.text} size={16} />
              </Pressable>
              <Text style={[styles.stepHint, {color: colors.muted}]}>
                {formatMoney(AMOUNT_STEP)}
              </Text>
              <Pressable
                onPress={() => setAmountMinor(value => value + AMOUNT_STEP)}
                disabled={amountLocked}
                style={[
                  styles.amountStep,
                  amountLocked ? styles.stepDisabled : null,
                ]}>
                <IconPlus color={colors.text} size={16} />
              </Pressable>
            </View>
          </View>
        </ExampleSection>

        <ExampleSection title="Theme">
          <LabeledSegment
            label="Style"
            options={playgroundColorSchemeOptions}
            value={colorScheme.value}
            onChange={value => {
              const next = playgroundColorSchemeOptions.find(
                option => option.value === value,
              );
              if (next) {
                onColorScheme(next);
              }
            }}
          />
          <PlaygroundPresetSwatches
            selectedId={selectedPresetId}
            onSelect={onSelectPreset}
          />
          <Pressable onPress={onOpenAppearance} style={styles.customize}>
            <Text style={[styles.customizeLabel, {color: colors.accent}]}>
              Customize
            </Text>
          </Pressable>
        </ExampleSection>

        <ExampleSection title="Payment methods">
          <ExampleSwitchRow
            title={walletLabel}
            value={walletEnabled}
            onChange={setWalletEnabled}
          />
          <ExampleSwitchRow
            title="Crypto"
            value={crypto}
            onChange={setCrypto}
            showDivider
          />
          <ExampleSwitchRow
            title="Saved cards"
            value={savedCards}
            onChange={setSavedCards}
            showDivider
          />
          {savedCards ? (
            <ExampleSwitchRow
              title="Save card"
              value={optInVisible}
              onChange={setOptInVisible}
              showDivider
            />
          ) : null}
        </ExampleSection>

        <ExampleSection title="Card">
          <ExampleOptionRow
            title="Language"
            options={playgroundLocaleOptions}
            value={locale}
            onChange={setLocale}
          />
          <LabeledSegment
            label="Grouping"
            options={playgroundGroupingOptions}
            value={grouping.value}
            onChange={value => {
              const next = playgroundGroupingOptions.find(
                option => option.value === value,
              );
              if (next) {
                setGrouping(next);
              }
            }}
          />
          <ExampleOptionRow
            title="Validation"
            options={playgroundValidationOptions}
            value={validation}
            onChange={setValidation}
            showDivider
          />
          <ExampleOptionRow
            title="Pay button"
            options={playgroundButtonTypeOptions}
            value={buttonType}
            onChange={setButtonType}
            showDivider
          />
          <ExampleSwitchRow
            title="Show Pay button"
            subtitle={mode === 'embedded' ? '' : 'Sheet always shows it'}
            value={mode === 'embedded' ? submitVisible : true}
            onChange={setSubmitVisible}
            enabled={mode === 'embedded'}
            showDivider
          />
          <ExampleSwitchRow
            title="Name check"
            value={nameCheck}
            onChange={setNameCheck}
            showDivider
          />
        </ExampleSection>

        <ExampleSection title="Customer">
          <ExampleSwitchRow
            title="Card details"
            value={customerDetailsCard}
            onChange={setCustomerDetailsCard}
          />
          <ExampleSwitchRow
            title={`${walletLabel} details`}
            value={customerDetailsWallet}
            onChange={setCustomerDetailsWallet}
            enabled={walletEnabled}
            showDivider
          />
          <ExampleSwitchRow
            title="Custom field list"
            value={fieldsOverride}
            onChange={setFieldsOverride}
            showDivider
          />
          {fieldsOverride ? (
            <>
              <ExampleSwitchRow
                title="Name"
                value={fieldFullName}
                onChange={setFieldFullName}
                showDivider
              />
              <ExampleSwitchRow
                title="Email"
                value={fieldEmail}
                onChange={setFieldEmail}
                showDivider
              />
              <ExampleSwitchRow
                title="Phone"
                value={fieldPhone}
                onChange={setFieldPhone}
                showDivider
              />
              <ExampleSwitchRow
                title="Address"
                value={fieldAddress}
                onChange={setFieldAddress}
                showDivider
              />
            </>
          ) : null}
          <ExampleSwitchRow
            title="Prefill card form"
            value={prefill}
            onChange={setPrefill}
            showDivider
          />
          {prefill ? (
            <View style={styles.prefill}>
              {(
                [
                  ['fullName', 'Full name'],
                  ['email', 'Email'],
                  ['phone', 'Phone'],
                  ['country', 'Country'],
                  ['region', 'Region'],
                  ['city', 'City'],
                  ['postalCode', 'Postal code'],
                  ['address', 'Address'],
                ] as const
              ).map(([key, label]) => (
                <PrefillField
                  key={key}
                  title={label}
                  value={prefillDraft[key] ?? ''}
                  onChange={text =>
                    setPrefillDraft(current => ({...current, [key]: text}))
                  }
                />
              ))}
              <ExampleButton
                label="Apply prefill"
                variant="secondary"
                onPress={() => {
                  setAppliedDefaults(prefillDraft);
                  setDefaultsRevision(value => value + 1);
                }}
              />
            </View>
          ) : null}
        </ExampleSection>

        {walletEnabled ? (
          <ExampleSection title="Wallet button">
            <LabeledSegment
              label="Color"
              options={playgroundWalletColorOptions}
              value={walletColor.value}
              onChange={value => {
                const next = playgroundWalletColorOptions.find(
                  option => option.value === value,
                );
                if (next) {
                  setWalletColor(next);
                }
              }}
            />
            <ExampleOptionRow
              title="Type"
              options={playgroundWalletTypeOptions}
              value={walletType}
              onChange={setWalletType}
            />
            <RadiusSlider
              value={walletRadius}
              min={walletRadiusRange.min}
              max={walletRadiusRange.max}
              onChange={setWalletRadius}
            />
          </ExampleSection>
        ) : null}

        <View style={styles.checkoutBlock}>
          <Text style={[styles.checkoutTitle, {color: colors.text}]}>
            Checkout
          </Text>
          {showResult ? null : mode === 'sheet' ? (
            <ExampleButton
              label={sheetLabel(
                buttonType.value,
                lastResult?.status === 'canceled' && !sheetConsumed,
              )}
              loading={loading}
              onPress={() => {
                onPresentSheet().catch(() => undefined);
              }}
            />
          ) : !intent ? (
            <ExampleLoader message={preparingMessage} />
          ) : mode === 'wallet' ? (
            <MerchantReadyGate
              key={`${mode}|${structuralKey}|${session}`}
              ready={ready}
              message={preparingMessage}
              minHeight={56}>
              {Platform.OS === 'ios' ? (
                <ApplePayButton
                  configuration={configuration}
                  intent={intent}
                  appearance={applePayAppearance}
                  style={styles.walletButton}
                  onEvent={onInlineEvent}
                  onResult={onInlineResult}
                />
              ) : (
                <GooglePayButton
                  configuration={configuration}
                  intent={intent}
                  appearance={googlePayAppearance}
                  style={styles.walletButton}
                  onEvent={onInlineEvent}
                  onResult={onInlineResult}
                />
              )}
            </MerchantReadyGate>
          ) : (
            <MerchantReadyGate
              key={`${mode}|${structuralKey}|${session}`}
              ready={ready}
              message={preparingMessage}>
              <PaymentElement
                ref={elementRef}
                configuration={configuration}
                intent={intent}
                onEvent={onInlineEvent}
                onResult={onInlineResult}
              />
            </MerchantReadyGate>
          )}
        </View>
        {error ? <ExampleStatusChip text={error} kind="error" /> : null}
        {showResult && lastResult ? (
          <>
            <ExampleResultPanel result={lastResult} />
            <ExampleButton
              label="New payment"
              variant="secondary"
              onPress={() => {
                resetInline();
                setSession(value => value + 1);
              }}
            />
          </>
        ) : null}
        {mode === 'wallet' && Platform.OS === 'ios' ? (
          <ExampleStatusChip text="Apple Pay needs a physical device." />
        ) : null}
      </ScrollView>
    </View>
  );
}

function LabeledSegment<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: DemoOption<T>[];
  value: T;
  onChange: (value: T) => void;
}) {
  const {colors} = useExampleTheme();
  return (
    <View style={styles.labeled}>
      <Text style={[styles.fieldLabel, {color: colors.muted}]}>{label}</Text>
      <ExampleSegmentedRow
        options={options}
        value={value}
        onChange={onChange}
      />
    </View>
  );
}

function RadiusSlider({
  value,
  min,
  max,
  onChange,
}: {
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
}) {
  const {colors} = useExampleTheme();
  const widthRef = useRef(1);
  const propsRef = useRef({min, max, onChange});
  propsRef.current = {min, max, onChange};
  const pan = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: event => {
        const {min: lo, max: hi, onChange: emit} = propsRef.current;
        const ratio = Math.min(
          1,
          Math.max(0, event.nativeEvent.locationX / widthRef.current),
        );
        emit(Math.round(lo + ratio * (hi - lo)));
      },
      onPanResponderMove: event => {
        const {min: lo, max: hi, onChange: emit} = propsRef.current;
        const ratio = Math.min(
          1,
          Math.max(0, event.nativeEvent.locationX / widthRef.current),
        );
        emit(Math.round(lo + ratio * (hi - lo)));
      },
    }),
  ).current;
  const ratio = max === min ? 0 : (value - min) / (max - min);

  return (
    <View style={styles.sliderBlock}>
      <View style={styles.sliderHeader}>
        <Text style={[styles.sliderTitle, {color: colors.text}]}>Radius</Text>
        <Text style={[styles.sliderValue, {color: colors.muted}]}>{value}</Text>
      </View>
      <View
        {...pan.panHandlers}
        onLayout={event => {
          widthRef.current = event.nativeEvent.layout.width;
        }}
        style={styles.sliderHit}>
        <View style={[styles.sliderTrack, {backgroundColor: colors.hairline}]}>
          <View
            style={[
              styles.sliderFill,
              {
                width: `${ratio * 100}%`,
                backgroundColor: ExampleColors.purple,
              },
            ]}
          />
        </View>
        <View
          style={[
            styles.sliderThumb,
            {
              left: `${ratio * 100}%`,
              backgroundColor: ExampleColors.purple,
            },
          ]}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: {flex: 1},
  cover: {...StyleSheet.absoluteFillObject},
  segmentPad: {paddingHorizontal: 20, paddingBottom: 8},
  scroll: {paddingHorizontal: 20, paddingBottom: 40, gap: 16},
  amountRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingHorizontal: 20,
    paddingBottom: 16,
  },
  amount: {fontSize: 24, fontWeight: '700', flex: 1},
  amountStepper: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 999,
    overflow: 'hidden',
  },
  amountStep: {paddingHorizontal: 10, paddingVertical: 8},
  stepDisabled: {opacity: 0.35},
  stepHint: {
    fontSize: 13,
    fontWeight: '600',
    minWidth: 44,
    textAlign: 'center',
  },
  labeled: {paddingHorizontal: 20, paddingBottom: 8, gap: 8},
  fieldLabel: {fontSize: 12, fontWeight: '700', letterSpacing: 0.4},
  customize: {paddingHorizontal: 20, paddingBottom: 16},
  customizeLabel: {fontSize: 15, fontWeight: '600'},
  sliderBlock: {paddingHorizontal: 20, paddingBottom: 16, gap: 8},
  sliderHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sliderTitle: {fontSize: 16, fontWeight: '600'},
  sliderValue: {fontSize: 14, fontWeight: '500'},
  sliderHit: {height: 32, justifyContent: 'center'},
  sliderTrack: {height: 4, borderRadius: 2, overflow: 'hidden'},
  sliderFill: {height: 4, borderRadius: 2},
  sliderThumb: {
    position: 'absolute',
    width: 20,
    height: 20,
    borderRadius: 10,
    marginLeft: -10,
  },
  checkoutBlock: {gap: 8},
  checkoutTitle: {fontSize: 16, fontWeight: '600'},
  walletButton: {height: 56},
  prefill: {paddingHorizontal: 20, paddingBottom: 16, gap: 10},
  prefillField: {gap: 4},
  prefillLabel: {fontSize: 13, fontWeight: '600'},
  prefillInput: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 16,
  },
});

function PrefillField({
  title,
  value,
  onChange,
}: {
  title: string;
  value: string;
  onChange: (text: string) => void;
}) {
  const {colors} = useExampleTheme();
  return (
    <View style={styles.prefillField}>
      <Text style={[styles.prefillLabel, {color: colors.muted}]}>{title}</Text>
      <TextInput
        value={value}
        onChangeText={onChange}
        autoCorrect={false}
        autoCapitalize="none"
        placeholderTextColor={colors.muted}
        style={[
          styles.prefillInput,
          {
            color: colors.text,
            borderColor: colors.hairline,
            backgroundColor: colors.elevated,
          },
        ]}
      />
    </View>
  );
}
