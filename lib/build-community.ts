/** The Fynda Build cohort runs as a Skool community; /build markets it and links there. */

/** The community's public Skool URL (e.g. https://www.skool.com/<name>/about). */
export const SKOOL_COMMUNITY_URL: string = "https://www.skool.com/makerschool/about";

/**
 * True while the URL points to someone else's community (Maker School) as a stand-in.
 * The page then says so, so nobody joins or pays there expecting this cohort.
 * Set to false once SKOOL_COMMUNITY_URL is our own community.
 */
export const SKOOL_LINK_IS_PLACEHOLDER: boolean = true;

export type Testimonial = { quote: string; name: string; detail?: string };

/**
 * Real quotes from real members, published with their permission. The page shows an
 * "early members" message while this is empty. Never add invented or sample quotes.
 */
export const TESTIMONIALS: Testimonial[] = [];
