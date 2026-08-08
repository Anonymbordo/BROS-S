import { createNativeStackNavigator } from '@react-navigation/native-stack';
import React from 'react';

import { t } from '@/i18n';
import { AlertsScreen } from '@/screens/parent/AlertsScreen';
import { ChildProfileFormScreen } from '@/screens/parent/ChildProfileFormScreen';
import { ParentDashboardScreen } from '@/screens/parent/ParentDashboardScreen';
import { SummariesScreen } from '@/screens/parent/SummariesScreen';
import { colors } from '@/theme';

import type { ParentStackParamList } from './types';

const Stack = createNativeStackNavigator<ParentStackParamList>();

export function ParentNavigator() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerTintColor: colors.parentPrimary,
        headerStyle: { backgroundColor: colors.parentBackground },
        contentStyle: { backgroundColor: colors.parentBackground },
      }}
    >
      <Stack.Screen
        name="Dashboard"
        component={ParentDashboardScreen}
        options={{ headerShown: false }}
      />
      <Stack.Screen
        name="ChildProfileForm"
        component={ChildProfileFormScreen}
        options={{ title: t('parent.addChild') }}
      />
      <Stack.Screen name="Alerts" component={AlertsScreen} options={{ title: t('parent.alerts') }} />
      <Stack.Screen
        name="Summaries"
        component={SummariesScreen}
        options={{ title: t('parent.summaries') }}
      />
    </Stack.Navigator>
  );
}
