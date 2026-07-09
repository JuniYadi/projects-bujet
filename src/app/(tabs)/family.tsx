import { useState, useEffect, useCallback } from 'react';
import { StyleSheet, Text, View, TouchableOpacity, Alert, TextInput, ActivityIndicator } from 'react-native';
import * as Clipboard from 'expo-clipboard';

import { Screen } from '@/components/screen';
import { ThemedView } from '@/components/themed-view';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useAppStore } from '@/stores/app-store';
import {
  createFamily,
  createInvite,
  loadCurrentFamily,
  loadPendingJoinRequests,
  approveJoinRequest,
  rejectJoinRequest,
} from '@/modules/family/family-service';
import type { JoinRequest } from '@/types';

export default function FamilyScreen() {
  const theme = useTheme();
  const family = useAppStore((s) => s.family);
  const members = useAppStore((s) => s.members);
  const [familyName, setFamilyName] = useState('');
  const [loading, setLoading] = useState(false);
  const [pendingRequests, setPendingRequests] = useState<JoinRequest[]>([]);

  const refresh = useCallback(async () => {
    const result = await loadCurrentFamily();
    if (result.family) {
      const requests = await loadPendingJoinRequests(result.family.id);
      setPendingRequests(requests);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  async function handleCreateFamily() {
    setLoading(true);
    try {
      await createFamily(familyName);
      await refresh();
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

  async function handleApprove(requestId: string) {
    try {
      await approveJoinRequest(requestId);
      await refresh();
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Gagal menyetujui.';
      Alert.alert('Error', msg);
    }
  }

  async function handleReject(requestId: string) {
    try {
      await rejectJoinRequest(requestId);
      await refresh();
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Gagal menolak.';
      Alert.alert('Error', msg);
    }
  }

  if (!family) {
    return (
      <Screen>
        <View style={styles.centered}>
          <Text style={[styles.emptyTitle, { color: theme.text }]}>Bikin ruang keluarga</Text>
          <Text style={[styles.emptyBody, { color: theme.textSecondary }]}>
            Satu catatan bersama buat pengeluaran harian.
          </Text>
          <TextInput
            style={[
              styles.input,
              { backgroundColor: theme.backgroundElement, color: theme.text, borderColor: theme.border },
            ]}
            placeholder="Keluarga Juni"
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

      {/* Members card */}
      <ThemedView type="surface" style={styles.card}>
        <Text style={[styles.sectionTitle, { color: theme.text }]}>Anggota</Text>
        {members.map((m) => (
          <View key={m.userId} style={styles.memberRow}>
            <Text style={[styles.memberName, { color: theme.text }]}>{m.name}</Text>
            <Text style={[styles.memberRole, { color: theme.textSecondary }]}>
              {m.role === 'owner' ? 'Pemilik' : 'Anggota'}
            </Text>
          </View>
        ))}
      </ThemedView>

      {/* Secure sharing card */}
      <ThemedView type="surface" style={styles.card}>
        <Text style={[styles.sectionTitle, { color: theme.text }]}>Secure sharing is on</Text>
        <Text style={[styles.cardBody, { color: theme.textSecondary }]}>
          Data terenkripsi end-to-end. Hanya anggota keluarga yang bisa melihat detail.
        </Text>
      </ThemedView>

      {/* Pending access card */}
      {pendingRequests.length > 0 && (
        <ThemedView type="surface" style={styles.card}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>Pending Access</Text>
          {pendingRequests.map((req) => (
            <View key={req.id} style={styles.requestRow}>
              <View>
                <Text style={[styles.memberName, { color: theme.text }]}>
                  {req.deviceName ?? 'Perangkat baru'}
                </Text>
                <Text style={[styles.memberRole, { color: theme.textSecondary }]}>
                  Ingin bergabung
                </Text>
              </View>
              <View style={styles.requestActions}>
                <TouchableOpacity
                  style={[styles.smallButton, { backgroundColor: theme.success }]}
                  onPress={() => handleApprove(req.id)}
                >
                  <Text style={styles.smallButtonText}>Approve</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.smallButton, { backgroundColor: theme.danger, marginLeft: Spacing.half }]}
                  onPress={() => handleReject(req.id)}
                >
                  <Text style={styles.smallButtonText}>Reject</Text>
                </TouchableOpacity>
              </View>
            </View>
          ))}
        </ThemedView>
      )}

      {pendingRequests.length === 0 && (
        <ThemedView type="surface" style={styles.card}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>Pending Access</Text>
          <Text style={[styles.cardBody, { color: theme.textSecondary }]}>
            No pending access requests.
          </Text>
        </ThemedView>
      )}

      <TouchableOpacity
        style={[styles.button, { backgroundColor: theme.primary, marginTop: Spacing.three, opacity: loading ? 0.6 : 1 }]}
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
    fontSize: 24,
    fontWeight: '700',
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: Spacing.two,
  },
  cardBody: {
    fontSize: 14,
    lineHeight: 20,
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: Spacing.four,
  },
  emptyTitle: {
    fontSize: 26,
    fontWeight: '700',
    marginBottom: Spacing.one,
    textAlign: 'center',
  },
  emptyBody: {
    fontSize: 16,
    textAlign: 'center',
    marginBottom: Spacing.four,
    lineHeight: 24,
  },
  input: {
    borderWidth: 1,
    borderRadius: Radius.input,
    padding: Spacing.three,
    fontSize: 16,
    marginBottom: Spacing.four,
  },
  card: {
    padding: Spacing.three,
    borderRadius: Radius.card,
    marginBottom: Spacing.two,
  },
  memberRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: Spacing.one,
  },
  memberName: {
    fontSize: 16,
    fontWeight: '500',
  },
  memberRole: {
    fontSize: 14,
  },
  requestRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: Spacing.one,
  },
  requestActions: {
    flexDirection: 'row',
  },
  smallButton: {
    paddingHorizontal: Spacing.two,
    paddingVertical: Spacing.half + 2,
    borderRadius: Radius.button,
  },
  smallButtonText: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '600',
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
