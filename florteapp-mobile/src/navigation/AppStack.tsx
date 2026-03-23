import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { GlassHeader } from '../components/layout/GlassHeader';
import { MainTabs } from './MainTabs';
import { UserProfileScreen } from '../screens/UserProfileScreen';
export type AppStackParamList = {
  Main: undefined;
  UserProfile: { userId: string };
};

const Stack = createNativeStackNavigator<AppStackParamList>();

export const AppStack: React.FC = () => (
    <Stack.Navigator
      screenOptions={{
        header: () => <GlassHeader />,
        headerTransparent: true,
        contentStyle: { backgroundColor: 'transparent' },
      }}
    >
      <Stack.Screen name="Main" component={MainTabs} options={{ title: 'FlorteApp' }} />
      <Stack.Screen
        name="UserProfile"
        component={UserProfileScreen}
        options={{ headerShown: false }}
      />
    </Stack.Navigator>
);

