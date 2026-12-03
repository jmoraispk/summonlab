import { generateCharacterDraft, recipeFromSeed } from '@summonlab/characters';
import { CampaignRunSchema, type EngineCommand, type EngineSnapshot } from '@summonlab/contracts';
import { describe, expect, it } from 'vitest';

import {
	applyCommand,
	createBootstrapEngine,
	deterministicUuid,
	projectCampaignObjectives
} from './index.js';

describe('campaign objectives', () => {
	it('derives onboarding progress from canonical conversations and hash-binds the projection', async () => {
		const seed = 'campaign-objective-fixture';
		const drafts = await Promise.all(
			['ember', 'vow', 'lark'].map((role) =>
				generateCharacterDraft(recipeFromSeed(`${seed}:${role}`))
			)
		);
		const [primary, second, third] = drafts;
		if (!primary || !second || !third) throw new Error('Expected three deterministic drafts');
		const runId = deterministicUuid(`${seed}:run`);
		const bootstrap = createBootstrapEngine({
			runId,
			seed,
			heroId: primary.manifest.characterId,
			manifestHash: primary.manifestHash,
			rarityStars: primary.manifest.rarityStars,
			mind: primary.mind,
			additionalHeroes: [second, third].map((draft) => ({
				heroId: draft.manifest.characterId,
				manifestHash: draft.manifestHash,
				rarityStars: draft.manifest.rarityStars,
				mind: draft.mind
			}))
		});
		const campaign = CampaignRunSchema.parse({
			runId,
			campaignSeed: seed,
			controlMode: 'wait',
			lifecycle: 'active',
			engineStatus: 'active',
			onboardingStep: 2,
			summonedHeroCount: 3,
			restartedFromRunId: null,
			heroes: drafts.map((draft, index) => ({ ordinal: index + 1, draft })),
			createdAt: '2000-01-01T00:00:00.000Z',
			updatedAt: '2000-01-01T00:00:00.000Z'
		});

		const initial = projectCampaignObjectives({
			campaign,
			snapshot: bootstrap.snapshot,
			firstDestinationChosen: false
		});
		expect(initial.completedCount).toBe(2);
		expect(initial.activeObjectiveId).toBe('hear-each-first-voice');
		expect(
			projectCampaignObjectives({
				campaign: { ...campaign, summonedHeroCount: 2 },
				snapshot: bootstrap.snapshot,
				firstDestinationChosen: false
			}).activeObjectiveId
		).toBe('summon-the-first-company');
		expect(
			projectCampaignObjectives({
				campaign,
				snapshot: bootstrap.snapshot,
				firstDestinationChosen: false
			}).projectionHash
		).toBe(initial.projectionHash);

		let snapshot: EngineSnapshot = bootstrap.snapshot;
		for (const [index, draft] of drafts.entries()) {
			const commandId = deterministicUuid(`${runId}:first-question:${index}`);
			const command: EngineCommand = {
				commandId,
				runId,
				actorId: snapshot.state.master.masterId,
				expectedVersion: snapshot.state.version,
				correlationId: commandId,
				source: {
					source: 'manual',
					timing: 'step',
					fallbackPolicy: null,
					directiveIds: [],
					decisionJobId: null
				},
				commandType: 'master.converse',
				targetHeroId: draft.manifest.characterId,
				kind: 'ask',
				exactText: 'What do you need to understand before deciding what comes next?',
				tone: 'reassuring',
				delivery: 'private',
				orderIntent: null
			};
			const committed = applyCommand(snapshot.state, command);
			snapshot = { state: committed.state, stateHash: committed.stateHash };
		}

		const heard = projectCampaignObjectives({
			campaign,
			snapshot,
			firstDestinationChosen: false
		});
		expect(heard.completedCount).toBe(3);
		// The starter gear step has no campaign Forge yet, so it must not strand the player.
		expect(heard.activeObjectiveId).toBe('recover-the-first-ember');
		expect(heard.objectives.map((objective) => objective.status)).toEqual([
			'complete',
			'complete',
			'complete',
			'unavailable',
			'current',
			'locked',
			'locked'
		]);
		expect(heard.objectives[3]?.evidence).toEqual(['The Forge is not open in campaigns yet.']);

		const entered = projectCampaignObjectives({
			campaign,
			snapshot,
			firstDestinationChosen: false,
			towerEntered: true
		});
		expect(entered.completedCount).toBe(4);
		expect(entered.activeObjectiveId).toBe('recover-the-first-ember');
		expect(entered.objectives[6]).toMatchObject({
			status: 'complete',
			evidence: ['The company crossed the tower threshold.']
		});
		const [firstName, secondName, thirdName] = drafts.map((draft) => draft.manifest.displayName);
		expect(heard.objectives[1]?.evidence).toEqual([
			`${firstName}, ${secondName}, and ${thirdName} arrived in Hearth 01.`
		]);
		expect(heard.objectives[2]?.evidence).toEqual([
			`${firstName}, ${secondName}, and ${thirdName} answered the Master.`
		]);
		for (const objective of heard.objectives) {
			for (const line of objective.evidence) {
				expect(line).not.toContain(seed);
				expect(line).not.toMatch(/[0-9a-f]{8}/u);
			}
		}
		expect(Object.keys(snapshot.state.heroes)).toHaveLength(3);
	});
});
