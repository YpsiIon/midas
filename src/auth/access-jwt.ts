/**
 * Cloudflare Access JWT validation — interface.
 *
 * Expected behaviour:
 *  1. Reject if the header is missing.
 *  2. Fetch (and cache) the JWKS from `${teamDomain}/cdn-cgi/access/certs`.
 *  3. Verify the RS256 signature with WebCrypto using the key matching `kid`.
 *  4. Check `iss === teamDomain`, `aud` contains the expected audience, `exp` in the future.
 *
 * Web app and /api/intake use different Access applications, so the caller
 * passes the audience that applies to the route.
 */
export async function verifyAccessJwt(
  token: string | null,
  teamDomain: string,
  audience: string,
): Promise<boolean> {
  if (!token) return false;
  // Reference build: implementation intentionally omitted.
  void teamDomain;
  void audience;
  throw new Error("verifyAccessJwt: implement before deploying");
}
