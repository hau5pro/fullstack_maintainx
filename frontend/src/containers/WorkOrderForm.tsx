import "./WorkOrderForm.css";

import { PaginatedResult, User } from "@shared";

import Autocomplete from "../components/library/AutoComplete";
import Button from "../components/library/Button";
import Loading from "../components/library/Loading";
import React from "react";
import fetchApi from "../utils/fetchApi";
import { useNavigate } from "react-router-dom";

export default function WorkOrderForm() {
  const navigate = useNavigate();
  const [redirectToId, setRedirectToId] = React.useState<number>();
  const [form, setForm] = React.useState<{ name: string; assigneeIds: number[] }>({
    name: "",
    assigneeIds: [],
  });
  const [errors, setErrors] = React.useState<{ name: string; assignee: string; create: string }>({
    name: "",
    assignee: "",
    create: "",
  });
  const [users, setUsers] = React.useState<Record<number, User>>({});
  const [buttonDisabled, setButtonDisabled] = React.useState(false);

  const handleCreate = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const newErrors = { name: "", assignee: "", create: "" };
    let hasError = false;

    if (form.name.trim().length < 1) {
      newErrors.name = "Name is required.";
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
    } catch {
      setErrors((prev) => ({ ...prev, create: "Failed to create work order." }));
    } finally {
      setButtonDisabled(false);
    }
  };

  const handleAddAssignee = (user: User) => {
    setUsers((prev) => ({ ...prev, [user.id]: user }));
    setForm((prev) => ({
      ...prev,
      assigneeIds: prev.assigneeIds.includes(user.id) ? prev.assigneeIds : [...prev.assigneeIds, user.id],
    }));
  };

  const handleRemoveAssignee = (id: number) => {
    setForm((prev) => ({
      ...prev,
      assigneeIds: prev.assigneeIds.filter((a) => a !== id),
    }));
  };

  const handleUpdateName = (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm({ ...form, name: e.target.value });
  };

  const fetchUserResults = React.useCallback(
    async (term: string): Promise<User[]> => {
      if (term.trim().length < 2) return [];

      const excludeParam = form.assigneeIds.length > 0 ? `&exclude=${form.assigneeIds.join(",")}` : "";

      const { data } = await fetchApi<PaginatedResult<User>>({
        endpoint: `/users?search=${encodeURIComponent(term)}&limit=5${excludeParam}`,
      });

      // Use a functional setUsers to avoid dependency issues
      setUsers((prev) => {
        const merged = { ...prev };
        for (const user of data) merged[user.id] = user;
        return merged;
      });

      return data;
    },
    [form.assigneeIds] // ✅ memoize only when assigneeIds change
  );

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
          <Autocomplete
            placeholder="Add assignee..."
            fetchResults={fetchUserResults}
            renderItem={(user) => <span>{user.name}</span>}
            onSelect={handleAddAssignee}
          />

          <div className="added-assignees">
            {form.assigneeIds.length ? (
              form.assigneeIds.map((id) => {
                const user = users[id];
                return (
                  <div key={id} className="assignee-chip">
                    {user?.name ?? `User #${id}`}
                    <button type="button" onClick={() => handleRemoveAssignee(id)}>
                      <span className="icon icon-close"></span>
                    </button>
                  </div>
                );
              })
            ) : (
              <em>No Assignees</em>
            )}
          </div>

          {errors.assignee && <span className="error">{errors.assignee}</span>}
        </div>

        <div className="work-order-button-row">
          <Button disabled={buttonDisabled} type="submit">
            <div className="submit-button">
              {buttonDisabled && <Loading />}
              Create
            </div>
          </Button>
          {errors.create && <span className="error">{errors.create}</span>}
        </div>
      </form>
    </div>
  );
}
