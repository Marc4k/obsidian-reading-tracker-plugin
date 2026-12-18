/**
 * A yearly goal for time spent reading, and how the reader is doing against it.
 *
 * Only the minutes entered when recording a sitting count. Pages say nothing
 * about time, so a sitting without minutes doesn't move the goal.
 */

export interface ReadingGoalProgress {
	year: number;
	goalMinutes: number;
	/** Minutes read in the goal's year so far. */
	readMinutes: number;
	/** Share of the goal done, 0-100. Can go above 100 once the goal is passed. */
	percent: number;
	/**
	 * Where an even pace across the year would be at the start of today, so
	 * the day isn't counted against the reader before they've had it.
	 */
	expectedMinutes: number;
	/** Same as `expectedMinutes`, as a share of the goal (0-100). */
	expectedPercent: number;
	/** Read minus expected: positive is ahead of pace, negative behind. */
	aheadMinutes: number;
	remainingMinutes: number;
	/** Days left in the year, today included. 0 once the year is over. */
	daysLeft: number;
	/** Minutes a day needed from today on to reach the goal. 0 once reached. */
	minutesPerDayNeeded: number;
	/** `upcoming` before the year starts, `ended` after it, `active` during. */
	state: 'upcoming' | 'active' | 'ended';
}

/** Within this many minutes of an even pace counts as on pace. */
export const ON_PACE_MARGIN_MINUTES = 15;

/** Add up minutes per day (YYYY-MM-DD) from sittings that recorded them. */
export function minutesByDay(
	sittings: Iterable<{ date: string; minutes?: number }>
): Record<string, number> {
	const byDay: Record<string, number> = {};
	for (const { date, minutes } of sittings) {
		if (minutes === undefined || !(minutes > 0)) continue;
		const day = date.slice(0, 10);
		byDay[day] = (byDay[day] ?? 0) + minutes;
	}
	return byDay;
}

/**
 * How a reader is doing against a goal of `goalHours` for `year`, on `today`
 * (YYYY-MM-DD, the reader's local date).
 */
export function readingGoalProgress(
	goalHours: number,
	byDay: Record<string, number>,
	year: number,
	today: string
): ReadingGoalProgress {
	const goalMinutes = Math.max(0, goalHours) * 60;
	const prefix = `${year}-`;
	let readMinutes = 0;
	for (const [day, minutes] of Object.entries(byDay)) {
		if (day.startsWith(prefix) && day <= today) {
			readMinutes += minutes;
		}
	}

	const daysInYear = isLeapYear(year) ? 366 : 365;
	const todayYear = parseInt(today.slice(0, 4), 10);
	let state: ReadingGoalProgress['state'];
	let daysBeforeToday: number;
	if (todayYear < year) {
		state = 'upcoming';
		daysBeforeToday = 0;
	} else if (todayYear > year) {
		state = 'ended';
		daysBeforeToday = daysInYear;
	} else {
		state = 'active';
		daysBeforeToday = dayOfYear(today) - 1;
	}

	const expectedMinutes = goalMinutes * (daysBeforeToday / daysInYear);
	const remainingMinutes = Math.max(0, goalMinutes - readMinutes);
	const daysLeft = daysInYear - daysBeforeToday;

	return {
		year,
		goalMinutes,
		readMinutes,
		percent: goalMinutes > 0 ? (readMinutes / goalMinutes) * 100 : 0,
		expectedMinutes,
		expectedPercent: goalMinutes > 0 ? (expectedMinutes / goalMinutes) * 100 : 0,
		aheadMinutes: readMinutes - expectedMinutes,
		remainingMinutes,
		daysLeft,
		minutesPerDayNeeded: daysLeft > 0 ? remainingMinutes / daysLeft : 0,
		state,
	};
}

/** `150h`, `42h 10m`, `25m`. Rounded to the minute. */
export function formatHoursMinutes(minutes: number): string {
	const total = Math.round(Math.abs(minutes));
	const hours = Math.floor(total / 60);
	const rest = total % 60;
	if (hours === 0) return `${rest}m`;
	return rest === 0 ? `${hours}h` : `${hours}h ${rest}m`;
}

function isLeapYear(year: number): boolean {
	return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

/** 1 for January 1st. */
function dayOfYear(day: string): number {
	const [y = 0, m = 1, d = 1] = day.split('-').map(Number);
	return Math.round((Date.UTC(y, m - 1, d) - Date.UTC(y, 0, 1)) / 86_400_000) + 1;
}
