import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { loggerMiddleware } from "./logger.middleware";
import { DateUtils } from "../utils/date-utils";

describe("loggerMiddleware", () => {
  const mockReq = {
    method: "GET",
    originalUrl: "/api/users",
  } as any;

  let mockRes: any;
  let mockNext: any;

  beforeEach(() => {
    mockNext = vi.fn();
    mockRes = {
      statusCode: 200,
      on: vi.fn((event: string, callback: Function) => {
        if (event === "finish") {
          callback();
        }
      }),
    };

    vi.spyOn(console, "info").mockImplementation(() => {});
    vi.spyOn(DateUtils, "timestamp").mockReturnValue("2025-10-15 - 12:34:56");
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("logs request info when response finishes", () => {
    loggerMiddleware(mockReq, mockRes, mockNext);

    expect(mockRes.on).toHaveBeenCalledWith("finish", expect.any(Function));
    expect(console.info).toHaveBeenCalledWith(
      "[2025-10-15 - 12:34:56] [    GET] /api/users - 200"
    );
    expect(mockNext).toHaveBeenCalled();
  });
});
