import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { BrowserType, SUPPORTED_BROWSERS } from '../../domain/value-objects/BrowserType';
import { Colors } from '../theme/colors';

interface BrowserSelectorProps {
  value: BrowserType;
  onChange: (browser: BrowserType) => void;
  compact?: boolean;
}

export function BrowserSelector({ value, onChange, compact = false }: BrowserSelectorProps) {
  return (
    <View style={styles.row}>
      {SUPPORTED_BROWSERS.map((browser) => {
        const selected = value === browser.id;
        return (
          <Pressable
            key={browser.id}
            onPress={() => onChange(browser.id)}
            style={({ pressed }) => [
              styles.pill,
              compact && styles.pillCompact,
              selected && styles.pillSelected,
              pressed && styles.pressed,
            ]}
          >
            <Text style={[styles.label, selected && styles.labelSelected]}>{browser.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: 8,
  },
  pill: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surfaceElevated,
    alignItems: 'center',
  },
  pillCompact: {
    paddingVertical: 7,
    paddingHorizontal: 10,
  },
  pillSelected: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primarySoft,
  },
  pressed: {
    opacity: 0.75,
  },
  label: {
    color: Colors.textSecondary,
    fontWeight: '600',
    fontSize: 13,
  },
  labelSelected: {
    color: Colors.textPrimary,
  },
});
