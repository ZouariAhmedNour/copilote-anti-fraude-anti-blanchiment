import {
  StyleSheet,
} from 'react-native';

export const transactionFormStyles =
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
      fontSize: 14,
      color: '#6B7280',
      marginBottom: 25,
      lineHeight: 20,
    },

    fieldLabel: {
      fontSize: 14,
      fontWeight: '700',
      marginBottom: 7,
    },

    input: {
      borderWidth: 1,
      borderColor: '#D1D5DB',
      borderRadius: 12,
      paddingHorizontal: 14,
      paddingVertical: 13,
      backgroundColor: '#FFFFFF',
      fontSize: 15,
    },

    textArea: {
      minHeight: 100,
      textAlignVertical: 'top',
    },

    error: {
      color: '#DC2626',
      fontSize: 13,
      marginTop: 5,
    },

    button: {
      backgroundColor: '#2563EB',
      borderRadius: 14,
      paddingVertical: 16,
      alignItems: 'center',
      marginTop: 10,
    },

    buttonDisabled: {
      opacity: 0.5,
    },

    buttonText: {
      color: '#FFFFFF',
      fontSize: 16,
      fontWeight: '800',
    },

    loading: {
      marginVertical: 20,
      alignItems: 'center',
    },

    errorBox: {
      backgroundColor: '#FEF2F2',
      borderWidth: 1,
      borderColor: '#FECACA',
      borderRadius: 12,
      padding: 14,
      marginBottom: 15,
    },

    errorBoxText: {
      color: '#B91C1C',
      fontSize: 14,
      lineHeight: 20,
    },
  });