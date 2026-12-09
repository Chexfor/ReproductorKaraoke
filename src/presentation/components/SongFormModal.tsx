import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SongDto } from '../../application/dtos/KaraokeDtos';
import { SongStatus } from '../../domain/value-objects/SongStatus';
import { Colors } from '../theme/colors';

interface SongFormModalProps {
  visible: boolean;
  editingSong: SongDto | null;
  onClose: () => void;
  onSubmit: (values: {
    title: string;
    artist: string;
    requestedBy: string;
    youtubeQuery?: string;
    status?: SongStatus;
  }) => Promise<void>;
}

const STATUS_OPTIONS: { id: SongStatus; label: string }[] = [
  { id: 'queued', label: 'En Cola' },
  { id: 'playing', label: 'Sonando' },
  { id: 'played', label: 'Reproducida' },
];

export function SongFormModal({
  visible,
  editingSong,
  onClose,
  onSubmit,
}: SongFormModalProps) {
  const [title, setTitle] = useState(editingSong?.title ?? '');
  const [artist, setArtist] = useState(editingSong?.artist ?? '');
  const [requestedBy, setRequestedBy] = useState(editingSong?.requestedBy ?? 'Admin');
  const [youtubeQuery, setYoutubeQuery] = useState(editingSong?.youtubeQuery ?? '');
  const [status, setStatus] = useState<SongStatus>(editingSong?.status ?? 'queued');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    if (!title.trim()) {
      setError('El título de la canción es obligatorio.');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await onSubmit({
        title: title.trim(),
        artist: artist.trim(),
        requestedBy: requestedBy.trim() || 'Admin',
        youtubeQuery: editingSong ? youtubeQuery.trim() : undefined,
        status: editingSong ? status : undefined,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo guardar la canción.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.backdrop}
      >
        <View style={styles.sheet}>
          <ScrollView keyboardShouldPersistTaps="handled">
            <Text style={styles.heading}>
              {editingSong ? 'Editar Canción' : 'Agregar Canción (Admin)'}
            </Text>

            <Text style={styles.fieldLabel}>Título *</Text>
            <TextInput
              value={title}
              onChangeText={setTitle}
              placeholder="Ej. Bohemian Rhapsody"
              placeholderTextColor={Colors.textMuted}
              style={styles.input}
            />

            <Text style={styles.fieldLabel}>Artista</Text>
            <TextInput
              value={artist}
              onChangeText={setArtist}
              placeholder="Ej. Queen"
              placeholderTextColor={Colors.textMuted}
              style={styles.input}
            />

            <Text style={styles.fieldLabel}>Solicitado por</Text>
            <TextInput
              value={requestedBy}
              onChangeText={setRequestedBy}
              placeholder="Ej. Mesa 4 / Admin"
              placeholderTextColor={Colors.textMuted}
              style={styles.input}
            />

            {editingSong ? (
              <>
                <Text style={styles.fieldLabel}>Búsqueda en YouTube</Text>
                <TextInput
                  value={youtubeQuery}
                  onChangeText={setYoutubeQuery}
                  placeholder="Query para YouTube"
                  placeholderTextColor={Colors.textMuted}
                  style={styles.input}
                />

                <Text style={styles.fieldLabel}>Estado</Text>
                <View style={styles.statusRow}>
                  {STATUS_OPTIONS.map((opt) => {
                    const active = status === opt.id;
                    return (
                      <Pressable
                        key={opt.id}
                        onPress={() => setStatus(opt.id)}
                        style={[styles.statusChip, active && styles.statusChipActive]}
                      >
                        <Text style={[styles.statusText, active && styles.statusTextActive]}>
                          {opt.label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </>
            ) : null}

            {error ? <Text style={styles.errorText}>{error}</Text> : null}

            <View style={styles.actions}>
              <Pressable onPress={onClose} style={styles.cancelBtn}>
                <Text style={styles.cancelText}>Cancelar</Text>
              </Pressable>
              <Pressable
                onPress={handleSave}
                disabled={saving}
                style={[styles.saveBtn, saving && styles.disabled]}
              >
                <Text style={styles.saveText}>{saving ? 'Guardando...' : 'Guardar'}</Text>
              </Pressable>
            </View>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0, 0, 0, 0.72)',
  },
  sheet: {
    backgroundColor: Colors.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    borderTopWidth: 1,
    borderColor: Colors.border,
    maxHeight: '88%',
  },
  heading: {
    color: Colors.textPrimary,
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 16,
  },
  fieldLabel: {
    color: Colors.textSecondary,
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 6,
    marginTop: 10,
  },
  input: {
    backgroundColor: Colors.surfaceElevated,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    color: Colors.textPrimary,
    fontSize: 15,
  },
  statusRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 4,
  },
  statusChip: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surfaceElevated,
    alignItems: 'center',
  },
  statusChipActive: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primarySoft,
  },
  statusText: {
    color: Colors.textSecondary,
    fontSize: 12,
    fontWeight: '600',
  },
  statusTextActive: {
    color: Colors.textPrimary,
  },
  errorText: {
    color: Colors.danger,
    fontSize: 13,
    marginTop: 12,
  },
  actions: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 20,
    marginBottom: 8,
  },
  cancelBtn: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
  },
  cancelText: {
    color: Colors.textSecondary,
    fontWeight: '600',
  },
  saveBtn: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    backgroundColor: Colors.primary,
    alignItems: 'center',
  },
  saveText: {
    color: Colors.textPrimary,
    fontWeight: '700',
  },
  disabled: {
    opacity: 0.6,
  },
});
