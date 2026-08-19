import React from 'react';

import {
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

interface Props {
  value: string;
  visible: boolean;
  error?: string;
  onChange: (value: string) => void;
}

export default function SwiftInput({
  value,
  visible,
  error,
  onChange,
}: Props) {
  if (!visible) {
    return null;
  }

  return (
    <View style={styles.container}>
      <Text style={styles.label}>
        SWIFT / BIC
      </Text>

      <TextInput
        value={value}
        onChangeText={text =>
          onChange(text.toUpperCase())
        }
        placeholder="Ex : DEUTDEFF"
        autoCapitalize="characters"
        maxLength={11}
        style={[
          styles.input,
          error && styles.inputError,
        ]}
      />

      <Text style={styles.helper}>
        Obligatoire pour les transactions
        internationales.
      </Text>

      {error && (
        <Text style={styles.error}>
          {error}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: 20,
  },

  label: {
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 7,
  },

  input: {
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 13,
    fontSize: 16,
    letterSpacing: 1,
    backgroundColor: '#FFFFFF',
  },

  inputError: {
    borderColor: '#DC2626',
  },

  helper: {
    marginTop: 5,
    color: '#6B7280',
    fontSize: 12,
  },

  error: {
    color: '#DC2626',
    fontSize: 13,
    marginTop: 5,
  },
});