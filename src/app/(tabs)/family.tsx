import { StyleSheet, Text, View, TouchableOpacity, Alert, TextInput } from 'react-native';
import { useState } from 'react';
import * as Clipboard from 'expo-clipboard';

import { Screen } from '@/components/screen';
import { ThemedView } from '@/components/themed-view';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useAppStore } from '@/stores/app-store';
import {
  createFamily,
  createInvite,
  createJoinRequest,
  approveJoinRequest,
  rejectJoinRequest,
} from '@/modules/family/family-service';

export default function FamilyScreen() {
  const theme = useTheme();
  const family = useAppStore((s) => s.family);
  const members = useAppStore((s) => s.members);
  const [familyName, setFamilyName] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleCreateFamily() {
    setLoading(true);
    try {
      await createFamily(familyName);
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Gagal membuat keluarga.';
      Alert.alert('Error', msg);
    } finally {
      setLoading(false);
    }
  }

  async function handleCreateInvite() {
    if (!family) return;
    setLoading(true);
    try {
      const { url } = await createInvite(family.id);
      await Clipboard.setStringAsync(url);
      Alert.alert('Tautan Disalin', url);
    } catch {
      Alert.alert('Error', 'Gagal membuat undangan.');
    } finally {
      setLoading(false);
    }
  }

  if (!family) {
    return (
      <Screen>
        <View style={styles.centered}>
          <Text style={[styles.emptyTitle, { color: theme.text }]}>Buat Keluarga</Text>
          <Text style={[styles.emptyBody, { color: theme.textSecondary }]}>
            Mulai dengan membuat grup keluarga.
          </Text>
          <TextInput
            style={[
              styles.input,
              { backgroundColor: theme.backgroundElement, color: theme.text, borderColor: theme.border },
            ]}
            placeholder="Nama keluarga"
            placeholderTextColor={theme.textSecondary}
            value={familyName}
            onChangeText={setFamilyName}
          />
          <TouchableOpacity
            style={[styles.button, { backgroundColor: theme.primary, opacity: loading ? 0.6 : 1 }]}
            activeOpacity={0.8}
            onPress={handleCreateFamily}
            disabled={loading || familyName.trim().length < 1}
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
        style={[styles.button, { backgroundColor: theme.primary, marginTop: Spacing.four, opacity: loading ? 0.6 : 1 }]}
        activeOpacity={0.8}
        onPress={handleCreateInvite}
        disabled={loading}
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
  input: {
    width: '100%',
    padding: Spacing.three,
    borderRadius: Radius.input,
    borderWidth: 1,
    fontSize: 16,
    marginBottom: Spacing.three,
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
