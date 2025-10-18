import "./WorkOrderForm.css";

import Button from "../components/library/Button";
import React from "react";
import { User } from "@shared";
import fetchApi from "../utils/fetchApi";
import { useNavigate } from "react-router-dom";

export default function WorkOrderForm() {
  const navigate = useNavigate();
  const [redirectToId, setRedirectToId] = React.useState<number>();
  const [form, setForm] = React.useState<{
    name: string;
    assigneeIds: number[];
  }>({
    name: "",
    assigneeIds: [],
  });
  const [users, setUsers] = React.useState<User[]>([]);

  React.useEffect(() => {
    (async () => {
      const { data: users } = await fetchApi({ endpoint: "/users" });
      setUsers(users);
    })();
  }, []);

  const handleCreate = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const { id } = await fetchApi({
      endpoint: `/workorders`,
      method: "POST",
      data: form,
    });
    setRedirectToId(id);
  };

  const handleUpdateAssignees = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const assigneeIds: number[] = [];
    for (const { selected, value } of Array.from(e.target.options)) {
      if (selected) {
        assigneeIds.push(Number(value));
      }
    }
    setForm({ ...form, assigneeIds });
  };

  const handleUpdateName = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm({ ...form, name: e.target.value });
  };

  if (redirectToId) {
    navigate(`/workorders/${redirectToId}`);
  }

  return (
    <div className="work-order-create">
      <h2>Create Work Order</h2>
      <form onSubmit={handleCreate}>
        <div className="form-input">
          <label>Name</label>
          <input autoFocus className="name-input" value={form.name} onChange={handleUpdateName} />
        </div>
        <div className="form-input">
          <label>Assignees</label>
          <select multiple size={5} value={form.assigneeIds.map(String)} onChange={handleUpdateAssignees}>
            {users.map((u) => (
              <option key={u.id} value={u.id}>
                {u.name}
              </option>
            ))}
          </select>
        </div>

        <div className="work-order-button-row">
          <Button type="submit">Create</Button>
        </div>
      </form>
    </div>
  );
}
