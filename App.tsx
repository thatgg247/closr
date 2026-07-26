import React from 'react';
import { Text } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { NavigationContainer, DefaultTheme } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider, useAuth } from './src/context/AuthContext';
import { isConfigured } from './src/lib/supabase';
import { T } from './src/lib/theme';
import AuthScreen from './src/screens/AuthScreen';
import DiscoverScreen from './src/screens/business/DiscoverScreen';
import MatchesScreen from './src/screens/business/MatchesScreen';
import DealsScreen from './src/screens/business/DealsScreen';
import CloserHomeScreen from './src/screens/closer/CloserHomeScreen';
import HQScreen from './src/screens/admin/HQScreen';
import { Loading } from './src/components/ui';

const Tab = createBottomTabNavigator();

const navTheme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    background: T.shell,
    card: T.shell,
    border: T.line,
    primary: T.rose,
    text: T.ink,
  },
};

const icon = (emoji: string) =>
  ({ focused }: { focused: boolean }) => (
    <Text style={{ fontSize: 19, opacity: focused ? 1 : 0.45 }}>{emoji}</Text>
  );

function Tabs() {
  const { profile } = useAuth();
  const role = profile?.role ?? 'business';

  return (
    <Tab.Navigator
      screenOptions={{
        headerStyle: { backgroundColor: T.shell },
        headerTitleStyle: { color: T.rose, fontWeight: '800', letterSpacing: 2 },
        headerTitle: 'CLOSR',
        tabBarStyle: { backgroundColor: T.shell, borderTopColor: T.line },
        tabBarActiveTintColor: T.roseSoft,
        tabBarInactiveTintColor: T.muted,
        tabBarLabelStyle: { fontSize: 10, fontWeight: '700', letterSpacing: 0.5 },
      }}
    >
      {role === 'business' && (
        <>
          <Tab.Screen name="Discover" component={DiscoverScreen} options={{ tabBarIcon: icon('🔥') }} />
          <Tab.Screen name="Matches" component={MatchesScreen} options={{ tabBarIcon: icon('💘') }} />
          <Tab.Screen name="Deals" component={DealsScreen} options={{ tabBarIcon: icon('💰') }} />
        </>
      )}
      {role === 'closer' && (
        <Tab.Screen name="Portal" component={CloserHomeScreen} options={{ tabBarIcon: icon('🎯') }} />
      )}
      {role === 'admin' && (
        <>
          <Tab.Screen name="HQ" component={HQScreen} options={{ tabBarIcon: icon('👑') }} />
          <Tab.Screen name="Discover" component={DiscoverScreen} options={{ tabBarIcon: icon('🔥') }} />
          <Tab.Screen name="Matches" component={MatchesScreen} options={{ tabBarIcon: icon('💘') }} />
          <Tab.Screen name="Deals" component={DealsScreen} options={{ tabBarIcon: icon('💰') }} />
        </>
      )}
    </Tab.Navigator>
  );
}

function SetupNeeded() {
  return (
    <SafeAreaProvider>
      <NavigationContainer theme={navTheme}>
        <StatusBar style="dark" />
        <Text
          style={{
            flex: 1, color: T.ink, backgroundColor: T.shell, padding: 30,
            paddingTop: 90, fontSize: 15, lineHeight: 24,
          }}
        >
          <Text style={{ color: T.roseSoft, fontWeight: '800', fontSize: 22 }}>
            CLOSR needs its database keys{'\n\n'}
          </Text>
          This build is missing EXPO_PUBLIC_SUPABASE_URL and/or
          EXPO_PUBLIC_SUPABASE_ANON_KEY.{'\n\n'}
          • Running locally: copy .env.example to .env and fill both values.{'\n'}
          • On Render: add both in the Environment tab, then Manual Deploy →
          "Clear build cache & deploy".{'\n\n'}
          Keys live in Supabase → Project Settings → API.
        </Text>
      </NavigationContainer>
    </SafeAreaProvider>
  );
}

function ProfileMissing() {
  const { refreshProfile, signOut } = useAuth();
  return (
    <Text
      style={{
        flex: 1, color: T.ink, backgroundColor: T.shell, padding: 30,
        paddingTop: 90, fontSize: 15, lineHeight: 24,
      }}
    >
      <Text style={{ color: T.roseSoft, fontWeight: '800', fontSize: 22 }}>
        Finishing your account…{'\n\n'}
      </Text>
      You're signed in, but your account record hasn't been created in the
      database yet. This usually means the database SQL (supabase/schema.sql)
      was run after you signed up.{'\n\n'}
      Fix: run schema.sql in the Supabase SQL Editor, then{' '}
      <Text style={{ color: T.roseSoft, fontWeight: '700' }} onPress={refreshProfile}>
        tap here to retry
      </Text>
      {' '}— or{' '}
      <Text style={{ color: T.muted, fontWeight: '700' }} onPress={signOut}>
        sign out
      </Text>
      {' '}and create a fresh account.
    </Text>
  );
}

function Root() {
  const { session, profile, loading } = useAuth();
  if (loading) return <Loading />;
  if (!session) return <AuthScreen />;
  if (!profile) return <ProfileMissing />;
  return <Tabs />;
}

export default function App() {
  if (!isConfigured) return <SetupNeeded />;
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <NavigationContainer theme={navTheme}>
          <StatusBar style="dark" />
          <Root />
        </NavigationContainer>
      </AuthProvider>
    </SafeAreaProvider>
  );
}
