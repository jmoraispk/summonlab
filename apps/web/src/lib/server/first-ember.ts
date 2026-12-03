import { randomUUID } from 'node:crypto';

import type { EngineCommand } from '@summonlab/contracts';
import { StaleRunVersionError, commitEngineCommand, getEngineSnapshot } from '@summonlab/database';

/**
 * Records the First Ember in the campaign settlement after the company brings it out of Floor 01.
 * The Tower exploration ledger and the engine run are separate histories, so extraction alone never
 * reached the settlement. Returns true when the settlement holds the Ember afterward.
 */
export async function recordFirstEmberRecovery(
	databaseUrl: string,
	runId: string
): Promise<boolean> {
	for (let attempt = 0; attempt < 2; attempt += 1) {
		const snapshot = await getEngineSnapshot(databaseUrl, runId);
		if (!snapshot || snapshot.state.schemaVersion !== 13) return false;
		if (snapshot.state.settlement.firstEmber.status !== 'unrecovered') return true;
		const commandId = randomUUID();
		const command: EngineCommand = {
			commandId,
			runId,
			actorId: snapshot.state.master.masterId,
			expectedVersion: snapshot.state.version,
			correlationId: commandId,
			source: {
				source: 'system',
				timing: null,
				fallbackPolicy: null,
				directiveIds: [],
				decisionJobId: null
			},
			commandType: 'story.recover.first.ember'
		};
		try {
			await commitEngineCommand(databaseUrl, command);
			return true;
		} catch (error) {
			// The settlement clock may commit between the read and the write; read again once.
			if (error instanceof StaleRunVersionError && attempt === 0) continue;
			throw error;
		}
	}
	return false;
}
