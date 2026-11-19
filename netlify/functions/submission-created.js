// Runs automatically for every verified (non-spam) Netlify Forms submission.
// Sends a `Lead` event to the Meta Conversions API (server side), so leads are
// counted even when the browser Pixel is blocked. The event_id matches the one the
// browser Pixel sends on /thank-you/, so Meta de-duplicates the pair into one lead.
//
// Netlify environment variables:
//   META_CAPI_TOKEN        (required) Conversions API access token
//   META_PIXEL_ID          (optional) defaults to the Arcadia dataset ID below
//   META_TEST_EVENT_CODE   (optional) only while testing, from Events Manager > Test events
//   META_API_VERSION       (optional) Graph API version, defaults to v25.0

const crypto = require("crypto");

const DEFAULT_PIXEL_ID = "1529935088966817";
const DEFAULT_API_VERSION = "v25.0";
const SITE_URL = "https://arcadiamicrostructures.com";

const sha256 = (value) => crypto.createHash("sha256").update(value).digest("hex");

// Meta wants identifiers normalized before hashing. Returns undefined when empty,
// so empty fields are left out of the request instead of hashing an empty string.
const hashed = (value) => (value ? sha256(value) : undefined);

const normalizeEmail = (email) => String(email || "").trim().toLowerCase();

// Digits only, with country code. Canadian/US numbers get a leading "1".
function normalizePhone(phone) {
	const digits = String(phone || "").replace(/\D/g, "");
	if (digits.length === 10) return `1${digits}`;
	return digits;
}

function splitName(name) {
	const parts = String(name || "").trim().toLowerCase().split(/\s+/).filter(Boolean);
	if (parts.length === 0) return { first: "", last: "" };
	return { first: parts[0], last: parts.length > 1 ? parts[parts.length - 1] : "" };
}

// Lowercase, letters only (no spaces, digits or punctuation), per Meta's city format.
const normalizeCity = (city) => String(city || "").toLowerCase().replace(/[^a-zÀ-ɏ]/g, "");

const clean = (obj) => Object.fromEntries(Object.entries(obj).filter(([, v]) => v !== undefined && v !== ""));

exports.handler = async (event) => {
	try {
		const token = process.env.META_CAPI_TOKEN;
		if (!token) {
			console.warn("META_CAPI_TOKEN is not set; skipping Conversions API event.");
			return { statusCode: 200, body: "skipped" };
		}

		const { payload = {} } = JSON.parse(event.body || "{}");
		const data = payload.data || {};

		// Only the contact form is a lead.
		if (payload.form_name && payload.form_name !== "Contact Form") {
			return { statusCode: 200, body: "not the contact form" };
		}

		const { first, last } = splitName(data.name);
		const createdAt = Date.parse(payload.created_at);
		const siteUrl = (payload.site_url || SITE_URL).replace(/\/$/, "");

		const userData = clean({
			em: hashed(normalizeEmail(data.email)),
			ph: hashed(normalizePhone(data.phone)),
			fn: hashed(first),
			ln: hashed(last),
			ct: hashed(normalizeCity(data.city)),
			country: sha256("ca"),
			client_ip_address: payload.ip,
			client_user_agent: payload.user_agent,
			fbp: data.fbp,
			fbc: data.fbc,
		});

		const body = {
			data: [
				clean({
					event_name: "Lead",
					event_time: Math.floor((Number.isNaN(createdAt) ? Date.now() : createdAt) / 1000),
					event_id: data.event_id,
					action_source: "website",
					event_source_url: `${siteUrl}/thank-you/`,
					user_data: userData,
				}),
			],
		};
		if (process.env.META_TEST_EVENT_CODE) {
			body.test_event_code = process.env.META_TEST_EVENT_CODE;
		}

		const pixelId = process.env.META_PIXEL_ID || DEFAULT_PIXEL_ID;
		const version = process.env.META_API_VERSION || DEFAULT_API_VERSION;
		const response = await fetch(`https://graph.facebook.com/${version}/${pixelId}/events`, {
			method: "POST",
			headers: {
				"Content-Type": "application/json",
				Authorization: `Bearer ${token}`,
			},
			body: JSON.stringify(body),
		});

		const result = await response.text();
		if (!response.ok) {
			console.error(`Meta Conversions API error ${response.status}: ${result}`);
		} else {
			console.log(`Meta Conversions API: ${result}`);
		}
	} catch (error) {
		// Never let tracking affect the form. Log and move on.
		console.error("Meta Conversions API failed:", error);
	}

	return { statusCode: 200, body: "ok" };
};
