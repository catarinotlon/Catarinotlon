/**
 * Removes the ticket a runner may hold when the runner is removed.
 *
 * @remarks
 * A runner waiting for payment normally has no ticket. One whose payment an
 * admin reverted keeps theirs, so removing that runner must remove it too.
 *
 * @example
 * ```ts
 * await runnerTickets.softDeleteFor(registrationId, userId);
 * ```
 */
export interface RunnerTickets {
  /**
   * Soft-deletes the active ticket of a registration, if it has one.
   *
   * @param registrationId - The registration being removed.
   * @param deletedBy - The user removing it.
   */
  softDeleteFor(registrationId: string, deletedBy: string): Promise<void>;
}
