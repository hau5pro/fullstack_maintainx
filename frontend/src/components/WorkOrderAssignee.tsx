import { User } from "@shared";
import React from "react";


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
