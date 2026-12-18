import { BookStatus } from './bookStatus';
import { ReadingUnit } from './readingUnit';
import { dayOf } from '../utils/dateUtils';

/**
 * A book, as described by its note's properties.
 *
 * There is no `created` or `updated` field: Obsidian already tracks both on
 * every file, so duplicating them into properties would only give the reader
 * two numbers to keep in step.
 */
export interface Book {
	// Basic information
	title: string;
	subtitle?: string;
	author: string[];

	// Publication information
	publisher?: string;
	publishDate?: string;
	totalPages?: number;
	isbn?: string;

	// Metadata
	coverUrl?: string;
	category?: string[];

	// Shelf organisation
	series?: string;
	seriesPosition?: number;

	// Reading status
	status: BookStatus;
	readingUnit?: ReadingUnit;
	readPage?: number;
	readStarted?: string;
	readFinished?: string;
	/** 1-10, see `MAX_RATING`. */
	rating?: number;

	/**
	 * Finish dates (YYYY-MM-DD) of earlier reads, oldest first. Empty for a
	 * book read once. `read_started`, `read_finished` and `read_page` always
	 * describe the current read; a reread moves the old finish date here.
	 */
	previousReads?: string[];
}

/** Ratings run from 1 to this. */
export const MAX_RATING = 10;

/** `8/10`. Also used for averages, with one decimal: `7.4/10`. */
export function formatRating(rating: number): string {
	const value = Number.isInteger(rating) ? String(rating) : rating.toFixed(1);
	return `${value}/${MAX_RATING}`;
}

/**
 * How many times the book has been read to the end. Each finished read counts
 * once, so a book read twice counts as two finished books.
 */
export function timesFinished(book: Pick<Book, 'status' | 'previousReads'>): number {
	return (book.previousReads?.length ?? 0) + (book.status === 'finished' ? 1 : 0);
}

/** Which read this is: 1 for the first, 2 for the first reread, and so on. */
export function currentReadNumber(book: Pick<Book, 'previousReads'>): number {
	return (book.previousReads?.length ?? 0) + 1;
}

/**
 * Whether a sitting on this day (YYYY-MM-DD) belongs to the current read.
 *
 * On a first read every sitting does. On a reread, a sitting on or before the
 * day the last read finished, or before the new read started, belongs to an
 * earlier read, so it doesn't count towards how far the reader is now. A
 * sitting on the very day a reread began right after finishing is left out
 * too; `read_page`, which recording a sitting always updates, covers it.
 */
export function isInCurrentRead(
	book: Pick<Book, 'previousReads' | 'readStarted'>,
	day: string
): boolean {
	const previous = book.previousReads ?? [];
	const lastFinished = previous[previous.length - 1];
	if (!lastFinished) return true;
	const startedOn = dayOf(book.readStarted);
	return day > lastFinished && (!startedOn || day >= startedOn);
}

/** `1st`, `2nd`, `3rd`, `4th` ... */
export function ordinal(n: number): string {
	const lastTwo = n % 100;
	if (lastTwo >= 11 && lastTwo <= 13) return `${n}th`;
	switch (n % 10) {
		case 1: return `${n}st`;
		case 2: return `${n}nd`;
		case 3: return `${n}rd`;
		default: return `${n}th`;
	}
}

/** Format series name and position, e.g. `Earthsea #1`, or undefined when not part of a series. */
export function formatSeriesLabel(book: Pick<Book, 'series' | 'seriesPosition'>): string | undefined {
	if (!book.series) {
		return undefined;
	}
	return book.seriesPosition !== undefined
		? `${book.series} #${book.seriesPosition}`
		: book.series;
}

/** Format a book's title together with its series when present, e.g. `A Wizard of Earthsea — Earthsea #1`. */
export function formatBookTitleWithSeries(book: Pick<Book, 'title' | 'series' | 'seriesPosition'>): string {
	const seriesLabel = formatSeriesLabel(book);
	return seriesLabel ? `${book.title} — ${seriesLabel}` : book.title;
}
