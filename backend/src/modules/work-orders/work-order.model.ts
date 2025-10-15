import { User } from "../users/user.model";

// This generates runtime values, thus this file can't be .d.ts.
export enum WorkOrderStatus {
  OPEN = "OPEN",
  CLOSED = "CLOSED",
}

export class WorkOrder {
  constructor(
    public id: number,
    public name: string,
    public status: WorkOrderStatus,
    public assignees: User[]
  ) {}
}
