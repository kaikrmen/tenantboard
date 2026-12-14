import type { Database } from '../db/database.js';
import { AuditService } from './audit-service.js';
import { AuthService } from './auth-service.js';
import { BoardService } from './board-service.js';
import { DemoService } from './demo-service.js';
import { KeyService } from './key-service.js';

export function createServices(db: Database) {
  return {
    db,
    audit: new AuditService(db),
    auth: new AuthService(db),
    boards: new BoardService(db),
    demo: new DemoService(db),
    keys: new KeyService(db),
  };
}

export type Services = ReturnType<typeof createServices>;
