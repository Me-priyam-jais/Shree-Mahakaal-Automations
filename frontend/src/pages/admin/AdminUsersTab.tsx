import type { User } from "../../types";

type AdminUsersTabProps = {
  users: User[];
  userRoleDrafts: Record<string, User["role"]>;
  saving: string;
  onRoleChange: (userId: string, role: User["role"]) => void;
  onSave: (userId: string) => Promise<void>;
};

export default function AdminUsersTab({
  users,
  userRoleDrafts,
  saving,
  onRoleChange,
  onSave,
}: AdminUsersTabProps) {
  return (
    <article className="card">
      <h2>User management</h2>
      <div className="admin-list">
        {users.map((adminUser) => (
          <article key={adminUser._id} className="admin-list__item">
            <div>
              <strong>{adminUser.name}</strong>
              <p>{adminUser.email}</p>
            </div>
            <div className="button-row">
              <select
                value={userRoleDrafts[adminUser._id] || adminUser.role}
                onChange={(event) =>
                  onRoleChange(adminUser._id, event.target.value as User["role"])
                }
              >
                <option value="User">User</option>
                <option value="Admin">Admin</option>
              </select>
              <button
                type="button"
                className="primary-button"
                disabled={saving === `user-${adminUser._id}`}
                onClick={() => onSave(adminUser._id)}
              >
                {saving === `user-${adminUser._id}` ? "Saving..." : "Update role"}
              </button>
            </div>
          </article>
        ))}
      </div>
    </article>
  );
}
