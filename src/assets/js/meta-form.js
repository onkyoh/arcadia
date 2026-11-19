// Contact form: prepares the data Meta needs to match the browser Pixel `Lead`
// event with the server-side Conversions API event (netlify/functions/submission-created.js).

const form = document.getElementById("cs-form-717");

function getCookie(name) {
	const match = document.cookie.match(new RegExp("(?:^|; )" + name + "=([^;]*)"));
	return match ? decodeURIComponent(match[1]) : "";
}

// If the Pixel hasn't written an _fbc cookie yet, rebuild it from the fbclid in the URL.
function getFbc() {
	const cookie = getCookie("_fbc");
	if (cookie) return cookie;
	const fbclid = new URLSearchParams(window.location.search).get("fbclid");
	return fbclid ? `fb.1.${Date.now()}.${fbclid}` : "";
}

function newEventId() {
	if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
	return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

if (form) {
	form.addEventListener("submit", () => {
		const eventId = newEventId();
		form.elements["event_id"].value = eventId;
		form.elements["fbp"].value = getCookie("_fbp");
		form.elements["fbc"].value = getFbc();

		// The thank-you page reads this to fire the browser Pixel `Lead` with the same ID.
		try {
			sessionStorage.setItem("arcadia_lead_event_id", eventId);
		} catch (e) {
			// Storage blocked: the server event still goes through, just without deduplication.
		}
	});
}
