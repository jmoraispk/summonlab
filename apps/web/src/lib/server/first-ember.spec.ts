import { StaleRunVersionError } from '@summonlab/database';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
	getEngineSnapshot: vi.fn(),
	commitEngineCommand: vi.fn()
}));

vi.mock('@summonlab/database', async (importOriginal) => {
	const actual = await importOriginal<typeof import('@summonlab/database')>();
	return {
		...actual,
		getEngineSnapshot: mocks.getEngineSnapshot,
		commitEngineCommand: mocks.commitEngineCommand
	};
});

import { recordFirstEmberRecovery } from './first-ember';

const runId = '22222222-2222-4222-8222-222222222222';

function snapshot(version: number, status: string, schemaVersion = 13) {
	return {
		state: {
			schemaVersion,
			version,
			master: { masterId: 'master-1' },
			settlement: { firstEmber: { status } }
		}
	};
}

describe('recordFirstEmberRecovery', () => {
	beforeEach(() => {
		mocks.getEngineSnapshot.mockReset();
		mocks.commitEngineCommand.mockReset();
	});

	it('records the Ember as a system story command at the current run version', async () => {
		mocks.getEngineSnapshot.mockResolvedValue(snapshot(7, 'unrecovered'));
		mocks.commitEngineCommand.mockResolvedValue({});

		await expect(recordFirstEmberRecovery('postgres://unused', runId)).resolves.toBe(true);
		expect(mocks.commitEngineCommand).toHaveBeenCalledWith(
			'postgres://unused',
			expect.objectContaining({
				runId,
				actorId: 'master-1',
				expectedVersion: 7,
				commandType: 'story.recover.first.ember',
				source: expect.objectContaining({ source: 'system', timing: null })
			})
		);
	});

	it('leaves an Ember that is already recovered or bound alone', async () => {
		for (const status of ['available', 'committed']) {
			mocks.getEngineSnapshot.mockResolvedValueOnce(snapshot(9, status));
			await expect(recordFirstEmberRecovery('postgres://unused', runId)).resolves.toBe(true);
		}
		expect(mocks.commitEngineCommand).not.toHaveBeenCalled();
	});

	it('reads the run again once when the settlement clock moved first', async () => {
		mocks.getEngineSnapshot
			.mockResolvedValueOnce(snapshot(7, 'unrecovered'))
			.mockResolvedValueOnce(snapshot(8, 'unrecovered'));
		mocks.commitEngineCommand
			.mockRejectedValueOnce(new StaleRunVersionError(7, 8, 8, 'hash'))
			.mockResolvedValueOnce({});

		await expect(recordFirstEmberRecovery('postgres://unused', runId)).resolves.toBe(true);
		expect(mocks.commitEngineCommand).toHaveBeenCalledTimes(2);
		expect(mocks.commitEngineCommand.mock.calls[1]?.[1]).toMatchObject({ expectedVersion: 8 });
	});

	it('ignores runs that are not campaign settlements', async () => {
		mocks.getEngineSnapshot.mockResolvedValue(snapshot(3, 'unrecovered', 24));
		await expect(recordFirstEmberRecovery('postgres://unused', runId)).resolves.toBe(false);
		mocks.getEngineSnapshot.mockResolvedValue(null);
		await expect(recordFirstEmberRecovery('postgres://unused', runId)).resolves.toBe(false);
		expect(mocks.commitEngineCommand).not.toHaveBeenCalled();
	});
});
