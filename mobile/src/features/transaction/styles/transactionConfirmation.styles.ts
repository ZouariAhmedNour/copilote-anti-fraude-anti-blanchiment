import {
  StyleSheet,
} from 'react-native';

export const transactionConfirmationStyles =
  StyleSheet.create({
    safeArea: {
      flex: 1,
      backgroundColor: '#F8FAFC',
    },

    container: {
      padding: 20,
      paddingBottom: 40,
    },

    title: {
      fontSize: 26,
      fontWeight: '800',
      color: '#111827',
      marginBottom: 5,
    },

    subtitle: {
      color: '#6B7280',
      fontSize: 14,
      marginBottom: 20,
      lineHeight: 20,
    },

    button: {
      backgroundColor: '#2563EB',
      borderRadius: 14,
      paddingVertical: 16,
      alignItems: 'center',
      marginTop: 20,
    },

    secondaryButton: {
      backgroundColor: '#FFFFFF',
      borderWidth: 1,
      borderColor: '#D1D5DB',
      borderRadius: 14,
      paddingVertical: 16,
      alignItems: 'center',
      marginTop: 10,
    },

    buttonText: {
      color: '#FFFFFF',
      fontSize: 16,
      fontWeight: '800',
    },

    secondaryButtonText: {
      color: '#374151',
      fontSize: 16,
      fontWeight: '700',
    },

    warningBox: {
      backgroundColor: '#FFFBEB',
      borderWidth: 1,
      borderColor: '#FDE68A',
      borderRadius: 12,
      padding: 14,
      marginTop: 15,
    },

    warningText: {
      color: '#92400E',
      lineHeight: 20,
      fontSize: 13,
    },

    errorBox: {
      backgroundColor: '#FEF2F2',
      borderWidth: 1,
      borderColor: '#FECACA',
      borderRadius: 12,
      padding: 14,
      marginTop: 15,
    },

    errorText: {
      color: '#B91C1C',
      lineHeight: 20,
    },
  });