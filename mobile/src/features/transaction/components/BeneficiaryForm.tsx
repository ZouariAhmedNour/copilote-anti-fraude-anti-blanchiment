import React from 'react';

import {
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

interface Props {
  rib: string;
  country: string;
  fullName: string;
  bankName: string;

  international: boolean;

  errors: {
    beneficiaryRib?: string;
    beneficiaryCountry?: string;
    beneficiaryFullName?: string;
    beneficiaryBankName?: string;
  };

  onRibChange: (value: string) => void;
  onCountryChange: (value: string) => void;
  onFullNameChange: (value: string) => void;
  onBankNameChange: (value: string) => void;
}

export default function BeneficiaryForm({
  rib,
  country,
  fullName,
  bankName,
  international,
  errors,
  onRibChange,
  onCountryChange,
  onFullNameChange,
  onBankNameChange,
}: Props) {
  return (
    <View style={styles.container}>
      <Text style={styles.sectionTitle}>
        Bénéficiaire
      </Text>

      <Text style={styles.label}>
        Numéro de compte / RIB / IBAN
      </Text>

      <TextInput
        value={rib}
        onChangeText={onRibChange}
        placeholder={
          international
            ? 'Ex : DE89370400440532013000'
            : 'Ex : 32001987654321098765'
        }
        autoCapitalize={
          international ? 'characters' : 'none'
        }
        keyboardType={
          international
            ? 'default'
            : 'numeric'
        }
        style={[
          styles.input,
          errors.beneficiaryRib &&
            styles.inputError,
        ]}
      />

      <Text style={styles.helper}>
        {international
          ? 'IBAN ou numéro de compte international'
          : 'RIB tunisien — maximum 20 chiffres'}
      </Text>

      {errors.beneficiaryRib && (
        <Text style={styles.error}>
          {errors.beneficiaryRib}
        </Text>
      )}

      <Text style={styles.label}>
        Pays
      </Text>

      <TextInput
        value={country}
        onChangeText={onCountryChange}
        placeholder="Ex : Tunisie, Allemagne..."
        style={[
          styles.input,
          errors.beneficiaryCountry &&
            styles.inputError,
        ]}
      />

      {errors.beneficiaryCountry && (
        <Text style={styles.error}>
          {errors.beneficiaryCountry}
        </Text>
      )}

      {international && (
        <>
          <Text style={styles.label}>
            Nom du bénéficiaire
          </Text>

          <TextInput
            value={fullName}
            onChangeText={onFullNameChange}
            placeholder="Nom complet"
            style={[
              styles.input,
              errors.beneficiaryFullName &&
                styles.inputError,
            ]}
          />

          {errors.beneficiaryFullName && (
            <Text style={styles.error}>
              {errors.beneficiaryFullName}
            </Text>
          )}

          <Text style={styles.label}>
            Banque bénéficiaire
          </Text>

          <TextInput
            value={bankName}
            onChangeText={onBankNameChange}
            placeholder="Ex : Deutsche Bank"
            style={[
              styles.input,
              errors.beneficiaryBankName &&
                styles.inputError,
            ]}
          />

          {errors.beneficiaryBankName && (
            <Text style={styles.error}>
              {errors.beneficiaryBankName}
            </Text>
          )}
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: 20,
  },

  sectionTitle: {
    fontSize: 18,
    fontWeight: '800',
    marginBottom: 14,
  },

  label: {
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 7,
    marginTop: 12,
  },

  input: {
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 13,
    fontSize: 15,
    backgroundColor: '#FFFFFF',
  },

  inputError: {
    borderColor: '#DC2626',
  },

  helper: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 5,
  },

  error: {
    color: '#DC2626',
    fontSize: 13,
    marginTop: 5,
  },
});