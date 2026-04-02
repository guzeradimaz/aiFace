import AsyncStorage from '@react-native-async-storage/async-storage';

const STORAGE_KEY = '@aiface_gallery';

export interface SavedPhoto {
  id: string;
  originalUri: string; // local uri of original photo
  resultUrl: string; // remote URL of AI-edited result
  resultBase64?: string; // cached base64 of result
  prompt: string;
  createdAt: number;
}

class PhotoStorage {
  async getAll(): Promise<SavedPhoto[]> {
    try {
      const json = await AsyncStorage.getItem(STORAGE_KEY);
      if (!json) return [];
      const photos: SavedPhoto[] = JSON.parse(json);
      return photos.sort((a, b) => b.createdAt - a.createdAt);
    } catch (error) {
      console.error('PhotoStorage getAll error:', error);
      return [];
    }
  }

  async save(photo: Omit<SavedPhoto, 'id' | 'createdAt'>): Promise<SavedPhoto> {
    const newPhoto: SavedPhoto = {
      ...photo,
      id: Date.now().toString() + Math.random().toString(36).substring(2, 9),
      createdAt: Date.now(),
    };

    const photos = await this.getAll();
    photos.unshift(newPhoto);
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(photos));
    return newPhoto;
  }

  async delete(id: string): Promise<void> {
    const photos = await this.getAll();
    const filtered = photos.filter(p => p.id !== id);
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(filtered));
  }

  async clear(): Promise<void> {
    await AsyncStorage.removeItem(STORAGE_KEY);
  }
}

export const photoStorage = new PhotoStorage();
export default photoStorage;
