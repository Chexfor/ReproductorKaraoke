import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Colors } from '../theme/colors';

interface AdminPinGateProps {
  onUnlock: (pin: string) => Promise<boolean>;
}

export function AdminPinGate({ onUnlock }: AdminPinGateProps) {
  const [pin, setPin] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);

  const handleUnlock = async () => {
    if (!pin.trim()) {
      setError('Ingresa el PIN de administrador.');
      return;
    }
    setChecking(true);
    setError(null);
    try {
      const ok = await onUnlock(pin);
      if (!ok) {
        setError('PIN incorrecto.');
      } else {
        setPin('');
      }
    } finally {
      setChecking(false);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.card}>
        <Text style={styles.title}>Modo Administrador</Text>
        <Text style={styles.subtitle}>
          Ingresa el PIN para gestionar la cola (CRUD), el navegador y el tiempo entre canciones.
        </Text>

        <TextInput
          value={pin}
          onChangeText={setPin}
          placeholder="PIN (por defecto: 1234)"
          placeholderTextColor={Colors.textMuted}
          secureTextEntry
          keyboardType="number-pad"
          maxLength={12}
          style={styles.input}
          onSubmitEditing={handleUnlock}
        />

        {error ? <Text style={styles.error}>{error}</Text> : null}

        <Pressable
          onPress={handleUnlock}
          disabled={checking}
          style={({ pressed }) => [styles.button, pressed && { opacity: 0.85 }]}
        >
          <Text style={styles.buttonText}>{checking ? 'Verificando...' : 'Desbloquear Admin'}</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    padding: 20,
    backgroundColor: Colors.background,
  },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: 20,
    padding: 24,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  title: {
    color: Colors.textPrimary,
    fontSize: 22,
    fontWeight: '700',
    marginBottom: 8,
  },
  subtitle: {
    color: Colors.textSecondary,
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 18,
  },
  input: {
    backgroundColor: Colors.surfaceElevated,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 14,
    color: Colors.textPrimary,
    fontSize: 18,
    letterSpacing: 4,
    textAlign: 'center',
  },
  error: {
    color: Colors.danger,
    fontSize: 13,
    marginTop: 10,
    textAlign: 'center',
  },
  button: {
    marginTop: 16,
    backgroundColor: Colors.primary,
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
  },
  buttonText: {
    color: Colors.textPrimary,
    fontSize: 15,
    fontWeight: '700',
  },
});
