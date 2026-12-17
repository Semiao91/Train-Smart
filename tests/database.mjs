import { DatabaseSync } from 'node:sqlite';
import { initializeLog } from '../src/modules/workout/services/log.ts';

export async function database(t) {
  const sqlite = new DatabaseSync(':memory:');
  t.after(() => sqlite.close());
  const db = {
    withTransactionSync: (action) => {
      sqlite.exec('BEGIN');
      try {
        action();
        sqlite.exec('COMMIT');
      } catch (error) {
        sqlite.exec('ROLLBACK');
        throw error;
      }
    },
    execSync: (sql) => sqlite.exec(sql),
    runSync: (sql, ...params) => sqlite.prepare(sql).run(...params),
    getFirstSync: (sql, ...params) => sqlite.prepare(sql).get(...params),
    getAllSync: (sql, ...params) => sqlite.prepare(sql).all(...params),
  };
  await initializeLog(db);
  return db;
}
