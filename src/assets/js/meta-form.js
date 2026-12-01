// Contact form: prepares the data Meta needs to match the browser Pixel `Lead`
// event with the server-side Conversions API event (netlify/functions/submission-created.js).

import { getAttribution, UTM_KEYS } from "./attribution-store";

const form = document.getElementById("cs-form-717");

function getCookie(name) {
	const match = document.cookie.match(new RegExp("(?:^|; )" + name + "=([^;]*)"));
	return match ? decodeURIComponent(match[1]) : "";
}

// If the Pixel hasn't written an _fbc cookie, rebuild it from the fbclid the visitor arrived with.
// Ad clicks land on another page first, so the fbclid comes from attribution.js, not this page's URL.
function getFbc() {
	const cookie = getCookie("_fbc");
	if (cookie) return cookie;
	const stored = getAttribution();
	const fbclid = stored.fbclid || new URLSearchParams(window.location.search).get("fbclid");
	return fbclid ? `fb.1.${stored.fbclid_at || Date.now()}.${fbclid}` : "";
}

function newEventId() {
	if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
	return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

if (form) {
	// Arrived from a guest suite or rental suite button: tick the matching interest.
	const { interest } = getAttribution();
	form.querySelectorAll('input[name="interest"]').forEach((box) => {
		if (box.value === interest) box.checked = true;
	});

	form.addEventListener("submit", () => {
		const eventId = newEventId();
		form.elements["event_id"].value = eventId;
		form.elements["fbp"].value = getCookie("_fbp");
		form.elements["fbc"].value = getFbc();

		// Netlify: which page, button and ad this lead came from.
		const attribution = getAttribution();
		["landing_page", "cta", ...UTM_KEYS].forEach((key) => {
			form.elements[key].value = attribution[key] || "";
		});

		// The thank-you page reads this to fire the browser Pixel `Lead` with the same ID.
		try {
			sessionStorage.setItem("arcadia_lead_event_id", eventId);
		} catch (e) {
			// Storage blocked: the server event still goes through, just without deduplication.
		}
	});
}
