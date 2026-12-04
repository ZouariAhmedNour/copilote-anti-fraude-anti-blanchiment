import React from 'react';

import {
  StyleSheet,
  Text,
  View,
} from 'react-native';

import {
  AccountCurrency,
} from '../types/transaction.types';

interface Props {
  currency: AccountCurrency | null;
  error?: string;
}

export default function CurrencySelector({
  currency,
  error,
}: Props) {
  return (
    <View style={styles.container}>
      <Text style={styles.label}>
        Devise du virement
      </Text>

      <View
        style={[
          styles.currencyBox,
          error && styles.currencyError,
        ]}
      >
        <View>
          <Text style={styles.currencyText}>
            {currency ?? 'Sélectionnez un compte'}
          </Text>

          <Text style={styles.helper}>
            La devise correspond à celle du
            compte source.
          </Text>
        </View>

        <Text style={styles.lock}>
          🔒
        </Text>
      </View>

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

  currencyBox: {
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 13,
    backgroundColor: '#F3F4F6',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },

  currencyError: {
    borderColor: '#DC2626',
  },

  currencyText: {
    fontSize: 17,
    fontWeight: '800',
  },

  helper: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 3,
  },

  lock: {
    fontSize: 18,
  },

  error: {
    color: '#DC2626',
    fontSize: 13,
    marginTop: 5,
  },
});