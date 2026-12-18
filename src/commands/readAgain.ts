import { App, Notice } from 'obsidian';
import { currentReadNumber, ordinal } from '../models/book';
import { BookFileReader } from '../services/bookFileService/bookFileReader';
import { BookFileUpdater } from '../services/bookFileService/bookFileUpdater';
import ReadingTrackerPlugin from '../main';

/** Start a new read of the finished book whose note is open. */
export function registerReadAgainCommand(app: App, plugin: ReadingTrackerPlugin): void {
	plugin.addCommand({
		id: 'read-again',
		name: 'Read this book again',
		checkCallback: (checking) => {
			const file = app.workspace.getActiveFile();
			if (!file) return false;
			const book = new BookFileReader(app).read(file, false);
			if (!book.title || book.status !== 'finished') return false;
			if (checking) return true;

			// Worked out now: the note's properties are re-read a moment after the write.
			const nextRead = ordinal(currentReadNumber(book) + 1);
			void (async () => {
				await new BookFileUpdater(app, plugin.settings).readAgain(file);
				new Notice(`Started the ${nextRead} read of ${book.title}.`);
			})();
			return true;
		},
	});
}
