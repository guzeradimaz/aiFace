import React, {useState, useCallback} from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Image,
  TouchableOpacity,
  Alert,
  Dimensions,
  Modal,
  ScrollView,
} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {useFocusEffect} from '@react-navigation/native';
import photoStorage, {SavedPhoto} from '../storage/PhotoStorage';

const {width: SCREEN_WIDTH} = Dimensions.get('window');
const COLUMN_COUNT = 2;
const GRID_PAD = 20;
const ITEM_GAP = 10;
const ITEM_WIDTH = (SCREEN_WIDTH - GRID_PAD * 2 - ITEM_GAP) / COLUMN_COUNT;

export default function GalleryScreen() {
  const insets = useSafeAreaInsets();
  const [photos, setPhotos] = useState<SavedPhoto[]>([]);
  const [selectedPhoto, setSelectedPhoto] = useState<SavedPhoto | null>(null);

  useFocusEffect(
    useCallback(() => {
      loadPhotos();
    }, []),
  );

  const loadPhotos = async () => {
    const all = await photoStorage.getAll();
    setPhotos(all);
  };

  const deletePhoto = useCallback((photo: SavedPhoto) => {
    Alert.alert('Delete Photo', 'Remove this photo from gallery?', [
      {text: 'Cancel', style: 'cancel'},
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          await photoStorage.delete(photo.id);
          setSelectedPhoto(null);
          loadPhotos();
        },
      },
    ]);
  }, []);

  const formatDate = (ts: number) => {
    const d = new Date(ts);
    return d.toLocaleDateString('en-US', {month: 'short', day: 'numeric'}) +
      ', ' +
      d.toLocaleTimeString([], {hour: '2-digit', minute: '2-digit'});
  };

  const renderItem = ({item}: {item: SavedPhoto}) => (
    <TouchableOpacity
      style={styles.gridItem}
      onPress={() => setSelectedPhoto(item)}
      activeOpacity={0.8}>
      <Image source={{uri: item.resultUrl}} style={styles.gridImage} resizeMode="cover" />
      <View style={styles.gridOverlay}>
        <Text style={styles.gridPrompt} numberOfLines={1}>{item.prompt}</Text>
      </View>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <View style={[styles.header, {paddingTop: insets.top + 16}]}>
        <Text style={styles.title}>Gallery</Text>
        <Text style={styles.count}>{photos.length} photos</Text>
      </View>

      {photos.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyIcon}>📂</Text>
          <Text style={styles.emptyText}>No photos yet</Text>
          <Text style={styles.emptySubtext}>Your AI edits will appear here</Text>
        </View>
      ) : (
        <FlatList
          data={photos}
          renderItem={renderItem}
          keyExtractor={item => item.id}
          numColumns={COLUMN_COUNT}
          contentContainerStyle={styles.grid}
          columnWrapperStyle={styles.gridRow}
          showsVerticalScrollIndicator={false}
        />
      )}

      {/* Detail Modal */}
      <Modal visible={!!selectedPhoto} animationType="slide" transparent={false}>
        {selectedPhoto && (
          <View style={styles.modalContainer}>
            <View style={[styles.modalHeader, {paddingTop: insets.top + 8}]}>
              <TouchableOpacity
                style={styles.modalCloseBtn}
                onPress={() => setSelectedPhoto(null)}
                activeOpacity={0.7}>
                <Text style={styles.modalCloseBtnText}>← Back</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.modalDeleteBtn}
                onPress={() => deletePhoto(selectedPhoto)}
                activeOpacity={0.7}>
                <Text style={styles.modalDeleteBtnText}>Delete</Text>
              </TouchableOpacity>
            </View>

            <DetailContent photo={selectedPhoto} formatDate={formatDate} />
          </View>
        )}
      </Modal>
    </View>
  );
}

