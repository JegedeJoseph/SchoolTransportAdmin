
import {
	createRemoteJWKSet,
	jwtVerify,
	type JWTVerifyGetKey,
} from "jose";

const FIREBASE_PROJECT_ID = "composed-amulet-516017-h8";

const FIREBASE_ISSUER =
	`https://securetoken.google.com/${FIREBASE_PROJECT_ID}`;

const FIREBASE_JWKS = createRemoteJWKSet(
	new URL(
		"https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com"
	)
);

const FIREBASE_ACCOUNT_LOOKUP_URL =
	"https://identitytoolkit.googleapis.com/v1/accounts:lookup";

const ALLOWED_ORIGINS = new Set([
	"http://localhost:3000",
	"https://composed-amulet-516017-h8.web.app",
]);

type AdminRole = "OWNER_ADMIN" | "ADMIN" | "TECH_MAINTENANCE";

declare global {
	interface Env {
		ADMIN_UID_ROLES: string;
		FIREBASE_WEB_API_KEY: string;
	}
}

interface VerifiedToken {
	uid: string;
	authTime: number;
}

type AccountStatus =
	| "valid"
	| "invalid"
	| "unavailable";

function jsonResponse(
	data: unknown,
	status: number,
	origin?: string
): Response {
	const headers = new Headers({
		"Content-Type": "application/json",
		"Cache-Control": "no-store",
		"Vary": "Origin",
	});

	if (origin && ALLOWED_ORIGINS.has(origin)) {
		headers.set("Access-Control-Allow-Origin", origin);
		headers.set("Access-Control-Allow-Methods", "GET, OPTIONS");
		headers.set(
			"Access-Control-Allow-Headers",
			"Authorization, Content-Type"
		);
	}

	return new Response(JSON.stringify(data), { status, headers });
}

function getAdminRoles(
	rawRoles: string
): Record<string, AdminRole> | null {
	try {
		const parsed: unknown = JSON.parse(rawRoles);

		if (
			typeof parsed !== "object" ||
			parsed === null ||
			Array.isArray(parsed)
		) {
			return null;
		}

		const roles = parsed as Record<string, unknown>;

		const allowedRoles = new Set<AdminRole>([
			"OWNER_ADMIN",
			"ADMIN",
			"TECH_MAINTENANCE",
		]);

		for (const [uid, role] of Object.entries(roles)) {
			if (
				!uid ||
				typeof role !== "string" ||
				!allowedRoles.has(role as AdminRole)
			) {
				return null;
			}
		}

		return roles as Record<string, AdminRole>;
	} catch {
		return null;
	}
}

async function verifyFirebaseToken(
	token: string,
	keyResolver: JWTVerifyGetKey
): Promise<VerifiedToken | null> {
	try {
		const { payload } = await jwtVerify(token, keyResolver, {
			algorithms: ["RS256"],
			audience: FIREBASE_PROJECT_ID,
			issuer: FIREBASE_ISSUER,
		});

		const now = Math.floor(Date.now() / 1000);

		if (
			typeof payload.auth_time !== "number" ||
			!Number.isInteger(payload.auth_time) ||
			payload.auth_time <= 0 ||
			payload.auth_time > now + 300
		) {
			return null;
		}

		if (
			typeof payload.sub !== "string" ||
			payload.sub.length === 0 ||
			payload.sub.length > 128
		) {
			return null;
		}

		return {
			uid: payload.sub,
			authTime: payload.auth_time,
		};
	} catch {
		return null;
	}
}

