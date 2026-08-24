import {
  useCallback,
  useMemo,
  useState,
} from 'react';

import {
  Account,
  TransactionFormData,
  TransactionFormErrors,
} from '../types/transaction.types';

import {
  buildTransactionRequest,
  hasValidationErrors,
  validateTransactionForm,
} from '../utils/transactionValidation';

import {
  EMPTY_TRANSACTION_FORM,
  isInternationalTransaction,
  sanitizeAmount,
} from '../utils/transactionHelpers';

export function useTransactionForm(
  accounts: Account[] = [],
) {

  const [form, setForm] =
    useState<TransactionFormData>({
      ...EMPTY_TRANSACTION_FORM,
    });

  const [errors, setErrors] =
    useState<TransactionFormErrors>({});

  const [submitted, setSubmitted] =
    useState(false);

  /**
   * Compte actuellement sélectionné
   */
  const selectedAccount = useMemo(() => {

    if (form.sourceAccountId === null) {
      return undefined;
    }

    return accounts.find(
      account =>
        account.id === form.sourceAccountId,
    );

  }, [
    accounts,
    form.sourceAccountId,
  ]);

  /**
   * Transaction internationale
   */
  const international = useMemo(() => {

    return (
      form.type === 'INTERNATIONAL' ||
      isInternationalTransaction(
        form.beneficiaryCountry,
      )
    );

  }, [
    form.type,
    form.beneficiaryCountry,
  ]);

  /**
   * Modifier un champ
   */
  const updateField = useCallback(
    <K extends keyof TransactionFormData>(
      field: K,
      value: TransactionFormData[K],
    ) => {

      setForm(current => ({
        ...current,
        [field]: value,
      }));

      setErrors(current => ({
        ...current,
        [field]: undefined,
        general: undefined,
      }));
    },
    [],
  );

  /**
   * Sélectionner un compte source
   */
  const setSourceAccount = useCallback(
    (accountId: number) => {

      const account =
        accounts.find(
          item =>
            item.id === accountId,
        );

      if (!account) {
        return;
      }

      setForm(current => ({
        ...current,

        sourceAccountId:
          account.id,

        currency:
          account.currency,
      }));

      setErrors({});
    },
    [accounts],
  );

  /**
   * Modifier le montant
   */
  const setAmount = useCallback(
    (value: string) => {

      updateField(
        'amount',
        sanitizeAmount(value),
      );
    },
    [updateField],
  );

  /**
   * Modifier le type de transaction
   */
  const setTransactionType =
    useCallback(
      (
        type: TransactionFormData['type'],
      ) => {

        setForm(current => ({
          ...current,
          type,
        }));

        setErrors(current => ({
          ...current,

          type: undefined,

          swiftCode: undefined,

          general: undefined,
        }));
      },
      [],
    );

  /**
   * Validation
   */
  const validate = useCallback(() => {

    const validationErrors =
      validateTransactionForm(
        form,
        selectedAccount?.currency,
      );

    setErrors(validationErrors);

    setSubmitted(true);

    return !hasValidationErrors(
      validationErrors,
    );

  }, [
    form,
    selectedAccount,
  ]);

  /**
   * Construire la requête backend
   */
  const buildRequest = useCallback(() => {

    if (!selectedAccount) {

      throw new Error(
        'Veuillez sélectionner un compte source.',
      );
    }

    return buildTransactionRequest({

      ...form,

      sourceAccountId:
        selectedAccount.id,

      currency:
        selectedAccount.currency,
    });

  }, [
    form,
    selectedAccount,
  ]);

  /**
   * Reset formulaire
   */
  const reset = useCallback(() => {

    setForm({
      ...EMPTY_TRANSACTION_FORM,
    });

    setErrors({});

    setSubmitted(false);

  }, []);

  return {

    form,

    errors,

    submitted,

    selectedAccount,

    international,

    updateField,

    setSourceAccount,

    setAmount,

    setTransactionType,

    validate,

    buildRequest,

    reset,
  };
}