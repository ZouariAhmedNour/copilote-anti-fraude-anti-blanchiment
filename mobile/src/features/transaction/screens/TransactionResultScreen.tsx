import React from 'react';

import {
  SafeAreaView,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

import {
  TransactionResponse,
} from '../types/transaction.types';

import {
  formatMoney,
} from '../utils/transactionHelpers';

import {
  transactionResultStyles as styles,
} from '../styles/transactionResult.styles';

interface Props {
  navigation: any;
  route: {
    params: {
      transaction: TransactionResponse;
    };
  };
}

export default function TransactionResultScreen({
  navigation,
  route,
}: Props) {
  const {
    transaction,
  } = route.params;

  const completed =
    transaction.status === 'COMPLETED';

  return (
    <SafeAreaView
      style={styles.safeArea}
    >
      <ScrollView
        contentContainerStyle={
          styles.container
        }
      >
        <View style={styles.icon}>
          <Text style={styles.iconText}>
            {completed ? '✓' : '!'}
          </Text>
        </View>

        <Text style={styles.title}>
          {completed
            ? 'Virement effectué'
            : 'Transaction traitée'}
        </Text>

        <Text style={styles.subtitle}>
          Votre transaction a été
          enregistrée avec succès.
        </Text>

        <View style={styles.card}>
          <ResultRow
            label="Référence"
            value={transaction.reference}
            reference
          />

          <ResultRow
            label="Statut"
            value={transaction.status}
            status
          />

          <ResultRow
            label="Montant"
            value={formatMoney(
              Number(transaction.amount),
              transaction.currency,
            )}
          />

          <ResultRow
            label="Bénéficiaire"
            value={
              transaction.beneficiaryFullName
            }
          />

          <ResultRow
            label="Compte bénéficiaire"
            value={
              transaction.beneficiaryRib
            }
          />

          <ResultRow
            label="Pays"
            value={
              transaction.beneficiaryCountry
            }
          />

          {transaction.swiftCode && (
            <ResultRow
              label="SWIFT / BIC"
              value={
                transaction.swiftCode
              }
            />
          )}

          <ResultRow
            label="Motif"
            value={
              transaction.motif
            }
          />
        </View>

        <TouchableOpacity
          onPress={() =>
            navigation.popToTop()
          }
          style={styles.button}
        >
          <Text style={styles.buttonText}>
            Terminé
          </Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

interface ResultRowProps {
  label: string;
  value: string;
  reference?: boolean;
  status?: boolean;
}

function ResultRow({
  label,
  value,
  reference,
  status,
}: ResultRowProps) {
  return (
    <View style={styles.row}>
      <Text style={styles.label}>
        {label}
      </Text>

      <Text
        style={[
          styles.value,
          reference &&
            styles.reference,
          status &&
            styles.status,
        ]}
      >
        {value}
      </Text>
    </View>
  );
}