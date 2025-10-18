import './WorkOrderAssignee.css';

import React from "react";
import { User } from "@shared";

interface IProps {
  user: User;
}

export default function WorkOrderAssignee({ user }: IProps) {
  return (
    <span className="work-order-assignee">
      <span className="work-order-assignee-tooltip">{user.email}</span>
      {user.name}
    </span>
  );
}
