import './WorkOrderDetails.css';

import fetchApi, { HTTPError } from "../utils/fetchApi";
import { useNavigate, useParams } from "react-router-dom";

import Loading from "../components/library/Loading";
import React from "react";
import { WorkOrder } from "@shared";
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
      <h2>{workOrder.name}</h2>
      <p>
        <strong>Status:</strong> {workOrder.status}
      </p>
      <div>
        <strong>Assignees:</strong>{" "}
        {workOrder.assignees.length ? (
          <div>
            <ul>
              {workOrder.assignees.map((assignee, index) => (
                <li key={index}>
                  <WorkOrderAssignee user={assignee} />
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <em>None</em>
        )}
      </div>
      <div className="work-order-button-row">
        <button>Close</button>
      </div>
    </div>
  );
}
