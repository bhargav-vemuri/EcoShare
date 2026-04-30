import { formatDistanceToNow, format } from 'date-fns';
import { MapPin, Clock, Users, Car, Bike, ArrowRight, CheckCircle, XCircle, Ban } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function RideCard({ ride, onJoin, onLeave, onCancel, onComplete, joining }) {
  const { user } = useAuth();

  const isCreator = ride.creatorId?._id === user?._id || ride.creatorId === user?._id;
  const hasJoined = ride.participants?.some(
    (p) => (p._id || p) === user?._id
  );
  const isFull = ride.status === 'full';
  const isCompleted = ride.status === 'completed';
  const isCancelled = ride.status === 'cancelled';

  const seatPct = Math.round(((ride.totalSeats - ride.availableSeats) / ride.totalSeats) * 100);

  const statusColors = {
    active: 'status-active',
    full: 'status-full',
    completed: 'status-completed',
    cancelled: 'status-cancelled',
  };

  return (
    <div className={`ride-card ${isCompleted || isCancelled ? 'ride-card-dim' : ''}`}>
      {/* Header */}
      <div className="ride-card-header">
        <div className="ride-type-badge">
          {ride.rideType === 'bike' ? <Bike size={14} /> : <Car size={14} />}
          <span>{ride.rideType === 'bike' ? 'Bike' : 'Car'}</span>
        </div>
        <span className={`status-badge ${statusColors[ride.status] || 'status-active'}`}>
          {ride.status.charAt(0).toUpperCase() + ride.status.slice(1)}
        </span>
      </div>

      {/* Route */}
      <div className="ride-route">
        <div className="route-point">
          <MapPin size={16} className="icon-origin" />
          <span className="route-label">{ride.origin}</span>
        </div>
        <ArrowRight size={18} className="route-arrow" />
        <div className="route-point">
          <MapPin size={16} className="icon-dest" />
          <span className="route-label">{ride.destination}</span>
        </div>
      </div>

      {/* Time */}
      <div className="ride-meta">
        <div className="meta-item">
          <Clock size={14} />
          <span>{format(new Date(ride.time), 'MMM d, h:mm a')}</span>
        </div>
        <div className="meta-item">
          <span className="meta-sub">
            {formatDistanceToNow(new Date(ride.time), { addSuffix: true })}
          </span>
        </div>
      </div>

      {/* Seat Bar */}
      <div className="seat-section">
        <div className="seat-row">
          <div className="seat-info">
            <Users size={14} />
            <span>
              <strong>{ride.availableSeats}</strong> / {ride.totalSeats} seats
            </span>
          </div>
          <span className="seat-pct">{seatPct}% filled</span>
        </div>
        <div className="seat-bar">
          <div className="seat-fill" style={{ width: `${seatPct}%` }} />
        </div>
        <div className="seat-icons">
          {[...Array(ride.totalSeats)].map((_, i) => (
            <span key={i} className={`seat-dot ${i < (ride.totalSeats - ride.availableSeats) ? 'seat-taken' : 'seat-free'}`}>
              ●
            </span>
          ))}
        </div>
      </div>

      {/* Creator */}
      <div className="ride-creator">
        <div className="creator-avatar">{ride.creatorId?.name?.charAt(0).toUpperCase() || '?'}</div>
        <div className="creator-info">
          <span className="creator-name">{ride.creatorId?.name || 'Unknown'}</span>
          {isCreator && <span className="creator-tag">You</span>}
        </div>
        {ride.vehicle && <span className="vehicle-chip">🚗 {ride.vehicle}</span>}
      </div>

      {/* Notes */}
      {ride.notes && <p className="ride-notes">💬 {ride.notes}</p>}

      {/* Actions */}
      {!isCompleted && !isCancelled && (
        <div className="ride-actions">
          {isCreator ? (
            <div className="creator-actions">
              {onComplete && (
                <button className="btn-complete" onClick={() => onComplete(ride._id)}>
                  <CheckCircle size={16} /> Mark Complete
                </button>
              )}
              {onCancel && (
                <button className="btn-cancel-ride" onClick={() => onCancel(ride._id)}>
                  <Ban size={16} /> Cancel Ride
                </button>
              )}
            </div>
          ) : hasJoined ? (
            <button className="btn-leave" onClick={() => onLeave && onLeave(ride._id)}>
              <XCircle size={16} /> Leave Ride
            </button>
          ) : (
            <button
              className={`btn-join ${isFull ? 'btn-disabled' : ''}`}
              onClick={() => !isFull && onJoin && onJoin(ride._id)}
              disabled={isFull || joining === ride._id}
            >
              {joining === ride._id ? (
                <span className="spinner-sm" />
              ) : isFull ? (
                '🚫 Full'
              ) : (
                <>
                  <Car size={16} /> Join Ride
                </>
              )}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
