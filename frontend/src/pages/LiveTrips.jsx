import { useEffect, useState, useCallback } from 'react';
import { getAllRides, joinRide, leaveRide, cancelRide } from '../api';
import RideCard from '../components/RideCard';
import toast from 'react-hot-toast';
import { Search, RefreshCw, Car, Bike, Filter, Radio } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const POLL_INTERVAL = 15000; // 15 seconds

export default function LiveTrips() {
  const { user } = useAuth();
  const [rides, setRides] = useState([]);
  const [filtered, setFiltered] = useState([]);
  const [loading, setLoading] = useState(true);
  const [joining, setJoining] = useState(null);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('active');
  const [lastUpdated, setLastUpdated] = useState(null);
  const [pulse, setPulse] = useState(false);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const fetchRides = useCallback(async (silent = false, currentPage = 1) => {
    if (!silent) setLoading(true);
    try {
      const params = { page: currentPage, limit: 20 };
      if (typeFilter !== 'all') params.type = typeFilter;
      if (statusFilter !== 'all') params.status = statusFilter;
      const { data } = await getAllRides(params);
      // Backend now returns { rides, total, page, pages }
      const ridesData = data.rides ?? data; // backward compat
      setRides(ridesData);
      setTotalPages(data.pages ?? 1);
      setLastUpdated(new Date());
      setPulse(true);
      setTimeout(() => setPulse(false), 800);
    } catch {
      if (!silent) toast.error('Failed to load rides');
    } finally {
      setLoading(false);
    }
  }, [typeFilter, statusFilter]);

  // Initial fetch + polling
  useEffect(() => {
    setPage(1);
    fetchRides(false, 1);
    const interval = setInterval(() => fetchRides(true, page), POLL_INTERVAL);
    return () => clearInterval(interval);
  }, [fetchRides]);

  // Re-fetch on page change
  useEffect(() => {
    fetchRides(false, page);
  }, [page]);

  // Client-side search filter
  useEffect(() => {
    const q = search.toLowerCase();
    setFiltered(
      rides.filter(
        (r) =>
          !q ||
          r.origin.toLowerCase().includes(q) ||
          r.destination.toLowerCase().includes(q) ||
          r.creatorId?.name?.toLowerCase().includes(q)
      )
    );
  }, [rides, search]);

  const handleJoin = async (id) => {
    setJoining(id);
    try {
      await joinRide(id);
      toast.success('🎉 You joined the ride!');
      fetchRides(true, page);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to join ride');
    } finally {
      setJoining(null);
    }
  };

  const handleLeave = async (id) => {
    if (!window.confirm('Are you sure you want to leave this ride?')) return;
    try {
      await leaveRide(id);
      toast.success('You left the ride');
      fetchRides(true, page);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to leave ride');
    }
  };

  const handleCancel = async (id) => {
    if (!window.confirm('Cancel this ride? All participants will lose their spots.')) return;
    try {
      await cancelRide(id);
      toast.success('Ride cancelled');
      fetchRides(true, page);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to cancel ride');
    }
  };

  return (
    <div className="page-container">
      {/* Header */}
      <div className="live-header">
        <div className="live-title-row">
          <div className="live-dot-wrap">
            <span className={`live-dot ${pulse ? 'live-dot-pulse' : ''}`} />
          </div>
          <h1>Live Trips Board</h1>
        </div>
        <div className="live-meta">
          {lastUpdated && (
            <span className="last-updated">
              Updated {lastUpdated.toLocaleTimeString()}
            </span>
          )}
          <button className="btn-refresh" onClick={() => fetchRides(false, page)}>
            <RefreshCw size={15} /> Refresh
          </button>
          <Link to="/create-ride" className="btn-primary">
            + Post Ride
          </Link>
        </div>
      </div>

      {/* Filters */}
      <div className="filter-bar">
        <div className="search-wrap">
          <Search size={16} className="search-icon" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search origin, destination, or person..."
            className="search-input"
          />
        </div>
        <div className="filter-chips">
          <span className="filter-label"><Filter size={14} /> Type:</span>
          {['all', 'car', 'bike'].map((t) => (
            <button
              key={t}
              className={`chip ${typeFilter === t ? 'chip-active' : ''}`}
              onClick={() => { setTypeFilter(t); setPage(1); }}
            >
              {t === 'car' ? <Car size={13} /> : t === 'bike' ? <Bike size={13} /> : '🌐'}
              {t.charAt(0).toUpperCase() + t.slice(1)}
            </button>
          ))}
        </div>
        <div className="filter-chips">
          <span className="filter-label">Status:</span>
          {['active', 'all'].map((s) => (
            <button
              key={s}
              className={`chip ${statusFilter === s ? 'chip-active' : ''}`}
              onClick={() => { setStatusFilter(s); setPage(1); }}
            >
              {s === 'active' ? '🟢 Active' : '📋 All'}
            </button>
          ))}
        </div>
      </div>

      {/* Count + poll notice */}
      <div className="results-bar">
        <span>{filtered.length} ride{filtered.length !== 1 ? 's' : ''} found</span>
        <span className="poll-note">
          <Radio size={12} /> Auto-refreshing every {POLL_INTERVAL / 1000}s
        </span>
      </div>

      {/* Grid */}
      {loading ? (
        <div className="loading-grid">
          {[1, 2, 3, 4, 5, 6].map((i) => <div key={i} className="skeleton-card" />)}
        </div>
      ) : filtered.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">🛣️</div>
          <h3>No rides available</h3>
          <p>
            {search ? `No rides matching "${search}"` : 'Be the first to post a ride for your campus!'}
          </p>
          <Link to="/create-ride" className="btn-primary">+ Post a Ride</Link>
        </div>
      ) : (
        <>
          <div className="rides-grid">
            {filtered.map((ride) => (
              <RideCard
                key={ride._id}
                ride={ride}
                onJoin={handleJoin}
                onLeave={handleLeave}
                onCancel={handleCancel}
                joining={joining}
              />
            ))}
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="pagination">
              <button
                className="page-btn"
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
              >
                ← Prev
              </button>
              <span className="page-info">Page {page} of {totalPages}</span>
              <button
                className="page-btn"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => p + 1)}
              >
                Next →
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
