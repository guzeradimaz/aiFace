import React from 'react';
import {TouchableOpacity, Text, StyleSheet} from 'react-native';
import {useSubscription} from '../context/SubscriptionContext';

interface ProBadgeProps {
  onPress: () => void;
}

export default function ProBadge({onPress}: ProBadgeProps) {
  const {isPro} = useSubscription();

  if (isPro) return null;

  return (
    <TouchableOpacity style={styles.badge} onPress={onPress} activeOpacity={0.7}>
      <Text style={styles.text}>PRO</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  badge: {
    backgroundColor: 'rgba(139, 92, 246, 0.15)',
    borderWidth: 1,
    borderColor: '#8B5CF6',
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  text: {
    color: '#8B5CF6',
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
});
