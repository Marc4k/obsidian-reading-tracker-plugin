import { App, PluginSettingTab, Setting, SettingDefinitionItem } from "obsidian";
import ReadingTrackerPlugin from "../main";
import { ReadingTrackerSettings, readingGoalHours } from "./types";

/** Setting keys for the yearly goals, one per year: `goal-2027`. */
type GoalKey = `goal-${number}`;
type SettingKey = keyof ReadingTrackerSettings | GoalKey;

/** The years a goal can be set for here: this one, and the next so it can be set in December. */
function goalYears(): number[] {
	const year = new Date().getFullYear();
	return [year, year + 1];
}

function goalDescription(year: number): string {
	return `Hours of reading to aim for in ${year}. Counts the minutes you enter when recording a sitting. Leave at 0 for no goal.`;
}
import { DEFAULT_READING_HISTORY_HEADING } from "../services/bookFileService/readingIndex";

export class ReadingTrackerSettingTab extends PluginSettingTab {
	plugin: ReadingTrackerPlugin;

	constructor(app: App, plugin: ReadingTrackerPlugin) {
		super(app, plugin);
		this.plugin = plugin;
	}

	getSettingDefinitions(): SettingDefinitionItem<SettingKey>[] {
		return [
			{
				name: 'Reading tracker folder',
				desc: 'Where book notes, session notes and the generated views are kept',
				control: {
					type: 'text',
					key: 'bookFolder',
					defaultValue: 'Reading Tracker',
					placeholder: 'Reading tracker',
				},
			},
			{
				name: 'Reading index heading',
				desc: 'Heading on a book note that its list of sittings is kept under',
				control: {
					type: 'text',
					key: 'readingHistoryHeading',
					defaultValue: DEFAULT_READING_HISTORY_HEADING,
					placeholder: DEFAULT_READING_HISTORY_HEADING,
				},
			},
			{
				type: 'group',
				heading: 'Reading goal',
				items: goalYears().map((year) => ({
					name: `Goal for ${year}`,
					desc: goalDescription(year),
					control: {
						type: 'number' as const,
						key: `goal-${year}`,
						defaultValue: 0,
						min: 0,
						placeholder: '0',
					},
				})),
			},
		];
	}

	getControlValue(key: SettingKey): unknown {
		const year = ReadingTrackerSettingTab.goalYear(key);
		if (year !== null) {
			return readingGoalHours(this.plugin.settings, year);
		}
		return this.plugin.settings[key as keyof ReadingTrackerSettings];
	}

	async setControlValue(key: SettingKey, value: unknown): Promise<void> {
		const year = ReadingTrackerSettingTab.goalYear(key);
		if (year !== null) {
			await this.setGoal(year, typeof value === 'number' ? value : parseFloat(String(value)));
			return;
		}
		const trimmed = typeof value === 'string' ? value.trim() : '';
		if (key === 'bookFolder') {
			this.plugin.settings.bookFolder = trimmed || 'Reading Tracker';
		} else if (key === 'readingHistoryHeading') {
			this.plugin.settings.readingHistoryHeading = trimmed || DEFAULT_READING_HISTORY_HEADING;
		}
		await this.plugin.saveSettings();
	}

	/** The year in a `goal-2027` key, or null for any other key. */
	private static goalYear(key: string): number | null {
		const match = /^goal-(\d{4})$/.exec(key);
		return match?.[1] ? parseInt(match[1], 10) : null;
	}

	private async setGoal(year: number, hours: number): Promise<void> {
		const goals = { ...(this.plugin.settings.readingGoals ?? {}) };
		if (Number.isFinite(hours) && hours > 0) {
			goals[String(year)] = hours;
		} else {
			delete goals[String(year)];
		}
		this.plugin.settings.readingGoals = goals;
		await this.plugin.saveSettings();
	}

	display(): void {
		const { containerEl } = this;
		containerEl.empty();

		new Setting(containerEl)
			.setName('Reading tracker folder')
			.setDesc('Where book notes, session notes and the generated views are kept')
			.addText(text => text
				.setPlaceholder('Reading tracker')
				.setValue(this.plugin.settings.bookFolder)
				.onChange(async (value) => {
					this.plugin.settings.bookFolder = value.trim() || 'Reading Tracker';
					await this.plugin.saveSettings();
				}));

		new Setting(containerEl)
			.setName('Reading index heading')
			.setDesc("Heading on a book note that its list of sittings is kept under")
			.addText(text => text
				.setPlaceholder(DEFAULT_READING_HISTORY_HEADING)
				.setValue(this.plugin.settings.readingHistoryHeading)
				.onChange(async (value) => {
					this.plugin.settings.readingHistoryHeading = value.trim() || DEFAULT_READING_HISTORY_HEADING;
					await this.plugin.saveSettings();
				}));

		new Setting(containerEl).setName('Reading goal').setHeading();
		for (const year of goalYears()) {
			new Setting(containerEl)
				.setName(`Goal for ${year}`)
				.setDesc(goalDescription(year))
				.addText(text => {
					text.inputEl.type = 'number';
					text.inputEl.min = '0';
					text.inputEl.inputMode = 'decimal';
					text
						.setPlaceholder('0')
						.setValue(String(readingGoalHours(this.plugin.settings, year) || ''))
						.onChange(async (value) => {
							await this.setGoal(year, parseFloat(value));
						});
				});
		}
	}
}
