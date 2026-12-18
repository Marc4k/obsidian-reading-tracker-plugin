import {
	ON_PACE_MARGIN_MINUTES,
	ReadingGoalProgress,
	formatHoursMinutes,
} from '../../models/readingGoal';

/**
 * A yearly reading goal: how much is done, where an even pace would be today,
 * and how far ahead or behind that the reader is.
 */
export class GoalCard {
	/** The full card, for the statistics view. */
	static create(progress: ReadingGoalProgress): HTMLElement {
		const card = createDiv({ cls: 'reading-tracker-goal-card' });

		const top = card.createDiv({ cls: 'reading-tracker-goal-top' });
		const amount = top.createDiv({ cls: 'reading-tracker-goal-amount' });
		amount.createSpan({ cls: 'reading-tracker-goal-read', text: formatHoursMinutes(progress.readMinutes) });
		amount.createSpan({
			cls: 'reading-tracker-goal-of',
			text: ` of ${formatHoursMinutes(progress.goalMinutes)}`,
		});
		top.createDiv({ cls: 'reading-tracker-goal-percent', text: GoalCard.percentLabel(progress) });

		GoalCard.renderBar(card, progress);

		if (progress.state === 'upcoming') {
			card.createDiv({
				cls: 'reading-tracker-goal-hint',
				text: `Starts on January 1. That's ${formatHoursMinutes(progress.goalMinutes / progress.daysLeft)} a day, or ${formatHoursMinutes((progress.goalMinutes / progress.daysLeft) * 7)} a week.`,
			});
			return card;
		}

		GoalCard.renderPace(card, progress);

		const hint = GoalCard.hint(progress);
		if (hint) {
			card.createDiv({ cls: 'reading-tracker-goal-hint', text: hint });
		}
		return card;
	}

	/** A one-line version with a thin bar, for the top of the shelf. */
	static createCompact(progress: ReadingGoalProgress): HTMLElement {
		const card = createDiv({ cls: 'reading-tracker-goal-card is-compact' });

		const top = card.createDiv({ cls: 'reading-tracker-goal-top' });
		top.createDiv({
			cls: 'reading-tracker-goal-compact-label',
			text: `${progress.year} goal · ${formatHoursMinutes(progress.readMinutes)} of ${formatHoursMinutes(progress.goalMinutes)}`,
		});
		top.createDiv({ cls: 'reading-tracker-goal-percent', text: GoalCard.percentLabel(progress) });

		GoalCard.renderBar(card, progress);
		GoalCard.renderPace(card, progress);
		return card;
	}

	private static renderBar(parent: HTMLElement, progress: ReadingGoalProgress): void {
		const bar = parent.createDiv({ cls: 'reading-tracker-goal-bar' });
		const fill = bar.createDiv({ cls: 'reading-tracker-goal-fill' });
		fill.setCssProps({ '--reading-tracker-goal-fill': `${Math.min(100, progress.percent)}%` });
		if (progress.percent >= 100) {
			fill.addClass('is-complete');
		}

		if (progress.state === 'active' && progress.percent < 100) {
			// Where an even pace would be today.
			const marker = bar.createDiv({ cls: 'reading-tracker-goal-marker' });
			marker.setCssProps({ '--reading-tracker-goal-marker': `${Math.min(100, progress.expectedPercent)}%` });
			marker.setAttr('aria-label', `On pace: ${formatHoursMinutes(progress.expectedMinutes)} by today`);
		}
	}

	private static renderPace(parent: HTMLElement, progress: ReadingGoalProgress): void {
		const pace = parent.createDiv({ cls: 'reading-tracker-goal-pace' });

		if (progress.percent >= 100) {
			const over = progress.readMinutes - progress.goalMinutes;
			pace.addClass('is-ahead');
			pace.setText(over >= 1 ? `Goal reached, ${formatHoursMinutes(over)} over` : 'Goal reached');
			return;
		}

		if (progress.state === 'ended') {
			pace.addClass('is-behind');
			pace.setText(`Ended ${formatHoursMinutes(progress.remainingMinutes)} short`);
			return;
		}

		const ahead = progress.aheadMinutes;
		if (Math.abs(ahead) < ON_PACE_MARGIN_MINUTES) {
			pace.addClass('is-on-pace');
			pace.setText('On pace');
		} else if (ahead > 0) {
			pace.addClass('is-ahead');
			pace.setText(`${formatHoursMinutes(ahead)} ahead of pace`);
		} else {
			pace.addClass('is-behind');
			pace.setText(`${formatHoursMinutes(-ahead)} behind pace`);
		}
	}

	/** What it takes from here on, or nothing when there's nothing left to do. */
	private static hint(progress: ReadingGoalProgress): string | null {
		if (progress.state !== 'active' || progress.percent >= 100) {
			return null;
		}
		const perDay = progress.minutesPerDayNeeded;
		const days = progress.daysLeft;
		const week = days >= 7 ? ` (${formatHoursMinutes(perDay * 7)} a week)` : '';
		return `To reach it: ${formatHoursMinutes(perDay)} a day${week} for the ${days} ${days === 1 ? 'day' : 'days'} left. On an even pace you'd be at ${formatHoursMinutes(progress.expectedMinutes)} by today.`;
	}

	private static percentLabel(progress: ReadingGoalProgress): string {
		return `${Math.floor(progress.percent)}%`;
	}
}
