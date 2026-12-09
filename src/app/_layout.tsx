import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { KaraokeProvider } from '../presentation/context/KaraokeContext';
import { Colors } from '../presentation/theme/colors';

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <KaraokeProvider>
        <StatusBar style="light" />
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: Colors.background },
          }}
        />
      </KaraokeProvider>
    </SafeAreaProvider>
  );
}
