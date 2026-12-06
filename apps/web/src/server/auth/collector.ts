export const isAuthorizedCollector = (
	userId: string | null | undefined,
	allowlist: string | null | undefined,
): boolean => {
	if (!userId || !allowlist) return false;

	return allowlist
		.split(",")
		.map((id) => id.trim())
		.filter(Boolean)
		.includes(userId);
};
