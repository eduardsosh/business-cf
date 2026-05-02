function jsonResponse(body: unknown, status = 200) {
	return new Response(JSON.stringify(body), {
		status,
		headers: {
			'content-type': 'application/json; charset=utf-8',
		},
	});
}

function normalizePath(pathname: string) {
	return pathname.replace(/^\/+|\/+$/g, '');
}

export default {
	async fetch(request: Request, env: Env): Promise<Response> {
		if (request.method !== 'GET') {
			return jsonResponse({ error: 'Method not allowed' }, 405);
		}

		const url = new URL(request.url);
		const path = normalizePath(url.pathname);

		if (!path) {
			return jsonResponse({
				message: 'Use GET /{reg_code} to fetch a Latvian business by registration code.',
				example: '/LV53ZZZ41202013815',
			});
		}

		const regcode = decodeURIComponent(path);
		const query = env.uzreg_db.prepare(
			`SELECT
				_id,
				regcode,
				sepa,
				name,
				name_before_quotes,
				name_in_quotes,
				name_after_quotes,
				without_quotes,
				regtype,
				regtype_text,
				type,
				type_text,
				registered,
				terminated,
				closed,
				address,
				index_num AS "index",
				addressid,
				region,
				city,
				atvk,
				reregistration_term
			FROM businesses
			WHERE regcode = ? OR sepa = ?
			LIMIT 1`
		);
		const row = await query.bind(regcode, regcode).first();

		if (!row) {
			return jsonResponse({ error: `Business not found for regcode '${regcode}'` }, 404);
		}

		return jsonResponse(row);
	},
} satisfies ExportedHandler<Env>;
