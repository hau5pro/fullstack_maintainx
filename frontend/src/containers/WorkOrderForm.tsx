import "./WorkOrderForm.css";

import Button from "../components/library/Button";
import Loading from "../components/library/Loading";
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
  const [errors, setErrors] = React.useState<{
    name: string;
    assignee: string;
    create: string;
  }>({
    name: "",
    assignee: "",
    create: "",
  });
  const [users, setUsers] = React.useState<User[]>([]);
  const [buttonDisabled, setButtonDisabled] = React.useState<boolean>(false);

  React.useEffect(() => {
    (async () => {
      const { data: users } = await fetchApi({ endpoint: "/users" });
      setUsers(users);
    })();
  }, []);

  const handleCreate = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    // Would prefer to use a validation library for this but this will do.
    let hasError = false;
    const newErrors = { name: "", assignee: "", create: "" };

    if (form.name.trim().length < 1) {
      newErrors.name = "Name is required.";
      hasError = true;
    }

    if (form.assigneeIds.length < 0) {
      newErrors.assignee = "0 or more assignees are required.";
      hasError = true;
    }

    setErrors(newErrors);
    if (hasError) return;

    setButtonDisabled(true);
    try {
      const { id } = await fetchApi({
        endpoint: `/workorders`,
        method: "POST",
        data: form,
      });
      setRedirectToId(id);
    } catch (error) {
      const newErrors = { ...errors };
      newErrors.create = "Failed to create work order.";
      setErrors(newErrors);
    } finally {
      setButtonDisabled(false);
    }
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
      <h2>Add Work Order</h2>
      <form onSubmit={handleCreate}>
        <div className="form-input">
          <label>Name</label>
          <input autoFocus className="name-input" value={form.name} onChange={handleUpdateName} />
          {errors.name && <span className="error">{errors.name}</span>}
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
          {errors.assignee && <span className="error">{errors.assignee}</span>}
        </div>
        <div className="work-order-button-row">
          <Button disabled={buttonDisabled} type="submit">
            <div className="submit-button">
              {buttonDisabled && <Loading></Loading>}
              Create
            </div>
          </Button>
          {errors.create && <span className="error">{errors.create}</span>}
        </div>
      </form>
    </div>
  );
}
