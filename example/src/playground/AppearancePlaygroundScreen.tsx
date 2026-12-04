import {useEffect, useMemo, useRef, useState} from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import {
  PaymentElement,
  type Appearance,
  type ColorSchemePreference,
  type PaymentElementRef,
  type PaymentIntent,
  type PaymentResult,
} from '@xmoney/react-native';
import {DemoCheckoutBackend} from '../backend/DemoCheckoutBackend';
import {
  bindFailureMessage,
  exampleColorScheme,
  isNativeBoundEvent,
} from '../SampleHelpers';
import {secrets} from '../secrets';
import {ExampleColors} from '../theme/ExampleColors';
import {useExampleTheme} from '../theme/ExampleTheme';
import {
  ExampleLoader,
  ExampleOptionRow,
  ExampleSegmentedRow,
  ExampleStatusChip,
  ExampleSwitchRow,
  ExampleTopBar,
  MerchantReadyGate,
} from '../ui/ExampleComponents';
import {
  appearancePresets,
  brandHex,
  cornerChoice,
  mixOverWhite,
  normalizeDemoHex,
  playgroundCornerOptions,
  playgroundFontFamilyOptions,
  themeColorLight,
  withBrand,
  type AppearancePreset,
  type CornerChoice,
} from './PlaygroundModels';

