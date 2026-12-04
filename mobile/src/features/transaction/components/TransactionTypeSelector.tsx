import React from 'react';

import {
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

import {
  TransactionType,
} from '../types/transaction.types';

import {
  getTransactionTypeLabel,
} from '../utils/transactionHelpers';

interface Props {
  value: TransactionType;
  international: boolean;
  onChange: (value: TransactionType) => void;
}

const TYPES: TransactionType[] = [
  'STANDARD',
  'URGENT',
];

export default function TransactionTypeSelector({
  value,
  international,
  onChange,
}: Props) {
  if (international) {
    return (
      <View style={styles.container}>
        <Text style={styles.label}>
          Type de transaction
        </Text>

        <View style={styles.internationalBox}>
          <Text style={styles.internationalTitle}>
            Transaction internationale
          </Text>

          <Text style={styles.internationalText}>
            Le type INTERNATIONAL est appliqué
            automatiquement.
          </Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.label}>
        Type de transaction
      </Text>

      <View style={styles.row}>
        {TYPES.map(type => {
          const selected = value === type;

          return (
            <TouchableOpacity
              key={type}
              onPress={() => onChange(type)}
              style={[
                styles.option,
                selected &&
                  styles.optionSelected,
              ]}
            >
              <Text
                style={[
                  styles.optionText,
                  selected &&
                    styles.optionTextSelected,
                ]}
              >
                {getTransactionTypeLabel(type)}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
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
    marginBottom: 8,
  },

  row: {
    flexDirection: 'row',
    gap: 10,
  },

  option: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 12,
    paddingVertical: 13,
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
  },

  optionSelected: {
    borderColor: '#2563EB',
    backgroundColor: '#EFF6FF',
  },

  optionText: {
    fontWeight: '600',
    color: '#374151',
  },

  optionTextSelected: {
    color: '#2563EB',
  },

  internationalBox: {
    borderRadius: 12,
    padding: 15,
    backgroundColor: '#EFF6FF',
    borderWidth: 1,
    borderColor: '#BFDBFE',
  },

  internationalTitle: {
    color: '#1D4ED8',
    fontWeight: '800',
    fontSize: 15,
  },

  internationalText: {
    color: '#4B5563',
    marginTop: 5,
    fontSize: 13,
  },
});