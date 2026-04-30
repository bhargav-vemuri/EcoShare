import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { createRide } from '../api';
import toast from 'react-hot-toast';
import { MapPin, Clock, Users, Car, Bike, StickyNote, ArrowRight } from 'lucide-react';

export default function CreateRide() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    origin: '',
    destination: '',
    time: '',
    totalSeats: 3,
    vehicle: '',
    notes: '',
    rideType: 'car',
  });

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((f) => ({ ...f, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (new Date(form.time) <= new Date()) {
      return toast.error('Ride time must be in the future');
    }
    setLoading(true);
    try {
      await createRide({ ...form, totalSeats: Number(form.totalSeats) });
      toast.success('🚗 Ride posted successfully!');
      navigate('/live-trips');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create ride');
    } finally {
      setLoading(false);
    }
  };

  // Get min datetime (now + 5 min) in local timezone
  const tzOffset = new Date().getTimezoneOffset() * 60000;
  const minTime = new Date(Date.now() - tzOffset + 5 * 60 * 1000).toISOString().slice(0, 16);

  return (
    <div className="page-container page-narrow">
      <div className="page-heading">
        <h1>Post a Ride</h1>
        <p>Share your commute and help fellow students</p>
      </div>

      <div className="create-ride-card">
        {/* Ride Type Toggle */}
        <div className="ride-type-toggle">
          <button
            type="button"
            className={`type-btn ${form.rideType === 'car' ? 'type-btn-active' : ''}`}
            onClick={() => setForm((f) => ({ ...f, rideType: 'car' }))}
          >
            <Car size={20} /> Car Ride
          </button>
          <button
            type="button"
            className={`type-btn ${form.rideType === 'bike' ? 'type-btn-active' : ''}`}
            onClick={() => setForm((f) => ({ ...f, rideType: 'bike' }))}
          >
            <Bike size={20} /> Bike Share
          </button>
        </div>

        <form onSubmit={handleSubmit} className="ride-form">
          {/* Route */}
          <div className="route-inputs">
            <div className="form-group">
              <label><MapPin size={14} className="icon-origin" /> Origin / Pickup Point</label>
              <input
                type="text" name="origin" value={form.origin}
                onChange={handleChange} placeholder="e.g. Main Gate, Hostel Block A"
                required
              />
            </div>
            <div className="route-connector">
              <ArrowRight size={20} />
            </div>
            <div className="form-group">
              <label><MapPin size={14} className="icon-dest" /> Destination</label>
              <input
                type="text" name="destination" value={form.destination}
                onChange={handleChange} placeholder="e.g. Bus Stand, City Mall"
                required
              />
            </div>
          </div>

          {/* Time & Seats */}
          <div className="form-row">
            <div className="form-group">
              <label><Clock size={14} /> Departure Time</label>
              <input
                type="datetime-local" name="time" value={form.time}
                onChange={handleChange} min={minTime} required
              />
            </div>
            <div className="form-group">
              <label><Users size={14} /> Available Seats</label>
              <div className="seat-selector">
                <button type="button" className="seat-btn"
                  onClick={() => setForm((f) => ({ ...f, totalSeats: Math.max(1, f.totalSeats - 1) }))}>−</button>
                <span className="seat-count">{form.totalSeats}</span>
                <button type="button" className="seat-btn"
                  onClick={() => setForm((f) => ({ ...f, totalSeats: Math.min(8, f.totalSeats + 1) }))}>+</button>
              </div>
            </div>
          </div>

          {/* Vehicle & Notes */}
          <div className="form-group">
            <label><Car size={14} /> Vehicle (optional)</label>
            <input
              type="text" name="vehicle" value={form.vehicle}
              onChange={handleChange} placeholder="e.g. Honda City, White Swift"
            />
          </div>

          <div className="form-group">
            <label><StickyNote size={14} /> Notes (optional)</label>
            <textarea
              name="notes" value={form.notes} onChange={handleChange}
              placeholder="Any extra info for passengers..."
              rows={3}
            />
          </div>

          {/* Preview */}
          {form.origin && form.destination && (
            <div className="ride-preview">
              <span className="preview-label">Preview</span>
              <div className="preview-route">
                <span className="preview-point origin-dot">{form.origin}</span>
                <ArrowRight size={16} />
                <span className="preview-point dest-dot">{form.destination}</span>
              </div>
              <div className="preview-meta">
                <span>🪑 {form.totalSeats} seats</span>
                <span>•</span>
                <span>{form.rideType === 'bike' ? '🚲 Bike' : '🚗 Car'}</span>
                {form.time && <><span>•</span><span>🕐 {new Date(form.time).toLocaleString()}</span></>}
              </div>
            </div>
          )}

          <button type="submit" className="btn-primary btn-full btn-lg" disabled={loading}>
            {loading ? <span className="spinner-sm" /> : '🚀 Publish Ride'}
          </button>
        </form>
      </div>
    </div>
  );
}
