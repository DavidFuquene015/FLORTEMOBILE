import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useTheme } from '../contexts/ThemeContext';
import { ChatsListScreen } from '../screens/ChatsListScreen';
import { ChatThreadScreen } from '../screens/ChatThreadScreen';

export type ChatsStackParamList = {
  ChatsList: undefined;
  ChatThread: { chatId: string; chatTitle?: string };
};

const Stack = createNativeStackNavigator<ChatsStackParamList>();

export const ChatsStack: React.FC = () => {
  const { colors } = useTheme();
  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: true,
        headerShadowVisible: false,
        headerBackTitle: '',
        headerStyle: { backgroundColor: colors.background },
        headerTintColor: colors.accent,
        headerTitleStyle: { color: colors.text, fontWeight: '600' },
        contentStyle: { backgroundColor: colors.background },
      }}
    >
      <Stack.Screen
        name="ChatsList"
        component={ChatsListScreen}
        options={{ title: 'Chats' }}
      />
      <Stack.Screen
        name="ChatThread"
        component={ChatThreadScreen}
        options={({ route }) => ({
          title: route.params?.chatTitle ?? 'Chat',
          headerLargeTitle: false,
        })}
      />
    </Stack.Navigator>
  );
};
