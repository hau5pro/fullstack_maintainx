import { describe, expect, it } from "vitest";

import { createApp } from "../../app";
import { initLifeCycleHooks } from "../../test/spec-helper";
import request from "supertest";

describe("Users", () => {
  const app = createApp();
  initLifeCycleHooks();

  describe("GET /api/users", () => {
    it("should return all users (paginated)", async () => {
      const res = await request(app).get("/api/users?limit=5").expect(200);

      const { data, hasMore, nextCursor } = res.body;
      expect(Array.isArray(data)).toBe(true);
      expect(data.length).toBeLessThanOrEqual(5);
      expect(hasMore).toBeTypeOf("boolean");
      if (hasMore) expect(typeof nextCursor).toBe("number");

      const firstUser = data[0];
      expect(firstUser).toHaveProperty("id");
      expect(firstUser).toHaveProperty("name");
    });

    it("should filter users by search term", async () => {
      const res = await request(app).get("/api/users?search=Hammer").expect(200);

      const { data } = res.body;
      expect(data.length).toBeGreaterThan(0);
      for (const user of data) {
        expect(user.name).toMatch(/hammer/i);
      }
    });

    it("should return empty list if search has no matches", async () => {
      const res = await request(app).get("/api/users?search=ZZZ_UNKNOWN").expect(200);
      const { data } = res.body;
      expect(data).toEqual([]);
    });

    it("should exclude given user IDs", async () => {
      const allRes = await request(app).get("/api/users").expect(200);
      const excludedId = allRes.body.data[0].id;

      const res = await request(app).get(`/api/users?exclude=${excludedId}`).expect(200);
      const { data } = res.body;

      const ids = data.map((u: any) => u.id);
      expect(ids).not.toContain(excludedId);
    });

    it("should combine search and exclude filters", async () => {
      const res = await request(app).get("/api/users?search=Morty&exclude=1").expect(200);

      const { data } = res.body;
      expect(data.length).toBeGreaterThan(0);
      for (const u of data) {
        expect(u.name).toMatch(/morty/i);
        expect(u.id).not.toBe(1);
      }
    });

    it("should paginate results correctly with afterId", async () => {
      const res1 = await request(app).get("/api/users?limit=3").expect(200);
      const { data: page1, hasMore, nextCursor } = res1.body;
      expect(page1.length).toBeLessThanOrEqual(3);
      if (hasMore) {
        const res2 = await request(app).get(`/api/users?limit=3&afterId=${nextCursor}`).expect(200);
        const { data: page2 } = res2.body;
        const ids = new Set([...page1.map((u: any) => u.id), ...page2.map((u: any) => u.id)]);
        expect(ids.size).toBe(page1.length + page2.length); // no overlap
      }
    });
  });

  describe("GET /api/productivity (Unassigned Users)", () => {
    it("should return only users not assigned to any OPEN work orders", async () => {
      const res = await request(app).get("/api/users/productivity").expect(200);

      const { data, hasMore, nextCursor } = res.body;

      expect(Array.isArray(data)).toBe(true);
      expect(hasMore).toBeTypeOf("boolean");

      const expected = ["Banana Morty", "Evil Morty", "Frozen Morty", "Genius Morty", "Pickle Morty", "Pickle Rick"];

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
