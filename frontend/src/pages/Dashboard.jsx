import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getMyRides, getJoinedRides, leaveRide, completeRide, cancelRide } from '../api';
import RideCard from '../components/RideCard';
import toast from 'react-hot-toast';
import { PlusCircle, Car, Users, CheckCircle, TrendingUp } from 'lucide-react';

export default function Dashboard() {
  const { user } = useAuth();
  const [myRides, setMyRides] = useState([]);
  const [joinedRides, setJoinedRides] = useState([]);
  const [tab, setTab] = useState('joined');
  const [loading, setLoading] = useState(true);

  const fetchAll = async () => {
    try {
      const [myRes, joinRes] = await Promise.all([getMyRides(), getJoinedRides()]);
      setMyRides(myRes.data);
      setJoinedRides(joinRes.data);
    } catch {
      toast.error('Failed to load your rides');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchAll(); }, []);

  const handleLeave = async (id) => {
    try {
      await leaveRide(id);
      toast.success('You left the ride');
      await fetchAll();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to leave ride');
    }
  };

  const handleComplete = async (id) => {
    try {
      await completeRide(id);
      toast.success('🎉 Ride marked as completed!');
      await fetchAll(); // await so stats update before tab switch
      setTab('completed');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to complete ride');
    }
  };

  const handleCancel = async (id) => {
    if (!window.confirm('Cancel this ride? All participants will lose their spots.')) return;
    try {
      await cancelRide(id);
      toast.success('Ride cancelled');
      await fetchAll();
      setTab('cancelled');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to cancel ride');
    }
  };

  // ─── Derived lists ────────────────────────────────────────────────────────
  const activeMyRides    = myRides.filter((r) => ['active', 'full'].includes(r.status));
  const completedMyRides = myRides.filter((r) => r.status === 'completed');
  const cancelledMyRides = myRides.filter((r) => r.status === 'cancelled');

  // Rides joined that are still active (not done/cancelled)
  const activeJoined = joinedRides.filter((r) => !['completed', 'cancelled'].includes(r.status));

  // Completed rides: ones I created OR joined (deduped by _id)
  const completedJoined = joinedRides.filter((r) => r.status === 'completed');
  const completedCreatedIds = new Set(completedMyRides.map((r) => r._id));
  const allCompleted = [
    ...completedMyRides,
    ...completedJoined.filter((r) => !completedCreatedIds.has(r._id)),
  ];

  const stats = [
    {
      icon: <Car size={22} />, label: 'Rides Created',
      value: myRides.length, color: 'stat-green',
    },
    {
      icon: <Users size={22} />, label: 'Rides Joined',
      value: activeJoined.length, color: 'stat-blue',
    },
    {
      icon: <CheckCircle size={22} />, label: 'Completed',
      value: allCompleted.length, color: 'stat-purple',
      onClick: () => setTab('completed'),
    },
    {
      icon: <TrendingUp size={22} />, label: 'Active Rides',
      value: activeMyRides.length, color: 'stat-orange',
      onClick: () => setTab('created'),
    },
  ];

  // What to show in the ride grid
  const displayed =
    tab === 'joined'    ? activeJoined :
    tab === 'created'   ? activeMyRides :
    tab === 'completed' ? allCompleted :
    tab === 'cancelled' ? cancelledMyRides : [];

  const emptyConfig = {
    joined:    { icon: '🚗', title: "You haven't joined any rides yet",  sub: 'Browse the Live Trips board to find available rides', link: '/live-trips', btn: '🔍 Browse Rides' },
    created:   { icon: '🛣️', title: "You haven't posted any rides yet",  sub: 'Post your first ride and help your classmates commute',  link: '/create-ride', btn: '+ Post a Ride' },
    completed: { icon: '✅', title: 'No completed rides yet',              sub: 'Rides you create or join will appear here once done',   link: '/live-trips',   btn: '🔍 Browse Rides' },
    cancelled: { icon: '🚫', title: 'No cancelled rides',                  sub: 'Rides you cancel will be recorded here',                link: '/create-ride',  btn: '+ Post a Ride' },
  };
  const empty = emptyConfig[tab];

  return (
    <div className="page-container">
      {/* Welcome Banner */}
      <div className="welcome-banner">
        <div className="welcome-text">
          <h1>Good {getGreeting()}, {user?.name?.split(' ')[0]}! 👋</h1>
          <p>Ready to share a ride today?</p>
        </div>
        <Link to="/create-ride" className="btn-primary btn-hero">
          <PlusCircle size={18} /> Post a Ride
        </Link>
      </div>

      {/* Stats — click Completed/Active to jump to that tab */}
      <div className="stats-grid">
        {stats.map((s, i) => (
          <div
            key={i}
            className={`stat-card ${s.color} ${s.onClick ? 'stat-clickable' : ''}`}
            onClick={s.onClick}
            title={s.onClick ? `View ${s.label}` : undefined}
          >
            <div className="stat-icon">{s.icon}</div>
            <div className="stat-content">
              <div className="stat-value">{s.value}</div>
              <div className="stat-label">{s.label}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div className="section-header">
        <div className="tab-bar">
          <button
            className={`tab-btn ${tab === 'joined' ? 'tab-active' : ''}`}
            onClick={() => setTab('joined')}
          >
            Joined ({activeJoined.length})
          </button>
          <button
            className={`tab-btn ${tab === 'created' ? 'tab-active' : ''}`}
            onClick={() => setTab('created')}
          >
            My Rides ({activeMyRides.length})
          </button>
          <button
            className={`tab-btn ${tab === 'completed' ? 'tab-active' : ''}`}
            onClick={() => setTab('completed')}
          >
            ✅ Completed ({allCompleted.length})
          </button>
          <button
            className={`tab-btn ${tab === 'cancelled' ? 'tab-active' : ''}`}
            onClick={() => setTab('cancelled')}
          >
            🚫 Cancelled ({cancelledMyRides.length})
          </button>
        </div>
      </div>

      {/* Content */}
      {loading ? (
        <div className="loading-grid">
          {[1, 2, 3].map((i) => <div key={i} className="skeleton-card" />)}
        </div>
      ) : displayed.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">{empty.icon}</div>
          <h3>{empty.title}</h3>
          <p>{empty.sub}</p>
          <Link to={empty.link} className="btn-primary">{empty.btn}</Link>
        </div>
      ) : (
        <div className="rides-grid">
          {displayed.map((ride) => (
            <RideCard
              key={ride._id}
              ride={ride}
              onLeave={handleLeave}
              onComplete={handleComplete}
              onCancel={handleCancel}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function getGreeting() {
  const h = new Date().getHours();
  if (h < 12) return 'Morning';
  if (h < 17) return 'Afternoon';
  return 'Evening';
}
