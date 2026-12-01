import gsap from "gsap";
import { mm, reveal } from "./base";

function animate(Y, delay) {
	// Intro — on-load timeline, no ScrollTrigger. The picture is never hidden, so it paints right away.
	gsap.timeline({ delay })
		.fromTo("#intro .cs-heading",      { opacity: 0, y: Y.el   }, { opacity: 1, y: 0, duration: 0.8, ease: "power2.out" })
		.fromTo("#intro .cs-title",        { opacity: 0, y: Y.el   }, { opacity: 1, y: 0, duration: 0.8, ease: "power2.out" }, "-=0.55")
		.fromTo("#intro .cs-text",         { opacity: 0, y: Y.el   }, { opacity: 1, y: 0, duration: 0.8, ease: "power2.out" }, "-=0.55")
		.fromTo("#intro .cs-button-solid", { opacity: 0, y: Y.item }, { opacity: 1, y: 0, duration: 0.8, ease: "power2.out" }, "-=0.55");

	// Guest suite, rental suite, Not Typical
	["#suite-guest", "#suite-rental", "#typical"].forEach((section) => {
		reveal(`${section} .cs-picture`,      { y: Y.el });
		reveal(`${section} .cs-title`,        { y: Y.el });
		reveal(`${section} .cs-text`,         { y: Y.item, stagger: 0.08, duration: 0.75 });
		reveal(`${section} .cs-button-solid`, { y: Y.item });
	});

	// Gallery
	reveal("#land-gallery .cs-title",        { y: Y.el });
	reveal("#land-gallery .cs-item",         { y: Y.item, stagger: 0.1, duration: 0.75 });
	reveal("#land-gallery .cs-button-solid", { y: Y.item });

	// Process
	reveal("#how-it-works .cs-title",        { y: Y.el });
	reveal("#how-it-works .cs-picture",      { y: Y.el });
	reveal("#how-it-works .cs-li",           { y: Y.item, stagger: 0.1, duration: 0.75 });
	reveal("#how-it-works .cs-button-solid", { y: Y.item });

	// FAQ
	reveal("#faq-2294 .cs-title",       { y: Y.el });
	reveal("#faq-2294 .cs-faq-picture", { y: Y.el });
	reveal("#faq-2294 .cs-faq-item",    { y: Y.item, stagger: 0.08, duration: 0.75 });
	reveal("#faq-2294 .cs-picture",     { y: Y.el });
}

mm.add("(max-width: 767px) and (prefers-reduced-motion: no-preference)", () => animate({ el: 25, item: 20 }, 0.15));
mm.add("(min-width: 768px) and (prefers-reduced-motion: no-preference)", () => animate({ el: 40, item: 35 }, 0.25));
