/**
 * Resolve a human-friendly display name for a user.
 *
 * Priority:
 *   1. fullName (trimmed, if non-empty)
 *   2. the local part of the email (everything before "@")
 *   3. the provided fallback
 *
 * Handles users where fullName is null OR an empty string ("").
 */
const getDisplayName = (user, fallback = 'Someone') => {
    if (!user) return fallback;

    if (typeof user.fullName === 'string' && user.fullName.trim()) {
        return user.fullName.trim();
    }

    if (typeof user.email === 'string' && user.email.includes('@')) {
        const username = user.email.split('@')[0].trim();
        if (username) return username;
    }

    return fallback;
};

module.exports = { getDisplayName };
