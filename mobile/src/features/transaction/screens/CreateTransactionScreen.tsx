import React from 'react';

import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';

import {
  NativeStackScreenProps,
} from '@react-navigation/native-stack';

import AppText from '../../../common/components/AppText';

import {
  colors,
} from '../../../common/theme/colors';

import {
  spacing,
} from '../../../common/theme/spacing';


import {
  useTransactionAccounts,
} from '../hooks/useTransactionAccounts';

import {
  useTransactionForm,
} from '../hooks/useTransactionForm';

import {
  useCreateTransaction,
} from '../hooks/useCreateTransaction';

import {
  Account,
  TransactionType,
} from '../types/transaction.types';
import { RootStackParamList } from '../../../naviagtion/AppNavigator';

type Props =
  NativeStackScreenProps<
    RootStackParamList,
    'NewTransaction'
  >;

/**
 * Pays disponibles
 */
const COUNTRIES = [
  'Tunisie',
  'France',
  'Allemagne',
  'Italie',
  'Espagne',
  'Belgique',
  'Suisse',
  'Royaume-Uni',
  'États-Unis',
  'Canada',
  'Émirats Arabes Unis',
  'Autre',
];

/**
 * Format monnaie
 */
function formatCurrency(
  value: number,
  currency: string,
) {

  return new Intl.NumberFormat(
    'fr-TN',
    {
      style: 'currency',
      currency,
    },
  ).format(value);
}

