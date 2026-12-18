import { DEFAULT_READING_HISTORY_HEADING } from '../services/bookFileService/readingIndex';

/**
 * Everything the plugin lets a reader configure.
 *
 * Deliberately small. Anything that only has one sensible answer — when a book
 * counts as finished, whether a sitting is worth recording, what timezone the
 * reader is in — is simply done, not asked about.
 */
export interface ReadingTrackerSettings {
	/** Where book notes, session notes and the generated views live. */
	bookFolder: string;
	/** Heading on a book note that its reading index is kept under. */
	readingHistoryHeading: string;
	/** Hours of reading aimed for, by year (`"2027": 150`). No entry or 0 means no goal. */
	readingGoals: Record<string, number>;
}

/** The goal for a year in hours, or 0 when none is set. */
export function readingGoalHours(settings: ReadingTrackerSettings, year: number): number {
	const hours = settings.readingGoals?.[String(year)];
	return typeof hours === 'number' && hours > 0 ? hours : 0;
}

export const DEFAULT_SETTINGS: ReadingTrackerSettings = {
	bookFolder: 'Reading Tracker',
	readingHistoryHeading: DEFAULT_READING_HISTORY_HEADING,
	readingGoals: {},
};
