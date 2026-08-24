import React from "react";
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

import { useCreateTransaction } from "../hooks/useCreateTransaction";
import { getErrorMessage } from "../../../common/utils/errorHandler";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { RootStackParamList } from "../../../naviagtion/AppNavigator";


type Props = NativeStackScreenProps<
  RootStackParamList,
  "TransactionConfirmation"
>;

export default function TransactionConfirmationScreen({
  navigation,
  route,
}: Props) {
  const { request, accountNumber } = route.params;

  const createTransaction = useCreateTransaction();

  const handleConfirm = async () => {
    try {
      const transaction = await createTransaction.mutateAsync(request);

      // replace : le retour ne doit pas ramener sur la confirmation
      navigation.replace("TransactionResult", { transaction });

    } catch (error) {
      Alert.alert("Erreur", getErrorMessage(error));
    }
  };

  const handleCancel = () => {
    navigation.goBack();
  };

  return (
  <View style={styles.container}>
    {/* Header */}
    <View style={styles.header}>
      <TouchableOpacity onPress={handleCancel} style={styles.backButton}>
        <Text style={styles.backButtonText}>‹</Text>
      </TouchableOpacity>

      <Text style={styles.headerTitle}>Confirmation</Text>

      <View style={styles.headerPlaceholder} />
    </View>

    {/* Content */}
    <ScrollView
      style={styles.content}
      contentContainerStyle={styles.contentContainer}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.iconContainer}>
        <Text style={styles.icon}>✓</Text>
      </View>

      <Text style={styles.title}>Confirmer la transaction</Text>

      <Text style={styles.subtitle}>
        Vérifiez les informations avant de confirmer.
      </Text>

      {/* Transaction information */}
      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Détails de la transaction</Text>

        <View style={styles.row}>
          <Text style={styles.label}>Compte à débiter</Text>
          <Text style={styles.value}>{accountNumber}</Text>
        </View>

        {Object.entries(request)
          .filter(([key]) => key !== "sourceAccountId")
          .map(([key, value]) => (
            <View style={styles.row} key={key}>
              <Text style={styles.label}>{formatLabel(key)}</Text>
              <Text style={styles.value}>{formatValue(value)}</Text>
            </View>
          ))}
      </View>

      {/* Buttons */}
      <View style={styles.buttonsContainer}>
        <TouchableOpacity
          style={styles.cancelButton}
          onPress={handleCancel}
          disabled={createTransaction.isPending}
        >
          <Text style={styles.cancelButtonText}>Annuler</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.confirmButton,
            createTransaction.isPending && { opacity: 0.6 },
          ]}
          onPress={handleConfirm}
          disabled={createTransaction.isPending}
        >
          {createTransaction.isPending ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.confirmButtonText}>Confirmer</Text>
          )}
        </TouchableOpacity>
      </View>
    </ScrollView>
  </View>
);
}

/**
 * Transforme un nom de propriété technique
 * en texte plus lisible.
 *
 * Exemple :
 * "accountNumber" -> "Account Number"
 */
function formatLabel(value: string): string {
  return value
    .replace(/([A-Z])/g, " $1")
    .replace(/^./, (letter) => letter.toUpperCase());
}

/**
 * Transforme les valeurs complexes en texte.
 */
function formatValue(value: unknown): string {
  if (value === null || value === undefined) {
    return "-";
  }

  if (typeof value === "object") {
    return JSON.stringify(value);
  }

  return String(value);
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F8F9FA",
  },

  header: {
    height: 60,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    backgroundColor: "#FFFFFF",
    borderBottomWidth: 1,
    borderBottomColor: "#E5E7EB",
  },

  backButton: {
    width: 40,
    height: 40,
    justifyContent: "center",
    alignItems: "center",
  },

  backButtonText: {
    fontSize: 36,
    color: "#111827",
    fontWeight: "300",
  },

  headerTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: "#111827",
  },

  headerPlaceholder: {
    width: 40,
  },

 content: {
  flex: 1,
},

contentContainer: {
  padding: 20,
  paddingBottom: 40,
},

  iconContainer: {
    width: 70,
    height: 70,
    borderRadius: 35,
    backgroundColor: "#E8F5E9",
    justifyContent: "center",
    alignItems: "center",
    alignSelf: "center",
    marginTop: 20,
    marginBottom: 20,
  },

  icon: {
    fontSize: 36,
    color: "#2E7D32",
    fontWeight: "bold",
  },

  title: {
    fontSize: 24,
    fontWeight: "700",
    color: "#111827",
    textAlign: "center",
    marginBottom: 8,
  },

  subtitle: {
    fontSize: 15,
    color: "#6B7280",
    textAlign: "center",
    marginBottom: 30,
  },

  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    padding: 18,
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.08,
    shadowRadius: 5,
    elevation: 3,
  },

  sectionTitle: {
    fontSize: 17,
    fontWeight: "700",
    color: "#111827",
    marginBottom: 16,
  },

  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: "#F3F4F6",
  },

  label: {
    flex: 1,
    fontSize: 14,
    color: "#6B7280",
  },

  value: {
    flex: 1,
    fontSize: 14,
    color: "#111827",
    fontWeight: "500",
    textAlign: "right",
  },

  buttonsContainer: {
    flexDirection: "row",
    gap: 12,
    marginTop: 30,
  },

  cancelButton: {
    flex: 1,
    height: 50,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#D1D5DB",
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
  },

  cancelButtonText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#374151",
  },

  confirmButton: {
    flex: 1,
    height: 50,
    borderRadius: 10,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#2563EB",
  },

  confirmButtonText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#FFFFFF",
  },
});