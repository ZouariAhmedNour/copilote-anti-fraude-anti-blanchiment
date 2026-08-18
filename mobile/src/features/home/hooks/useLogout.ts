import { useNavigation } from "@react-navigation/native";
import { tokenStorage } from "../../../common/services/tokenStorage";

export function useLogout() {
  const navigation = useNavigation();

  const logout = async () => {
    await tokenStorage.clear();

    console.log("✅ [Auth] Déconnexion réussie");

    // @ts-expect-error navigation typing à affiner avec RootStackParamList
    navigation.reset({ index: 0, routes: [{ name: "Login" }] });
  };

  return { logout };
}