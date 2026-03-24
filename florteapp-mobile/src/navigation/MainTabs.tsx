import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { getFocusedRouteNameFromRoute } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { GlassTabBar } from '../components/layout/GlassTabBar';
import { HomeScreen } from '../screens/HomeScreen';
import { ChatsStack } from './ChatsStack';
import { CommunitiesStack } from './CommunitiesStack';
import { LibraryScreen } from '../screens/LibraryScreen';
import { ProfileScreen } from '../screens/ProfileScreen';

export type MainTabsParamList = {
  Inicio: undefined;
  Chats: undefined;
  Comunidades: undefined;
  Biblioteca: undefined;
  Perfil: undefined;
};

const Tab = createBottomTabNavigator<MainTabsParamList>();

type TabIconProps = { focused: boolean; color: string; size: number };

export const MainTabs: React.FC = () => (
  <Tab.Navigator
    tabBar={(props) => <GlassTabBar {...props} />}
    screenOptions={{
      headerShown: false,
    }}
  >
    <Tab.Screen
      name="Inicio"
      component={HomeScreen}
      options={{
        title: 'Inicio',
        tabBarAccessibilityLabel: 'Inicio, feed de publicaciones',
        tabBarIcon: ({ focused, color, size }: TabIconProps) => (
          <Ionicons name={focused ? 'home' : 'home-outline'} size={size} color={color} />
        ),
      }}
    />
    <Tab.Screen
      name="Chats"
      component={ChatsStack}
      options={({ route }) => {
        const routeName = getFocusedRouteNameFromRoute(route) ?? 'ChatsList';
        const hideTabBar = routeName === 'ChatThread' || routeName === 'ChatsList';
        return {
          title: 'Chats',
          tabBarAccessibilityLabel: 'Chats y mensajes',
          tabBarIcon: ({ focused, color, size }: TabIconProps) => (
            <Ionicons name={focused ? 'paper-plane' : 'paper-plane-outline'} size={size} color={color} />
          ),
          tabBarStyle: hideTabBar ? { display: 'none' } : undefined,
        };
      }}
    />
    <Tab.Screen
      name="Comunidades"
      component={CommunitiesStack}
      options={({ route }) => {
        const routeName = getFocusedRouteNameFromRoute(route) ?? 'CommunitiesList';
        const hideTabBar =
          routeName === 'CommunitiesList' ||
          routeName === 'ExploreCommunities' ||
          routeName === 'CommunityDetail' ||
          routeName === 'ChannelChat' ||
          routeName === 'CreateChannel' ||
          routeName === 'CommunitySettings' ||
          routeName === 'CommunityMembers' ||
          routeName === 'CreateCommunity';
        return {
          title: 'Comunidades',
          tabBarAccessibilityLabel: 'Comunidades y grupos',
          tabBarIcon: ({ focused, color, size }: TabIconProps) => (
            <Ionicons name={focused ? 'compass' : 'compass-outline'} size={size} color={color} />
          ),
          tabBarStyle: hideTabBar ? { display: 'none' } : undefined,
        };
      }}
    />
    <Tab.Screen
      name="Biblioteca"
      component={LibraryScreen}
      options={{
        title: 'Biblioteca',
        tabBarAccessibilityLabel: 'Biblioteca de recursos',
        tabBarIcon: ({ focused, color, size }: TabIconProps) => (
          <Ionicons name={focused ? 'albums' : 'albums-outline'} size={size} color={color} />
        ),
      }}
    />
    <Tab.Screen
      name="Perfil"
      component={ProfileScreen}
      options={{
        title: 'Perfil',
        tabBarAccessibilityLabel: 'Mi perfil',
        tabBarIcon: ({ focused, color, size }: TabIconProps) => (
          <Ionicons name={focused ? 'person-circle' : 'person-circle-outline'} size={size} color={color} />
        ),
      }}
    />
  </Tab.Navigator>
);