export default function CreateTransactionScreen({
  navigation,
}: Props) {

  /**
   * Comptes du client connecté
   */
  const {
    accounts,
    loading: accountsLoading,
    error: accountsError,
  } = useTransactionAccounts();

  /**
   * Formulaire
   */
  const transactionForm =
    useTransactionForm(accounts);

  const {
    form,
    errors,
    selectedAccount,
    international,

    updateField,
    setSourceAccount,
    setAmount,
    setTransactionType,

    validate,
    buildRequest,
  } = transactionForm;

  /**
   * Mutation
   */
  const createTransaction =
    useCreateTransaction();

  /**
   * Submit
   */
  const handleContinue =
    async () => {

      const valid =
        validate();

      if (!valid) {
        return;
      }

      try {

        const request =
          buildRequest();

        const transaction =
          await createTransaction.mutateAsync(
            request,
          );

        navigation.navigate(
          'TransactionConfirmation',
          {
            transaction,
          },
        );

      } catch (error: any) {

        console.log(
          'ERREUR TRANSACTION :',
          error,
        );

        Alert.alert(
          'Erreur',
          error?.message ??
            'Impossible de créer la transaction.',
        );
      }
    };

  /**
   * Loading comptes
   */
  if (accountsLoading) {

    return (
      <View style={styles.center}>

        <ActivityIndicator
          size="large"
          color={colors.primary}
        />

        <AppText
          variant="muted"
          style={styles.loadingText}
        >
          Chargement de vos comptes...
        </AppText>

      </View>
    );
  }

  /**
   * Erreur comptes
   */
  if (accountsError) {

    return (
      <View style={styles.center}>

        <AppText
          variant="title"
          style={styles.errorTitle}
        >
          Impossible de charger vos comptes
        </AppText>

        <AppText
          variant="muted"
          style={styles.errorText}
        >
          {accountsError instanceof Error
            ? accountsError.message
            : 'Une erreur est survenue.'}
        </AppText>

      </View>
    );
  }

  /**
   * Aucun compte
   */
  if (accounts.length === 0) {

    return (
      <View style={styles.center}>

        <AppText
          variant="title"
          style={styles.errorTitle}
        >
          Aucun compte disponible
        </AppText>

        <AppText
          variant="muted"
          style={styles.errorText}
        >
          Aucun compte actif n'a été trouvé
          pour votre client.
        </AppText>

      </View>
    );
  }

  return (
    <View style={styles.screen}>

      <ScrollView
        contentContainerStyle={
          styles.content
        }
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >

        {/* ====================================================== */}
        {/* TITRE */}
        {/* ====================================================== */}

        <View style={styles.header}>

          <AppText variant="title">
            Nouvelle transaction
          </AppText>

          <AppText
            variant="muted"
            style={styles.subtitle}
          >
            Effectuez un virement vers un
            bénéficiaire.
          </AppText>

        </View>

        {/* ====================================================== */}
        {/* COMPTE SOURCE */}
        {/* ====================================================== */}

        <View style={styles.section}>

          <AppText
            variant="label"
            style={styles.sectionTitle}
          >
            Compte source
          </AppText>

          <AppText
            variant="muted"
            style={styles.helper}
          >
            Sélectionnez le compte à débiter.
          </AppText>

          <View style={styles.accountsContainer}>

            {accounts.map(
              (
                account: Account,
              ) => {

                const selected =
                  form.sourceAccountId ===
                  account.id;

                return (
                  <Pressable
                    key={account.id}
                    onPress={() =>
                      setSourceAccount(
                        account.id,
                      )
                    }
                    style={[
                      styles.accountCard,

                      selected &&
                        styles.accountCardSelected,
                    ]}
                  >

                    <View
                      style={
                        styles.accountTop
                      }
                    >

                      <View
                        style={
                          styles.radioOuter
                        }
                      >

                        {selected && (
                          <View
                            style={
                              styles.radioInner
                            }
                          />
                        )}

                      </View>

                      <View
                        style={
                          styles.accountInfo
                        }
                      >

                        <AppText
                          style={
                            styles.accountNumber
                          }
                        >
                          {account.accountNumber}
                        </AppText>

                        <AppText
                          variant="muted"
                        >
                          Compte{' '}
                          {account.type ??
                            'COURANT'}
                        </AppText>

                      </View>

                      <AppText
                        style={
                          styles.currency
                        }
                      >
                        {account.currency}
                      </AppText>

                    </View>

                    <View
                      style={
                        styles.accountBottom
                      }
                    >

                      <AppText
                        variant="muted"
                      >
                        Solde disponible
                      </AppText>

                      <AppText
                        style={
                          styles.balance
                        }
                      >
                        {formatCurrency(
                          account.balance,
                          account.currency,
                        )}
                      </AppText>

                    </View>

                  </Pressable>
                );
              },
            )}

          </View>

          {errors.sourceAccountId && (
            <AppText
              variant="muted"
              style={styles.fieldError}
            >
              {errors.sourceAccountId}
            </AppText>
          )}

        </View>

        {/* ====================================================== */}
        {/* TYPE */}
        {/* ====================================================== */}

        <View style={styles.section}>

          <AppText
            variant="label"
            style={styles.sectionTitle}
          >
            Type de transaction
          </AppText>

          <View style={styles.typeContainer}>

            {(
              [
                {
                  value: 'STANDARD',
                  label: 'Standard',
                  description:
                    'Virement normal',
                },

                {
                  value: 'URGENT',
                  label: 'Urgente',
                  description:
                    'Traitement prioritaire',
                },

                {
                  value: 'INTERNATIONAL',
                  label: 'Internationale',
                  description:
                    'Virement vers l’étranger',
                },
              ] as {
                value: TransactionType;
                label: string;
                description: string;
              }[]
            ).map(option => {

              const selected =
                form.type ===
                option.value;

              return (
                <Pressable
                  key={option.value}
                  onPress={() =>
                    setTransactionType(
                      option.value,
                    )
                  }
                  style={[
                    styles.typeCard,

                    selected &&
                      styles.typeCardSelected,
                  ]}
                >

                  <View
                    style={
                      styles.radioOuter
                    }
                  >

                    {selected && (
                      <View
                        style={
                          styles.radioInner
                        }
                      />
                    )}

                  </View>

                  <View
                    style={
                      styles.typeInfo
                    }
                  >

                    <AppText
                      style={
                        styles.typeLabel
                      }
                    >
                      {option.label}
                    </AppText>

                    <AppText
                      variant="muted"
                    >
                      {option.description}
                    </AppText>

                  </View>

                </Pressable>
              );
            })}

          </View>

        </View>

        {/* ====================================================== */}
        {/* BÉNÉFICIAIRE */}
        {/* ====================================================== */}

        <View style={styles.section}>

          <AppText
            variant="label"
            style={styles.sectionTitle}
          >
            Informations du bénéficiaire
          </AppText>

          {/* Nom */}
          <AppText
            variant="muted"
            style={styles.label}
          >
            Nom complet
          </AppText>

          <TextInput
            value={
              form.beneficiaryFullName
            }
            onChangeText={value =>
              updateField(
                'beneficiaryFullName',
                value,
              )
            }
            placeholder="Ex : Max Mustermann"
            style={styles.input}
            placeholderTextColor={
              colors.muted
            }
          />

          {errors.beneficiaryFullName && (
            <AppText
              variant="muted"
              style={styles.fieldError}
            >
              {errors.beneficiaryFullName}
            </AppText>
          )}

          {/* Pays */}
          <AppText
            variant="muted"
            style={styles.label}
          >
            Pays du bénéficiaire *
          </AppText>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={
              false
            }
            style={
              styles.countryScroll
            }
          >

            {COUNTRIES.map(country => {

              const selected =
                form.beneficiaryCountry ===
                country;

              return (
                <Pressable
                  key={country}
                  onPress={() =>
                    updateField(
                      'beneficiaryCountry',
                      country,
                    )
                  }
                  style={[
                    styles.countryChip,

                    selected &&
                      styles.countryChipSelected,
                  ]}
                >

                  <AppText
                    style={[
                      styles.countryText,

                      selected &&
                        styles.countryTextSelected,
                    ]}
                  >
                    {country}
                  </AppText>

                </Pressable>
              );
            })}

          </ScrollView>

          {errors.beneficiaryCountry && (
            <AppText
              variant="muted"
              style={styles.fieldError}
            >
              {errors.beneficiaryCountry}
            </AppText>
          )}

          {/* RIB / IBAN */}
          <AppText
            variant="muted"
            style={styles.label}
          >
            RIB / IBAN *
          </AppText>

          <TextInput
            value={
              form.beneficiaryRib
            }
            onChangeText={value =>
              updateField(
                'beneficiaryRib',
                value,
              )
            }
            placeholder={
              international
                ? 'Ex : DE89370400440532013000'
                : 'Numéro RIB / compte'
            }
            autoCapitalize="characters"
            style={styles.input}
            placeholderTextColor={
              colors.muted
            }
          />

          {errors.beneficiaryRib && (
            <AppText
              variant="muted"
              style={styles.fieldError}
            >
              {errors.beneficiaryRib}
            </AppText>
          )}

          {/* Banque */}
          <AppText
            variant="muted"
            style={styles.label}
          >
            Banque bénéficiaire
          </AppText>

          <TextInput
            value={
              form.beneficiaryBankName
            }
            onChangeText={value =>
              updateField(
                'beneficiaryBankName',
                value,
              )
            }
            placeholder="Ex : Deutsche Bank"
            style={styles.input}
            placeholderTextColor={
              colors.muted
            }
          />

          {errors.beneficiaryBankName && (
            <AppText
              variant="muted"
              style={styles.fieldError}
            >
              {errors.beneficiaryBankName}
            </AppText>
          )}

          {/* ================================================== */}
          {/* SWIFT */}
          {/* ================================================== */}

          {international && (
            <>

              <View
                style={
                  styles.internationalBox
                }
              >

                <AppText
                  style={
                    styles.internationalTitle
                  }
                >
                  Transaction internationale
                </AppText>

                <AppText
                  variant="muted"
                >
                  Le code SWIFT / BIC est
                  obligatoire pour les
                  transactions internationales.
                </AppText>

              </View>

              <AppText
                variant="muted"
                style={styles.label}
              >
                SWIFT / BIC *
              </AppText>

              <TextInput
                value={
                  form.swiftCode
                }
                onChangeText={value =>
                  updateField(
                    'swiftCode',
                    value
                      .toUpperCase(),
                  )
                }
                placeholder="Ex : DEUTDEFF"
                autoCapitalize="characters"
                maxLength={11}
                style={styles.input}
                placeholderTextColor={
                  colors.muted
                }
              />

              {errors.swiftCode && (
                <AppText
                  variant="muted"
                  style={
                    styles.fieldError
                  }
                >
                  {errors.swiftCode}
                </AppText>
              )}

            </>
          )}

        </View>

        {/* ====================================================== */}
        {/* MONTANT */}
        {/* ====================================================== */}

        <View style={styles.section}>

          <AppText
            variant="label"
            style={styles.sectionTitle}
          >
            Montant
          </AppText>

          <View
            style={
              styles.amountContainer
            }
          >

            <TextInput
              value={form.amount}
              onChangeText={
                setAmount
              }
              placeholder="0.00"
              keyboardType="decimal-pad"
              style={
                styles.amountInput
              }
              placeholderTextColor={
                colors.muted
              }
            />

            <View
              style={
                styles.currencyBadge
              }
            >

              <AppText
                style={
                  styles.currencyBadgeText
                }
              >
                {selectedAccount?.currency ??
                  '---'}
              </AppText>

            </View>

          </View>

          {selectedAccount && (
            <AppText
              variant="muted"
              style={styles.helper}
            >
              Solde disponible :{' '}
              {formatCurrency(
                selectedAccount.balance,
                selectedAccount.currency,
              )}
            </AppText>
          )}

          {errors.amount && (
            <AppText
              variant="muted"
              style={styles.fieldError}
            >
              {errors.amount}
            </AppText>
          )}

        </View>

        {/* ====================================================== */}
        {/* MOTIF */}
        {/* ====================================================== */}

        <View style={styles.section}>

          <AppText
            variant="label"
            style={styles.sectionTitle}
          >
            Motif
          </AppText>

          <TextInput
            value={form.motif}
            onChangeText={value =>
              updateField(
                'motif',
                value,
              )
            }
            placeholder="Ex : Paiement fournisseur"
            multiline
            numberOfLines={4}
            style={[
              styles.input,
              styles.motifInput,
            ]}
            placeholderTextColor={
              colors.muted
            }
          />

          {errors.motif && (
            <AppText
              variant="muted"
              style={styles.fieldError}
            >
              {errors.motif}
            </AppText>
          )}

        </View>

        {/* ====================================================== */}
        {/* ERREUR GÉNÉRALE */}
        {/* ====================================================== */}

        {errors.general && (
          <View
            style={
              styles.generalError
            }
          >

            <AppText
              variant="muted"
              style={
                styles.generalErrorText
              }
            >
              {errors.general}
            </AppText>

          </View>
        )}

        {/* ====================================================== */}
        {/* BOUTON */}
        {/* ====================================================== */}

        <Pressable
          onPress={
            handleContinue
          }
          disabled={
            createTransaction.isPending
          }
          style={[
            styles.button,

            createTransaction.isPending &&
              styles.buttonDisabled,
          ]}
        >

          {createTransaction.isPending ? (

            <ActivityIndicator
              color={colors.white}
            />

          ) : (

            <AppText
              style={
                styles.buttonText
              }
            >
              Continuer
            </AppText>

          )}

        </Pressable>

        <View
          style={
            styles.bottomSpace
          }
        />

      </ScrollView>

    </View>
  );
}

