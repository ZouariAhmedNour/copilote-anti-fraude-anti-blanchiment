import React from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import {
  TransactionRequest,
  TransactionResponse,
} from "../features/transaction/types/transaction.types";

import LoginScreen from "../features/auth/screens/LoginScreen";
import HomeScreen from "../features/home/screens/HomeScreen";
import CreateTransactionScreen from "../features/transaction/screens/CreateTransactionScreen";
import TransactionConfirmationScreen from "../features/transaction/screens/TransactionConfirmationScreen";
import TransactionResultScreen from "../features/transaction/screens/TransactionResultScreen";


export type RootStackParamList = {
  Login: undefined;

  Home: undefined;

  NewTransaction: undefined;

   // On transporte la REQUÊTE, pas la transaction : elle n'existe pas encore
  TransactionConfirmation: {
    request: TransactionRequest;
    accountNumber: string;
  };

  TransactionResult: {
    transaction: TransactionResponse;
  };
};

const Stack = createNativeStackNavigator<RootStackParamList>();

export default function AppNavigator() {
  return (
    <Stack.Navigator initialRouteName="Login">

      <Stack.Screen
        name="Login"
        component={LoginScreen}
        options={{
          headerShown: false,
        }}
      />

      <Stack.Screen
        name="Home"
        component={HomeScreen}
        options={{
          headerShown: false,
        }}
      />

      <Stack.Screen
        name="NewTransaction"
        component={CreateTransactionScreen}
        options={{
          title: "Nouvelle transaction",
          headerBackTitle: "Retour",
        }}
      />

      <Stack.Screen
        name="TransactionConfirmation"
        component={TransactionConfirmationScreen}
        options={{
          title: "Confirmation",
        }}
      />

      <Stack.Screen
        name="TransactionResult"
        component={TransactionResultScreen}
        options={{
          headerShown: false,
          gestureEnabled: false,
        }}
      />

    </Stack.Navigator>
  );
}