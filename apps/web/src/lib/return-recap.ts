import type { ReturnRecap } from '@summonlab/contracts';

/**
 * A return recap interrupts play with a modal, so only present one when something the player can
 * act on happened. Clock syncs are bookkeeping: every page load can commit one, and a recap made of
 * nothing else would greet the player with "0 routines · 0 plans" after each reload.
 */
export function shouldPresentReturnRecap(recap: ReturnRecap, afterCursor: number): boolean {
	if (recap.eventCount === 0 || recap.toCursor <= afterCursor) return false;
	return recap.eventCount > recap.counts.clockSyncs;
}