async function verifyFirebaseAccountStatus(
	token: string,
	uid: string,
	authTime: number,
	apiKey: string,
	fetchImpl: typeof fetch
): Promise<AccountStatus> {
	try {
		const response = await fetchImpl(
			`${FIREBASE_ACCOUNT_LOOKUP_URL}?key=${encodeURIComponent(apiKey)}`,
			{
				method: "POST",
				headers: {
					"Content-Type": "application/json",
				},
				body: JSON.stringify({
					idToken: token,
				}),
			}
		);

		if (!response.ok) {
			const errorBody = await response.json().catch(() => null) as {
				error?: { message?: string };
			} | null;

			const message = errorBody?.error?.message;

			if (
				message === "INVALID_ID_TOKEN" ||
				message === "USER_NOT_FOUND" ||
				message === "TOKEN_EXPIRED" ||
				message === "USER_DISABLED"
			) {
				return "invalid";
			}

			// Log only safe diagnostic information. Never log the
			// API key, ID token, or full request URL.
			console.error("Firebase account lookup failed", {
				status: response.status,
				code: message ?? "UNKNOWN_ERROR",
			});

			return "unavailable";
		}

		const data = await response.json() as {
			users?: Array<{
				localId?: unknown;
				disabled?: unknown;
				validSince?: unknown;
			}>;
		};

		if (!Array.isArray(data.users) || data.users.length !== 1) {
			if (Array.isArray(data.users) && data.users.length === 0) {
				return "invalid";
			}
			console.error("Firebase account lookup returned an unexpected user response");
			return "unavailable";
		}

		const user = data.users[0];

		if (
			user.localId !== uid ||
			(user.disabled !== undefined &&
				typeof user.disabled !== "boolean") ||
			(user.validSince !== undefined &&
				(typeof user.validSince !== "string" ||
					!/^\d+$/.test(user.validSince)))
		) {
			console.error("Firebase account lookup returned invalid account fields");
			return "unavailable";
		}

		// Firebase may omit disabled when the account is enabled.
		const disabled = user.disabled === true;

		// Firebase omits validSince when tokens have never been revoked.
		let validSince: number | null = null;
		if (user.validSince !== undefined) {
			const parsed = Number(user.validSince);

			if (!Number.isSafeInteger(parsed)) {
				return "unavailable";
			}

			validSince = parsed;
		}

		if (disabled || (validSince !== null && authTime < validSince)) {
			return "invalid";
		}

		return "valid";
	} catch {
		console.error("Firebase account lookup encountered a network or parsing error");
		return "unavailable";
	}
}

/**
 * Production uses Google's remote signing keys.
 * Tests may inject a local key resolver and mock fetch.
 */
export function createSchoolTransportWorker(
	keyResolver: JWTVerifyGetKey = FIREBASE_JWKS,
	fetchImpl: typeof fetch = fetch
) {
	return {
		async fetch(request: Request, env: Env): Promise<Response> {
			const origin = request.headers.get("Origin") ?? undefined;

			if (origin && !ALLOWED_ORIGINS.has(origin)) {
				return jsonResponse(
					{ error: "Origin not allowed." },
					403
				);
			}

			if (request.method === "OPTIONS") {
				return jsonResponse({ ok: true }, 200, origin);
			}

			const url = new URL(request.url);

			if (url.pathname !== "/api/me") {
				return jsonResponse({ error: "Not found." }, 404, origin);
			}

			if (request.method !== "GET") {
				return jsonResponse(
					{ error: "Method not allowed." },
					405,
					origin
				);
			}

			if (!env.ADMIN_UID_ROLES) {
				return jsonResponse(
					{ error: "Server authentication is not configured." },
					503,
					origin
				);
			}

			const roles = getAdminRoles(env.ADMIN_UID_ROLES);

			if (!roles) {
				return jsonResponse(
					{ error: "Server authorization is misconfigured." },
					503,
					origin
				);
			}

			const authorization = request.headers.get("Authorization");
			const match = authorization?.match(/^Bearer\s+(.+)$/i);

			if (!match) {
				return jsonResponse(
					{ error: "Authentication required." },
					401,
					origin
				);
			}

			const token = match[1];

			const verified = await verifyFirebaseToken(
				token,
				keyResolver
			);

			if (!verified) {
				return jsonResponse(
					{ error: "Invalid or expired authentication token." },
					401,
					origin
				);
			}

			const role = roles[verified.uid];

			if (!role) {
				return jsonResponse(
					{ error: "Your account is not authorised." },
					403,
					origin
				);
			}

			if (!env.FIREBASE_WEB_API_KEY) {
				return jsonResponse(
					{ error: "Firebase account verification is not configured." },
					503,
					origin
				);
			}

			const accountStatus = await verifyFirebaseAccountStatus(
				token,
				verified.uid,
				verified.authTime,
				env.FIREBASE_WEB_API_KEY,
				fetchImpl
			);

			if (accountStatus === "invalid") {
				return jsonResponse(
					{ error: "Account is disabled or authentication has been revoked." },
					401,
					origin
				);
			}

			if (accountStatus === "unavailable") {
				return jsonResponse(
					{ error: "Firebase account verification is temporarily unavailable." },
					503,
					origin
				);
			}

			return jsonResponse(
				{
					authenticated: true,
					uid: verified.uid,
					role,
				},
				200,
				origin
			);
		},
	} satisfies ExportedHandler<Env>;
}

export default createSchoolTransportWorker();
