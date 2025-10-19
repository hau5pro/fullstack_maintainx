import './WorkOrderList.css';

import { Link, useNavigate } from "react-router-dom";
import { PaginatedResult, WorkOrder } from "@shared";

import Loading from "../components/library/Loading";
import React from "react";
import { StatusBadge } from '../components/StatusBadge';
import fetchApi from "../utils/fetchApi";

interface IWorkOrderListItem extends Pick<WorkOrder, "id" | "name" | "status"> {}

export default function WorkOrderList() {
  const [workOrders, setWorkOrders] = React.useState<IWorkOrderListItem[]>([]);
  const navigate = useNavigate();

  React.useEffect(() => {
    (async () => {
      const { data: workOrders } = await fetchApi<PaginatedResult<WorkOrder>>({ endpoint: "/workorders" });
      setWorkOrders(workOrders);
    })();
  }, []);

  if (!workOrders.length) {
    return <Loading />;
  }

  return (
    <>
      <h2>Work Orders</h2>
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
              <tr key={id} className="clickable-row" onClick={() => navigate(`/workorders/${id}`)}>
                <td>
                  <Link to={`/workorders/${id}`}>{name}</Link>
                </td>
                <td><StatusBadge status={status} className='work-order-status'></StatusBadge></td>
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
