import { StyleSheet, Text, TouchableOpacity } from 'react-native';
import { useLocalSearchParams } from 'expo-router';

import { Screen } from '@/components/screen';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export default function InviteScreen() {
  const { inviteId } = useLocalSearchParams<{ inviteId: string }>();
  const theme = useTheme();

  return (
    <Screen style={styles.screen}>
      <Text style={[styles.title, { color: theme.text }]}>Undangan Keluarga</Text>
      <Text style={[styles.body, { color: theme.textSecondary }]}>
        Kamu diundang untuk bergabung ke keluarga.
      </Text>
      <TouchableOpacity
        style={[styles.button, { backgroundColor: theme.primary }]}
        activeOpacity={0.8}
      >
        <Text style={styles.buttonText}>Minta Bergabung</Text>
      </TouchableOpacity>
    </Screen>
  );
}

const styles = StyleSheet.create({
  screen: {
    justifyContent: 'center',
    paddingHorizontal: Spacing.four,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    marginBottom: Spacing.two,
    textAlign: 'center',
  },
  body: {
    fontSize: 16,
    textAlign: 'center',
    marginBottom: Spacing.six,
    lineHeight: 24,
  },
  button: {
    paddingVertical: Spacing.three,
    borderRadius: 999,
    alignItems: 'center',
    minHeight: Spacing.touchTarget,
    justifyContent: 'center',
  },
  buttonText: {
    color: '#fff',
    fontSize: 17,
    fontWeight: '600',
  },
});
