import {
  DataSource,
  EntityManager,
  EntityTarget,
  ObjectLiteral,
  Repository,
} from 'typeorm';

/**
 * Work executed inside a single DB transaction.
 * Use only `manager` / `repoOf(manager, …)` for writes — never the service's
 * injected repositories — or those writes land outside the transaction.
 */
export type TransactionWork<T> = (manager: EntityManager) => Promise<T>;

/**
 * Runs `work` in a TypeORM transaction (commit on success, rollback on throw).
 * Prefer this over ad-hoc QueryRunner start/commit/rollback boilerplate.
 */
export function runInTransaction<T>(
  dataSource: DataSource,
  work: TransactionWork<T>,
): Promise<T> {
  return dataSource.transaction(work);
}

/** Typed repository bound to the active transactional EntityManager. */
export function repoOf<Entity extends ObjectLiteral>(
  manager: EntityManager,
  entity: EntityTarget<Entity>,
): Repository<Entity> {
  return manager.getRepository(entity);
}
