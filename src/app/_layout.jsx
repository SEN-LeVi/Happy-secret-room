/**
 * Root layout (Expo Router). Everything inside it can use the database.
 *
 * <SQLiteProvider> opens (or creates) the database file once for the whole
 * app and runs migrateDbIfNeeded before any screen renders. Screens then
 * call useSQLiteContext() to get the same open connection — no need to
 * open the database again in every screen.
 */
import { Stack } from 'expo-router';
import { Suspense } from 'react';
import { SQLiteProvider } from 'expo-sqlite';
import { StatusBar } from 'expo-status-bar';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { colors } from '../constants/theme';
import { DATABASE_NAME, migrateDbIfNeeded } from '../database/sqlite';

function LoadingRoom() {
  return (
    <View style={styles.loading}>
      <ActivityIndicator color={colors.primary} size="large" />
      <Text style={styles.loadingText}>Opening your secret room…</Text>
    </View>
  );
}

export default function RootLayout() {
  return (
    <View style={styles.root}>
      <StatusBar style="light" />
      {/* Suspense shows the loading screen until the DB is open and migrated */}
      <Suspense fallback={<LoadingRoom />}>
        <SQLiteProvider databaseName={DATABASE_NAME} onInit={migrateDbIfNeeded} useSuspense>
          <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }} />
        </SQLiteProvider>
      </Suspense>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  loading: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, backgroundColor: colors.background },
  loadingText: { color: colors.textMuted },
});
