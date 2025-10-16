import { beforeEach, vi } from "vitest";
import { safeFreshTestDb } from "../db/db";
import { afterEach } from "node:test";

export function initLifeCycleHooks() {
  beforeEach(async () => {
    await safeFreshTestDb();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });
}
