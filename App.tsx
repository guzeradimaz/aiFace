import React from 'react';
import {StatusBar, View, Text, StyleSheet} from 'react-native';
import {SafeAreaProvider} from 'react-native-safe-area-context';
import {NavigationContainer} from '@react-navigation/native';
import {createBottomTabNavigator} from '@react-navigation/bottom-tabs';
import EditorScreen from './src/screens/EditorScreen';
import GalleryScreen from './src/screens/GalleryScreen';

const Tab = createBottomTabNavigator();

function TabIcon({label, focused}: {label: string; focused: boolean}) {
  return (
    <View style={[tabStyles.iconWrap, focused && tabStyles.iconWrapActive]}>
      <Text style={[tabStyles.icon, focused && tabStyles.iconActive]}>
        {label === 'Editor' ? '✦' : '▦'}
      </Text>
    </View>
  );
}

const tabStyles = StyleSheet.create({
  iconWrap: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconWrapActive: {
    backgroundColor: 'rgba(139, 92, 246, 0.15)',
  },
  icon: {
    fontSize: 18,
    color: '#64748B',
  },
  iconActive: {
    color: '#8B5CF6',
  },
});

function App() {
  return (
    <SafeAreaProvider>
      <StatusBar barStyle="light-content" backgroundColor="#0A0A0F" translucent={false} />
      <NavigationContainer>
        <Tab.Navigator
          screenOptions={{
            headerShown: false,
            tabBarStyle: {
              backgroundColor: '#12121A',
              borderTopWidth: 1,
              borderTopColor: 'rgba(255,255,255,0.06)',
              height: 72,
              paddingBottom: 12,
              paddingTop: 8,
              elevation: 0,
            },
            tabBarActiveTintColor: '#8B5CF6',
            tabBarInactiveTintColor: '#64748B',
            tabBarLabelStyle: {
              fontSize: 12,
              fontWeight: '600',
              letterSpacing: 0.3,
              marginTop: 2,
            },
          }}>
          <Tab.Screen
            name="Editor"
            component={EditorScreen}
            options={{
              tabBarLabel: 'Editor',
              tabBarIcon: ({focused}) => <TabIcon label="Editor" focused={focused} />,
            }}
          />
          <Tab.Screen
            name="Gallery"
            component={GalleryScreen}
            options={{
              tabBarLabel: 'Gallery',
              tabBarIcon: ({focused}) => <TabIcon label="Gallery" focused={focused} />,
            }}
          />
        </Tab.Navigator>
      </NavigationContainer>
    </SafeAreaProvider>
  );
}

export default App;
