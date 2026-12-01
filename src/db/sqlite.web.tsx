// Web preview only: an in-browser SQLite (sql.js, pure JS build) with the same small API the app uses.
// Saved to localStorage when the browser allows it, otherwise kept in memory.
import initSqlJs from 'sql.js/dist/sql-asm.js';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { seedDemo } from './demo';

type Params = (string | number | null)[];
type SqlDb = { exec: (s: string) => unknown; prepare: (s: string) => Stmt; getRowsModified: () => number; export: () => Uint8Array };
type Stmt = { bind: (p: Params) => void; step: () => boolean; getAsObject: () => Record<string, unknown>; free: () => void };

const KEY = 'ironlog-web-db';

function makeAdapter(db: SqlDb) {
  let timer: ReturnType<typeof setTimeout> | null = null;
  const persist = () => {
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => {
      try {
        const bytes = db.export();
        let s = '';
        for (let i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]);
        localStorage.setItem(KEY, btoa(s));
      } catch { /* storage unavailable: keep in memory */ }
    }, 300);
  };
  const all = <T,>(sql: string, params: Params): T[] => {
    const st = db.prepare(sql);
    try {
      if (params.length) st.bind(params);
      const out: T[] = [];
      while (st.step()) out.push(st.getAsObject() as T);
      return out;
    } finally { st.free(); }
  };
  const flat = (p: unknown[]): Params => (p.length === 1 && Array.isArray(p[0]) ? (p[0] as Params) : (p as Params));
  return {
    async execAsync(sql: string) { db.exec(sql); persist(); },
    async runAsync(sql: string, ...p: unknown[]) {
      all(sql, flat(p));
      const changes = db.getRowsModified();
      persist();
      return { changes, lastInsertRowId: 0 };
    },
    async getAllAsync<T>(sql: string, ...p: unknown[]) { return all<T>(sql, flat(p)); },
    async getFirstAsync<T>(sql: string, ...p: unknown[]) { return all<T>(sql, flat(p))[0] ?? null; },
    async withTransactionAsync(task: () => Promise<void>) {
      db.exec('BEGIN');
      try { await task(); db.exec('COMMIT'); } catch (e) { db.exec('ROLLBACK'); throw e; }
      persist();
    },
  };
}

export type SQLiteDatabase = ReturnType<typeof makeAdapter>;
const Ctx = createContext<SQLiteDatabase | null>(null);

export function SQLiteProvider({ onInit, children }: { databaseName: string; onInit?: (db: never) => Promise<void>; useSuspense?: boolean; children: ReactNode }) {
  const [db, setDb] = useState<SQLiteDatabase | null>(null);
  useEffect(() => {
    let alive = true;
    (async () => {
      const SQL = await initSqlJs();
      let saved: Uint8Array | undefined;
      try {
        const b64 = localStorage.getItem(KEY);
        if (b64) saved = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
      } catch { /* no storage */ }
      const adapter = makeAdapter(new SQL.Database(saved) as unknown as SqlDb);
      if (onInit) await onInit(adapter as never);
      if (!saved) await seedDemo(adapter as never);
      if (alive) setDb(adapter);
    })();
    return () => { alive = false; };
  }, [onInit]);
  if (!db) return null;
  return <Ctx.Provider value={db}>{children}</Ctx.Provider>;
}

export function useSQLiteContext(): SQLiteDatabase {
  const db = useContext(Ctx);
  if (!db) throw new Error('useSQLiteContext must be used inside SQLiteProvider');
  return db;
}
