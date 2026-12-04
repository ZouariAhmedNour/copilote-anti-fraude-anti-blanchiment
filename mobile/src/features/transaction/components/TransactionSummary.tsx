import React from 'react';

import {
  StyleSheet,
  Text,
  View,
} from 'react-native';

import {
  Account,
  TransactionFormData,
} from '../types/transaction.types';

import {
  formatMoney,
  getTransactionTypeLabel,
} from '../utils/transactionHelpers';

interface Props {
  form: TransactionFormData;
  account?: Account;
}

export default function TransactionSummary({
  form,
  account,
}: Props) {
  const amount = Number(
    form.amount.replace(',', '.'),
  );

  return (
    <View style={styles.container}>
      <Text style={styles.title}>
        Résumé du virement
      </Text>

      <SummaryRow
        label="Compte source"
        value={
          account
            ? account.accountNumber
            : '-'
        }
      />

      <SummaryRow
        label="Devise"
        value={form.currency ?? '-'}
      />

      <SummaryRow
        label="Bénéficiaire"
        value={
          form.beneficiaryFullName ||
          '-'
        }
      />

      <SummaryRow
        label="Compte / IBAN"
        value={form.beneficiaryRib || '-'}
      />

      <SummaryRow
        label="Pays"
        value={
          form.beneficiaryCountry || '-'
        }
      />

      {form.swiftCode ? (
        <SummaryRow
          label="SWIFT / BIC"
          value={form.swiftCode}
        />
      ) : null}

      {form.beneficiaryBankName ? (
        <SummaryRow
          label="Banque"
          value={form.beneficiaryBankName}
        />
      ) : null}

      <SummaryRow
        label="Montant"
        value={
          form.currency && Number.isFinite(amount)
            ? formatMoney(
                amount,
                form.currency,
              )
            : '-'
        }
        highlight
      />

      <SummaryRow
        label="Type"
        value={getTransactionTypeLabel(
          form.type,
        )}
      />

      <SummaryRow
        label="Motif"
        value={form.motif || '-'}
      />
    </View>
  );
}

interface SummaryRowProps {
  label: string;
  value: string;
  highlight?: boolean;
}

function SummaryRow({
  label,
  value,
  highlight,
}: SummaryRowProps) {
  return (
    <View style={styles.row}>
      <Text style={styles.label}>
        {label}
      </Text>

      <Text
        style={[
          styles.value,
          highlight && styles.highlight,
        ]}
      >
        {value}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    padding: 16,
  },

  title: {
    fontSize: 18,
    fontWeight: '800',
    marginBottom: 15,
  },

  row: {
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
    paddingVertical: 11,
  },

  label: {
    color: '#6B7280',
    fontSize: 12,
    marginBottom: 4,
  },

  value: {
    color: '#111827',
    fontSize: 15,
    fontWeight: '600',
  },

  highlight: {
    fontSize: 20,
    color: '#2563EB',
    fontWeight: '800',
  },
});