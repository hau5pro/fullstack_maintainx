import React from "react";
import { Link } from "react-router-dom";
import Loading from "../components/library/Loading";
import { IWorkOrder } from "../typings";
import fetchApi from "../utils/fetchApi";

interface IWorkOrderListItem extends Pick<IWorkOrder, "id" | "name" | "status"> {}

export default function WorkOrderList() {
  const [workOrders, setWorkOrders] = React.useState<IWorkOrderListItem[]>([]);

  React.useEffect(() => {
    (async () => {
      const { workOrders } = await fetchApi({ endpoint: "/workorders" });
      setWorkOrders(workOrders);
    })();
  }, []);

  if (!workOrders) {
    return <Loading />;
  }

  return (
    <>
      <div className="option-row">
        <Link to="/workorders/create" className="create-new-link">
          Create New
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
