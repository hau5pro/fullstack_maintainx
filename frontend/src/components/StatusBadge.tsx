import "./StatusBadge.css";

import React from "react";
import { WorkOrderStatus } from "@shared";

interface StatusBadgeProps {
  status: WorkOrderStatus;
  className?: string;
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status, className }) => {
  let colorClass: string;
  switch (status) {
    case WorkOrderStatus.OPEN:
      colorClass = "status-open";
      break;
    case WorkOrderStatus.CLOSED:
      colorClass = "status-closed";
      break;
    default:
      colorClass = "status-unknown";
      break;
  }

  const classes = ["status-badge", colorClass, className].filter(Boolean).join(" ");

  return <span className={classes}>{status}</span>;
};