const styles = StyleSheet.create({

  screen: {
    flex: 1,
    backgroundColor:
      colors.background,
  },

  content: {
    paddingHorizontal:
      spacing.xxl,
    paddingTop:
      spacing.xl,
  },

  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal:
      spacing.xxl,
    backgroundColor:
      colors.background,
  },

  loadingText: {
    marginTop:
      spacing.md,
    textAlign: 'center',
  },

  errorTitle: {
    textAlign: 'center',
    marginBottom:
      spacing.sm,
  },

  errorText: {
    textAlign: 'center',
  },

  header: {
    marginBottom:
      spacing.xl,
  },

  subtitle: {
    marginTop:
      spacing.sm,
  },

  section: {
    marginBottom:
      spacing.xxl,
  },

  sectionTitle: {
    fontSize: 18,
    marginBottom:
      spacing.xs,
  },

  helper: {
    marginTop:
      spacing.xs,
    marginBottom:
      spacing.sm,
  },

  accountsContainer: {
    marginTop:
      spacing.md,
    gap: spacing.md,
  },

  accountCard: {
    backgroundColor:
      colors.white,
    borderRadius: 16,
    padding:
      spacing.lg,
    borderWidth: 1,
    borderColor:
      '#E5E7EB',
  },

  accountCardSelected: {
    borderWidth: 2,
    borderColor:
      colors.primary,
  },

  accountTop: {
    flexDirection: 'row',
    alignItems: 'center',
  },

  accountInfo: {
    flex: 1,
    marginLeft:
      spacing.md,
  },

  accountNumber: {
    fontSize: 15,
    fontWeight: '600',
  },

  currency: {
    fontSize: 15,
    fontWeight: '700',
  },

  accountBottom: {
    marginTop:
      spacing.lg,
    flexDirection: 'row',
    justifyContent:
      'space-between',
    alignItems: 'center',
  },

  balance: {
    fontSize: 16,
    fontWeight: '700',
  },

  radioOuter: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor:
      colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },

  radioInner: {
    width: 11,
    height: 11,
    borderRadius: 6,
    backgroundColor:
      colors.primary,
  },

  typeContainer: {
    marginTop:
      spacing.md,
    gap: spacing.sm,
  },

  typeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor:
      colors.white,
    borderRadius: 14,
    padding:
      spacing.md,
    borderWidth: 1,
    borderColor:
      '#E5E7EB',
  },

  typeCardSelected: {
    borderColor:
      colors.primary,
    borderWidth: 2,
  },

  typeInfo: {
    marginLeft:
      spacing.md,
    flex: 1,
  },

  typeLabel: {
    fontSize: 15,
    fontWeight: '600',
    marginBottom:
      3,
  },

  label: {
    marginTop:
      spacing.lg,
    marginBottom:
      spacing.xs,
  },

  input: {
    backgroundColor:
      colors.white,
    borderWidth: 1,
    borderColor:
      '#D1D5DB',
    borderRadius: 12,
    paddingHorizontal:
      spacing.md,
    paddingVertical:
      spacing.md,
    fontSize: 15,
    color:
      colors.text,
  },

  motifInput: {
    minHeight: 100,
    textAlignVertical:
      'top',
  },

  fieldError: {
    color:
      colors.danger,
    marginTop:
      spacing.xs,
  },

  countryScroll: {
    marginTop:
      spacing.sm,
  },

  countryChip: {
    backgroundColor:
      colors.white,
    borderWidth: 1,
    borderColor:
      '#D1D5DB',
    borderRadius: 20,
    paddingHorizontal:
      spacing.md,
    paddingVertical:
      spacing.sm,
    marginRight:
      spacing.sm,
  },

  countryChipSelected: {
    backgroundColor:
      colors.primary,
    borderColor:
      colors.primary,
  },

  countryText: {
    fontSize: 13,
  },

  countryTextSelected: {
    color:
      colors.white,
  },

  internationalBox: {
    marginTop:
      spacing.lg,
    padding:
      spacing.md,
    borderRadius: 12,
    backgroundColor:
      '#EEF4FF',
  },

  internationalTitle: {
    fontWeight: '700',
    marginBottom:
      spacing.xs,
  },

  amountContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor:
      colors.white,
    borderWidth: 1,
    borderColor:
      '#D1D5DB',
    borderRadius: 12,
  },

  amountInput: {
    flex: 1,
    paddingHorizontal:
      spacing.md,
    paddingVertical:
      spacing.md,
    fontSize: 20,
    color:
      colors.text,
  },

  currencyBadge: {
    paddingHorizontal:
      spacing.md,
    paddingVertical:
      spacing.sm,
    marginRight:
      spacing.sm,
    borderRadius: 8,
    backgroundColor:
      colors.primary,
  },

  currencyBadgeText: {
    color:
      colors.white,
    fontWeight: '700',
  },

  generalError: {
    backgroundColor:
      '#FEE2E2',
    borderRadius: 12,
    padding:
      spacing.md,
    marginBottom:
      spacing.lg,
  },

  generalErrorText: {
    color:
      colors.danger,
  },

  button: {
    backgroundColor:
      colors.primary,
    borderRadius: 14,
    paddingVertical:
      spacing.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },

  buttonDisabled: {
    opacity: 0.6,
  },

  buttonText: {
    color:
      colors.white,
    fontSize: 16,
    fontWeight: '700',
  },

  bottomSpace: {
    height: 50,
  },
});