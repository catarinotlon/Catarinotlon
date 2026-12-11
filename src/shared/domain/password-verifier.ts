/**
 * Re-checks an admin's password before a sensitive change.
 *
 * @example
 * ```ts
 * if (!(await passwords.verify(adminId, password))) return err('event.wrong_password');
 * ```
 */
export interface PasswordVerifier {
  /**
   * Verifies a password.
   *
   * @param userId - The admin's user ID.
   * @param password - The password they re-entered.
   * @returns `true` when it is correct.
   */
  verify(userId: string, password: string): Promise<boolean>;
}
