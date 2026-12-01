// Remembers, for this visit, where a visitor came from. Shared by attribution.js and meta-form.js.

export const UTM_KEYS = ["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content"];

const STORAGE_KEY = "arcadia_attribution";

export function getAttribution() {
	try {
		return JSON.parse(sessionStorage.getItem(STORAGE_KEY)) || {};
	} catch (e) {
		return {};
	}
}

export function setAttribution(attribution) {
	try {
		sessionStorage.setItem(STORAGE_KEY, JSON.stringify(attribution));
	} catch (e) {
		// Storage blocked: the form still works, the lead just has no source attached.
	}
}

// The first page of the visit sets the source. A later arrival from an ad replaces it.
export function recordArrival() {
	const params = new URLSearchParams(window.location.search);
	const fbclid = params.get("fbclid");
	const fromAd = fbclid || UTM_KEYS.some((key) => params.get(key));

	if (!fromAd && getAttribution().landing_page) return;

	const arrival = { landing_page: window.location.pathname };
	UTM_KEYS.forEach((key) => {
		if (params.get(key)) arrival[key] = params.get(key);
	});
	if (fbclid) {
		arrival.fbclid = fbclid;
		arrival.fbclid_at = Date.now();
	}
	setAttribution(arrival);
}
