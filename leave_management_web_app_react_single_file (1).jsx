import React, { useState, useEffect } from "react";

// Leave Management App - Single-file React component (Tailwind-ready)
// How this works:
// - Uses localStorage as a simple demo "database".
// - Contains two roles: Employee and Manager (admin).
// - Employees can apply for leave, view balance & history.
// - Managers can view pending requests and approve/reject.
// - This file is meant as a self-contained starting point — drop into a React app.

export default function LeaveManagementApp() {
  // --- Sample data (created on first run) ---
  const sampleUsers = [
    { id: "u1", name: "Gayan Lakshitha", role: "employee", email: "gayan@example.com", annualLeave: 14 },
    { id: "u2", name: "Manager Chanaka", role: "manager", email: "chanaka@example.com", annualLeave: 20 },
  ];

  const [users, setUsers] = useState(() => {
    const raw = localStorage.getItem("lm_users");
    if (raw) return JSON.parse(raw);
    localStorage.setItem("lm_users", JSON.stringify(sampleUsers));
    return sampleUsers;
  });

  const [leaves, setLeaves] = useState(() => {
    const raw = localStorage.getItem("lm_leaves");
    if (raw) return JSON.parse(raw);
    const demo = [];
    localStorage.setItem("lm_leaves", JSON.stringify(demo));
    return demo;
  });

  const [currentUserId, setCurrentUserId] = useState(() => localStorage.getItem("lm_currentUser") || "");

  useEffect(() => localStorage.setItem("lm_users", JSON.stringify(users)), [users]);
  useEffect(() => localStorage.setItem("lm_leaves", JSON.stringify(leaves)), [leaves]);
  useEffect(() => localStorage.setItem("lm_currentUser", currentUserId), [currentUserId]);

  const currentUser = users.find((u) => u.id === currentUserId) || null;

  // --- Helper functions ---
  function calcWorkingDays(start, end) {
    // simple inclusive days count ignoring weekends (Mon-Fri counted)
    const s = new Date(start);
    const e = new Date(end);
    if (e < s) return 0;
    let count = 0;
    for (let d = new Date(s); d <= e; d.setDate(d.getDate() + 1)) {
      const day = d.getDay();
      if (day !== 0 && day !== 6) count += 1; // Mon-Fri
    }
    return count;
  }

  function applyLeave({ userId, startDate, endDate, type, reason }) {
    const days = calcWorkingDays(startDate, endDate);
    const newLeave = {
      id: "L" + Date.now(),
      userId,
      startDate,
      endDate,
      requestedOn: new Date().toISOString(),
      days,
      type,
      reason,
      status: "Pending",
      managerReply: "",
    };
    setLeaves((p) => [newLeave, ...p]);
  }

  function updateLeaveStatus(leaveId, status, managerReply = "") {
    setLeaves((prev) => prev.map((l) => (l.id === leaveId ? { ...l, status, managerReply } : l)));
  }

  function getUserLeaves(userId) {
    return leaves.filter((l) => l.userId === userId).sort((a, b) => new Date(b.requestedOn) - new Date(a.requestedOn));
  }

  function calcUsedLeave(userId) {
    const approved = leaves.filter((l) => l.userId === userId && l.status === "Approved");
    return approved.reduce((s, l) => s + (l.days || 0), 0);
  }

  // --- UI state ---
  const [view, setView] = useState("dashboard");
  const [form, setForm] = useState({ startDate: "", endDate: "", type: "Annual", reason: "" });
  const [notif, setNotif] = useState(null);

  // Simple notifications
  useEffect(() => {
    if (!notif) return;
    const t = setTimeout(() => setNotif(null), 4000);
    return () => clearTimeout(t);
  }, [notif]);

  // --- Components ---
  const LoginCard = () => (
    <div className="max-w-md mx-auto border rounded-xl p-6 shadow-md bg-white">
      <h2 className="text-xl font-semibold mb-4">Quick Login (Demo)</h2>
      <p className="text-sm text-gray-600 mb-3">Select a sample user to continue.</p>
      <div className="space-y-3">
        {users.map((u) => (
          <button
            key={u.id}
            onClick={() => {
              setCurrentUserId(u.id);
              setView("dashboard");
              setNotif({ type: "success", text: `Logged in as ${u.name}` });
            }}
            className="w-full text-left px-4 py-2 rounded-md border hover:shadow-sm"
          >
            <div className="flex justify-between">
              <div>
                <div className="font-medium">{u.name}</div>
                <div className="text-xs text-gray-500">{u.role}</div>
              </div>
              <div className="text-sm text-gray-600">{u.email}</div>
            </div>
          </button>
        ))}
      </div>
    </div>
  );

  const Header = () => (
    <header className="flex items-center justify-between py-4 px-6 bg-slate-50 border-b">
      <div>
        <h1 className="text-lg font-bold">Leave Management</h1>
        <div className="text-xs text-gray-500">Simple demo — localStorage only</div>
      </div>
      <div className="flex items-center gap-4">
        <nav className="flex gap-2">
          {currentUser && (
            <>
              <button onClick={() => setView("dashboard")} className="px-3 py-1 rounded-md hover:bg-slate-100">Dashboard</button>
              {currentUser.role === "manager" && (
                <button onClick={() => setView("manage")} className="px-3 py-1 rounded-md hover:bg-slate-100">Manage</button>
              )}
            </>
          )}
        </nav>
        {currentUser ? (
          <div className="flex items-center gap-3">
            <div className="text-sm">{currentUser.name}</div>
            <button
              onClick={() => {
                setCurrentUserId("");
                setView("login");
                setNotif({ type: "info", text: "Logged out" });
              }}
              className="px-3 py-1 border rounded-md"
            >
              Logout
            </button>
          </div>
        ) : (
          <button onClick={() => setView("login")} className="px-3 py-1 border rounded-md">Login</button>
        )}
      </div>
    </header>
  );

  const Dashboard = () => {
    if (!currentUser) return <LoginCard />;
    const used = calcUsedLeave(currentUser.id);
    const balance = (currentUser.annualLeave || 0) - used;
    const myLeaves = getUserLeaves(currentUser.id);

    return (
      <div className="p-6">
        <div className="grid md:grid-cols-3 gap-6">
          <div className="col-span-2 bg-white p-4 rounded-xl shadow-sm">
            <h2 className="font-semibold text-lg mb-3">Apply for Leave</h2>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!form.startDate || !form.endDate) {
                  setNotif({ type: "error", text: "Please select start and end dates" });
                  return;
                }
                const days = calcWorkingDays(form.startDate, form.endDate);
                if (days <= 0) {
                  setNotif({ type: "error", text: "End date must be after start date (working days)" });
                  return;
                }
                if (days > balance && form.type === "Annual") {
                  setNotif({ type: "error", text: `Insufficient annual leave balance (${balance} days)` });
                  return;
                }
                applyLeave({ userId: currentUser.id, ...form });
                setForm({ startDate: "", endDate: "", type: "Annual", reason: "" });
                setNotif({ type: "success", text: `Leave request submitted (${days} working days)` });
              }}
            >
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-sm">Start date</label>
                  <input value={form.startDate} onChange={(e) => setForm((p) => ({ ...p, startDate: e.target.value }))} type="date" className="w-full px-3 py-2 border rounded-md mt-1" />
                </div>
                <div>
                  <label className="text-sm">End date</label>
                  <input value={form.endDate} onChange={(e) => setForm((p) => ({ ...p, endDate: e.target.value }))} type="date" className="w-full px-3 py-2 border rounded-md mt-1" />
                </div>
              </div>

              <div className="mt-3 grid grid-cols-2 gap-3">
                <div>
                  <label className="text-sm">Type</label>
                  <select value={form.type} onChange={(e) => setForm((p) => ({ ...p, type: e.target.value }))} className="w-full px-3 py-2 border rounded-md mt-1">
                    <option>Annual</option>
                    <option>Sick</option>
                    <option>Unpaid</option>
                    <option>Other</option>
                  </select>
                </div>
                <div>
                  <label className="text-sm">Reason (optional)</label>
                  <input value={form.reason} onChange={(e) => setForm((p) => ({ ...p, reason: e.target.value }))} placeholder="Reason" className="w-full px-3 py-2 border rounded-md mt-1" />
                </div>
              </div>

              <div className="mt-4 flex gap-2">
                <button type="submit" className="px-4 py-2 bg-slate-800 text-white rounded-md">Submit Request</button>
                <button type="button" onClick={() => setForm({ startDate: "", endDate: "", type: "Annual", reason: "" })} className="px-4 py-2 border rounded-md">Reset</button>
              </div>
            </form>

            <div className="mt-6">
              <h3 className="font-semibold mb-2">My Leave History</h3>
              <div className="space-y-2">
                {myLeaves.length === 0 && <div className="text-sm text-gray-500">No leave requests yet.</div>}
                {myLeaves.map((l) => (
                  <div key={l.id} className="p-3 border rounded-md flex justify-between items-center">
                    <div>
                      <div className="font-medium">{l.type} — {l.days} day(s)</div>
                      <div className="text-xs text-gray-600">{new Date(l.startDate).toLocaleDateString()} to {new Date(l.endDate).toLocaleDateString()}</div>
                      <div className="text-xs text-gray-500">Requested: {new Date(l.requestedOn).toLocaleString()}</div>
                    </div>
                    <div className="text-sm">
                      <div className={`px-2 py-1 rounded-full ${l.status === 'Approved' ? 'bg-green-100 text-green-800' : l.status === 'Rejected' ? 'bg-red-100 text-red-800' : 'bg-yellow-100 text-yellow-800'}`}>
                        {l.status}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="bg-white p-4 rounded-xl shadow-sm">
            <h3 className="font-semibold">Leave Balance</h3>
            <div className="mt-3">
              <div className="text-3xl font-bold">{balance}</div>
              <div className="text-sm text-gray-500">of {currentUser.annualLeave || 0} annual days remaining</div>
              <div className="mt-4">
                <div className="text-sm font-medium">Quick stats</div>
                <div className="mt-2 text-sm">
                  <div>Used: {used} days</div>
                  <div>Pending: {leaves.filter((l) => l.userId === currentUser.id && l.status === 'Pending').length} requests</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  };

  const ManagePage = () => {
    if (!currentUser || currentUser.role !== "manager") return <LoginCard />;
    const pending = leaves.filter((l) => l.status === "Pending").sort((a, b) => new Date(b.requestedOn) - new Date(a.requestedOn));

    return (
      <div className="p-6">
        <h2 className="text-lg font-semibold mb-4">Pending Leave Requests</h2>
        {pending.length === 0 && <div className="text-sm text-gray-500">No pending requests.</div>}
        <div className="space-y-3">
          {pending.map((l) => {
            const u = users.find((x) => x.id === l.userId) || { name: "Unknown" };
            return (
              <div key={l.id} className="bg-white p-4 rounded-md shadow-sm border">
                <div className="flex justify-between">
                  <div>
                    <div className="font-medium">{u.name} — {l.type}</div>
                    <div className="text-sm text-gray-600">{l.days} working day(s) — {new Date(l.startDate).toLocaleDateString()} to {new Date(l.endDate).toLocaleDateString()}</div>
                    <div className="text-xs text-gray-500 mt-1">Requested: {new Date(l.requestedOn).toLocaleString()}</div>
                    {l.reason && <div className="mt-2 text-sm">Reason: {l.reason}</div>}
                  </div>

                  <div className="flex flex-col gap-2">
                    <button
                      onClick={() => {
                        updateLeaveStatus(l.id, "Approved", `Approved by ${currentUser.name}`);
                        setNotif({ type: "success", text: `Approved ${u.name}'s request (${l.days} days)` });
                      }}
                      className="px-3 py-1 rounded-md border"
                    >
                      Approve
                    </button>
                    <button
                      onClick={() => {
                        updateLeaveStatus(l.id, "Rejected", `Rejected by ${currentUser.name}`);
                        setNotif({ type: "error", text: `Rejected ${u.name}'s request` });
                      }}
                      className="px-3 py-1 rounded-md border"
                    >
                      Reject
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-6">
          <h3 className="font-semibold mb-2">All Requests</h3>
          <div className="space-y-2">
            {leaves.length === 0 && <div className="text-sm text-gray-500">No requests</div>}
            {leaves.map((l) => {
              const u = users.find((x) => x.id === l.userId) || { name: "Unknown" };
              return (
                <div key={l.id} className="p-2 border rounded-md flex justify-between items-center">
                  <div className="text-sm">{u.name} — {l.type} — {l.days}d — {l.status}</div>
                  <div className="text-xs text-gray-500">{new Date(l.requestedOn).toLocaleString()}</div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-slate-100">
      <Header />

      {notif && (
        <div className={`fixed right-6 top-6 px-4 py-2 rounded-md shadow-md ${notif.type === 'success' ? 'bg-green-50 border border-green-200' : notif.type === 'error' ? 'bg-red-50 border border-red-200' : 'bg-blue-50 border border-blue-200'}`}>
          <div className="text-sm">{notif.text}</div>
        </div>
      )}

      <main className="max-w-6xl mx-auto py-8">
        {view === "login" && <LoginCard />}
        {view === "dashboard" && <Dashboard />}
        {view === "manage" && <ManagePage />}
      </main>

      <footer className="text-center py-6 text-xs text-gray-500">
        Demo leave management • Local demo only • Customize for production (add authentication, backend, DB)
      </footer>
    </div>
  );
}
