import { PaginatedResult, User } from "@shared";

import Loading from "../components/library/Loading";
import React from "react";
import WorkOrderAssignee from "../components/WorkOrderAssignee";
import fetchApi from "../utils/fetchApi";

export default function UnassignedUsers() {
  const [users, setUsers] = React.useState<User[]>([]);

  React.useEffect(() => {
    (async () => {
      
      const { data: users } = await fetchApi<PaginatedResult<User>>({ endpoint: "/users/productivity" });
      setUsers(users);
    })();
  }, []);

  if (!users.length) {
    return <Loading />;
  }

  return (
    <div>
      <h2>Unassigned Users</h2>
      <div className="users">
        {users.length ? (
          users.map((user, index) => (
            <div key={index}>
              <WorkOrderAssignee user={user} />
            </div>
          ))
        ) : (
          <em>None</em>
        )}
      </div>
    </div>
  );
}
