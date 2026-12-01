// Sitewide: keeps the ad's UTMs and fbclid for the visit, so they reach the contact form even
// though ad clicks land on another page first. Page views and UTMs themselves are Umami's job.
import { getAttribution, recordArrival, setAttribution } from "./attribution-store";

recordArrival();

// Landing page buttons: remember which one led to the form, and what it was about.
document.querySelectorAll("a[data-cta]").forEach((link) => {
	link.addEventListener("click", () => {
		const { interest, ...attribution } = getAttribution();
		attribution.cta = link.dataset.cta;
		if (link.dataset.interest) attribution.interest = link.dataset.interest;
		setAttribution(attribution);
	});
});
