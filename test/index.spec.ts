import {
	env,
	createExecutionContext,
	waitOnExecutionContext,
	SELF,
} from "cloudflare:test";
import { describe, it, expect } from "vitest";
import worker from "../src/index";

// For now, you'll need to do something like this to get a correctly-typed
// `Request` to pass to `worker.fetch()`.
const IncomingRequest = Request<unknown, IncomingRequestCfProperties>;

describe("Latvia business API worker", () => {
	it("responds with a JSON business object for a known reg_code", async () => {
		const request = new IncomingRequest("https://example.com/41202013815");
		const ctx = createExecutionContext();
		const response = await worker.fetch(request, env, ctx);
		await waitOnExecutionContext(ctx);

		expect(response.status).toBe(200);
		expect(response.headers.get("content-type")).toContain("application/json");

		const body = await response.json();
		expect(body).toEqual(
			expect.objectContaining({
				regcode: "41202013815",
				sepa: "LV53ZZZ41202013815",
				name: expect.any(String),
				address: expect.any(String),
			})
		);
	});

	it("responds with 404 for an unknown reg_code", async () => {
		const request = new IncomingRequest("https://example.com/LV00000000000");
		const ctx = createExecutionContext();
		const response = await worker.fetch(request, env, ctx);
		await waitOnExecutionContext(ctx);

		expect(response.status).toBe(404);
		const body = await response.json();
		expect(body).toEqual({ error: "Business not found for regcode 'LV00000000000'" });
	});

	it("responds with usage instructions at root path", async () => {
		const response = await SELF.fetch("https://example.com/");
		expect(response.status).toBe(200);
		const body = await response.json();
		expect(body).toEqual(
			expect.objectContaining({
				message: expect.stringContaining("Use GET /{reg_code}"),
				example: expect.any(String),
			})
		);
	});
});
