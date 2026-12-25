import Keycloak from "keycloak-js";

let keycloakInstance;
let initialization;
let passwordSession = false;

const configuredBffUrl = import.meta.env.VITE_API_BASE_URL || "/api";
const bffBaseUrl = configuredBffUrl.replace(/\/api\/?$/, "").replace(/\/+$/, "");

function getKeycloakConfig() {
  const localConfig = import.meta.env.DEV
    ? {
        url: "http://localhost:8080",
        realm: "kyu-local",
        clientId: "kyu-local-portal",
      }
    : {};

  return {
    url: import.meta.env.VITE_KEYCLOAK_URL || localConfig.url,
    realm: import.meta.env.VITE_KEYCLOAK_REALM || localConfig.realm,
    clientId: import.meta.env.VITE_KEYCLOAK_CLIENT_ID || localConfig.clientId,
  };
}

async function readResponse(response, fallback) {
  let responseBody;
  const responseText = await response.text();
  if (responseText) {
    try {
      responseBody = JSON.parse(responseText);
    } catch (error) {
      if (response.ok) {
        throw new Error("The Student API returned an invalid response.", { cause: error });
      }
    }
  }

  if (!response.ok) {
    const title = typeof responseBody?.title === "string" ? responseBody.title : "";
    const detail = typeof responseBody?.detail === "string" ? responseBody.detail : "";
    const requestError = new Error(
      [title, detail].filter(Boolean).join(": ") || `${fallback} (${response.status}).`,
    );
    requestError.status = response.status;
    throw requestError;
  }
  return responseBody;
}

async function loadPasswordSession() {
  let response;
  try {
    response = await fetch(`${bffBaseUrl}/api/auth/session`, {
      credentials: "include",
      headers: { Accept: "application/json" },
    });
  } catch (error) {
    throw new Error("Could not reach the Student sign-in service.", { cause: error });
  }
  if (response.status === 401) {
    passwordSession = false;
    return false;
  }
  const body = await readResponse(response, "Unable to check the sign-in session");
  passwordSession = body?.authenticated === true && body?.method === "password";
  return passwordSession;
}

export async function initializeStudentAuth() {
  if (!keycloakInstance) {
    const config = getKeycloakConfig();
    if (!config.url || !config.realm || !config.clientId) {
      throw new Error("The university sign-in service is not configured.");
    }
    keycloakInstance = new Keycloak(config);
  }

  if (!initialization) {
    initialization = keycloakInstance.init({
      onLoad: "check-sso",
      pkceMethod: "S256",
      checkLoginIframe: false,
    });
  }

  const keycloakAuthenticated = await initialization;
  if (keycloakAuthenticated && keycloakInstance.authenticated) {
    return { authenticated: true, keycloak: keycloakInstance, method: "google" };
  }

  const authenticated = await loadPasswordSession();
  return {
    authenticated,
    keycloak: keycloakInstance,
    method: authenticated ? "password" : null,
  };
}

export async function startStudentSignIn(redirectUri) {
  const { keycloak } = await initializeStudentAuth();
  await keycloak.login({
    redirectUri,
    scope: "openid email profile",
    idpHint: "google",
  });
}

export async function signInStudentWithPassword(studentNumber, password) {
  let response;
  try {
    response = await fetch(`${bffBaseUrl}/api/auth/login`, {
      method: "POST",
      credentials: "include",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ studentNumber, password }),
    });
  } catch (error) {
    throw new Error("Could not reach the Student sign-in service.", { cause: error });
  }
  const body = await readResponse(response, "The student number or password is incorrect");
  passwordSession = body?.authenticated === true && body?.method === "password";
  if (!passwordSession) {
    throw new Error("The Student sign-in service did not establish a session.");
  }
}

export async function studentApiRequest(path, { method = "GET", body } = {}) {
  if (!path.startsWith("/")) {
    throw new Error("Student API paths must start with '/'.");
  }

  const auth = await initializeStudentAuth();
  if (!auth.authenticated) {
    throw new Error("Sign in with your university student account to continue.");
  }

  const headers = new Headers({ Accept: "application/json" });
  if (auth.method === "google") {
    await auth.keycloak.updateToken(30);
    if (!auth.keycloak.token) {
      throw new Error("The Student Portal access token is unavailable.");
    }
    headers.set("Authorization", `Bearer ${auth.keycloak.token}`);
  }

  const request = { method, headers, credentials: "include" };
  if (body !== undefined) {
    headers.set("Content-Type", "application/json");
    request.body = JSON.stringify(body);
  }

  let response;
  try {
    response = await fetch(`${bffBaseUrl}${path}`, request);
  } catch (error) {
    throw new Error("Could not reach the Student API. Check that the services are running.", {
      cause: error,
    });
  }

  if (response.status === 204) return null;
  const responseBody = await readResponse(response, "The Student API request failed");
  if (!responseBody || typeof responseBody !== "object" || Array.isArray(responseBody)) {
    throw new Error("The Student API returned an unexpected response shape.");
  }
  return responseBody;
}

export async function signOutStudent(redirectUri) {
  const { keycloak } = await initializeStudentAuth();
  localStorage.removeItem("clareon-current-student");

  let response;
  try {
    response = await fetch(`${bffBaseUrl}/api/auth/logout`, {
      method: "POST",
      credentials: "include",
      headers: { Accept: "application/json" },
    });
  } catch (error) {
    throw new Error("Could not reach the Student sign-out service.", { cause: error });
  }
  if (!response.ok) {
    await readResponse(response, "Student sign-out failed");
  }
  passwordSession = false;
  if (keycloak.authenticated) {
    await keycloak.logout({ redirectUri });
  } else {
    window.location.replace(redirectUri);
  }
}
