import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useTheme } from '../contexts/ThemeContext';
import { CommunitiesListScreen } from '../screens/CommunitiesListScreen';
import { CommunityDetailScreen } from '../screens/CommunityDetailScreen';
import { ChannelChatScreen } from '../screens/ChannelChatScreen';
import { ExploreCommunitiesScreen } from '../screens/ExploreCommunitiesScreen';
import { CreateCommunityScreen } from '../screens/CreateCommunityScreen';
import { CreateChannelScreen } from '../screens/CreateChannelScreen';
import { CommunitySettingsScreen } from '../screens/CommunitySettingsScreen';
import { CommunityMembersScreen } from '../screens/CommunityMembersScreen';

export type CommunitiesStackParamList = {
  CommunitiesList: undefined;
  ExploreCommunities: undefined;
  CreateCommunity: undefined;
  CommunityDetail: { communityId: string; communityName?: string };
  ChannelChat: { communityId: string; communityName?: string; channelId: string; channelName?: string };
  CreateChannel: { communityId: string };
  CommunitySettings: { communityId: string };
  CommunityMembers: { communityId: string; communityName?: string };
};

const Stack = createNativeStackNavigator<CommunitiesStackParamList>();

export const CommunitiesStack: React.FC = () => {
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
        name="CommunitiesList"
        component={CommunitiesListScreen}
        options={{ title: 'Comunidades' }}
      />
      <Stack.Screen
        name="ExploreCommunities"
        component={ExploreCommunitiesScreen}
        options={{ title: 'Explorar comunidades' }}
      />
      <Stack.Screen
        name="CreateCommunity"
        component={CreateCommunityScreen}
        options={{ title: 'Nueva comunidad' }}
      />
      <Stack.Screen
        name="CommunityDetail"
        component={CommunityDetailScreen}
        options={({ route }) => ({ title: route.params?.communityName ?? 'Comunidad' })}
      />
      <Stack.Screen
        name="ChannelChat"
        component={ChannelChatScreen}
        options={({ route }) => ({ title: route.params?.channelName ?? 'Canal' })}
      />
      <Stack.Screen
        name="CreateChannel"
        component={CreateChannelScreen}
        options={{ title: 'Nuevo canal' }}
      />
      <Stack.Screen
        name="CommunitySettings"
        component={CommunitySettingsScreen}
        options={{ title: 'Ajustes' }}
      />
      <Stack.Screen
        name="CommunityMembers"
        component={CommunityMembersScreen}
        options={{ title: 'Miembros' }}
      />
    </Stack.Navigator>
  );
};
