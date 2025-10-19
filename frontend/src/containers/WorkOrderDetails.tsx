import "./WorkOrderDetails.css";

import { WorkOrder, WorkOrderStatus } from "@shared";
import fetchApi, { HTTPError } from "../utils/fetchApi";
import { useNavigate, useParams } from "react-router-dom";

import Loading from "../components/library/Loading";
import React from "react";
import { StatusBadge } from "../components/StatusBadge";
import WorkOrderAssignee from "../components/WorkOrderAssignee";

type IWorkOrdetailsParams = {
  id: string;
};
interface IProps {}

export default function WorkOrderDetails(props: IProps) {
  const navigate = useNavigate();
  const params = useParams<IWorkOrdetailsParams>();
  const [shouldRedirect, setShouldRedirect] = React.useState(false);
  const [workOrder, setWorkOrder] = React.useState<WorkOrder>();

  const workOrderId = Number(params.id);

  const buttonText = (status: WorkOrderStatus) => {
    return `${status === WorkOrderStatus.OPEN ? "Close" : "Open"} Work Order`;
  };

  const handleToggleStatus = async () => {
    if (!workOrder) return;

    const newStatus = workOrder.status === WorkOrderStatus.OPEN ? WorkOrderStatus.CLOSED : WorkOrderStatus.OPEN;

    try {
      const { status }: { id: number; status: WorkOrderStatus } = await fetchApi({
        endpoint: `/workorders/${workOrder.id}`,
        method: "PUT",
        data: { status: newStatus },
      });

      setWorkOrder((prev) => (prev ? { ...prev, status } : prev));
    } catch (e) {
      console.error("Failed to update work order:", e);
    }
  };

  const handleDelete = async () => {
    if (!workOrder) return;

    if (!confirm(`Are you sure you want to delete work order: ${workOrder.name}?`)) {
      return;
    }
    await fetchApi({
      endpoint: `/workorders/${workOrder.id}`,
      method: "DELETE",
    });
    navigate("/workorders", { replace: true });
  };

  React.useEffect(() => {
    (async () => {
      if (!workOrderId) {
        setShouldRedirect(true);
      }

      try {
        const { workOrder }: { workOrder: WorkOrder } = await fetchApi({
          endpoint: `/workorders/${workOrderId}`,
        });
        setWorkOrder(workOrder);
      } catch (e) {
        if (e instanceof HTTPError && e.statusCode === 404) {
          setShouldRedirect(true);
        }
      }
    })();
  }, [workOrderId]);

  if (shouldRedirect) {
    navigate("/workorders");
  }

  if (!workOrder) {
    return <Loading />;
  }

  return (
    <div className="work-order-details">
      <div className="work-order-header">
        <button className="button-action" onClick={() => navigate("/workorders")}>
          <span className="icon icon-back"></span>
        </button>
        <h2>{workOrder.name}</h2>
        <div></div>
      </div>

      <div className="work-order-content">
        <div>
          <p className="label">Status</p>
          <StatusBadge status={workOrder.status}></StatusBadge>
        </div>
        <div className="work-order-assignees">
          <p className="label">Assignees</p>
          {workOrder.assignees.length ? (
            <div>
              {workOrder.assignees.map((assignee, index) => (
                <div key={index}>
                  <WorkOrderAssignee user={assignee} />
                </div>
              ))}
            </div>
          ) : (
            <em>None</em>
          )}
        </div>
        <div className="work-order-button-row">
          <button onClick={handleToggleStatus}>
            <span className="icon icon-task"></span> {buttonText(workOrder.status)}
          </button>
          <button className="button-destructive" onClick={handleDelete}>
            <span className="icon icon-delete"></span> Delete Work Order
          </button>
        </div>
      </div>
    </div>
  );
}
