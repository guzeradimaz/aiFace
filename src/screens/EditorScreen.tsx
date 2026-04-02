import React, {useState, useCallback} from 'react';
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
  Dimensions,
} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {launchImageLibrary, launchCamera} from 'react-native-image-picker';
import {pick, types} from '@react-native-documents/picker';
import kieAIService from '../api/KieAIService';
import photoStorage from '../storage/PhotoStorage';

async function uriToBase64(uri: string): Promise<string> {
  const response = await fetch(uri);
  const blob = await response.blob();
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = reader.result as string;
      // strip data:...;base64, prefix
      const base64 = result.split(',')[1] || result;
      resolve(base64);
    };
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

const PRESETS = [
  {label: 'Smooth Skin', emoji: '✨', prompt: 'smooth skin, remove blemishes, clear complexion, natural look'},
  {label: 'Enhance Eyes', emoji: '👁', prompt: 'enhance eyes, brighter eyes, sharper eye details, beautiful eyes'},
  {label: 'Makeup', emoji: '💄', prompt: 'add natural makeup, light foundation, subtle lipstick, mascara'},
  {label: 'Slim Face', emoji: '🔷', prompt: 'slightly slimmer face, refined jawline, natural proportions'},
  {label: 'White Teeth', emoji: '😁', prompt: 'whiten teeth, brighter smile, natural white teeth'},
  {label: 'Anti-Age', emoji: '🧴', prompt: 'remove wrinkles, smoother skin, younger looking, anti-aging'},
  {label: 'Blonde Hair', emoji: '👱', prompt: 'change hair color to blonde, natural blonde hair'},
  {label: 'Red Hair', emoji: '🦰', prompt: 'change hair color to red, natural ginger red hair'},
  {label: 'Glamour', emoji: '💎', prompt: 'glamorous look, professional photoshoot style, enhanced lighting, high fashion'},
  {label: 'Sun Tan', emoji: '☀️', prompt: 'add natural sun tan, bronzed skin, healthy glow'},
];

const {width: SCREEN_WIDTH} = Dimensions.get('window');
const IMAGE_SIZE = SCREEN_WIDTH - 48;

