import React, {useState, useCallback, useEffect} from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
  TextInput,
  ScrollView,
  ActivityIndicator,
  Alert,
  useWindowDimensions,
} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {useNavigation} from '@react-navigation/native';
import {useTranslation} from 'react-i18next';
import {launchImageLibrary, launchCamera} from 'react-native-image-picker';
import {pick, types} from '@react-native-documents/picker';
import kieAIService from '../api/KieAIService';
import freepikService from '../api/FreepikService';
import photoStorage from '../storage/PhotoStorage';
import usageTracker from '../storage/UsageTracker';
import {useSubscription} from '../context/SubscriptionContext';
import {useAds} from '../hooks/useAds';
import {logEvent, AnalyticsEvents} from '../services/analytics';
import ProBadge from '../components/ProBadge';

async function uriToBase64(uri: string): Promise<string> {
  const response = await fetch(uri);
  const blob = await response.blob();
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = reader.result as string;
      const base64 = result.split(',')[1] || result;
      resolve(base64);
    };
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

const PRESETS = [
  {key: 'smoothSkin', emoji: '✨', prompt: 'smooth skin, remove blemishes, clear complexion, natural look', free: true},
  {key: 'enhanceEyes', emoji: '👁', prompt: 'enhance eyes, brighter eyes, sharper eye details, beautiful eyes', free: true},
  {key: 'makeup', emoji: '💄', prompt: 'add natural makeup, light foundation, subtle lipstick, mascara', free: false},
  {key: 'slimFace', emoji: '🔷', prompt: 'slightly slimmer face, refined jawline, natural proportions', free: false},
  {key: 'whiteTeeth', emoji: '😁', prompt: 'whiten teeth, brighter smile, natural white teeth', free: true},
  {key: 'antiAge', emoji: '🧴', prompt: 'remove wrinkles, smoother skin, younger looking, anti-aging', free: false},
  {key: 'blondeHair', emoji: '👱', prompt: 'change hair color to blonde, natural blonde hair', free: false},
  {key: 'redHair', emoji: '🦰', prompt: 'change hair color to red, natural ginger red hair', free: false},
  {key: 'glamour', emoji: '💎', prompt: 'glamorous look, professional photoshoot style, enhanced lighting, high fashion', free: false},
  {key: 'sunTan', emoji: '☀️', prompt: 'add natural sun tan, bronzed skin, healthy glow', free: false},
];

