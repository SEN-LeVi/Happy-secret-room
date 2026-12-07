/**
 * The tab screens. Each file inside src/app/(tabs)/ is a tab:
 *   suggested.jsx  -> Suggested (extra: movies & series from online APIs)
 *   index.jsx      -> 1. My Favorites    (read SQLite + saved snapshots)
 *   manage.jsx     -> 2. Manage Records  (create/update/delete SQLite)
 *   cloud.jsx      -> 3. Cloud Records   (create/update/delete Firestore)
 *   dashboard.jsx  -> 4. Dashboard       (2 statistics + camera tool)
 * The "(tabs)" folder name is a route group: it groups the screens without
 * adding "/tabs" to the URL.
 */
import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router/js-tabs';
import { colors } from '../../constants/theme';

/** Returns a tabBarIcon function: filled icon when the tab is active, outline otherwise. */
function tabIcon(name) {
  return function TabBarIcon({ color, focused, size }) {
    return <Ionicons name={focused ? name : `${name}-outline`} size={size ?? 24} color={color} />;
  };
}

export default function TabLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
        },
        // With 5 tabs, short labels fit; each screen header shows the full name
        tabBarLabelStyle: { fontSize: 10, fontWeight: '700' },
        sceneStyle: { backgroundColor: colors.background },
      }}
    >
      <Tabs.Screen name="suggested" options={{ title: 'Suggested', tabBarIcon: tabIcon('sparkles') }} />
      <Tabs.Screen name="index" options={{ title: 'My Favorites', tabBarIcon: tabIcon('heart') }} />
      <Tabs.Screen name="manage" options={{ title: 'Manage Records', tabBarLabel: 'Manage', tabBarIcon: tabIcon('create') }} />
      <Tabs.Screen
        name="cloud"
        options={{
          title: 'Cloud Records',
          tabBarLabel: 'Cloud',
          tabBarIcon: tabIcon('cloud'),
          tabBarActiveTintColor: colors.cloud,
        }}
      />
      <Tabs.Screen name="dashboard" options={{ title: 'Dashboard', tabBarIcon: tabIcon('stats-chart') }} />
    </Tabs>
  );
}
