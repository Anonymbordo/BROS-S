import { createNativeStackNavigator } from '@react-navigation/native-stack';
import React from 'react';

import { CompanionScreen } from '@/screens/child/CompanionScreen';
import { MapScreen } from '@/screens/child/MapScreen';

import type { ChildStackParamList } from './types';

const Stack = createNativeStackNavigator<ChildStackParamList>();

/**
 * Çocuk modu. Harita bir modal olarak açılıyor: çocuk nereye gideceğine
 * bakarken karakterin sahnesini terk etmiş hissetmiyor.
 */
export function ChildNavigator() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="Companion" component={CompanionScreen} />
      <Stack.Screen
        name="Map"
        component={MapScreen}
        options={{ presentation: 'modal', animation: 'slide_from_bottom' }}
      />
    </Stack.Navigator>
  );
}
