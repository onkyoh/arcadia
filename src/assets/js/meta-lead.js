// Thank-you page: fires the browser Pixel `Lead` event, using the same event ID that the
// form sent to the server, so Meta counts the lead once. Only fires right after a real
// form submission (a direct visit or a refresh has no stored ID, so nothing is sent).

try {
	const eventId = sessionStorage.getItem("arcadia_lead_event_id");
	if (eventId) {
		sessionStorage.removeItem("arcadia_lead_event_id");
		if (typeof window.fbq === "function") {
			window.fbq("track", "Lead", {}, { eventID: eventId });
		}
	}
} catch (e) {
	// Storage blocked: skip the browser event; the server event still counts the lead.
}
