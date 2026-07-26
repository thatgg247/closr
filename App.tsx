import React from 'react';
import { Text } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { NavigationContainer, DarkTheme } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider, useAuth } from './src/context/AuthContext';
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
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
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

function Root() {
  const { session, loading } = useAuth();
  if (loading) return <Loading />;
  return session ? <Tabs /> : <AuthScreen />;
}

export default function App() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <NavigationContainer theme={navTheme}>
          <StatusBar style="light" />
          <Root />
        </NavigationContainer>
      </AuthProvider>
    </SafeAreaProvider>
  );
}
