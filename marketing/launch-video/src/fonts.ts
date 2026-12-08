import { continueRender, delayRender } from "remotion";

/** Hold rendering until the @fontsource faces are actually loaded. */
const handle = delayRender("Loading Anton + Barlow Condensed");

Promise.all([
	document.fonts.load('400 100px "Anton"'),
	document.fonts.load('500 100px "Barlow Condensed"'),
	document.fonts.load('600 100px "Barlow Condensed"'),
	document.fonts.load('700 100px "Barlow Condensed"'),
])
	.then(() => continueRender(handle))
	.catch((err) => {
		console.error(err);
		continueRender(handle);
	});
