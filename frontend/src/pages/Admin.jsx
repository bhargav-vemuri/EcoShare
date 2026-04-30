import { useEffect, useState } from 'react';
import {
  adminGetUsers, adminGetRides, adminGetStats,
  adminDeleteRide, adminDeleteUser, adminBanUser, adminChangeRole,
} from '../api';
import toast from 'react-hot-toast';
import { Users, Car, CheckCircle, TrendingUp, Trash2, ShieldCheck, Ban, UserX, Shield } from 'lucide-react';
import { format } from 'date-fns';

export default function Admin() {
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [rides, setRides] = useState([]);
  const [tab, setTab] = useState('overview');
  const [loading, setLoading] = useState(true);

  const fetchAll = async () => {
    setLoading(true);
    try {
      const [s, u, r] = await Promise.all([adminGetStats(), adminGetUsers(), adminGetRides()]);
      setStats(s.data);
      // Handle both paginated and flat response
      setUsers(u.data.users ?? u.data);
      setRides(r.data.rides ?? r.data);
    } catch {
      toast.error('Failed to load admin data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchAll(); }, []);

  const handleDeleteRide = async (id) => {
    if (!window.confirm('Permanently delete this ride? This cannot be undone.')) return;
    try {
      await adminDeleteRide(id);
      toast.success('Ride deleted');
      fetchAll();
    } catch {
      toast.error('Failed to delete ride');
    }
  };

  const handleDeleteUser = async (id, name) => {
    if (!window.confirm(`Delete "${name}"? This will remove all their rides and bookings.`)) return;
    try {
      await adminDeleteUser(id);
      toast.success('User deleted');
      fetchAll();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete user');
    }
  };

  const handleBan = async (id, isBanned, name) => {
    const action = isBanned ? 'Unban' : 'Ban';
    if (!window.confirm(`${action} "${name}"?`)) return;
    try {
      await adminBanUser(id);
      toast.success(`User ${isBanned ? 'unbanned' : 'banned'}`);
      fetchAll();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update ban status');
    }
  };

  const handleRoleChange = async (id, currentRole, name) => {
    const newRole = currentRole === 'admin' ? 'user' : 'admin';
    if (!window.confirm(`Change "${name}" role to "${newRole}"?`)) return;
    try {
      await adminChangeRole(id, newRole);
      toast.success(`Role changed to "${newRole}"`);
      fetchAll();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to change role');
    }
  };

  const statCards = stats
    ? [
        { icon: <Users size={22} />, label: 'Total Users', value: stats.totalUsers, color: 'stat-blue' },
        { icon: <Car size={22} />, label: 'Total Rides', value: stats.totalRides, color: 'stat-green' },
        { icon: <TrendingUp size={22} />, label: 'Active Rides', value: stats.activeRides, color: 'stat-orange' },
        { icon: <CheckCircle size={22} />, label: 'Completed', value: stats.completedRides, color: 'stat-purple' },
        { icon: <Ban size={22} />, label: 'Banned Users', value: stats.bannedUsers ?? 0, color: 'stat-red' },
      ]
    : [];

  return (
    <div className="page-container">
      <div className="page-heading">
        <div className="admin-title">
          <ShieldCheck size={28} className="admin-shield" />
          <div>
            <h1>Admin Panel</h1>
            <p>Monitor and manage the EcoShare platform</p>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="loading-grid">
          {[1, 2, 3, 4].map((i) => <div key={i} className="skeleton-card" />)}
        </div>
      ) : (
        <>
          {/* Stats */}
          <div className="stats-grid">
            {statCards.map((s, i) => (
              <div key={i} className={`stat-card ${s.color}`}>
                <div className="stat-icon">{s.icon}</div>
                <div className="stat-content">
                  <div className="stat-value">{s.value}</div>
                  <div className="stat-label">{s.label}</div>
                </div>
              </div>
            ))}
          </div>

          {/* Tabs */}
          <div className="tab-bar">
            <button className={`tab-btn ${tab === 'overview' ? 'tab-active' : ''}`} onClick={() => setTab('overview')}>
              Overview
            </button>
            <button className={`tab-btn ${tab === 'users' ? 'tab-active' : ''}`} onClick={() => setTab('users')}>
              Users ({users.length})
            </button>
            <button className={`tab-btn ${tab === 'rides' ? 'tab-active' : ''}`} onClick={() => setTab('rides')}>
              Rides ({rides.length})
            </button>
          </div>

          {/* Users Table */}
          {tab === 'users' && (
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Name</th>
                    <th>Email</th>
                    <th>Role</th>
                    <th>Status</th>
                    <th>Joined</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((u, i) => (
                    <tr key={u._id} className={u.isBanned ? 'row-banned' : ''}>
                      <td className="td-num">{i + 1}</td>
                      <td>
                        <div className="table-user">
                          <div className="table-avatar">{u.name.charAt(0)}</div>
                          <span>{u.name}</span>
                        </div>
                      </td>
                      <td className="td-email">{u.email}</td>
                      <td>
                        <span className={`role-pill ${u.role === 'admin' ? 'role-admin' : 'role-user'}`}>
                          {u.role}
                        </span>
                      </td>
                      <td>
                        <span className={`role-pill ${u.isBanned ? 'role-banned' : 'role-ok'}`}>
                          {u.isBanned ? '🚫 Banned' : '✅ Active'}
                        </span>
                      </td>
                      <td className="td-date">{format(new Date(u.createdAt), 'MMM d, yyyy')}</td>
                      <td>
                        <div className="admin-actions">
                          {u.role !== 'admin' && (
                            <>
                              <button
                                className={`btn-icon ${u.isBanned ? 'btn-icon-green' : 'btn-icon-warn'}`}
                                title={u.isBanned ? 'Unban user' : 'Ban user'}
                                onClick={() => handleBan(u._id, u.isBanned, u.name)}
                              >
                                <Ban size={14} />
                              </button>
                              <button
                                className="btn-icon btn-icon-red"
                                title="Delete user"
                                onClick={() => handleDeleteUser(u._id, u.name)}
                              >
                                <UserX size={14} />
                              </button>
                            </>
                          )}
                          <button
                            className="btn-icon btn-icon-blue"
                            title={`Change to ${u.role === 'admin' ? 'user' : 'admin'}`}
                            onClick={() => handleRoleChange(u._id, u.role, u.name)}
                          >
                            <Shield size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Rides Table */}
          {tab === 'rides' && (
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Route</th>
                    <th>Creator</th>
                    <th>Time</th>
                    <th>Seats</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {rides.map((r, i) => (
                    <tr key={r._id}>
                      <td className="td-num">{i + 1}</td>
                      <td>
                        <span className="route-cell">{r.origin} → {r.destination}</span>
                      </td>
                      <td>{r.creatorId?.name || 'N/A'}</td>
                      <td className="td-date">{format(new Date(r.time), 'MMM d, h:mm a')}</td>
                      <td>{r.availableSeats}/{r.totalSeats}</td>
                      <td>
                        <span className={`status-badge status-${r.status}`}>
                          {r.status}
                        </span>
                      </td>
                      <td>
                        <button className="btn-delete" onClick={() => handleDeleteRide(r._id)}>
                          <Trash2 size={15} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Overview */}
          {tab === 'overview' && (
            <div className="overview-split">
              <div className="overview-panel">
                <h3>Recent Users</h3>
                {users.slice(0, 5).map((u) => (
                  <div key={u._id} className="overview-row">
                    <div className="table-avatar">{u.name.charAt(0)}</div>
                    <div>
                      <div className="ov-name">{u.name}</div>
                      <div className="ov-sub">{u.email}</div>
                    </div>
                    <span className={`role-pill ${u.role === 'admin' ? 'role-admin' : 'role-user'}`}>{u.role}</span>
                  </div>
                ))}
              </div>
              <div className="overview-panel">
                <h3>Recent Rides</h3>
                {rides.slice(0, 5).map((r) => (
                  <div key={r._id} className="overview-row">
                    <span className={`status-dot status-${r.status}`} />
                    <div>
                      <div className="ov-name">{r.origin} → {r.destination}</div>
                      <div className="ov-sub">{r.creatorId?.name} • {format(new Date(r.time), 'MMM d, h:mm a')}</div>
                    </div>
                    <span className="ov-seats">{r.availableSeats}/{r.totalSeats}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
