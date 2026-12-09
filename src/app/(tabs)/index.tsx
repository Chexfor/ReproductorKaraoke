import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import React, { useMemo, useState } from 'react';
import {
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { SongDto } from '../../application/dtos/KaraokeDtos';
import { BrowserType } from '../../domain/value-objects/BrowserType';
import { BrowserSelector } from '../../presentation/components/BrowserSelector';
import { useKaraoke } from '../../presentation/context/KaraokeContext';
import { Colors } from '../../presentation/theme/colors';

function formatSeconds(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  if (mins === 0) {
    return `${secs}s`;
  }
  return `${mins}m ${secs.toString().padStart(2, '0')}s`;
}

export default function ClientScreen() {
  const { queue, settings, cooldownStatus, enqueueSong } = useKaraoke();

  const [songQuery, setSongQuery] = useState('');
  const [artist, setArtist] = useState('');
  const [requestedBy, setRequestedBy] = useState('');
  const [selectedBrowser, setSelectedBrowser] = useState<BrowserType | null>(null);
  const [openOnEnqueue, setOpenOnEnqueue] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const activeBrowser = selectedBrowser ?? settings.preferredBrowser;

  const upcomingQueue = useMemo(
    () => queue.filter((song) => song.status !== 'played'),
    [queue]
  );

  const handleEnqueue = async () => {
    if (!songQuery.trim()) {
      Alert.alert('Falta canción', 'Escribe el nombre de la canción que deseas buscar.');
      return;
    }

    setSubmitting(true);
    try {
      const result = await enqueueSong({
        title: songQuery.trim(),
        artist: artist.trim(),
        requestedBy: requestedBy.trim() || 'Cliente',
        launchInBrowser: openOnEnqueue,
        browserOverride: activeBrowser,
      });

      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      setSongQuery('');
      setArtist('');

      if (result.launchResult && !result.launchResult.launched) {
        Alert.alert('Canción enlistada', result.launchResult.message);
      } else if (!openOnEnqueue) {
        Alert.alert('¡Listo!', `"${result.song.title}" se agregó a la cola.`);
      }
    } catch (err) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
      Alert.alert(
        'No se pudo enlistar',
        err instanceof Error ? err.message : 'Intenta nuevamente.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const renderQueueItem = ({ item, index }: { item: SongDto; index: number }) => {
    const isPlaying = item.status === 'playing';
    return (
      <View style={[styles.queueCard, isPlaying && styles.queueCardPlaying]}>
        <View style={styles.orderBadge}>
          <Text style={styles.orderText}>{index + 1}</Text>
        </View>
        <View style={styles.queueInfo}>
          <Text style={styles.songTitle} numberOfLines={1}>
            {item.title}
          </Text>
          <Text style={styles.songMeta} numberOfLines={1}>
            {item.artist ? `${item.artist} • ` : ''}Pedida por {item.requestedBy}
          </Text>
        </View>
        <View style={[styles.statusBadge, isPlaying ? styles.playingBadge : styles.queuedBadge]}>
          <Text style={[styles.statusLabel, isPlaying ? styles.playingText : styles.queuedText]}>
            {isPlaying ? 'Sonando' : 'En Cola'}
          </Text>
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <FlatList
          data={upcomingQueue}
          keyExtractor={(item) => item.id}
          renderItem={renderQueueItem}
          contentContainerStyle={styles.listContent}
          keyboardShouldPersistTaps="handled"
          ListHeaderComponent={
            <View style={styles.headerBlock}>
              <View style={styles.heroHeader}>
                <View>
                  <Text style={styles.brand}>ReproductorKaraoke</Text>
                  <Text style={styles.subtitle}>Busca y enlista tu canción en YouTube</Text>
                </View>
                <View style={styles.queueCountPill}>
                  <Ionicons name="musical-notes" size={14} color={Colors.primary} />
                  <Text style={styles.queueCountText}>{upcomingQueue.length} en cola</Text>
                </View>
              </View>

              {!cooldownStatus.canEnqueue ? (
                <View style={styles.cooldownBanner}>
                  <Ionicons name="time-outline" size={20} color={Colors.warning} />
                  <View style={styles.flex}>
                    <Text style={styles.cooldownTitle}>
                      Espera {formatSeconds(cooldownStatus.remainingSeconds)}
                    </Text>
                    <Text style={styles.cooldownSubtitle}>
                      Tiempo configurado entre canciones: {settings.cooldownSeconds}s
                    </Text>
                  </View>
                </View>
              ) : null}

              <View style={styles.formCard}>
                <Text style={styles.sectionTitle}>Buscar canción</Text>

                <Text style={styles.label}>Canción *</Text>
                <TextInput
                  value={songQuery}
                  onChangeText={setSongQuery}
                  placeholder="Ej. Música Ligera"
                  placeholderTextColor={Colors.textMuted}
                  style={styles.input}
                />

                <Text style={styles.label}>Artista (opcional)</Text>
                <TextInput
                  value={artist}
                  onChangeText={setArtist}
                  placeholder="Ej. Soda Stereo"
                  placeholderTextColor={Colors.textMuted}
                  style={styles.input}
                />

                <Text style={styles.label}>Tu nombre o mesa (opcional)</Text>
                <TextInput
                  value={requestedBy}
                  onChangeText={setRequestedBy}
                  placeholder="Ej. Carlos / Mesa 2"
                  placeholderTextColor={Colors.textMuted}
                  style={styles.input}
                />

                <Text style={styles.label}>Navegador para buscar en YouTube</Text>
                <BrowserSelector value={activeBrowser} onChange={setSelectedBrowser} compact />

                <View style={styles.switchRow}>
                  <Text style={styles.switchLabel}>Abrir YouTube al enlistar</Text>
                  <Switch
                    value={openOnEnqueue}
                    onValueChange={setOpenOnEnqueue}
                    trackColor={{ false: Colors.border, true: Colors.primary }}
                    thumbColor={Colors.textPrimary}
                  />
                </View>

                <Pressable
                  onPress={handleEnqueue}
                  disabled={!cooldownStatus.canEnqueue || submitting}
                  style={({ pressed }) => [
                    styles.submitButton,
                    (!cooldownStatus.canEnqueue || submitting) && styles.submitDisabled,
                    pressed && { opacity: 0.88 },
                  ]}
                >
                  <Ionicons name="add-circle-outline" size={20} color={Colors.textPrimary} />
                  <Text style={styles.submitText}>
                    {!cooldownStatus.canEnqueue
                      ? `Disponible en ${formatSeconds(cooldownStatus.remainingSeconds)}`
                      : submitting
                        ? 'Enlistando...'
                        : 'Enlistar Canción'}
                  </Text>
                </Pressable>
              </View>

              <Text style={styles.queueHeading}>Próximas canciones (solo lectura)</Text>
            </View>
          }
          ListEmptyComponent={
            <View style={styles.emptyBox}>
              <Ionicons name="mic-off-outline" size={32} color={Colors.textMuted} />
              <Text style={styles.emptyText}>No hay canciones en cola todavía.</Text>
            </View>
          }
        />
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  flex: {
    flex: 1,
  },
  listContent: {
    padding: 16,
    paddingBottom: 32,
  },
  headerBlock: {
    marginBottom: 8,
  },
  heroHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  brand: {
    color: Colors.textPrimary,
    fontSize: 24,
    fontWeight: '800',
  },
  subtitle: {
    color: Colors.textSecondary,
    fontSize: 13,
    marginTop: 2,
  },
  queueCountPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.primarySoft,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
  },
  queueCountText: {
    color: Colors.textPrimary,
    fontSize: 12,
    fontWeight: '700',
  },
  cooldownBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: Colors.warningSoft,
    borderColor: Colors.warning,
    borderWidth: 1,
    borderRadius: 14,
    padding: 12,
    marginBottom: 14,
  },
  cooldownTitle: {
    color: Colors.warning,
    fontSize: 14,
    fontWeight: '700',
  },
  cooldownSubtitle: {
    color: Colors.textSecondary,
    fontSize: 12,
    marginTop: 2,
  },
  formCard: {
    backgroundColor: Colors.surface,
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: 20,
  },
  sectionTitle: {
    color: Colors.textPrimary,
    fontSize: 17,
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
  input: {
    backgroundColor: Colors.surfaceElevated,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 11,
    color: Colors.textPrimary,
    fontSize: 15,
  },
  switchRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 14,
    marginBottom: 14,
  },
  switchLabel: {
    color: Colors.textSecondary,
    fontSize: 13,
    fontWeight: '600',
  },
  submitButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Colors.primary,
    borderRadius: 14,
    paddingVertical: 14,
  },
  submitDisabled: {
    backgroundColor: Colors.surfaceElevated,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  submitText: {
    color: Colors.textPrimary,
    fontSize: 15,
    fontWeight: '700',
  },
  queueHeading: {
    color: Colors.textPrimary,
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 8,
  },
  queueCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: Colors.surface,
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: 10,
  },
  queueCardPlaying: {
    borderColor: Colors.success,
  },
  orderBadge: {
    width: 30,
    height: 30,
    borderRadius: 10,
    backgroundColor: Colors.surfaceElevated,
    alignItems: 'center',
    justifyContent: 'center',
  },
  orderText: {
    color: Colors.textPrimary,
    fontWeight: '700',
    fontSize: 13,
  },
  queueInfo: {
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
    marginTop: 2,
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  queuedBadge: {
    backgroundColor: Colors.primarySoft,
  },
  playingBadge: {
    backgroundColor: Colors.successSoft,
  },
  statusLabel: {
    fontSize: 11,
    fontWeight: '700',
  },
  queuedText: {
    color: Colors.primary,
  },
  playingText: {
    color: Colors.success,
  },
  emptyBox: {
    alignItems: 'center',
    paddingVertical: 32,
    gap: 8,
  },
  emptyText: {
    color: Colors.textMuted,
    fontSize: 14,
  },
});
