/** The starting buckets: they stay, so they cannot be renamed or deleted. */
const DEFAULT_NAMES = ["To review", "In review", "Shortlisted", "Ready to build", "Build", "No Build", "Rejected", "Completed"];

export const isDefaultBucketName = (name: string) => DEFAULT_NAMES.some((n) => n.toLowerCase() === name.trim().toLowerCase());
