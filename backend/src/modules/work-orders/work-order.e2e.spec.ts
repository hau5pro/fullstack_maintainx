import { describe, it, expect } from "vitest";
import request from "supertest";
import { createApp } from "../../app";
import { WorkOrder } from "./work-order.model";
import { initLifeCycleHooks } from "../../test/spec-helper";


describe("GET /api/workorders", () => {
  const app = createApp();
  initLifeCycleHooks();

  it("should return OPEN work orders first, then CLOSED, in chronological order", async () => {
    const res = await request(app).get("/api/workorders").expect(200);

    const { workOrders } = res.body;
    expect(Array.isArray(workOrders)).toBe(true);
    expect(workOrders.length).toBeGreaterThan(0);

    const open = workOrders.filter((w: WorkOrder) => w.status === "OPEN");
    const closed = workOrders.filter((w: WorkOrder) => w.status === "CLOSED");

    const firstClosed = workOrders.findIndex((w: WorkOrder) => w.status === "CLOSED");
    const lastOpen = workOrders.map((w: WorkOrder) => w.status).lastIndexOf("OPEN");
    expect(lastOpen).toBeLessThan(firstClosed);

    const openIds = open.map((w: WorkOrder) => w.id);
    const closedIds = closed.map((w: WorkOrder) => w.id);

    expect(openIds).toEqual([...openIds].sort((a, b) => a - b));
    expect(closedIds).toEqual([...closedIds].sort((a, b) => a - b));
  });
});
