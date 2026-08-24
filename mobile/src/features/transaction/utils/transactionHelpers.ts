import {
  Account,
  AccountCurrency,
  TransactionFormData,
  TransactionType,
} from '../types/transaction.types';

/**
 * Formulaire initial
 */
export const EMPTY_TRANSACTION_FORM: TransactionFormData = {
  sourceAccountId: null,

  beneficiaryRib: '',
  beneficiaryCountry: '',
  beneficiaryFullName: '',
  beneficiaryBankName: '',
  swiftCode: '',

  amount: '',

  currency: null,

  motif: '',

  type: 'STANDARD',
};

/**
 * Nettoyage du montant saisi
 *
 * Exemples :
 * "100abc" -> "100"
 * "100,50" -> "100.50"
 * "100.50" -> "100.50"
 */
export function sanitizeAmount(value: string): string {
  let sanitized = value.replace(',', '.');

  // Garder uniquement chiffres et point
  sanitized = sanitized.replace(/[^0-9.]/g, '');

  // Éviter plusieurs points
  const parts = sanitized.split('.');

  if (parts.length > 2) {
    sanitized =
      parts[0] + '.' + parts.slice(1).join('');
  }

  return sanitized;
}

/**
 * Format monétaire
 */
export function formatMoney(
  amount: number,
  currency: AccountCurrency,
): string {
  if (!Number.isFinite(amount)) {
    return '-';
  }

  return new Intl.NumberFormat('fr-TN', {
    style: 'currency',
    currency,
  }).format(amount);
}

/**
 * Format du solde d'un compte
 */
export function formatAccountBalance(
  account: Account,
): string {
  return formatMoney(
    Number(account.balance),
    account.currency,
  );
}

/**
 * Label lisible du type de transaction
 */
export function getTransactionTypeLabel(
  type: TransactionType,
): string {
  switch (type) {
    case 'STANDARD':
      return 'Virement standard';

    case 'URGENT':
      return 'Virement urgent';

    case 'INTERNATIONAL':
      return 'Virement international';

    default:
      return type;
  }
}

/**
 * Vérifie si le pays est la Tunisie
 */
export function isTunisia(
  country: string,
): boolean {
  const normalized =
    country.trim().toLowerCase();

  return (
    normalized === 'tunisie' ||
    normalized === 'tunisia' ||
    normalized === 'tn'
  );
}

/**
 * Détermine si la transaction est internationale
 */
export function isInternationalTransaction(
  country: string,
): boolean {
  if (!country.trim()) {
    return false;
  }

  return !isTunisia(country);
}

/**
 * Normalisation du SWIFT / BIC
 */
export function normalizeSwift(
  swift: string,
): string {
  return swift
    .trim()
    .toUpperCase();
}

/**
 * Validation basique SWIFT / BIC
 *
 * 8 caractères :
 * DEUTDEFF
 *
 * ou 11 :
 * DEUTDEFF500
 */
export function isValidSwift(
  swift: string,
): boolean {
  const normalized =
    normalizeSwift(swift);

  return /^[A-Z]{6}[A-Z0-9]{2}([A-Z0-9]{3})?$/.test(
    normalized,
  );
}

