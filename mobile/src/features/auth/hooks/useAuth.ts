import * as WebBrowser from "expo-web-browser";
import * as AuthSession from "expo-auth-session";
import { keycloakConfig } from "../api/keycloack";


WebBrowser.maybeCompleteAuthSession();

export function useAuth() {
  const discovery =
    AuthSession.useAutoDiscovery(
      keycloakConfig.issuer
    );

  const redirectUri = AuthSession.makeRedirectUri({
    scheme: "mobile",
    path: "auth/callback",
  });

  const [request, response, promptAsync] =
    AuthSession.useAuthRequest(
      {
        clientId: keycloakConfig.clientId,

        redirectUri,

        scopes: [
          "openid",
          "profile",
          "email",
        ],

        responseType:
          AuthSession.ResponseType.Code,

        usePKCE: true,
      },
      discovery
    );

  return {
    request,
    response,
    promptAsync,
    discovery,
    redirectUri,
  };
}