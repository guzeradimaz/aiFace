import React, {useEffect, useState} from 'react';
import {StatusBar, View, ActivityIndicator, StyleSheet} from 'react-native';
import {SafeAreaProvider} from 'react-native-safe-area-context';
import {NavigationContainer} from '@react-navigation/native';
import {SubscriptionProvider} from './src/context/SubscriptionContext';
import {initializeSDKs} from './src/services/bootstrap';
import RootNavigator from './src/navigation/RootNavigator';

function App() {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    initializeSDKs()
      .then(() => setReady(true))
      .catch(error => {
        console.error('SDK init error:', error);
        setReady(true); // Don't block the app
      });
  }, []);

  if (!ready) {
    return (
      <View style={styles.splash}>
        <ActivityIndicator size="large" color="#8B5CF6" />
      </View>
    );
  }

  return (
    <SafeAreaProvider>
      <StatusBar barStyle="light-content" backgroundColor="#0A0A0F" translucent={false} />
      <SubscriptionProvider>
        <NavigationContainer>
          <RootNavigator />
        </NavigationContainer>
      </SubscriptionProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  splash: {
    flex: 1,
    backgroundColor: '#0A0A0F',
    alignItems: 'center',
    justifyContent: 'center',
  },
});

export default App;
