import React from 'react';
import { StyleSheet, View } from 'react-native';

import AppText from '../../../common/components/AppText';
import { colors } from '../../../common/theme/colors';
import { spacing } from '../../../common/theme/spacing';
import { TransactionHistoryItem } from '../../transaction/types/transaction.types';

interface Props {
  transactions: TransactionHistoryItem[];
}

function formatCurrency(value: number, currency: string) {
  return new Intl.NumberFormat('fr-TN', {
    style: 'currency',
    currency,
  }).format(value);
}

function formatDate(value: string) {
  return new Date(value).toLocaleDateString('fr-TN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export default function TransactionHistoryList({ transactions }: Props) {

  if (transactions.length === 0) {
    return (
      <AppText variant="muted" style={styles.empty}>
        Aucune transaction pour le moment.
      </AppText>
    );
  }

  return (
    <View style={styles.container}>

      {transactions.map(tx => {

        const isOut = tx.direction === 'OUT';
        const amountColor = isOut ? colors.danger : colors.success;
        const sign = isOut ? '-' : '+';

        return (
          <View key={tx.id} style={styles.row}>

            <View style={styles.left}>
              <AppText style={styles.label}>
                {isOut ? tx.beneficiaryFullName : 'Virement reçu'}
              </AppText>

              <AppText variant="muted" style={styles.date}>
                {formatDate(tx.transactionDate)}
              </AppText>
            </View>

            <AppText style={[styles.amount, { color: amountColor }]}>
              {sign} {formatCurrency(tx.amount, tx.currency)}
            </AppText>

          </View>
        );
      })}

    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginTop: spacing.xl,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  left: {
    flex: 1,
  },
  label: {
    fontSize: 15,
    fontWeight: '600',
  },
  date: {
    marginTop: 2,
  },
  amount: {
    fontSize: 15,
    fontWeight: '700',
  },
  empty: {
    marginTop: spacing.xl,
    textAlign: 'center',
  },
});