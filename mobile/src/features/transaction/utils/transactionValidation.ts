import {
  AccountCurrency,
  TransactionFormData,
  TransactionFormErrors,
  TransactionRequest,
} from '../types/transaction.types';

import {
  isInternationalTransaction,
} from './transactionHelpers';

/**
 * Validation du formulaire
 */
export function validateTransactionForm(
  form: TransactionFormData,
  accountCurrency?: AccountCurrency,
): TransactionFormErrors {

  const errors: TransactionFormErrors = {};

  // ============================================================
  // COMPTE SOURCE
  // ============================================================

  if (form.sourceAccountId === null) {

    errors.sourceAccountId =
      'Veuillez sélectionner un compte source.';
  }

  // ============================================================
  // BÉNÉFICIAIRE
  // ============================================================

  if (!form.beneficiaryRib.trim()) {

    errors.beneficiaryRib =
      'Le RIB / IBAN du bénéficiaire est obligatoire.';

  } else if (
    form.beneficiaryRib.trim().length > 34
  ) {

    errors.beneficiaryRib =
      'Le RIB / IBAN ne doit pas dépasser 34 caractères.';
  }

  // ============================================================
  // PAYS
  // ============================================================

  if (!form.beneficiaryCountry.trim()) {

    errors.beneficiaryCountry =
      'Le pays du bénéficiaire est obligatoire.';

  } else if (
    form.beneficiaryCountry.trim().length > 100
  ) {

    errors.beneficiaryCountry =
      'Le pays ne doit pas dépasser 100 caractères.';
  }

  // ============================================================
  // NOM BÉNÉFICIAIRE
  // ============================================================

  if (
    form.beneficiaryFullName.trim().length > 150
  ) {

    errors.beneficiaryFullName =
      'Le nom ne doit pas dépasser 150 caractères.';
  }

  // ============================================================
  // BANQUE
  // ============================================================

  if (
    form.beneficiaryBankName.trim().length > 150
  ) {

    errors.beneficiaryBankName =
      'Le nom de la banque ne doit pas dépasser 150 caractères.';
  }

  // ============================================================
  // MONTANT
  // ============================================================

  if (!form.amount.trim()) {

    errors.amount =
      'Le montant est obligatoire.';

  } else {

    const amount =
      Number(form.amount);

    if (
      Number.isNaN(amount) ||
      amount <= 0
    ) {

      errors.amount =
        'Le montant doit être supérieur à zéro.';
    }
  }

  // ============================================================
  // DEVISE
  // ============================================================

  if (!form.currency) {

    errors.currency =
      'La devise est obligatoire.';

  } else if (
    accountCurrency &&
    form.currency !== accountCurrency
  ) {

    errors.currency =
      `La devise doit être ${accountCurrency}.`;
  }

  // ============================================================
  // MOTIF
  // ============================================================

  if (!form.motif.trim()) {

    errors.motif =
      'Le motif est obligatoire.';

  } else if (
    form.motif.trim().length > 255
  ) {

    errors.motif =
      'Le motif ne doit pas dépasser 255 caractères.';
  }

  // ============================================================
  // TYPE
  // ============================================================

  if (!form.type) {

    errors.type =
      'Veuillez sélectionner un type de transaction.';
  }

  // ============================================================
  // INTERNATIONAL
  // ============================================================

  const international =
    form.type === 'INTERNATIONAL' ||
    isInternationalTransaction(
      form.beneficiaryCountry,
    );

  if (international) {

    if (!form.swiftCode.trim()) {

      errors.swiftCode =
        'Le SWIFT / BIC est obligatoire pour une transaction internationale.';

    } else {

      const swift =
        form.swiftCode
          .trim()
          .toUpperCase();

      const validSwift =
        /^[A-Z]{6}[A-Z0-9]{2}([A-Z0-9]{3})?$/
          .test(swift);

      if (!validSwift) {

        errors.swiftCode =
          'Le code SWIFT / BIC est invalide.';
      }
    }
  }

  return errors;
}

/**
 * Vérifie s'il existe au moins une erreur
 */
export function hasValidationErrors(
  errors: TransactionFormErrors,
): boolean {

  return Object.values(errors)
    .some(
      value =>
        value !== undefined &&
        value !== '',
    );
}

/**
 * Construction du payload envoyé au backend
 */
export function buildTransactionRequest(
  form: TransactionFormData,
): TransactionRequest {

  if (
    form.sourceAccountId === null
  ) {

    throw new Error(
      'Veuillez sélectionner un compte source.',
    );
  }

  if (!form.currency) {

    throw new Error(
      'La devise du compte source est manquante.',
    );
  }

  return {

    sourceAccountId:
      form.sourceAccountId,

    beneficiaryRib:
      form.beneficiaryRib.trim(),

    beneficiaryCountry:
      form.beneficiaryCountry.trim(),

    beneficiaryFullName:
      form.beneficiaryFullName.trim() ||
      undefined,

    beneficiaryBankName:
      form.beneficiaryBankName.trim() ||
      undefined,

    swiftCode:
      form.swiftCode.trim()
        ? form.swiftCode
            .trim()
            .toUpperCase()
        : undefined,

    amount:
      Number(form.amount),

    currency:
      form.currency,

    motif:
      form.motif.trim(),

     // Un pays étranger force le type INTERNATIONAL, sinon le backend
    // ne traiterait pas la transaction comme telle malgré le SWIFT exigé
    type: isInternationalTransaction(form.beneficiaryCountry)
      ? 'INTERNATIONAL'
      : form.type,
  };
}