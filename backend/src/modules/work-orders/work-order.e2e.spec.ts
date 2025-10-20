import { WorkOrder, WorkOrderStatus } from "@shared";
import { describe, expect, it, vi } from "vitest";

import { Tables } from "../../db/tables";
import { WorkOrderService } from "./work-order.service";
import { beforeEach } from "node:test";
import { createApp } from "../../app";
import { initLifeCycleHooks } from "../../test/spec-helper";
import request from "supertest";
import { sql } from "../../db/db";

describe("Work Orders", () => {
  const app = createApp();
  initLifeCycleHooks();

  describe("POST /api/workorders", () => {
    beforeEach(() => {
      vi.mock("../../s", () => ({
        default: (_req: any, _res: any, next: any) => next(),
      }));
    });

    it("should create a work order with assignees", async () => {
      const payload = {
        name: "Capture Evil Morty",
        assigneeIds: [1, 3, 5],
      };

      const res = await request(app).post("/api/workorders").send(payload).expect(200);
      const { id } = res.body;

      expect(typeof id).toBe("number");

      const [order] = await sql(`SELECT * FROM ${Tables.WorkOrders} WHERE id = ?`, [id]);
      expect(order).toBeDefined();
      expect(order.name).toBe(payload.name);
      expect(order.status).toBe(WorkOrderStatus.OPEN);

      const assignees = await sql(`SELECT user_id FROM ${Tables.WorkOrderAssignees} WHERE work_order_id = ?`, [id]);
      const userIds = assignees.map((a) => a.user_id);
      expect(userIds.sort()).toEqual(payload.assigneeIds.sort());
    });

    it("should return 400 if name is missing", async () => {
      const res = await request(app)
        .post("/api/workorders")
        .send({ assigneeIds: [1] })
        .expect(400);

      expect(res.body.error).toBe(WorkOrderService.errors.nameRequired);
    });

    it("should return 400 if assigneeIds is missing", async () => {
      const res = await request(app).post("/api/workorders").send({ name: "Incomplete Order" }).expect(400);

      expect(res.body.error).toBe(WorkOrderService.errors.assigneesRequired);
    });

    it("should rollback on insert failure (multi-table transaction)", async () => {
      const payload = {
        name: "Break Transaction",
        assigneeIds: [999], // invalid
      };

      const res = await request(app).post("/api/workorders").send(payload).expect(500);

      // Ensure no partial data persisted
      const orders = await sql(`SELECT * FROM ${Tables.WorkOrders} WHERE name = ?`, [payload.name]);
      expect(orders.length).toBe(0);

      const assignees = await sql(`SELECT * FROM ${Tables.WorkOrderAssignees} WHERE user_id = ?`, [999]);
      expect(assignees.length).toBe(0);
    });
  });

  describe("GET /api/workorders", () => {
    it("should return OPEN work orders first, then CLOSED, in chronological order", async () => {
      const res = await request(app).get("/api/workorders").expect(200);

      const { data: workOrders } = res.body;
      expect(Array.isArray(workOrders)).toBe(true);
      expect(workOrders.length).toBeGreaterThan(0);

      const open = workOrders.filter((w: WorkOrder) => w.status === WorkOrderStatus.OPEN);
      const closed = workOrders.filter((w: WorkOrder) => w.status === WorkOrderStatus.CLOSED);

      const firstClosed = workOrders.findIndex((w: WorkOrder) => w.status === WorkOrderStatus.CLOSED);
      const lastOpen = workOrders.map((w: WorkOrder) => w.status).lastIndexOf(WorkOrderStatus.OPEN);
      expect(lastOpen).toBeLessThan(firstClosed);

      const openIds = open.map((w: WorkOrder) => w.id);
      const closedIds = closed.map((w: WorkOrder) => w.id);
      expect(openIds).toEqual([...openIds].sort((a, b) => a - b));
      expect(closedIds).toEqual([...closedIds].sort((a, b) => a - b));
    });

    it("should paginate results correctly with composite cursor (statusRank + id)", async () => {
      // First page
      const limit = 3;
      const res1 = await request(app).get(`/api/workorders?limit=${limit}`).expect(200);

      const { data: page1, hasMore, nextCursor } = res1.body;
      expect(Array.isArray(page1)).toBe(true);
      expect(page1.length).toBeLessThanOrEqual(limit);
      expect(hasMore).toBeTypeOf("boolean");
      if (hasMore) {
        expect(nextCursor).toHaveProperty("id");
      }

      // Second page
      const res2 = await request(app)
        .get(`/api/workorders?limit=${limit}&afterRank=${nextCursor.statusRank}&afterId=${nextCursor.id}`)
        .expect(200);

      const { data: page2, hasMore: hasMore2, nextCursor: next2 } = res2.body;
      expect(Array.isArray(page2)).toBe(true);

      // Ensure no overlap between pages
      const allIds = [...page1.map((w: WorkOrder) => w.id), ...page2.map((w: WorkOrder) => w.id)];
      const uniqueIds = new Set(allIds);
      expect(uniqueIds.size).toBe(allIds.length);

      // Ensure order is still consistent across pages
      const all = [...page1, ...page2];

      const firstClosed = all.findIndex((w: WorkOrder) => w.status === WorkOrderStatus.CLOSED);
      const lastOpen = all.map((w: WorkOrder) => w.status).lastIndexOf(WorkOrderStatus.OPEN);
      expect(lastOpen).toBeLessThan(firstClosed);
    });

    it("should respect the provided limit exactly", async () => {
      const limit = 5;
      const res = await request(app).get(`/api/workorders?limit=${limit}`).expect(200);

      const { data, limit: returnedLimit } = res.body;
      expect(data.length).toBeLessThanOrEqual(limit);
      expect(returnedLimit).toBe(limit);
    });

    it("should enforce the hard pagination limit", async () => {
      const requestedLimit = 50;
      const res = await request(app).get(`/api/workorders?limit=${requestedLimit}`).expect(200);

      const { data, limit } = res.body;

      expect(limit).toBeLessThanOrEqual(WorkOrderService.paginationMaximum);
      expect(Array.isArray(data)).toBe(true);
      expect(data.length).toBeLessThanOrEqual(WorkOrderService.paginationMaximum);
    });
  });

  describe("GET /api/workorders (Search)", () => {
    it("should return all work orders matching a case-insensitive search term", async () => {
      const res = await request(app).get("/api/workorders?search=hammer").expect(200);

      const { data, hasMore } = res.body;
      expect(Array.isArray(data)).toBe(true);
      expect(hasMore).toBeTypeOf("boolean");

      const names = data.map((w: any) => w.name.toLowerCase());
      expect(names.some((n: string) => n.includes("hammer"))).toBe(true);

      for (const w of data) {
        expect(w.name.toLowerCase()).toContain("hammer");
      }

      for (const w of data) {
        expect(w).toHaveProperty("id");
        expect(w).toHaveProperty("name");
        expect(w).toHaveProperty("status");
      }
    });

    it("should return results regardless of case", async () => {
      const res = await request(app).get("/api/workorders?search=HAMMER").expect(200);
      const { data } = res.body;

      expect(Array.isArray(data)).toBe(true);
      expect(data.length).toBeGreaterThan(0);
      expect(data[0].name.toLowerCase()).toContain("hammer");
    });

    it("should return an empty array if no matches are found", async () => {
      const res = await request(app).get("/api/workorders?search=nonexistentterm").expect(200);
      const { data } = res.body;

      expect(Array.isArray(data)).toBe(true);
      expect(data.length).toBe(0);
    });

    it("should preserve sorting order (OPEN first, then CLOSED)", async () => {
      const res = await request(app).get("/api/workorders?search=Morty").expect(200);
      const { data } = res.body;

      const statuses = data.map((w: any) => w.status);
      const firstClosed = statuses.findIndex((s: WorkOrderStatus) => s === WorkOrderStatus.CLOSED);
      const lastOpen = statuses.lastIndexOf(WorkOrderStatus.OPEN);

      if (firstClosed !== -1 && lastOpen !== -1) {
        expect(lastOpen).toBeLessThan(firstClosed);
      }
    });
  });

  describe("GET /api/workorders/:id", () => {
    it("should return a work order and its assignees", async () => {
      const workOrderId = 3;
      const res = await request(app).get(`/api/workorders/${workOrderId}`).expect(200);

      const { workOrder } = res.body as { workOrder: WorkOrder };
      expect(workOrder).toBeDefined();
      expect(workOrder.id).toBe(workOrderId);
      expect(workOrder.name).toBe("Walk Dog Morty around the block");
      expect(workOrder.status).toBe(WorkOrderStatus.OPEN);
      expect(Array.isArray(workOrder.assignees)).toBe(true);
      expect(workOrder.assignees[0].id).toBe(1);
    });

    it("should return 404 if the work order does not exist", async () => {
      const res = await request(app).get("/api/workorders/9999").expect(404);
      expect(res.body).toHaveProperty("error");
      expect(res.body.error).toMatch(/not found/i);
    });

    it("should return 400 if ID is invalid", async () => {
      const res = await request(app).get("/api/workorders/abc").expect(400);
      expect(res.body).toHaveProperty("error");
      expect(res.body.error).toMatch(/required/i);
    });
  });

  describe("DELETE /api/workorders/:id", () => {
    it("should delete a work order and return 204", async () => {
      await request(app).delete("/api/workorders/1").expect(200);

      await request(app).get("/api/workorders/1").expect(404);

      const res = await request(app).get("/api/users/productivity").expect(200);
      const { data } = res.body;

      const names = data.map((u: any) => u.name);
      expect(names).toContain("Frozen Morty");
    });

    it("should return 404 if the work order does not exist", async () => {
      const res = await request(app).delete("/api/workorders/9999").expect(404);
      expect(res.body).toHaveProperty("error");
      expect(res.body.error).toMatch(/not found/i);
    });

    it("should return 400 for invalid work order ID", async () => {
      const res = await request(app).delete("/api/workorders/invalid").expect(400);
      expect(res.body).toHaveProperty("error");
      expect(res.body.error).toEqual(WorkOrderService.errors.idRequired);
    });
  });
});
