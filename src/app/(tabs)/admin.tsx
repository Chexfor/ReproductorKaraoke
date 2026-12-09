import { Ionicons } from '@expo/vector-icons';
import React, { useMemo, useState } from 'react';
import {
  Alert,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { SongDto } from '../../application/dtos/KaraokeDtos';
import { BrowserType } from '../../domain/value-objects/BrowserType';
import { SongStatus } from '../../domain/value-objects/SongStatus';
import { AdminPinGate } from '../../presentation/components/AdminPinGate';
import { BrowserSelector } from '../../presentation/components/BrowserSelector';
import { SongFormModal } from '../../presentation/components/SongFormModal';
import { useKaraoke } from '../../presentation/context/KaraokeContext';
import { Colors } from '../../presentation/theme/colors';

type FilterTab = 'all' | SongStatus;

const FILTERS: { id: FilterTab; label: string }[] = [
  { id: 'all', label: 'Todas' },
  { id: 'queued', label: 'En Cola' },
  { id: 'playing', label: 'Sonando' },
  { id: 'played', label: 'Reproducidas' },
];

const COOLDOWN_PRESETS = [0, 30, 60, 120, 300];

export default function AdminScreen() {
  const {
    queue,
    settings,
    isAdminUnlocked,
    unlockAdmin,
    lockAdmin,
    createAdminSong,
    updateSong,
    deleteSong,
    reorderSong,
    clearQueue,
    launchSongInBrowser,
    updateSettings,
    resetClientCooldown,
  } = useKaraoke();

  const [filter, setFilter] = useState<FilterTab>('all');
  const [search, setSearch] = useState('');
  const [showSettings, setShowSettings] = useState(false);

  const [modalVisible, setModalVisible] = useState(false);
  const [editingSong, setEditingSong] = useState<SongDto | null>(null);

  const [cooldownInput, setCooldownInput] = useState(String(settings.cooldownSeconds));
  const [browserDraft, setBrowserDraft] = useState<BrowserType>(settings.preferredBrowser);
  const [newPinInput, setNewPinInput] = useState('');

  const handleToggleSettings = () => {
    setShowSettings((prev) => {
      const next = !prev;
      if (next) {
        setCooldownInput(String(settings.cooldownSeconds));
        setBrowserDraft(settings.preferredBrowser);
      }
      return next;
    });
  };

  const filteredSongs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return queue.filter((song) => {
      if (filter !== 'all' && song.status !== filter) {
        return false;
      }
      if (!q) {
        return true;
      }
      return (
        song.title.toLowerCase().includes(q) ||
        song.artist.toLowerCase().includes(q) ||
        song.requestedBy.toLowerCase().includes(q)
      );
    });
  }, [queue, filter, search]);

  if (!isAdminUnlocked) {
    return <AdminPinGate onUnlock={unlockAdmin} />;
  }

  const handleOpenCreate = () => {
    setEditingSong(null);
    setModalVisible(true);
  };

  const handleOpenEdit = (song: SongDto) => {
    setEditingSong(song);
    setModalVisible(true);
  };

  const handleSubmitForm = async (values: {
    title: string;
    artist: string;
    requestedBy: string;
    youtubeQuery?: string;
    status?: SongStatus;
  }) => {
    if (editingSong) {
      await updateSong({
        id: editingSong.id,
        title: values.title,
        artist: values.artist,
        requestedBy: values.requestedBy,
        youtubeQuery: values.youtubeQuery,
        status: values.status,
      });
    } else {
      await createAdminSong({
        title: values.title,
        artist: values.artist,
        requestedBy: values.requestedBy,
      });
    }
  };

  const handleDelete = (song: SongDto) => {
    Alert.alert('Eliminar canción', `¿Seguro que deseas borrar "${song.title}"?`, [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Eliminar',
        style: 'destructive',
        onPress: () => {
          deleteSong(song.id).catch((err) => {
            Alert.alert('Error', err instanceof Error ? err.message : 'No se pudo eliminar.');
          });
        },
      },
    ]);
  };

  const handleClear = (scope: 'played' | 'all') => {
    const label = scope === 'all' ? 'toda la lista' : 'las canciones ya reproducidas';
    Alert.alert('Confirmar limpieza', `¿Deseas eliminar ${label}?`, [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Confirmar',
        style: 'destructive',
        onPress: () => {
          clearQueue(scope).catch(() => {});
        },
      },
    ]);
  };

  const handleLaunchBrowser = async (song: SongDto) => {
    try {
      const res = await launchSongInBrowser(song.id, browserDraft, true);
      if (!res.launched || res.fallbackUsed) {
        Alert.alert('Navegador', res.message);
      }
    } catch (err) {
      Alert.alert('Error', err instanceof Error ? err.message : 'No se pudo abrir YouTube.');
    }
  };

  const handleCycleStatus = async (song: SongDto) => {
    const next: SongStatus =
      song.status === 'queued' ? 'playing' : song.status === 'playing' ? 'played' : 'queued';
    await updateSong({ id: song.id, status: next });
  };

  const handleSaveSettings = async () => {
    const parsedSeconds = Number(cooldownInput);
    if (Number.isNaN(parsedSeconds)) {
      Alert.alert('Valor inválido', 'Ingresa un número válido de segundos.');
      return;
    }

    try {
      await updateSettings({
        cooldownSeconds: parsedSeconds,
        preferredBrowser: browserDraft,
        adminPin: newPinInput.trim() ? newPinInput.trim() : undefined,
      });
      setNewPinInput('');
      Alert.alert('Guardado', 'Configuración actualizada correctamente.');
    } catch (err) {
      Alert.alert('Error', err instanceof Error ? err.message : 'No se pudo guardar.');
    }
  };

  const renderSongCard = ({ item, index }: { item: SongDto; index: number }) => {
    const statusLabel =
      item.status === 'playing'
        ? 'Sonando'
        : item.status === 'played'
          ? 'Reproducida'
          : 'En Cola';

    return (
      <View style={styles.songCard}>
        <View style={styles.songTop}>
          <View style={styles.songMain}>
            <Text style={styles.songTitle}>
              #{index + 1} • {item.title}
            </Text>
            <Text style={styles.songMeta}>
              {item.artist ? `${item.artist} • ` : ''}Por: {item.requestedBy}
            </Text>
          </View>

          <Pressable onPress={() => handleCycleStatus(item)} style={styles.statusPill}>
            <Text style={styles.statusPillText}>{statusLabel}</Text>
          </Pressable>
        </View>

        <View style={styles.actionBar}>
          <Pressable onPress={() => handleLaunchBrowser(item)} style={styles.youtubeBtn}>
            <Ionicons name="logo-youtube" size={16} color={Colors.textPrimary} />
            <Text style={styles.youtubeBtnText}>Abrir ({browserDraft})</Text>
          </Pressable>

          <View style={styles.iconActions}>
            <Pressable
              onPress={() => reorderSong(item.id, 'up')}
              style={styles.iconBtn}
              accessibilityLabel="Subir"
            >
              <Ionicons name="chevron-up" size={18} color={Colors.textPrimary} />
            </Pressable>
            <Pressable
              onPress={() => reorderSong(item.id, 'down')}
              style={styles.iconBtn}
              accessibilityLabel="Bajar"
            >
              <Ionicons name="chevron-down" size={18} color={Colors.textPrimary} />
            </Pressable>
            <Pressable
              onPress={() => handleOpenEdit(item)}
              style={styles.iconBtn}
              accessibilityLabel="Editar"
            >
              <Ionicons name="create-outline" size={18} color={Colors.primary} />
            </Pressable>
            <Pressable
              onPress={() => handleDelete(item)}
              style={styles.iconBtn}
              accessibilityLabel="Eliminar"
            >
              <Ionicons name="trash-outline" size={18} color={Colors.danger} />
            </Pressable>
          </View>
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <FlatList
        data={filteredSongs}
        keyExtractor={(item) => item.id}
        renderItem={renderSongCard}
        contentContainerStyle={styles.listContent}
        keyboardShouldPersistTaps="handled"
        ListHeaderComponent={
          <View>
            <View style={styles.topRow}>
              <View>
                <Text style={styles.heading}>Panel Admin</Text>
                <Text style={styles.subheading}>CRUD completo • {queue.length} canciones</Text>
              </View>
              <View style={styles.topButtons}>
                <Pressable
                  onPress={handleToggleSettings}
                  style={[styles.chipBtn, showSettings && styles.chipBtnActive]}
                >
                  <Ionicons name="settings-outline" size={18} color={Colors.textPrimary} />
                </Pressable>
                <Pressable onPress={lockAdmin} style={styles.chipBtn}>
                  <Ionicons name="lock-closed-outline" size={18} color={Colors.warning} />
                </Pressable>
                <Pressable onPress={handleOpenCreate} style={styles.addBtn}>
                  <Ionicons name="add" size={18} color={Colors.textPrimary} />
                  <Text style={styles.addBtnText}>Nueva</Text>
                </Pressable>
              </View>
            </View>

            {showSettings ? (
              <View style={styles.settingsCard}>
                <Text style={styles.settingsTitle}>Configuración de Karaoke</Text>

                <Text style={styles.label}>Tiempo de espera del cliente (segundos)</Text>
                <View style={styles.presetsRow}>
                  {COOLDOWN_PRESETS.map((sec) => (
                    <Pressable
                      key={sec}
                      onPress={() => setCooldownInput(String(sec))}
                      style={[
                        styles.presetChip,
                        cooldownInput === String(sec) && styles.presetChipActive,
                      ]}
                    >
                      <Text style={styles.presetText}>{sec}s</Text>
                    </Pressable>
                  ))}
                </View>

                <TextInput
                  value={cooldownInput}
                  onChangeText={setCooldownInput}
                  keyboardType="number-pad"
                  placeholder="Segundos"
                  placeholderTextColor={Colors.textMuted}
                  style={styles.input}
                />

                <Text style={styles.label}>Navegador predeterminado (Safari / Chrome / Brave)</Text>
                <BrowserSelector value={browserDraft} onChange={setBrowserDraft} compact />

                <Text style={styles.label}>Nuevo PIN Admin (opcional)</Text>
                <TextInput
                  value={newPinInput}
                  onChangeText={setNewPinInput}
                  keyboardType="number-pad"
                  secureTextEntry
                  placeholder="Dejar vacío para mantener el actual"
                  placeholderTextColor={Colors.textMuted}
                  style={styles.input}
                />

                <View style={styles.settingsActions}>
                  <Pressable onPress={resetClientCooldown} style={styles.secondaryBtn}>
                    <Text style={styles.secondaryBtnText}>Reiniciar Cooldown</Text>
                  </Pressable>
                  <Pressable onPress={handleSaveSettings} style={styles.primaryBtn}>
                    <Text style={styles.primaryBtnText}>Guardar Ajustes</Text>
                  </Pressable>
                </View>
              </View>
            ) : null}

            <TextInput
              value={search}
              onChangeText={setSearch}
              placeholder="Buscar por canción, artista o cliente..."
              placeholderTextColor={Colors.textMuted}
              style={styles.searchInput}
            />

            <View style={styles.filterRow}>
              {FILTERS.map((f) => {
                const active = filter === f.id;
                return (
                  <Pressable
                    key={f.id}
                    onPress={() => setFilter(f.id)}
                    style={[styles.filterPill, active && styles.filterPillActive]}
                  >
                    <Text style={[styles.filterText, active && styles.filterTextActive]}>
                      {f.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <View style={styles.bulkRow}>
              <Pressable onPress={() => handleClear('played')} style={styles.bulkBtn}>
                <Text style={styles.bulkText}>Limpiar reproducidas</Text>
              </Pressable>
              <Pressable onPress={() => handleClear('all')} style={styles.bulkBtnDanger}>
                <Text style={styles.bulkTextDanger}>Vaciar lista</Text>
              </Pressable>
            </View>
          </View>
        }
        ListEmptyComponent={
          <View style={styles.emptyBox}>
            <Text style={styles.emptyText}>No hay canciones que coincidan con el filtro.</Text>
          </View>
        }
      />

      <SongFormModal
        key={editingSong?.id ?? (modalVisible ? 'new' : 'closed')}
        visible={modalVisible}
        editingSong={editingSong}
        onClose={() => setModalVisible(false)}
        onSubmit={handleSubmitForm}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  listContent: {
    padding: 16,
    paddingBottom: 36,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  heading: {
    color: Colors.textPrimary,
    fontSize: 24,
    fontWeight: '800',
  },
  subheading: {
    color: Colors.textSecondary,
    fontSize: 13,
    marginTop: 2,
  },
  topButtons: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
  },
  chipBtn: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    padding: 10,
  },
  chipBtnActive: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primarySoft,
  },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.primary,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  addBtnText: {
    color: Colors.textPrimary,
    fontWeight: '700',
    fontSize: 13,
  },
  settingsCard: {
    backgroundColor: Colors.surface,
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: 16,
  },
  settingsTitle: {
    color: Colors.textPrimary,
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 8,
  },
  label: {
    color: Colors.textSecondary,
    fontSize: 12,
    fontWeight: '600',
    marginTop: 10,
    marginBottom: 6,
  },
  presetsRow: {
    flexDirection: 'row',
    gap: 6,
    marginBottom: 8,
  },
  presetChip: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surfaceElevated,
    alignItems: 'center',
  },
  presetChipActive: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primarySoft,
  },
  presetText: {
    color: Colors.textPrimary,
    fontSize: 12,
    fontWeight: '600',
  },
  input: {
    backgroundColor: Colors.surfaceElevated,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: Colors.textPrimary,
    fontSize: 14,
  },
  settingsActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 14,
  },
  secondaryBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
  },
  secondaryBtnText: {
    color: Colors.textSecondary,
    fontWeight: '600',
    fontSize: 13,
  },
  primaryBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: Colors.primary,
    alignItems: 'center',
  },
  primaryBtnText: {
    color: Colors.textPrimary,
    fontWeight: '700',
    fontSize: 13,
  },
  searchInput: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 11,
    color: Colors.textPrimary,
    fontSize: 14,
    marginBottom: 10,
  },
  filterRow: {
    flexDirection: 'row',
    gap: 6,
    marginBottom: 10,
  },
  filterPill: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
  },
  filterPillActive: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primarySoft,
  },
  filterText: {
    color: Colors.textSecondary,
    fontSize: 12,
    fontWeight: '600',
  },
  filterTextActive: {
    color: Colors.textPrimary,
  },
  bulkRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 14,
  },
  bulkBtn: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 10,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
  },
  bulkText: {
    color: Colors.textSecondary,
    fontSize: 12,
    fontWeight: '600',
  },
  bulkBtnDanger: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 10,
    backgroundColor: Colors.dangerSoft,
    borderWidth: 1,
    borderColor: Colors.danger,
    alignItems: 'center',
  },
  bulkTextDanger: {
    color: Colors.danger,
    fontSize: 12,
    fontWeight: '700',
  },
  songCard: {
    backgroundColor: Colors.surface,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: 10,
  },
  songTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 10,
  },
  songMain: {
    flex: 1,
  },
  songTitle: {
    color: Colors.textPrimary,
    fontSize: 15,
    fontWeight: '700',
  },
  songMeta: {
    color: Colors.textSecondary,
    fontSize: 12,
    marginTop: 3,
  },
  statusPill: {
    backgroundColor: Colors.surfaceElevated,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  statusPillText: {
    color: Colors.textPrimary,
    fontSize: 11,
    fontWeight: '700',
  },
  actionBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  youtubeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.accent,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
  },
  youtubeBtnText: {
    color: Colors.textPrimary,
    fontSize: 12,
    fontWeight: '700',
  },
  iconActions: {
    flexDirection: 'row',
    gap: 6,
  },
  iconBtn: {
    backgroundColor: Colors.surfaceElevated,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 8,
    padding: 7,
  },
  emptyBox: {
    alignItems: 'center',
    paddingVertical: 32,
  },
  emptyText: {
    color: Colors.textMuted,
    fontSize: 14,
  },
});
