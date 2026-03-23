import React, { useCallback, useEffect, useState } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { ActivityIndicator, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { AuthStack } from './AuthStack';
import { AppStack } from './AppStack';
import { useAuth } from '../contexts/AuthContext';
import { NotificationsProvider } from '../contexts/NotificationsContext';
import { NotificationsModal } from '../components/NotificationsModal';
import { OnboardingScreen } from '../screens/OnboardingScreen';
import { ONBOARDING_COMPLETE_KEY } from '../constants/storageKeys';

export const RootNavigator: React.FC = () => {
  const { user, loading } = useAuth();
  const [onboardingReady, setOnboardingReady] = useState(false);
  const [onboardingComplete, setOnboardingComplete] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const v = await AsyncStorage.getItem(ONBOARDING_COMPLETE_KEY);
        if (!cancelled) setOnboardingComplete(v === '1');
      } catch {
        if (!cancelled) setOnboardingComplete(false);
      } finally {
        if (!cancelled) setOnboardingReady(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const handleOnboardingComplete = useCallback(async () => {
    try {
      await AsyncStorage.setItem(ONBOARDING_COMPLETE_KEY, '1');
    } catch {
      // seguimos aunque falle el guardado
    }
    setOnboardingComplete(true);
  }, []);

  if (!onboardingReady || loading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator />
      </View>
    );
  }

  if (!onboardingComplete) {
    return <OnboardingScreen onComplete={() => void handleOnboardingComplete()} />;
  }

  return (
    <NavigationContainer>
      {user ? (
        <NotificationsProvider>
          <View style={{ flex: 1 }}>
            <AppStack />
            <NotificationsModal />
          </View>
        </NotificationsProvider>
      ) : (
        <AuthStack />
      )}
    </NavigationContainer>
  );
};
