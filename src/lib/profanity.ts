export const BANNED_WORDS = [
    "ass", "asshole", "bitch", "bastard", "cock", "cunt", "dick", "fag", "faggot",
    "fuck", "fucker", "fucking", "nigger", "nigga", "penis", "pussy", "shit", "shitty",
    "slut", "tit", "tits", "whore", "sex", "porn", "xxx", "cum", "jizz", "twat",
    "prick", "wanker", "bollocks", "crap", "damn", "hell"
];

export function isCleanName(name: string): boolean {
    if (!name) return false;

    const normalized = name.toLowerCase().trim();

    // Check for direct matches or partial matches for severe words
    return !BANNED_WORDS.some(word => {
        // Check if the name contains the word (simple, can be improved but good for kids)
        // We word boundary check to avoid false positives like "Grass" matching "ass"
        // But for severe words we might just strict match

        // Simple inclusion check for now, can be stricter if needed
        // Using simple substring might flag "Grass" -> "ass". 
        // Let's stick to whole word matching or "severe" substring matching.

        // For this simple implementation, let's just check if the lowercased name INCLUDES the banned word
        // This is aggressive (will ban "Dickson") but safer for "Cunts McDick" scenario

        // Exception for innocent substrings:
        if (word === "ass" && (normalized.includes("class") || normalized.includes("glass") || normalized.includes("grass"))) return false;
        if (word === "tit" && (normalized.includes("title") || normalized.includes("entitled"))) return false;
        if (word === "hell" && (normalized.includes("hello") || normalized.includes("shell"))) return false;

        return normalized.includes(word);
    });
}
