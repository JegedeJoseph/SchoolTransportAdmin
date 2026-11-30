import {
	env,
	createExecutionContext,
	waitOnExecutionContext,
	SELF,
} from "cloudflare:test";

import {
	describe,
	it,
	expect,
	afterEach,
	beforeAll,
	beforeEach,
} from "vitest";

import {
	createLocalJWKSet,
	exportJWK,
	generateKeyPair,
	SignJWT,
} from "jose";

import worker, {
	createSchoolTransportWorker,
} from "../src/index";

const IncomingRequest = Request<unknown, IncomingRequestCfProperties>;

const FIREBASE_PROJECT_ID = "composed-amulet-516017-h8";

const FIREBASE_ISSUER =
	`https://securetoken.google.com/${FIREBASE_PROJECT_ID}`;

const TEST_UID = "test-authorised-admin";

let testWorker: ReturnType<typeof createSchoolTransportWorker>;
let privateKey: CryptoKey;
let attackerPrivateKey: CryptoKey;

let accountLookupResponse: unknown;
let accountLookupHttpStatus: number;
let accountLookupThrows: boolean;

const mockFirebaseFetch: typeof fetch = async () => {
	if (accountLookupThrows) {
		throw new Error("Simulated Firebase network failure");
	}

	return new Response(
		JSON.stringify(accountLookupResponse),
		{
			status: accountLookupHttpStatus,
			headers: {
				"Content-Type": "application/json",
			},
		}
	);
};

beforeAll(async () => {
	const keyPair = await generateKeyPair("RS256");

	privateKey = keyPair.privateKey;
	const attackerKeyPair = await generateKeyPair("RS256");
	attackerPrivateKey = attackerKeyPair.privateKey;

	const publicJwk = await exportJWK(keyPair.publicKey);

	const localJwks = createLocalJWKSet({
		keys: [
			{
				...publicJwk,
				kid: "test-signing-key",
				use: "sig",
				alg: "RS256",
			},
		],
	});

	testWorker = createSchoolTransportWorker(
		localJwks,
		mockFirebaseFetch
	);
});

async function createTestToken(
	uid: string,
	issuer = FIREBASE_ISSUER,
	audience = FIREBASE_PROJECT_ID,
	expiresAt = Math.floor(Date.now() / 1000) + 300,
	signingKey: CryptoKey = privateKey,
	authTime: number | null = Math.floor(Date.now() / 1000)
): Promise<string> {
	const payload: Record<string, unknown> = {};

	if (authTime !== null) {
		payload.auth_time = authTime;
	}
	return new SignJWT(payload)
		.setProtectedHeader({
			alg: "RS256",
			kid: "test-signing-key",
		})
		.setIssuer(issuer)
		.setAudience(audience)
		.setSubject(uid)
		.setIssuedAt()
		.setExpirationTime(expiresAt)
		.sign(signingKey);
}

