import "./WorkOrderList.css";

import { Link, useNavigate } from "react-router-dom";
import { PaginatedResult, WorkOrder } from "@shared";

import Loading from "../components/library/Loading";
import React from "react";
import SearchBar from "../components/library/SearchBar";
import { StatusBadge } from "../components/StatusBadge";
import fetchApi from "../utils/fetchApi";

interface IWorkOrderListItem extends Pick<WorkOrder, "id" | "name" | "status"> {}

export default function WorkOrderList() {
  const [workOrders, setWorkOrders] = React.useState<IWorkOrderListItem[]>([]);
  const [loading, setLoading] = React.useState(true);
  const navigate = useNavigate();

  // Centralized fetch function
  const handleSearch = React.useCallback(async (term: string) => {
    setLoading(true);
    const query = term ? `?search=${encodeURIComponent(term)}` : "";
    const { data } = await fetchApi<PaginatedResult<WorkOrder>>({
      endpoint: `/workorders${query}`,
    });
    setWorkOrders(data);
    setLoading(false);
  }, []);

  // Initial fetch (no search)
  React.useEffect(() => {
    handleSearch("");
  }, []);

  return (
  <>
    <h2>Work Orders</h2>

    <div className="option-row">
      <SearchBar
        className="wo-search"
        placeholder="Search"
        onChange={handleSearch}
        delay={300}
      />
      <Link to="/workorders/create" className="button create-new-link">
        <span className="icon icon-add"></span> Add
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
          {workOrders.length ? (
            workOrders.map(({ id, name, status }) => (
              <tr
                key={id}
                className="clickable-row"
                onClick={() => navigate(`/workorders/${id}`)}
              >
                <td>
                  <Link to={`/workorders/${id}`}>{name}</Link>
                </td>
                <td>
                  <StatusBadge
                    status={status}
                    className="work-order-status"
                  />
                </td>
              </tr>
            ))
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
  </>
);

}
