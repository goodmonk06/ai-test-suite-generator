export interface User {
  id: string;
  name: string;
  email: string;
  createdAt: Date;
}

/**
 * Manages user data
 */
export class UserManager {
  private users: Map<string, User> = new Map();

  /**
   * Adds a new user
   */
  addUser(user: User): void {
    if (this.users.has(user.id)) {
      throw new Error(`User with id ${user.id} already exists`);
    }
    this.users.set(user.id, user);
  }

  /**
   * Gets a user by ID
   */
  getUser(id: string): User | undefined {
    return this.users.get(id);
  }

  /**
   * Updates a user
   */
  updateUser(id: string, updates: Partial<User>): User {
    const user = this.users.get(id);
    if (!user) {
      throw new Error(`User with id ${id} not found`);
    }

    const updated = { ...user, ...updates };
    this.users.set(id, updated);
    return updated;
  }

  /**
   * Deletes a user
   */
  deleteUser(id: string): boolean {
    return this.users.delete(id);
  }

  /**
   * Gets all users
   */
  getAllUsers(): User[] {
    return Array.from(this.users.values());
  }

  /**
   * Finds users by email domain
   */
  findByEmailDomain(domain: string): User[] {
    return this.getAllUsers().filter(user =>
      user.email.endsWith(`@${domain}`)
    );
  }

  /**
   * Clears all users
   */
  clear(): void {
    this.users.clear();
  }
}
