import type { RunnerTickets } from '../application/ports/runner-tickets';

/** In-memory {@link RunnerTickets} that records which tickets were removed. */
export class InMemoryRunnerTickets implements RunnerTickets {
  /** Every removal, in order. */
  readonly removed: { registrationId: string; deletedBy: string }[] = [];

  /**
   * Records a removal.
   *
   * @param registrationId - The registration being removed.
   * @param deletedBy - The user removing it.
   */
  async softDeleteFor(registrationId: string, deletedBy: string): Promise<void> {
    this.removed.push({ registrationId, deletedBy });
  }
}