export default function EditorScreen() {
  const insets = useSafeAreaInsets();
  const {width} = useWindowDimensions();
  const navigation = useNavigation<any>();
  const {t} = useTranslation();
  const {isPro} = useSubscription();
  const {onEditComplete, showRewarded, isRewardedReady} = useAds();

  const IMAGE_SIZE = width - 48;

  const [selectedImage, setSelectedImage] = useState<{uri: string; base64: string} | null>(null);
  const [resultImageUrl, setResultImageUrl] = useState<string | null>(null);
  const [prompt, setPrompt] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [isRemovingBg, setIsRemovingBg] = useState(false);
  const [statusText, setStatusText] = useState('');
  const [saved, setSaved] = useState(false);
  const [remaining, setRemaining] = useState(3);

  useEffect(() => {
    if (!isPro) {
      usageTracker.getRemaining().then(setRemaining);
    }
  }, [isPro, resultImageUrl]);

  const pickImage = useCallback(async () => {
    try {
      const result = await launchImageLibrary({
        mediaType: 'photo',
        includeBase64: true,
        maxWidth: 1024,
        maxHeight: 1024,
        quality: 0.8,
      });
      if (result.assets?.[0]?.uri && result.assets[0].base64) {
        setSelectedImage({uri: result.assets[0].uri, base64: result.assets[0].base64});
        setResultImageUrl(null);
        setSaved(false);
      }
    } catch {
      Alert.alert(t('common.error'), t('editor.errors.pickFailed'));
    }
  }, [t]);

  const takePhoto = useCallback(async () => {
    try {
      const result = await launchCamera({
        mediaType: 'photo',
        includeBase64: true,
        maxWidth: 1024,
        maxHeight: 1024,
        quality: 0.8,
      });
      if (result.assets?.[0]?.uri && result.assets[0].base64) {
        setSelectedImage({uri: result.assets[0].uri, base64: result.assets[0].base64});
        setResultImageUrl(null);
        setSaved(false);
      }
    } catch {
      Alert.alert(t('common.error'), t('editor.errors.pickFailed'));
    }
  }, [t]);

  const pickFile = useCallback(async () => {
    try {
      const [file] = await pick({type: [types.images]});
      if (file?.uri) {
        const base64 = await uriToBase64(file.uri);
        setSelectedImage({uri: file.uri, base64});
        setResultImageUrl(null);
        setSaved(false);
      }
    } catch (error: any) {
      if (error?.code !== 'DOCUMENT_PICKER_CANCELED') {
        Alert.alert(t('common.error'), t('editor.errors.pickFailed'));
      }
    }
  }, [t]);

  const handleRemoveBackground = useCallback(async () => {
    if (!selectedImage) return;
    if (!isPro) {
      navigation.navigate('Paywall');
      return;
    }

    setIsRemovingBg(true);
    logEvent(AnalyticsEvents.BG_REMOVAL_USED);

    try {
      const result = await freepikService.removeBackground(selectedImage.base64);
      if (result.success && result.imageBase64) {
        setSelectedImage(prev =>
          prev ? {...prev, base64: result.imageBase64!} : null,
        );
      } else if (result.success && result.imageUrl) {
        // Fetch and convert to base64
        const resp = await fetch(result.imageUrl);
        const blob = await resp.blob();
        const reader = new FileReader();
        reader.onloadend = () => {
          const b64 = (reader.result as string).split(',')[1];
          if (b64) {
            setSelectedImage(prev => prev ? {...prev, base64: b64} : null);
          }
        };
        reader.readAsDataURL(blob);
      } else {
        Alert.alert(t('common.error'), result.error || 'Failed');
      }
    } catch (error: any) {
      Alert.alert(t('common.error'), error.message);
    } finally {
      setIsRemovingBg(false);
    }
  }, [selectedImage, isPro, navigation, t]);

  const processImage = useCallback(async () => {
    if (!selectedImage) {
      Alert.alert(t('editor.errors.noImage'), t('editor.errors.noImageMsg'));
      return;
    }
    if (!prompt.trim()) {
      Alert.alert(t('editor.errors.noPrompt'), t('editor.errors.noPromptMsg'));
      return;
    }

    // Check daily limit for free users
    if (!isPro) {
      const canEdit = await usageTracker.canEdit();
      if (!canEdit) {
        Alert.alert(t('editor.dailyLimitReached'), t('editor.dailyLimitMsg'), [
          {text: t('paywall.subscribe'), onPress: () => navigation.navigate('Paywall')},
          ...(isRewardedReady()
            ? [{text: t('editor.watchAdForEdit'), onPress: async () => {
                const earned = await showRewarded();
                if (earned) {
                  await usageTracker.grantBonusEdit();
                  setRemaining(await usageTracker.getRemaining());
                  logEvent(AnalyticsEvents.AD_WATCHED, {type: 'rewarded_edit'});
                }
              }}]
            : []),
          {text: t('common.ok'), style: 'cancel'},
        ]);
        return;
      }
    }

    setIsProcessing(true);
    setStatusText(t('editor.status.uploading'));
    setResultImageUrl(null);
    setSaved(false);
    logEvent(AnalyticsEvents.PHOTO_EDIT_START, {prompt: prompt.substring(0, 50)});

    try {
      const result = await kieAIService.editPhoto(
        {prompt: prompt.trim(), imageBase64: selectedImage.base64},
        state => {
          const key = `editor.status.${state}`;
          setStatusText(t(key));
        },
      );

      if (result.success && result.imageUrl) {
        setResultImageUrl(result.imageUrl);
        setStatusText('');
        logEvent(AnalyticsEvents.PHOTO_EDIT_COMPLETE, {success: true});

        if (!isPro) {
          await usageTracker.incrementEditCount();
          setRemaining(await usageTracker.getRemaining());
        }

        onEditComplete();
      } else {
        Alert.alert(t('common.error'), result.error || 'Unknown error');
        setStatusText('');
      }
    } catch (error: any) {
      Alert.alert(t('common.error'), error.message || t('editor.errors.processFailed'));
      setStatusText('');
    } finally {
      setIsProcessing(false);
    }
  }, [selectedImage, prompt, isPro, navigation, t, onEditComplete, showRewarded, isRewardedReady]);

  const saveToGallery = useCallback(async () => {
    if (!selectedImage || !resultImageUrl) return;
    try {
      await photoStorage.save({originalUri: selectedImage.uri, resultUrl: resultImageUrl, prompt});
      setSaved(true);
      logEvent(AnalyticsEvents.PHOTO_SAVED);
      Alert.alert(t('editor.saved'), t('editor.photoSaved'));
    } catch {
      Alert.alert(t('common.error'), t('editor.errors.saveFailed'));
    }
  }, [selectedImage, resultImageUrl, prompt, t]);

  const reset = useCallback(() => {
    setSelectedImage(null);
    setResultImageUrl(null);
    setPrompt('');
    setStatusText('');
    setSaved(false);
  }, []);

  return (
    <View style={styles.container}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[styles.content, {paddingTop: insets.top + 16, paddingBottom: 24}]}
        showsVerticalScrollIndicator={false}>

        {/* Header */}
        <View style={styles.headerRow}>
          <View>
            <Text style={styles.title}>{t('editor.title')}</Text>
            <Text style={styles.subtitle}>{t('editor.subtitle')}</Text>
          </View>
          <ProBadge onPress={() => navigation.navigate('Paywall')} />
        </View>

        {/* Pick Image */}
        {!selectedImage && (
          <View style={styles.pickSection}>
            <TouchableOpacity style={styles.pickCard} onPress={pickImage} activeOpacity={0.7}>
              <Text style={styles.pickIcon}>🖼</Text>
              <Text style={styles.pickTitle}>{t('editor.pickGallery')}</Text>
              <Text style={styles.pickDesc}>{t('editor.fromPhotos')}</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.pickCard} onPress={takePhoto} activeOpacity={0.7}>
              <Text style={styles.pickIcon}>📸</Text>
              <Text style={styles.pickTitle}>{t('editor.pickCamera')}</Text>
              <Text style={styles.pickDesc}>{t('editor.takePhoto')}</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.pickCard} onPress={pickFile} activeOpacity={0.7}>
              <Text style={styles.pickIcon}>📁</Text>
              <Text style={styles.pickTitle}>{t('editor.pickFiles')}</Text>
              <Text style={styles.pickDesc}>{t('editor.fromStorage')}</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Image Preview */}
        {selectedImage && !resultImageUrl && (
          <View style={styles.imageCard}>
            <Image source={{uri: selectedImage.uri}} style={[styles.previewImage, {height: IMAGE_SIZE}]} resizeMode="cover" />
            <TouchableOpacity style={styles.changeImageBtn} onPress={reset} activeOpacity={0.7}>
              <Text style={styles.changeImageText}>{t('editor.change')}</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Result */}
        {resultImageUrl && (
          <View style={styles.imageCard}>
            <Image source={{uri: resultImageUrl}} style={[styles.previewImage, {height: IMAGE_SIZE}]} resizeMode="cover" />
            <View style={styles.resultBadge}>
              <Text style={styles.resultBadgeText}>{t('editor.aiEnhanced')}</Text>
            </View>
          </View>
        )}

        {/* Status */}
        {(isProcessing || isRemovingBg) && (
          <View style={styles.statusCard}>
            <ActivityIndicator size="small" color="#8B5CF6" />
            <Text style={styles.statusText}>
              {isRemovingBg ? t('editor.removingBg') : statusText}
            </Text>
          </View>
        )}

        {/* Tools & Presets (before processing) */}
        {selectedImage && !isProcessing && !isRemovingBg && !resultImageUrl && (
          <>
            {/* Tools */}
            <Text style={styles.sectionTitle}>{t('editor.tools')}</Text>
            <View style={styles.toolsRow}>
              <TouchableOpacity
                style={[styles.toolBtn, !isPro && styles.toolBtnLocked]}
                onPress={handleRemoveBackground}
                activeOpacity={0.7}>
                <Text style={styles.toolIcon}>✂️</Text>
                <Text style={styles.toolLabel}>{t('editor.removeBg')}</Text>
                {!isPro && <Text style={styles.lockIcon}>🔒</Text>}
              </TouchableOpacity>
            </View>

            {/* Presets */}
            <Text style={styles.sectionTitle}>{t('editor.presets')}</Text>
            <View style={styles.presetsGrid}>
              {PRESETS.map(p => {
                const isLocked = !p.free && !isPro;
                const isSelected = prompt === p.prompt;
                return (
                  <TouchableOpacity
                    key={p.key}
                    style={[
                      styles.presetChip,
                      isSelected && styles.presetChipActive,
                      isLocked && styles.presetChipLocked,
                    ]}
                    onPress={() => {
                      if (isLocked) {
                        navigation.navigate('Paywall');
                      } else {
                        setPrompt(p.prompt);
                      }
                    }}
                    activeOpacity={0.7}>
                    <Text style={styles.presetEmoji}>{p.emoji}</Text>
                    <Text style={[styles.presetLabel, isSelected && styles.presetLabelActive]}>
                      {t(`editor.presetLabels.${p.key}`)}
                    </Text>
                    {isLocked && <Text style={styles.lockIconSmall}>🔒</Text>}
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Custom Prompt */}
            <Text style={styles.sectionTitle}>{t('editor.customPrompt')}</Text>
            <TextInput
              style={styles.input}
              value={prompt}
              onChangeText={setPrompt}
              placeholder={t('editor.promptPlaceholder')}
              placeholderTextColor="#4A4A5A"
              multiline
            />

            {/* Apply Button */}
            <TouchableOpacity
              style={[styles.applyBtn, !prompt.trim() && styles.applyBtnDisabled]}
              onPress={processImage}
              activeOpacity={0.8}
              disabled={!prompt.trim()}>
              <Text style={styles.applyBtnText}>
                {isPro
                  ? t('editor.applyEdit')
                  : t('editor.applyEditRemaining', {count: remaining})}
              </Text>
            </TouchableOpacity>
          </>
        )}

        {/* Result Actions */}
        {resultImageUrl && !isProcessing && (
          <View style={styles.resultActions}>
            {!saved ? (
              <TouchableOpacity style={styles.saveBtn} onPress={saveToGallery} activeOpacity={0.8}>
                <Text style={styles.saveBtnText}>{t('editor.saveToGallery')}</Text>
              </TouchableOpacity>
            ) : (
              <View style={styles.savedBadge}>
                <Text style={styles.savedText}>✓ {t('editor.saved')}</Text>
              </View>
            )}
            <TouchableOpacity style={styles.newEditBtn} onPress={reset} activeOpacity={0.8}>
              <Text style={styles.newEditBtnText}>{t('editor.newEdit')}</Text>
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {flex: 1, backgroundColor: '#0A0A0F'},
  scroll: {flex: 1},
  content: {paddingHorizontal: 20},

  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 28,
  },
  title: {fontSize: 32, fontWeight: '800', color: '#FFFFFF', letterSpacing: -0.5},
  subtitle: {fontSize: 15, color: '#64748B', marginTop: 4},

  // Pick section
  pickSection: {flexDirection: 'row', gap: 12},
  pickCard: {
    flex: 1,
    backgroundColor: '#15151F',
    borderRadius: 20,
    paddingVertical: 32,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.06)',
  },
  pickIcon: {fontSize: 36, marginBottom: 12},
  pickTitle: {fontSize: 16, fontWeight: '700', color: '#FFFFFF'},
  pickDesc: {fontSize: 13, color: '#64748B', marginTop: 4},

  // Image card
  imageCard: {borderRadius: 20, overflow: 'hidden', backgroundColor: '#15151F', position: 'relative'},
  previewImage: {width: '100%', borderRadius: 20},
  changeImageBtn: {
    position: 'absolute', top: 12, right: 12,
    backgroundColor: 'rgba(0,0,0,0.6)',
    paddingHorizontal: 14, paddingVertical: 6, borderRadius: 20,
  },
  changeImageText: {color: '#fff', fontSize: 13, fontWeight: '600'},
  resultBadge: {
    position: 'absolute', top: 12, left: 12,
    backgroundColor: '#8B5CF6',
    paddingHorizontal: 12, paddingVertical: 5, borderRadius: 20,
  },
  resultBadgeText: {color: '#fff', fontSize: 12, fontWeight: '700', letterSpacing: 0.3},

  // Status
  statusCard: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    backgroundColor: '#15151F', borderRadius: 16, paddingVertical: 16, marginTop: 16,
    gap: 10, borderWidth: 1, borderColor: 'rgba(139, 92, 246, 0.2)',
  },
  statusText: {color: '#C4B5FD', fontSize: 14, fontWeight: '500'},

  // Section titles
  sectionTitle: {fontSize: 17, fontWeight: '700', color: '#E2E8F0', marginTop: 24, marginBottom: 12},

  // Tools
  toolsRow: {flexDirection: 'row', gap: 10},
  toolBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: '#15151F', paddingVertical: 12, paddingHorizontal: 16,
    borderRadius: 14, borderWidth: 1, borderColor: 'rgba(255,255,255,0.06)',
  },
  toolBtnLocked: {opacity: 0.7},
  toolIcon: {fontSize: 18},
  toolLabel: {color: '#E2E8F0', fontSize: 14, fontWeight: '600'},
  lockIcon: {fontSize: 12},

  // Presets
  presetsGrid: {flexDirection: 'row', flexWrap: 'wrap', gap: 8},
  presetChip: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    backgroundColor: '#15151F', paddingVertical: 10, paddingHorizontal: 14,
    borderRadius: 14, borderWidth: 1, borderColor: 'rgba(255,255,255,0.06)',
  },
  presetChipActive: {backgroundColor: 'rgba(139, 92, 246, 0.15)', borderColor: '#8B5CF6'},
  presetChipLocked: {opacity: 0.6},
  presetEmoji: {fontSize: 15},
  presetLabel: {color: '#94A3B8', fontSize: 13, fontWeight: '600'},
  presetLabelActive: {color: '#C4B5FD'},
  lockIconSmall: {fontSize: 10},

  // Input
  input: {
    backgroundColor: '#15151F', color: '#E2E8F0', borderRadius: 16,
    padding: 16, fontSize: 15, minHeight: 72,
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.06)', textAlignVertical: 'top', lineHeight: 22,
  },

  // Apply button
  applyBtn: {backgroundColor: '#8B5CF6', paddingVertical: 18, borderRadius: 16, alignItems: 'center', marginTop: 20},
  applyBtnDisabled: {opacity: 0.4},
  applyBtnText: {color: '#fff', fontSize: 17, fontWeight: '700', letterSpacing: 0.3},

  // Result actions
  resultActions: {marginTop: 20, gap: 10},
  saveBtn: {backgroundColor: '#8B5CF6', paddingVertical: 18, borderRadius: 16, alignItems: 'center'},
  saveBtnText: {color: '#fff', fontSize: 16, fontWeight: '700'},
  savedBadge: {
    backgroundColor: 'rgba(34, 197, 94, 0.12)', paddingVertical: 14, borderRadius: 16,
    alignItems: 'center', borderWidth: 1, borderColor: 'rgba(34, 197, 94, 0.3)',
  },
  savedText: {color: '#22C55E', fontSize: 15, fontWeight: '700'},
  newEditBtn: {
    backgroundColor: '#15151F', paddingVertical: 16, borderRadius: 16,
    alignItems: 'center', borderWidth: 1, borderColor: 'rgba(255,255,255,0.06)',
  },
  newEditBtnText: {color: '#94A3B8', fontSize: 15, fontWeight: '600'},
});