export default function EditorScreen() {
  const insets = useSafeAreaInsets();
  const [selectedImage, setSelectedImage] = useState<{uri: string; base64: string} | null>(null);
  const [resultImageUrl, setResultImageUrl] = useState<string | null>(null);
  const [prompt, setPrompt] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [statusText, setStatusText] = useState('');
  const [saved, setSaved] = useState(false);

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
    } catch (error) {
      Alert.alert('Error', 'Failed to pick image');
    }
  }, []);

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
    } catch (error) {
      Alert.alert('Error', 'Failed to take photo');
    }
  }, []);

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
        Alert.alert('Error', 'Failed to pick file');
      }
    }
  }, []);

  const processImage = useCallback(async () => {
    if (!selectedImage) {
      Alert.alert('No image', 'Please select an image first');
      return;
    }
    if (!prompt.trim()) {
      Alert.alert('No prompt', 'Select a preset or enter a custom prompt');
      return;
    }

    setIsProcessing(true);
    setStatusText('Uploading...');
    setResultImageUrl(null);
    setSaved(false);

    try {
      const result = await kieAIService.editPhoto(
        {prompt: prompt.trim(), imageBase64: selectedImage.base64},
        state => {
          const labels: Record<string, string> = {
            waiting: 'Waiting in queue...',
            queuing: 'Queued...',
            generating: 'AI is working its magic...',
            success: 'Done!',
            fail: 'Failed',
          };
          setStatusText(labels[state] || state);
        },
      );

      if (result.success && result.imageUrl) {
        setResultImageUrl(result.imageUrl);
        setStatusText('');
      } else {
        Alert.alert('Error', result.error || 'Unknown error');
        setStatusText('');
      }
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Processing failed');
      setStatusText('');
    } finally {
      setIsProcessing(false);
    }
  }, [selectedImage, prompt]);

  const saveToGallery = useCallback(async () => {
    if (!selectedImage || !resultImageUrl) return;
    try {
      await photoStorage.save({originalUri: selectedImage.uri, resultUrl: resultImageUrl, prompt});
      setSaved(true);
      Alert.alert('Saved!', 'Photo added to gallery');
    } catch {
      Alert.alert('Error', 'Failed to save');
    }
  }, [selectedImage, resultImageUrl, prompt]);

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
        <Text style={styles.title}>AI Editor</Text>
        <Text style={styles.subtitle}>Transform your photos with AI</Text>

        {/* Pick Image */}
        {!selectedImage && (
          <View style={styles.pickSection}>
            <TouchableOpacity style={styles.pickCard} onPress={pickImage} activeOpacity={0.7}>
              <Text style={styles.pickIcon}>🖼</Text>
              <Text style={styles.pickTitle}>Gallery</Text>
              <Text style={styles.pickDesc}>From photos</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.pickCard} onPress={takePhoto} activeOpacity={0.7}>
              <Text style={styles.pickIcon}>📸</Text>
              <Text style={styles.pickTitle}>Camera</Text>
              <Text style={styles.pickDesc}>Take a photo</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.pickCard} onPress={pickFile} activeOpacity={0.7}>
              <Text style={styles.pickIcon}>📁</Text>
              <Text style={styles.pickTitle}>Files</Text>
              <Text style={styles.pickDesc}>From storage</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Image Preview */}
        {selectedImage && !resultImageUrl && (
          <View style={styles.imageCard}>
            <Image source={{uri: selectedImage.uri}} style={styles.previewImage} resizeMode="cover" />
            <TouchableOpacity style={styles.changeImageBtn} onPress={reset} activeOpacity={0.7}>
              <Text style={styles.changeImageText}>Change</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Result */}
        {resultImageUrl && (
          <View style={styles.imageCard}>
            <Image source={{uri: resultImageUrl}} style={styles.previewImage} resizeMode="cover" />
            <View style={styles.resultBadge}>
              <Text style={styles.resultBadgeText}>AI Enhanced</Text>
            </View>
          </View>
        )}

        {/* Status */}
        {isProcessing && (
          <View style={styles.statusCard}>
            <ActivityIndicator size="small" color="#8B5CF6" />
            <Text style={styles.statusText}>{statusText}</Text>
          </View>
        )}

        {/* Presets & Prompt (before processing) */}
        {selectedImage && !isProcessing && !resultImageUrl && (
          <>
            <Text style={styles.sectionTitle}>Presets</Text>
            <View style={styles.presetsGrid}>
              {PRESETS.map((p, i) => (
                <TouchableOpacity
                  key={i}
                  style={[styles.presetChip, prompt === p.prompt && styles.presetChipActive]}
                  onPress={() => setPrompt(p.prompt)}
                  activeOpacity={0.7}>
                  <Text style={styles.presetEmoji}>{p.emoji}</Text>
                  <Text style={[styles.presetLabel, prompt === p.prompt && styles.presetLabelActive]}>
                    {p.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={styles.sectionTitle}>Custom Prompt</Text>
            <TextInput
              style={styles.input}
              value={prompt}
              onChangeText={setPrompt}
              placeholder="Describe how to edit the photo..."
              placeholderTextColor="#4A4A5A"
              multiline
            />

            <TouchableOpacity
              style={[styles.applyBtn, !prompt.trim() && styles.applyBtnDisabled]}
              onPress={processImage}
              activeOpacity={0.8}
              disabled={!prompt.trim()}>
              <Text style={styles.applyBtnText}>Apply AI Edit</Text>
            </TouchableOpacity>
          </>
        )}

        {/* Result Actions */}
        {resultImageUrl && !isProcessing && (
          <View style={styles.resultActions}>
            {!saved ? (
              <TouchableOpacity style={styles.saveBtn} onPress={saveToGallery} activeOpacity={0.8}>
                <Text style={styles.saveBtnText}>Save to Gallery</Text>
              </TouchableOpacity>
            ) : (
              <View style={styles.savedBadge}>
                <Text style={styles.savedText}>✓ Saved</Text>
              </View>
            )}
            <TouchableOpacity style={styles.newEditBtn} onPress={reset} activeOpacity={0.8}>
              <Text style={styles.newEditBtnText}>New Edit</Text>
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0A0A0F',
  },
  scroll: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 20,
  },
  title: {
    fontSize: 32,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 15,
    color: '#64748B',
    marginTop: 4,
    marginBottom: 28,
  },

  // Pick section
  pickSection: {
    flexDirection: 'row',
    gap: 12,
  },
  pickCard: {
    flex: 1,
    backgroundColor: '#15151F',
    borderRadius: 20,
    paddingVertical: 32,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.06)',
  },
  pickIcon: {
    fontSize: 36,
    marginBottom: 12,
  },
  pickTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  pickDesc: {
    fontSize: 13,
    color: '#64748B',
    marginTop: 4,
  },

  // Image card
  imageCard: {
    borderRadius: 20,
    overflow: 'hidden',
    backgroundColor: '#15151F',
    position: 'relative',
  },
  previewImage: {
    width: '100%',
    height: IMAGE_SIZE,
    borderRadius: 20,
  },
  changeImageBtn: {
    position: 'absolute',
    top: 12,
    right: 12,
    backgroundColor: 'rgba(0,0,0,0.6)',
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 20,
  },
  changeImageText: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '600',
  },
  resultBadge: {
    position: 'absolute',
    top: 12,
    left: 12,
    backgroundColor: '#8B5CF6',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 20,
  },
  resultBadgeText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.3,
  },

  // Status
  statusCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#15151F',
    borderRadius: 16,
    paddingVertical: 16,
    marginTop: 16,
    gap: 10,
    borderWidth: 1,
    borderColor: 'rgba(139, 92, 246, 0.2)',
  },
  statusText: {
    color: '#C4B5FD',
    fontSize: 14,
    fontWeight: '500',
  },

  // Section titles
  sectionTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#E2E8F0',
    marginTop: 24,
    marginBottom: 12,
  },

  // Presets
  presetsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  presetChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#15151F',
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.06)',
    gap: 6,
  },
  presetChipActive: {
    backgroundColor: 'rgba(139, 92, 246, 0.15)',
    borderColor: '#8B5CF6',
  },
  presetEmoji: {
    fontSize: 15,
  },
  presetLabel: {
    color: '#94A3B8',
    fontSize: 13,
    fontWeight: '600',
  },
  presetLabelActive: {
    color: '#C4B5FD',
  },

  // Input
  input: {
    backgroundColor: '#15151F',
    color: '#E2E8F0',
    borderRadius: 16,
    padding: 16,
    fontSize: 15,
    minHeight: 72,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.06)',
    textAlignVertical: 'top',
    lineHeight: 22,
  },

  // Apply button
  applyBtn: {
    backgroundColor: '#8B5CF6',
    paddingVertical: 18,
    borderRadius: 16,
    alignItems: 'center',
    marginTop: 20,
  },
  applyBtnDisabled: {
    opacity: 0.4,
  },
  applyBtnText: {
    color: '#fff',
    fontSize: 17,
    fontWeight: '700',
    letterSpacing: 0.3,
  },

  // Result actions
  resultActions: {
    marginTop: 20,
    gap: 10,
  },
  saveBtn: {
    backgroundColor: '#8B5CF6',
    paddingVertical: 18,
    borderRadius: 16,
    alignItems: 'center',
  },
  saveBtnText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },
  savedBadge: {
    backgroundColor: 'rgba(34, 197, 94, 0.12)',
    paddingVertical: 14,
    borderRadius: 16,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(34, 197, 94, 0.3)',
  },
  savedText: {
    color: '#22C55E',
    fontSize: 15,
    fontWeight: '700',
  },
  newEditBtn: {
    backgroundColor: '#15151F',
    paddingVertical: 16,
    borderRadius: 16,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.06)',
  },
  newEditBtnText: {
    color: '#94A3B8',
    fontSize: 15,
    fontWeight: '600',
  },
});
