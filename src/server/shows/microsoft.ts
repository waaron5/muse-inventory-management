import "server-only";
import { ClientAssertionCredential } from "@azure/identity";
import { exchangeVercelOidcToken, getContext } from "@vercel/oidc";
import { type GraphGet, readShowsList, type ShowsListConfig } from "./graph";

export type MicrosoftConfig = ShowsListConfig & { tenantId: string; clientId: string };

// Microsoft trusts Vercel's token for this audience through the app's
// federated credential, so there's no secret to renew (ADR 0018).
const AUDIENCE = "api://AzureADTokenExchange";
const GRAPH_SCOPE = "https://graph.microsoft.com/.default";

/** Reads Muse's Shows list as the Muse Inventory app, signed in with Vercel OIDC. */
export async function readFromMicrosoft(config: MicrosoftConfig) {
  const credential = credentialFor(config);
  const get: GraphGet = async (url) => {
    const { token } = await signIn(credential);
    const response = await fetch(url, { headers: { authorization: `Bearer ${token}`, accept: "application/json" } });
    if (!response.ok) {
      throw new Error(`Microsoft Graph answered ${response.status} for ${new URL(url).pathname}: ${(await response.text()).slice(0, 500)}`);
    }
    return response.json();
  };
  return readShowsList(config, get);
}

// Vercel puts its OIDC token on each request, but Next runs a cached refresh
// apart from the request it started in, where the header can't be read. So
// the request hands the token over first, and the refresh exchanges it.
let handedOver: string | undefined;

/** Keeps this request's Vercel OIDC token for the refresh it may start. */
export function keepRequestOidcToken() {
  const token = getContext().headers?.["x-vercel-oidc-token"];
  if (token) handedOver = token;
}

async function vercelAssertion() {
  const token = getContext().headers?.["x-vercel-oidc-token"] ?? handedOver ?? process.env.VERCEL_OIDC_TOKEN;
  if (!token) throw new Error("No Vercel OIDC token to sign in to Microsoft with");
  return exchangeVercelOidcToken({ token, audience: AUDIENCE });
}

// One credential, which keeps Microsoft's token until it's near expiry. The
// config comes from the environment, so it's the same for every refresh.
let credential: ClientAssertionCredential | undefined;

function credentialFor({ tenantId, clientId }: MicrosoftConfig) {
  credential ??= new ClientAssertionCredential(tenantId, clientId, vercelAssertion);
  return credential;
}

// AADSTS70021, no matching federated credential, can come back for a moment
// while a fresh token's issuer is checked; it's worth a couple more tries.
async function signIn(credential: ClientAssertionCredential) {
  for (let attempt = 1; ; attempt++) {
    try {
      return await credential.getToken(GRAPH_SCOPE);
    } catch (error) {
      if (attempt >= 3 || !String(error).includes("AADSTS70021")) throw error;
      await new Promise((resolve) => setTimeout(resolve, 1000 * attempt));
    }
  }
}
