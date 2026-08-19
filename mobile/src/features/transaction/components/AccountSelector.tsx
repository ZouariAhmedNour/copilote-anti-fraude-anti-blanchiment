import React from 'react';

import {
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

import {
  Account,
} from '../types/transaction.types';

import {
  formatAccountBalance,
} from '../utils/transactionHelpers';

interface Props {
  accounts: Account[];
  selectedAccountId: number | null;
  onSelect: (accountId: number) => void;
  error?: string;
}

export default function AccountSelector({
  accounts,
  selectedAccountId,
  onSelect,
  error,
}: Props) {
  return (
    <View style={styles.container}>
      <Text style={styles.label}>
        Compte source
      </Text>

      {accounts.length === 0 && (
        <View style={styles.emptyBox}>
          <Text style={styles.emptyText}>
            Aucun compte disponible.
          </Text>
        </View>
      )}

      {accounts.map(account => {
        const selected =
          account.id === selectedAccountId;

        const disabled =
          account.status !== 'ACTIVE';

        return (
          <TouchableOpacity
            key={account.id}
            disabled={disabled}
            onPress={() => onSelect(account.id)}
            style={[
              styles.accountCard,
              selected &&
                styles.accountCardSelected,
              disabled &&
                styles.accountCardDisabled,
            ]}
          >
            <View style={styles.accountHeader}>
              <Text style={styles.currency}>
                {account.currency}
              </Text>

              <Text
                style={[
                  styles.status,
                  disabled &&
                    styles.statusDisabled,
                ]}
              >
                {account.status}
              </Text>
            </View>

            <Text style={styles.accountNumber}>
              {account.accountNumber}
            </Text>

            <Text style={styles.balance}>
              Solde :{' '}
              {formatAccountBalance(account)}
            </Text>

            {selected && (
              <Text style={styles.selectedText}>
                ✓ Compte sélectionné
              </Text>
            )}
          </TouchableOpacity>
        );
      })}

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
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 10,
  },

  accountCard: {
    borderWidth: 1,
    borderColor: '#D9DDE3',
    borderRadius: 14,
    padding: 16,
    marginBottom: 10,
    backgroundColor: '#FFFFFF',
  },

  accountCardSelected: {
    borderColor: '#2563EB',
    borderWidth: 2,
    backgroundColor: '#EFF6FF',
  },

  accountCardDisabled: {
    opacity: 0.5,
  },

  accountHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },

  currency: {
    fontSize: 18,
    fontWeight: '800',
  },

  status: {
    fontSize: 12,
    fontWeight: '700',
  },

  statusDisabled: {
    color: '#DC2626',
  },

  accountNumber: {
    fontSize: 15,
    marginTop: 8,
    letterSpacing: 0.5,
  },

  balance: {
    fontSize: 14,
    marginTop: 8,
    color: '#4B5563',
  },

  selectedText: {
    marginTop: 10,
    color: '#2563EB',
    fontWeight: '700',
  },

  emptyBox: {
    padding: 16,
    borderRadius: 12,
    backgroundColor: '#F3F4F6',
  },

  emptyText: {
    color: '#6B7280',
  },

  error: {
    color: '#DC2626',
    fontSize: 13,
    marginTop: 6,
  },
});