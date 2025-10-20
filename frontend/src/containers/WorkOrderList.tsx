import "./WorkOrderList.css";

import { Link, useNavigate } from "react-router-dom";
import { PaginatedResult, WorkOrder, WorkOrderStatus } from "@shared";

import Loading from "../components/library/Loading";
import React from "react";
import SearchBar from "../components/library/SearchBar";
import { StatusBadge } from "../components/StatusBadge";
import fetchApi from "../utils/fetchApi";
import { useInfiniteScroll } from "../hooks/useInfiniteScroll";

interface IWorkOrderListItem extends Pick<WorkOrder, "id" | "name" | "status"> {}

export default function WorkOrderList() {
  const navigate = useNavigate();

  const [workOrders, setWorkOrders] = React.useState<IWorkOrderListItem[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [loadingMore, setLoadingMore] = React.useState(false);
  const [hasMore, setHasMore] = React.useState(true);
  const [cursor, setCursor] = React.useState<{ id: number; status: WorkOrderStatus } | undefined>();
  const [searchTerm, setSearchTerm] = React.useState("");

  const fetchWorkOrders = React.useCallback(async (term = "", after?: { id: number; status: WorkOrderStatus }) => {
    const params = new URLSearchParams();
    params.set("limit", "10");
    if (term) params.set("search", term);
    if (after?.id) {
      params.set("afterId", after.id.toString());
      params.set("afterStatus", after.status);
    }

    return fetchApi<PaginatedResult<WorkOrder>>({
      endpoint: `/workorders?${params.toString()}`,
    });
  }, []);

  const loadInitial = React.useCallback(
    async (term = "") => {
      setLoading(true);
      setSearchTerm(term);

      try {
        const { data, hasMore, nextCursor } = await fetchWorkOrders(term);
        setWorkOrders(data);
        setHasMore(hasMore);
        setCursor(nextCursor);
      } finally {
        setLoading(false);
      }
    },
    [fetchWorkOrders]
  );

  const loadMore = React.useCallback(async () => {
    if (loadingMore || !hasMore || !cursor) return;

    setLoadingMore(true);
    try {
      const { data, hasMore: newHasMore, nextCursor } = await fetchWorkOrders(searchTerm, cursor);

      setWorkOrders((prev) => {
        const existingIds = new Set(prev.map((w) => w.id));
        const newItems = data.filter((w) => !existingIds.has(w.id));
        return [...prev, ...newItems];
      });

      setHasMore(newHasMore);
      setCursor(nextCursor);
    } finally {
      setLoadingMore(false);
    }
  }, [fetchWorkOrders, searchTerm, cursor, hasMore, loadingMore]);

  React.useEffect(() => {
    loadInitial();
  }, [loadInitial]);

  const sentinelRef = useInfiniteScroll(
    loadMore,
    { threshold: 0.5, rootMargin: "150px" },
    hasMore && workOrders.length > 0
  );

  return (
    <>
      <h2>Work Orders</h2>

      <div className="option-row">
        <SearchBar className="wo-search" placeholder="Search" onChange={loadInitial} delay={300} />
        <Link to="/workorders/create" className="button create-new-link">
          <span className="icon icon-add" /> Add
        </Link>
      </div>

      {loading && <Loading />}

      {!loading && (
        <table>
          <thead>
            <tr>
              <th className="work-order-list-name">Name</th>
              <th className="work-order-list-status">Status</th>
            </tr>
          </thead>
          <tbody>
            {workOrders.length > 0 ? (
              <>
                {workOrders.map(({ id, name, status }) => (
                  <tr key={id} className="clickable-row" onClick={() => navigate(`/workorders/${id}`)}>
                    <td>
                      <Link to={`/workorders/${id}`}>{name}</Link>
                    </td>
                    <td>
                      <StatusBadge status={status} className="work-order-status" />
                    </td>
                  </tr>
                ))}
                <tr>
                  <td colSpan={2} className="loading-row">
                    {loadingMore && <Loading />}
                  </td>
                </tr>
              </>
            ) : (
              <tr>
                <td colSpan={2} className="empty-list">
                  No work orders found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      )}
      <div id="infinite-scroll-observer" ref={sentinelRef} style={{ height: "50px" }} />
    </>
  );
}
