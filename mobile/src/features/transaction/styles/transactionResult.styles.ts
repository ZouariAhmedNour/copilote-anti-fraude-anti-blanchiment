import {
  StyleSheet,
} from 'react-native';

export const transactionResultStyles =
  StyleSheet.create({
    safeArea: {
      flex: 1,
      backgroundColor: '#F8FAFC',
    },

    container: {
      flexGrow: 1,
      padding: 20,
      alignItems: 'center',
      justifyContent: 'center',
    },

    icon: {
      width: 80,
      height: 80,
      borderRadius: 40,
      backgroundColor: '#DCFCE7',
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 20,
    },

    iconText: {
      fontSize: 38,
      color: '#16A34A',
      fontWeight: '800',
    },

    title: {
      fontSize: 25,
      fontWeight: '800',
      color: '#111827',
      textAlign: 'center',
    },

    subtitle: {
      fontSize: 14,
      color: '#6B7280',
      textAlign: 'center',
      marginTop: 8,
      marginBottom: 25,
      lineHeight: 20,
    },

    card: {
      width: '100%',
      backgroundColor: '#FFFFFF',
      borderRadius: 16,
      padding: 18,
      borderWidth: 1,
      borderColor: '#E5E7EB',
    },

    row: {
      paddingVertical: 11,
      borderBottomWidth: 1,
      borderBottomColor: '#F0F0F0',
    },

    label: {
      color: '#6B7280',
      fontSize: 12,
      marginBottom: 4,
    },

    value: {
      color: '#111827',
      fontSize: 15,
      fontWeight: '700',
    },

    reference: {
      color: '#2563EB',
      fontSize: 15,
      fontWeight: '800',
    },

    status: {
      color: '#16A34A',
      fontWeight: '800',
    },

    button: {
      width: '100%',
      backgroundColor: '#2563EB',
      borderRadius: 14,
      paddingVertical: 16,
      alignItems: 'center',
      marginTop: 25,
    },

    buttonText: {
      color: '#FFFFFF',
      fontSize: 16,
      fontWeight: '800',
    },
  });