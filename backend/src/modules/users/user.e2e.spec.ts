import { describe, expect, it } from "vitest";

import { createApp } from "../../app";
import { initLifeCycleHooks } from "../../test/spec-helper";
import request from "supertest";

describe("Users", () => {
  const app = createApp();
  initLifeCycleHooks();

  describe("GET /api/productivity (Unassigned Users)", () => {
    it("should return only users not assigned to any OPEN work orders", async () => {
      const res = await request(app).get("/api/users/productivity").expect(200);

      const { data, hasMore, nextCursor } = res.body;

      expect(Array.isArray(data)).toBe(true);
      expect(hasMore).toBeTypeOf("boolean");

      const expected = ["Banana Morty", "Evil Morty", "Frozen Morty", "Genius Morty", "Pickle Morty"];

      const names = data.map((u: any) => u.name).sort();
      expect(names).toEqual(expected.sort());

      for (const u of data) {
        expect(u).toHaveProperty("id");
        expect(u).toHaveProperty("name");
        expect(u).toHaveProperty("email");
      }
    });

    it("should respect pagination (limit)", async () => {
      const limit = 2;
      const res1 = await request(app).get(`/api/users/productivity?limit=${limit}`).expect(200);

      const { data: page1, hasMore, nextCursor } = res1.body;
      expect(page1.length).toBeLessThanOrEqual(limit);
      expect(hasMore).toBe(true);

      // Second page
      const res2 = await request(app).get(`/api/users/productivity?limit=${limit}&afterId=${nextCursor}`).expect(200);

      const { data: page2 } = res2.body;

      // No overlap between pages
      const allIds = [...page1.map((u: any) => u.id), ...page2.map((u: any) => u.id)];
      const uniqueIds = new Set(allIds);
      expect(uniqueIds.size).toBe(allIds.length);
    });

    it("should return empty result if all users assigned to OPEN work orders", async () => {
      // Assign all users to an open work order
      const dbo = await (await import("../../db/db")).getConnection();
      await dbo.run(`INSERT INTO work_order_assignees (work_order_id, user_id)
                   SELECT 1, id FROM users;`);

      const res = await request(app).get("/api/users/productivity").expect(200);
      const { data } = res.body;
      expect(data.length).toBe(0);
    });
  });
});