function DetailContent({photo, formatDate}: {photo: SavedPhoto; formatDate: (ts: number) => string}) {
  const [showOriginal, setShowOriginal] = useState(false);

  return (
    <ScrollView
      style={styles.modalScroll}
      contentContainerStyle={styles.modalContent}
      showsVerticalScrollIndicator={false}>
      <View style={styles.modalImageCard}>
        <Image
          source={{uri: showOriginal ? photo.originalUri : photo.resultUrl}}
          style={styles.modalImage}
          resizeMode="contain"
        />
      </View>

      <View style={styles.toggleRow}>
        <TouchableOpacity
          style={[styles.toggleBtn, !showOriginal && styles.toggleBtnActive]}
          onPress={() => setShowOriginal(false)}
          activeOpacity={0.7}>
          <Text style={[styles.toggleText, !showOriginal && styles.toggleTextActive]}>
            Edited
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.toggleBtn, showOriginal && styles.toggleBtnActive]}
          onPress={() => setShowOriginal(true)}
          activeOpacity={0.7}>
          <Text style={[styles.toggleText, showOriginal && styles.toggleTextActive]}>
            Original
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.infoCard}>
        <Text style={styles.infoLabel}>Prompt</Text>
        <Text style={styles.infoValue}>{photo.prompt}</Text>
        <View style={styles.infoSeparator} />
        <Text style={styles.infoLabel}>Date</Text>
        <Text style={styles.infoValue}>{formatDate(photo.createdAt)}</Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0A0A0F',
  },
  header: {
    paddingHorizontal: GRID_PAD,
    paddingBottom: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
  },
  title: {
    fontSize: 32,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: -0.5,
  },
  count: {
    fontSize: 14,
    color: '#64748B',
    fontWeight: '600',
    marginBottom: 6,
  },

  // Empty state
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingBottom: 80,
  },
  emptyIcon: {
    fontSize: 48,
    marginBottom: 16,
  },
  emptyText: {
    color: '#E2E8F0',
    fontSize: 20,
    fontWeight: '700',
  },
  emptySubtext: {
    color: '#64748B',
    fontSize: 14,
    marginTop: 6,
  },

  // Grid
  grid: {
    paddingHorizontal: GRID_PAD,
    paddingBottom: 24,
  },
  gridRow: {
    gap: ITEM_GAP,
    marginBottom: ITEM_GAP,
  },
  gridItem: {
    width: ITEM_WIDTH,
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: '#15151F',
  },
  gridImage: {
    width: ITEM_WIDTH,
    height: ITEM_WIDTH,
  },
  gridOverlay: {
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  gridPrompt: {
    color: '#94A3B8',
    fontSize: 11,
    fontWeight: '500',
  },

  // Modal
  modalContainer: {
    flex: 1,
    backgroundColor: '#0A0A0F',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingBottom: 12,
  },
  modalCloseBtn: {
    paddingVertical: 6,
    paddingRight: 12,
  },
  modalCloseBtnText: {
    color: '#8B5CF6',
    fontSize: 16,
    fontWeight: '600',
  },
  modalDeleteBtn: {
    paddingVertical: 6,
    paddingLeft: 12,
  },
  modalDeleteBtnText: {
    color: '#EF4444',
    fontSize: 15,
    fontWeight: '600',
  },
  modalScroll: {
    flex: 1,
  },
  modalContent: {
    paddingHorizontal: 20,
    paddingBottom: 40,
  },
  modalImageCard: {
    borderRadius: 20,
    overflow: 'hidden',
    backgroundColor: '#15151F',
  },
  modalImage: {
    width: SCREEN_WIDTH - 40,
    height: SCREEN_WIDTH - 40,
  },

  // Toggle
  toggleRow: {
    flexDirection: 'row',
    marginTop: 16,
    gap: 8,
    justifyContent: 'center',
  },
  toggleBtn: {
    paddingVertical: 10,
    paddingHorizontal: 28,
    borderRadius: 14,
    backgroundColor: '#15151F',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.06)',
  },
  toggleBtnActive: {
    backgroundColor: 'rgba(139, 92, 246, 0.15)',
    borderColor: '#8B5CF6',
  },
  toggleText: {
    color: '#64748B',
    fontSize: 14,
    fontWeight: '600',
  },
  toggleTextActive: {
    color: '#C4B5FD',
  },

  // Info card
  infoCard: {
    backgroundColor: '#15151F',
    borderRadius: 16,
    padding: 16,
    marginTop: 20,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.06)',
  },
  infoLabel: {
    color: '#64748B',
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  infoValue: {
    color: '#E2E8F0',
    fontSize: 15,
    marginTop: 4,
    lineHeight: 22,
  },
  infoSeparator: {
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.06)',
    marginVertical: 12,
  },
});