describe("School Transport API", () => {
	beforeEach(() => {
		env.FIREBASE_WEB_API_KEY = "test-web-api-key";

		accountLookupResponse = {
			users: [
				{
					localId: TEST_UID,
					disabled: false,
					validSince: "0",
				},
			],
		};

		accountLookupHttpStatus = 200;
		accountLookupThrows = false;
	});

	afterEach(() => {
		env.ADMIN_UID_ROLES = "";
		env.FIREBASE_WEB_API_KEY = "";
	});

	it("returns 404 for an unknown route", async () => {
		const request = new IncomingRequest("https://example.com/");
		const ctx = createExecutionContext();

		const response = await worker.fetch(request, env, ctx);
		await waitOnExecutionContext(ctx);

		expect(response.status).toBe(404);
		expect(await response.json()).toEqual({
			error: "Not found.",
		});
	});

	it("returns 401 when authentication is missing", async () => {
		env.ADMIN_UID_ROLES = JSON.stringify({
			testUid: "OWNER_ADMIN",
		});

		const request = new IncomingRequest(
			"https://example.com/api/me"
		);
		const ctx = createExecutionContext();

		const response = await worker.fetch(request, env, ctx);
		await waitOnExecutionContext(ctx);

		expect(response.status).toBe(401);
		expect(await response.json()).toEqual({
			error: "Authentication required.",
		});
	});

	it("returns 405 for an unsupported HTTP method", async () => {
		const request = new IncomingRequest(
			"https://example.com/api/me",
			{ method: "POST" }
		);
		const ctx = createExecutionContext();

		const response = await worker.fetch(request, env, ctx);
		await waitOnExecutionContext(ctx);

		expect(response.status).toBe(405);
		expect(await response.json()).toEqual({
			error: "Method not allowed.",
		});
	});

	it("rejects an unapproved browser origin", async () => {
		const request = new IncomingRequest(
			"https://example.com/api/me",
			{
				headers: {
					Origin: "https://untrusted.example",
				},
			}
		);
		const ctx = createExecutionContext();

		const response = await worker.fetch(request, env, ctx);
		await waitOnExecutionContext(ctx);

		expect(response.status).toBe(403);
		expect(await response.json()).toEqual({
			error: "Origin not allowed.",
		});
	});

	it("returns 503 when administrator configuration is missing", async () => {
		env.ADMIN_UID_ROLES = "";

		const request = new IncomingRequest(
			"https://example.com/api/me"
		);
		const ctx = createExecutionContext();

		const response = await worker.fetch(request, env, ctx);
		await waitOnExecutionContext(ctx);

		expect(response.status).toBe(503);
		expect(await response.json()).toEqual({
			error: "Server authentication is not configured.",
		});
	});

	it("returns 503 when administrator configuration is invalid", async () => {
		env.ADMIN_UID_ROLES = JSON.stringify({
			testUid: "SUPER_ADMIN",
		});

		const request = new IncomingRequest(
			"https://example.com/api/me"
		);
		const ctx = createExecutionContext();

		const response = await worker.fetch(request, env, ctx);
		await waitOnExecutionContext(ctx);

		expect(response.status).toBe(503);
		expect(await response.json()).toEqual({
			error: "Server authorization is misconfigured.",
		});
	});

	it("returns 401 for an invalid Firebase token", async () => {
		env.ADMIN_UID_ROLES = JSON.stringify({
			testUid: "OWNER_ADMIN",
		});

		const request = new IncomingRequest(
			"https://example.com/api/me",
			{
				headers: {
					Authorization: "Bearer invalid-token",
				},
			}
		);
		const ctx = createExecutionContext();

		const response = await worker.fetch(request, env, ctx);
		await waitOnExecutionContext(ctx);

		expect(response.status).toBe(401);
		expect(await response.json()).toEqual({
			error: "Invalid or expired authentication token.",
		});
	});

	it("handles the integration test for an unknown route", async () => {
		const response = await SELF.fetch("https://example.com/");

		expect(response.status).toBe(404);
		expect(await response.json()).toEqual({
			error: "Not found.",
		});
	});

	it("accepts a valid token from an authorised administrator", async () => {
		env.ADMIN_UID_ROLES = JSON.stringify({
			[TEST_UID]: "OWNER_ADMIN",
		});

		const token = await createTestToken(TEST_UID);

		const request = new Request(
			"https://example.com/api/me",
			{
				headers: {
					Authorization: `Bearer ${token}`,
				},
			}
		);

		const response = await testWorker.fetch(request, env);

		expect(response.status).toBe(200);
		expect(await response.json()).toEqual({
			authenticated: true,
			uid: TEST_UID,
			role: "OWNER_ADMIN",
		});
	});

	it("rejects a Firebase token with no auth_time claim", async () => {
		env.ADMIN_UID_ROLES = JSON.stringify({
			[TEST_UID]: "OWNER_ADMIN",
		});

		const token = await createTestToken(
			TEST_UID,
			FIREBASE_ISSUER,
			FIREBASE_PROJECT_ID,
			Math.floor(Date.now() / 1000) + 300,
			privateKey,
			null,
		);

		const request = new Request(
			"https://example.com/api/me",
			{
				headers: {
					Authorization: `Bearer ${token}`,
				},
			}
		);

		const response = await testWorker.fetch(request, env);

		expect(response.status).toBe(401);
	});

	it("rejects a Firebase token with a future auth_time beyond clock skew", async () => {
		env.ADMIN_UID_ROLES = JSON.stringify({
			[TEST_UID]: "OWNER_ADMIN",
		});

		const token = await createTestToken(
			TEST_UID,
			FIREBASE_ISSUER,
			FIREBASE_PROJECT_ID,
			Math.floor(Date.now() / 1000) + 300,
			privateKey,
			Math.floor(Date.now() / 1000) + 600
		);

		const request = new Request(
			"https://example.com/api/me",
			{
				headers: {
					Authorization: `Bearer ${token}`,
				},
			}
		);

		const response = await testWorker.fetch(request, env);

		expect(response.status).toBe(401);
	});

	it("accepts a Firebase token with a valid auth_time", async () => {
		env.ADMIN_UID_ROLES = JSON.stringify({
			[TEST_UID]: "OWNER_ADMIN",
		});

		const token = await createTestToken(TEST_UID);

		const request = new Request(
			"https://example.com/api/me",
			{
				headers: {
					Authorization: `Bearer ${token}`,
				},
			}
		);

		const response = await testWorker.fetch(request, env);

		expect(response.status).toBe(200);
	});

	it("rejects a valid token from an unapproved administrator", async () => {
		env.ADMIN_UID_ROLES = JSON.stringify({
			"another-admin": "ADMIN",
		});

		const token = await createTestToken("unapproved-user");

		const request = new Request(
			"https://example.com/api/me",
			{
				headers: {
					Authorization: `Bearer ${token}`,
				},
			}
		);

		const response = await testWorker.fetch(request, env);

		expect(response.status).toBe(403);
		expect(await response.json()).toEqual({
			error: "Your account is not authorised.",
		});
	});

	it("rejects a token with the wrong Firebase audience", async () => {
		env.ADMIN_UID_ROLES = JSON.stringify({
			[TEST_UID]: "OWNER_ADMIN",
		});

		const token = await createTestToken(
			TEST_UID,
			FIREBASE_ISSUER,
			"incorrect-project"
		);

		const request = new Request(
			"https://example.com/api/me",
			{
				headers: {
					Authorization: `Bearer ${token}`,
				},
			}
		);

		const response = await testWorker.fetch(request, env);

		expect(response.status).toBe(401);
	});

	it("rejects a token with the wrong Firebase issuer", async () => {
		env.ADMIN_UID_ROLES = JSON.stringify({
			[TEST_UID]: "OWNER_ADMIN",
		});

		const token = await createTestToken(
			TEST_UID,
			"https://attacker.example",
			FIREBASE_PROJECT_ID
		);

		const request = new Request(
			"https://example.com/api/me",
			{
				headers: {
					Authorization: `Bearer ${token}`,
				},
			}
		);

		const response = await testWorker.fetch(request, env);

		expect(response.status).toBe(401);
	});

	it("rejects an expired Firebase token", async () => {
		env.ADMIN_UID_ROLES = JSON.stringify({
			[TEST_UID]: "OWNER_ADMIN",
		});

		const expiredToken = await createTestToken(
			TEST_UID,
			FIREBASE_ISSUER,
			FIREBASE_PROJECT_ID,
			Math.floor(Date.now() / 1000) - 60
		);

		const request = new Request(
			"https://example.com/api/me",
			{
				headers: {
					Authorization: `Bearer ${expiredToken}`,
				},
			}
		);

		const response = await testWorker.fetch(request, env);

		expect(response.status).toBe(401);
		expect(await response.json()).toEqual({
			error: "Invalid or expired authentication token.",
		});
	});

	it("rejects a Firebase token signed with an unauthorised key", async () => {
		env.ADMIN_UID_ROLES = JSON.stringify({
			[TEST_UID]: "OWNER_ADMIN",
		});

		const forgedToken = await createTestToken(
			TEST_UID,
			FIREBASE_ISSUER,
			FIREBASE_PROJECT_ID,
			Math.floor(Date.now() / 1000) + 300,
			attackerPrivateKey
		);

		const request = new Request(
			"https://example.com/api/me",
			{
				headers: {
					Authorization: `Bearer ${forgedToken}`,
				},
			}
		);

		const response = await testWorker.fetch(request, env);

		expect(response.status).toBe(401);
		expect(await response.json()).toEqual({
			error: "Invalid or expired authentication token.",
		});
	});

	it("rejects a disabled Firebase account", async () => {
		env.ADMIN_UID_ROLES = JSON.stringify({
			[TEST_UID]: "OWNER_ADMIN",
		});

		accountLookupResponse = {
			users: [
				{
					localId: TEST_UID,
					disabled: true,
					validSince: "0",
				},
			],
		};

		const token = await createTestToken(TEST_UID);

		const response = await testWorker.fetch(
			new Request("https://example.com/api/me", {
				headers: { Authorization: `Bearer ${token}` },
			}),
			env
		);

		expect(response.status).toBe(401);
	});

	it("rejects a revoked Firebase session", async () => {
		env.ADMIN_UID_ROLES = JSON.stringify({
			[TEST_UID]: "OWNER_ADMIN",
		});

		const now = Math.floor(Date.now() / 1000);

		accountLookupResponse = {
			users: [
				{
					localId: TEST_UID,
					disabled: false,
					validSince: String(now - 30),
				},
			],
		};

		const token = await createTestToken(
			TEST_UID,
			FIREBASE_ISSUER,
			FIREBASE_PROJECT_ID,
			now + 300,
			privateKey,
			now - 60
		);

		const response = await testWorker.fetch(
			new Request("https://example.com/api/me", {
				headers: { Authorization: `Bearer ${token}` },
			}),
			env
		);

		expect(response.status).toBe(401);
	});

	it("returns 503 when Firebase account verification fails", async () => {
		env.ADMIN_UID_ROLES = JSON.stringify({
			[TEST_UID]: "OWNER_ADMIN",
		});

		accountLookupThrows = true;

		const token = await createTestToken(TEST_UID);

		const response = await testWorker.fetch(
			new Request("https://example.com/api/me", {
				headers: { Authorization: `Bearer ${token}` },
			}),
			env
		);

		expect(response.status).toBe(503);
	});

	it("returns 503 when the Firebase API key is missing", async () => {
		env.ADMIN_UID_ROLES = JSON.stringify({
			[TEST_UID]: "OWNER_ADMIN",
		});

		env.FIREBASE_WEB_API_KEY = "";

		const token = await createTestToken(TEST_UID);

		const response = await testWorker.fetch(
			new Request("https://example.com/api/me", {
				headers: { Authorization: `Bearer ${token}` },
			}),
			env
		);

		expect(response.status).toBe(503);
	});

	it("accepts an authorised administrator when validSince is omitted (Google Sign-In default)", async () => {
		env.ADMIN_UID_ROLES = JSON.stringify({
			[TEST_UID]: "TECH_MAINTENANCE",
		});

		accountLookupResponse = {
			users: [
				{
					localId: TEST_UID,
					disabled: false,
				},
			],
		};

		const token = await createTestToken(TEST_UID);

		const response = await testWorker.fetch(
			new Request("https://example.com/api/me", {
				headers: { Authorization: `Bearer ${token}` },
			}),
			env
		);

		expect(response.status).toBe(200);
		expect(await response.json()).toEqual({
			authenticated: true,
			uid: TEST_UID,
			role: "TECH_MAINTENANCE",
		});
	});

	it("accepts an authorised administrator when disabled is omitted by Firebase", async () => {
		env.ADMIN_UID_ROLES = JSON.stringify({
			[TEST_UID]: "ADMIN",
		});

		accountLookupResponse = {
			users: [
				{
					localId: TEST_UID,
					validSince: "0",
				},
			],
		};

		const token = await createTestToken(TEST_UID);

		const response = await testWorker.fetch(
			new Request("https://example.com/api/me", {
				headers: { Authorization: `Bearer ${token}` },
			}),
			env
		);

		expect(response.status).toBe(200);
		expect(await response.json()).toEqual({
			authenticated: true,
			uid: TEST_UID,
			role: "ADMIN",
		});
	});

	it("accepts an authorised administrator when both validSince and disabled are omitted", async () => {
		env.ADMIN_UID_ROLES = JSON.stringify({
			[TEST_UID]: "OWNER_ADMIN",
		});

		accountLookupResponse = {
			users: [
				{
					localId: TEST_UID,
				},
			],
		};

		const token = await createTestToken(TEST_UID);

		const response = await testWorker.fetch(
			new Request("https://example.com/api/me", {
				headers: { Authorization: `Bearer ${token}` },
			}),
			env
		);

		expect(response.status).toBe(200);
		expect(await response.json()).toEqual({
			authenticated: true,
			uid: TEST_UID,
			role: "OWNER_ADMIN",
		});
	});

	it("rejects an administrator when Firebase returns USER_DISABLED error", async () => {
		env.ADMIN_UID_ROLES = JSON.stringify({
			[TEST_UID]: "OWNER_ADMIN",
		});

		accountLookupHttpStatus = 400;
		accountLookupResponse = {
			error: {
				message: "USER_DISABLED",
			},
		};

		const token = await createTestToken(TEST_UID);

		const response = await testWorker.fetch(
			new Request("https://example.com/api/me", {
				headers: { Authorization: `Bearer ${token}` },
			}),
			env
		);

		expect(response.status).toBe(401);
		expect(await response.json()).toEqual({
			error: "Account is disabled or authentication has been revoked.",
		});
	});

	it("rejects an administrator when Firebase returns an empty users array", async () => {
		env.ADMIN_UID_ROLES = JSON.stringify({
			[TEST_UID]: "OWNER_ADMIN",
		});

		accountLookupResponse = {
			users: [],
		};

		const token = await createTestToken(TEST_UID);

		const response = await testWorker.fetch(
			new Request("https://example.com/api/me", {
				headers: { Authorization: `Bearer ${token}` },
			}),
			env
		);

		expect(response.status).toBe(401);
		expect(await response.json()).toEqual({
			error: "Account is disabled or authentication has been revoked.",
		});
	});

	it("returns 503 when validSince is present but malformed", async () => {
		env.ADMIN_UID_ROLES = JSON.stringify({
			[TEST_UID]: "OWNER_ADMIN",
		});

		accountLookupResponse = {
			users: [
				{
					localId: TEST_UID,
					validSince: "not-a-number",
				},
			],
		};

		const token = await createTestToken(TEST_UID);

		const response = await testWorker.fetch(
			new Request("https://example.com/api/me", {
				headers: { Authorization: `Bearer ${token}` },
			}),
			env
		);

		expect(response.status).toBe(503);
	});
});