export function PlaygroundPresetSwatches({
  selectedId,
  onSelect,
}: {
  selectedId: string | null;
  onSelect: (preset: AppearancePreset) => void;
}) {
  const {colors} = useExampleTheme();
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.swatchRow}>
      {appearancePresets.map(preset => {
        const selected = selectedId === preset.id;
        const brand =
          themeColorLight(preset.appearance.brandColor) ?? ExampleColors.purple;
        const field =
          themeColorLight(preset.appearance.backgroundColor) ??
          mixOverWhite(brand, 0.18);
        return (
          <Pressable
            key={preset.id}
            onPress={() => onSelect(preset)}
            style={styles.swatch}>
            <View
              style={[
                styles.swatchCircle,
                selected ? styles.swatchCircleSelected : null,
                {
                  borderColor: selected
                    ? ExampleColors.purple
                    : colors.hairline,
                },
              ]}>
              <View style={[styles.swatchField, {backgroundColor: field}]} />
              <View style={[styles.swatchBrand, {backgroundColor: brand}]} />
            </View>
            <Text
              numberOfLines={2}
              style={[styles.swatchLabel, {color: colors.text}]}>
              {preset.label}
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

export function AppearancePlaygroundScreen({
  appearance,
  fontFamily,
  selectedPresetId,
  colorScheme,
  onBack,
  onChangeAppearance,
  onChangeFont,
  onSelectPreset,
}: {
  appearance: Appearance;
  fontFamily: string;
  selectedPresetId: string | null;
  colorScheme: ColorSchemePreference;
  onBack: () => void;
  onChangeAppearance: (appearance: Appearance) => void;
  onChangeFont: (fontFamily: string) => void;
  onSelectPreset: (preset: AppearancePreset) => void;
}) {
  const {colors, dark} = useExampleTheme();
  const [intent, setIntent] = useState<PaymentIntent | null>(null);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [brandText, setBrandText] = useState(() => brandHex(appearance));
  const elementRef = useRef<PaymentElementRef>(null);
  const resolvedScheme: ColorSchemePreference =
    colorScheme === 'automatic' ? exampleColorScheme(dark) : colorScheme;

  const appearanceWithFont = useMemo<Appearance>(() => {
    const withFont = fontFamily
      ? {
          ...appearance,
          typography: {...appearance.typography, fontFamily},
        }
      : appearance;
    return {...withFont, colorScheme: resolvedScheme};
  }, [appearance, fontFamily, resolvedScheme]);

  const previewConfig = useMemo(
    () => ({
      publicKey: secrets.PUBLIC_KEY,
      paymentMethods: {
        applePay: {enabled: false},
        googlePay: {enabled: false},
      },
      card: {
        savedCards: {enabled: false},
      },
      options: {
        locale: 'en-US',
        appearance: appearanceWithFont,
      },
    }),
    [appearanceWithFont],
  );

  useEffect(() => {
    DemoCheckoutBackend.createPaymentIntent()
      .then(setIntent)
      .catch((reason: unknown) => {
        setIntent(null);
        setError(
          reason instanceof Error ? reason.message : 'Could not create order',
        );
      });
  }, []);

  useEffect(() => {
    elementRef.current?.updateAppearance(appearanceWithFont);
  }, [appearanceWithFont]);

  useEffect(() => {
    const next = brandHex(appearance);
    setBrandText(current =>
      normalizeDemoHex(current) === normalizeDemoHex(next) ? current : next,
    );
  }, [appearance]);

  const fontOption =
    playgroundFontFamilyOptions.find(option => option.value === fontFamily) ??
    playgroundFontFamilyOptions[0]!;

  return (
    <View style={[styles.fill, {backgroundColor: colors.bg}]}>
      <ExampleTopBar
        title="Appearance"
        onBack={onBack}
        actions={
          <Pressable onPress={onBack} hitSlop={8}>
            <Text style={[styles.done, {color: colors.accent}]}>Done</Text>
          </Pressable>
        }
      />
      <ScrollView contentContainerStyle={styles.scroll}>
        <Text style={[styles.sectionTitle, {color: colors.text}]}>Presets</Text>
        <PlaygroundPresetSwatches
          selectedId={selectedPresetId}
          onSelect={onSelectPreset}
        />
        <BrandField
          value={brandText}
          onChange={text => {
            setBrandText(text);
            const next = withBrand(appearance, text);
            if (next !== appearance) {
              onChangeAppearance(next);
            }
          }}
        />
        <View style={styles.labeled}>
          <Text style={[styles.fieldLabel, {color: colors.muted}]}>
            Corners
          </Text>
          <ExampleSegmentedRow
            options={playgroundCornerOptions}
            value={cornerChoice(appearance)}
            onChange={(value: CornerChoice) =>
              onChangeAppearance({
                ...appearance,
                shape: {...appearance.shape, corners: value},
              })
            }
          />
        </View>
        <ExampleSwitchRow
          title="Pill buttons"
          value={appearance.shape?.pillButtons ?? true}
          onChange={value =>
            onChangeAppearance({
              ...appearance,
              shape: {...appearance.shape, pillButtons: value},
            })
          }
        />
        <ExampleOptionRow
          title="Font"
          options={playgroundFontFamilyOptions}
          value={fontOption}
          onChange={option => onChangeFont(option.value)}
        />
        <Text style={[styles.sectionTitle, {color: colors.text}]}>Preview</Text>
        <View style={styles.previewPad}>
          {error && !intent ? (
            <ExampleStatusChip text={error} kind="error" />
          ) : !intent ? (
            <ExampleLoader message="Preparing checkout…" />
          ) : (
            <MerchantReadyGate ready={ready} message="Preparing checkout…">
              <PaymentElement
                ref={elementRef}
                configuration={previewConfig}
                intent={intent}
                onEvent={event => {
                  if (isNativeBoundEvent(event)) {
                    setReady(true);
                  }
                }}
                onResult={(result: PaymentResult) => {
                  const bindError = bindFailureMessage(result);
                  if (bindError) {
                    setError(bindError);
                    setReady(true);
                  }
                }}
              />
            </MerchantReadyGate>
          )}
        </View>
        {error && intent ? (
          <ExampleStatusChip text={error} kind="error" />
        ) : null}
      </ScrollView>
    </View>
  );
}

function BrandField({
  value,
  onChange,
}: {
  value: string;
  onChange: (text: string) => void;
}) {
  const {colors} = useExampleTheme();
  const swatch = normalizeDemoHex(value);
  return (
    <View style={styles.brandRow}>
      <View
        style={[
          styles.brandSwatch,
          {
            backgroundColor: swatch ?? 'transparent',
            borderColor: colors.hairline,
          },
        ]}
      />
      <View style={styles.brandCopy}>
        <Text style={[styles.fieldLabel, {color: colors.muted}]}>Brand</Text>
        <TextInput
          value={value}
          onChangeText={text =>
            onChange(text.replace(/[^0-9A-Fa-f#]/g, '').slice(0, 9))
          }
          autoCapitalize="characters"
          autoCorrect={false}
          placeholder="#RRGGBB"
          placeholderTextColor={colors.muted}
          style={[styles.brandInput, {color: colors.text}]}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: {flex: 1},
  scroll: {paddingTop: 20, paddingBottom: 40, gap: 16},
  done: {fontSize: 15, fontWeight: '600', paddingHorizontal: 8},
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    paddingHorizontal: 20,
  },
  swatchRow: {gap: 8, paddingHorizontal: 20},
  swatch: {width: 76, alignItems: 'center', gap: 6, paddingVertical: 4},
  swatchCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    overflow: 'hidden',
    borderWidth: 1,
  },
  swatchCircleSelected: {borderWidth: 2.5},
  swatchField: {flex: 1},
  swatchBrand: {
    position: 'absolute',
    width: 27,
    height: 27,
    borderRadius: 13.5,
    left: 8,
    top: 9,
  },
  swatchLabel: {fontSize: 14, fontWeight: '500', textAlign: 'center'},
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginHorizontal: 20,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  brandSwatch: {
    width: 28,
    height: 28,
    borderRadius: 6,
    borderWidth: StyleSheet.hairlineWidth,
  },
  brandCopy: {flex: 1, gap: 2},
  fieldLabel: {fontSize: 12, fontWeight: '700', letterSpacing: 0.4},
  brandInput: {fontSize: 16, fontWeight: '500', padding: 0},
  labeled: {paddingHorizontal: 20, gap: 8},
  previewPad: {paddingHorizontal: 20},
});
