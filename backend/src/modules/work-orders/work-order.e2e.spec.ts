import { describe, it, expect } from "vitest";
import request from "supertest";
import { createApp } from "../../app";
import { WorkOrder, WorkOrderStatus } from "./work-order.model";
import { initLifeCycleHooks } from "../../test/spec-helper";
import { WorkOrderService } from "./work-order.service";

describe("Work Orders", () => {
  describe("GET /api/workorders", () => {
    const app = createApp();
    initLifeCycleHooks();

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
        expect(nextCursor).toHaveProperty("statusRank");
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
});
