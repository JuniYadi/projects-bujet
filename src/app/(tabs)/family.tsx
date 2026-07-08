import { StyleSheet, Text, View, TouchableOpacity } from 'react-native';

import { Screen } from '@/components/screen';
import { ThemedView } from '@/components/themed-view';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useAppStore } from '@/stores/app-store';

export default function FamilyScreen() {
  const theme = useTheme();
  const family = useAppStore((s) => s.family);
  const members = useAppStore((s) => s.members);

  if (!family) {
    return (
      <Screen>
        <View style={styles.centered}>
          <Text style={[styles.emptyTitle, { color: theme.text }]}>Buat Keluarga</Text>
          <Text style={[styles.emptyBody, { color: theme.textSecondary }]}>
            Mulai dengan membuat grup keluarga.
          </Text>
          <TouchableOpacity
            style={[styles.button, { backgroundColor: theme.primary }]}
            activeOpacity={0.8}
          >
            <Text style={styles.buttonText}>Buat Keluarga</Text>
          </TouchableOpacity>
        </View>
      </Screen>
    );
  }

  return (
    <Screen>
      <View style={styles.header}>
        <Text style={[styles.title, { color: theme.text }]}>{family.name}</Text>
      </View>

      <Text style={[styles.sectionTitle, { color: theme.text }]}>Anggota</Text>
      {members.map((m) => (
        <ThemedView key={m.userId} type="surface" style={styles.memberCard}>
          <View>
            <Text style={[styles.memberName, { color: theme.text }]}>{m.name}</Text>
            <Text style={[styles.memberRole, { color: theme.textSecondary }]}>
              {m.role === 'owner' ? 'Pemilik' : 'Anggota'}
            </Text>
          </View>
        </ThemedView>
      ))}

      <TouchableOpacity
        style={[styles.button, { backgroundColor: theme.primary, marginTop: Spacing.four }]}
        activeOpacity={0.8}
      >
        <Text style={styles.buttonText}>Undang Anggota</Text>
      </TouchableOpacity>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    paddingVertical: Spacing.three,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: Spacing.two,
    marginTop: Spacing.two,
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: Spacing.four,
  },
  emptyTitle: {
    fontSize: 24,
    fontWeight: '700',
    marginBottom: Spacing.two,
  },
  emptyBody: {
    fontSize: 16,
    textAlign: 'center',
    marginBottom: Spacing.four,
  },
  memberCard: {
    padding: Spacing.three,
    borderRadius: Radius.card,
    marginBottom: Spacing.two,
  },
  memberName: {
    fontSize: 16,
    fontWeight: '600',
  },
  memberRole: {
    fontSize: 13,
    marginTop: 2,
  },
  button: {
    paddingVertical: Spacing.three,
    borderRadius: Radius.button,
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
