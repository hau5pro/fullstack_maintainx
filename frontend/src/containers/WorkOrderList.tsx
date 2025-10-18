import './WorkOrderList.css';

import { PaginatedResult, WorkOrder } from "@shared";

import { Link } from "react-router-dom";
import Loading from "../components/library/Loading";
import React from "react";
import fetchApi from "../utils/fetchApi";

interface IWorkOrderListItem extends Pick<WorkOrder, "id" | "name" | "status"> {}

export default function WorkOrderList() {
  const [workOrders, setWorkOrders] = React.useState<IWorkOrderListItem[]>([]);

  React.useEffect(() => {
    (async () => {
      const { data: workOrders } = await fetchApi<PaginatedResult<WorkOrder>>({ endpoint: "/workorders" });
      setWorkOrders(workOrders);
    })();
  }, []);

  if (!workOrders) {
    return <Loading />;
  }

  return (
    <>
      <div className="option-row">
        <Link to="/workorders/create" className="button create-new-link">
          <span className="icon icon-add"></span> Add
        </Link>
      </div>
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
              <tr key={id}>
                <td>
                  <Link to={`/workorders/${id}`}>{name}</Link>
                </td>
                <td>{status}</td>
              </tr>
            ))
          ) : (
            <tr>
              <td colSpan={2} className="empty-list">
                There are currently no work orders.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </>
  );
}
