import AsyncStorage from '@react-native-async-storage/async-storage';

const KEY_PREFIX = '@aiface_edits_';
const FREE_DAILY_LIMIT = 3;

class UsageTracker {
  private todayKey(): string {
    const d = new Date();
    return KEY_PREFIX + d.toISOString().split('T')[0];
  }

  async getEditCount(): Promise<number> {
    try {
      const val = await AsyncStorage.getItem(this.todayKey());
      return val ? parseInt(val, 10) : 0;
    } catch {
      return 0;
    }
  }

  async incrementEditCount(): Promise<number> {
    const count = (await this.getEditCount()) + 1;
    await AsyncStorage.setItem(this.todayKey(), count.toString());
    return count;
  }

  async canEdit(): Promise<boolean> {
    const count = await this.getEditCount();
    return count < FREE_DAILY_LIMIT;
  }

  async getRemaining(): Promise<number> {
    const count = await this.getEditCount();
    return Math.max(0, FREE_DAILY_LIMIT - count);
  }

  async grantBonusEdit(): Promise<void> {
    // Decrement count by 1 to give back one edit
    const count = await this.getEditCount();
    if (count > 0) {
      await AsyncStorage.setItem(this.todayKey(), (count - 1).toString());
    }
  }
}

export const usageTracker = new UsageTracker();
export const FREE_LIMIT = FREE_DAILY_LIMIT;
export default usageTracker;
