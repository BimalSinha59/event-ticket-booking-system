import React, { useState, useEffect, useCallback } from 'react';
import {
  Ticket, Calendar, MapPin, Search, Plus, Edit2, Trash2,
  LogOut, Users, CheckCircle, XCircle, PlusCircle
} from 'lucide-react';
import api from './api/client';
import AuthPage from './components/AuthPage';
import EventModal from './components/EventModal';
import BookModal from './components/BookModal';

export default function App() {
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('user');
    return saved ? JSON.parse(saved) : null;
  });

  const [activeTab, setActiveTab] = useState('events');
  const [events, setEvents] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState(null);

  // Search filters
  const [filters, setFilters] = useState({
    name: '',
    venue: '',
    category: '',
    minPrice: '',
    maxPrice: ''
  });

  // Modals
  const [eventModalOpen, setEventModalOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState(null);
  const [bookingEvent, setBookingEvent] = useState(null);

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3500);
  };

  const fetchEvents = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const hasFilters = Object.values(filters).some((v) => v !== '');
      const url = hasFilters ? '/events/search' : '/events';
      const { data } = await api.get(url, { params: hasFilters ? filters : {} });
      setEvents(data);
    } catch (err) {
      showToast(err.response?.data?.error || 'Failed to load events.', 'error');
    } finally {
      setLoading(false);
    }
  }, [user, filters]);

  const fetchBookings = useCallback(async () => {
    if (!user) return;
    try {
      const { data } = await api.get('/bookings/me');
      setBookings(data);
    } catch (err) {
      showToast(err.response?.data?.error || 'Failed to load bookings.', 'error');
    }
  }, [user]);

  useEffect(() => {
    if (user) {
      if (activeTab === 'events') fetchEvents();
      if (activeTab === 'bookings') fetchBookings();
    }
  }, [user, activeTab, fetchEvents, fetchBookings]);

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
  };

  const handleSaveEvent = async (payload) => {
    try {
      if (editingEvent) {
        await api.put(`/events/${editingEvent.id}`, payload);
        showToast('Event updated successfully!');
      } else {
        await api.post('/events', payload);
        showToast('Event created successfully!');
      }
      setEventModalOpen(false);
      setEditingEvent(null);
      fetchEvents();
    } catch (err) {
      showToast(err.response?.data?.error || 'Failed to save event.', 'error');
    }
  };

  const handleDeleteEvent = async (id) => {
    if (!window.confirm('Are you sure you want to delete this event?')) return;
    try {
      await api.delete(`/events/${id}`);
      showToast('Event deleted.');
      fetchEvents();
    } catch (err) {
      showToast(err.response?.data?.error || 'Failed to delete event.', 'error');
    }
  };

  const handleAddSeats = async (id) => {
    const input = window.prompt('How many seats would you like to add?', '20');
    if (!input) return;
    const seats = Number(input);
    if (!Number.isInteger(seats) || seats < 1) {
      showToast('Please enter a valid positive whole number.', 'error');
      return;
    }
    try {
      await api.post(`/events/${id}/add-seats`, { seats });
      showToast(`Added ${seats} seats!`);
      fetchEvents();
    } catch (err) {
      showToast(err.response?.data?.error || 'Failed to add seats.', 'error');
    }
  };

  const handleBookConfirm = async (eventId, tickets) => {
    try {
      await api.post(`/events/${eventId}/book`, { tickets });
      showToast(`Booked ${tickets} ticket(s) successfully!`);
      setBookingEvent(null);
      fetchEvents();
    } catch (err) {
      showToast(err.response?.data?.error || 'Booking failed.', 'error');
    }
  };

  const handleCancelBooking = async (bookingId) => {
    if (!window.confirm('Cancel this booking and return tickets?')) return;
    try {
      await api.post(`/bookings/${bookingId}/cancel`);
      showToast('Booking cancelled and seats returned.');
      fetchBookings();
    } catch (err) {
      showToast(err.response?.data?.error || 'Cancellation failed.', 'error');
    }
  };

  if (!user) {
    return <AuthPage onAuthSuccess={(u) => setUser(u)} />;
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {/* Navbar */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-indigo-600 flex items-center justify-center text-white">
              <Ticket className="w-5 h-5" />
            </div>
            <span className="text-xl font-bold text-slate-900">EventHub</span>
          </div>

          <nav className="flex items-center gap-2">
            <button
              onClick={() => setActiveTab('events')}
              className={`px-4 py-2 rounded-lg text-sm font-semibold transition ${
                activeTab === 'events'
                  ? 'bg-indigo-50 text-indigo-700'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              Upcoming Events
            </button>
            <button
              onClick={() => setActiveTab('bookings')}
              className={`px-4 py-2 rounded-lg text-sm font-semibold transition ${
                activeTab === 'bookings'
                  ? 'bg-indigo-50 text-indigo-700'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              My Bookings
            </button>
          </nav>

          <div className="flex items-center gap-4">
            <div className="text-right hidden sm:block">
              <p className="text-sm font-semibold text-slate-800">{user.name}</p>
              <p className="text-xs text-slate-500 uppercase tracking-wider">{user.role}</p>
            </div>
            <button
              onClick={handleLogout}
              className="p-2 text-slate-500 hover:text-red-600 hover:bg-red-50 rounded-lg transition"
              title="Logout"
            >
              <LogOut className="w-5 h-5" />
            </button>
          </div>
        </div>
      </header>

      {/* Toast */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-50">
          <div
            className={`px-4 py-3 rounded-xl shadow-lg text-sm font-medium text-white flex items-center gap-2 ${
              toast.type === 'error' ? 'bg-red-600' : 'bg-emerald-600'
            }`}
          >
            {toast.type === 'error' ? <XCircle className="w-4 h-4" /> : <CheckCircle className="w-4 h-4" />}
            {toast.message}
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 flex-1">
        {activeTab === 'events' ? (
          <>
            {/* Header & Admin Add Button */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
              <div>
                <h1 className="text-2xl font-bold text-slate-900">Discover Events</h1>
                <p className="text-slate-500 text-sm">Browse, filter, and book tickets for upcoming experiences.</p>
              </div>
              {user.role === 'admin' && (
                <button
                  onClick={() => { setEditingEvent(null); setEventModalOpen(true); }}
                  className="inline-flex items-center gap-2 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold rounded-xl shadow-sm transition"
                >
                  <Plus className="w-4 h-4" />
                  Add New Event
                </button>
              )}
            </div>

            {/* Search & Filter Bar */}
            <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm mb-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                <input
                  type="text"
                  placeholder="Search event name..."
                  value={filters.name}
                  onChange={(e) => setFilters({ ...filters, name: e.target.value })}
                  className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                />
              </div>
              <input
                type="text"
                placeholder="Venue..."
                value={filters.venue}
                onChange={(e) => setFilters({ ...filters, venue: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none"
              />
              <select
                value={filters.category}
                onChange={(e) => setFilters({ ...filters, category: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white focus:ring-2 focus:ring-indigo-500 focus:outline-none"
              >
                <option value="">All Categories</option>
                <option value="concert">Concert</option>
                <option value="conference">Conference</option>
                <option value="sports">Sports</option>
                <option value="theatre">Theatre</option>
              </select>
              <input
                type="number"
                placeholder="Min Price ($)"
                value={filters.minPrice}
                onChange={(e) => setFilters({ ...filters, minPrice: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none"
              />
              <input
                type="number"
                placeholder="Max Price ($)"
                value={filters.maxPrice}
                onChange={(e) => setFilters({ ...filters, maxPrice: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none"
              />
            </div>

            {/* Events Grid */}
            {loading ? (
              <div className="text-center py-16 text-slate-500">Loading events...</div>
            ) : events.length === 0 ? (
              <div className="text-center py-16 bg-white rounded-2xl border border-slate-200">
                <p className="text-slate-500 font-medium">No events found matching your criteria.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {events.map((ev) => {
                  const isPast = new Date(ev.date_time) <= new Date();
                  const isSoldOut = ev.seats_available === 0;
                  const canBook = !isPast && !isSoldOut;

                  return (
                    <div
                      key={ev.id}
                      className="bg-white rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition overflow-hidden flex flex-col"
                    >
                      <div className="p-5 flex-1">
                        <div className="flex items-center justify-between gap-2 mb-3">
                          <span className="px-2.5 py-1 rounded-full text-xs font-semibold uppercase tracking-wide bg-indigo-50 text-indigo-700">
                            {ev.category}
                          </span>
                          <span className="text-xs font-mono text-slate-400">{ev.event_code}</span>
                        </div>

                        <h3 className="text-lg font-bold text-slate-900 mb-2">{ev.name}</h3>

                        <div className="space-y-1.5 text-sm text-slate-600">
                          <div className="flex items-center gap-2">
                            <MapPin className="w-4 h-4 text-slate-400 shrink-0" />
                            <span>{ev.venue}</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <Calendar className="w-4 h-4 text-slate-400 shrink-0" />
                            <span>{new Date(ev.date_time).toLocaleString()}</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <Users className="w-4 h-4 text-slate-400 shrink-0" />
                            <span className={isSoldOut ? 'text-red-600 font-semibold' : ''}>
                              {isSoldOut ? 'Sold Out' : `${ev.seats_available} seats available`}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="px-5 py-4 bg-slate-50 border-t border-slate-100 flex items-center justify-between gap-2">
                        <div>
                          <span className="text-xs text-slate-500 block">Price</span>
                          <span className="text-lg font-bold text-slate-900">${ev.ticket_price.toFixed(2)}</span>
                        </div>

                        <div className="flex items-center gap-2">
                          {user.role === 'admin' && (
                            <>
                              <button
                                onClick={() => handleAddSeats(ev.id)}
                                className="p-2 text-emerald-600 hover:bg-emerald-50 rounded-lg transition"
                                title="Add Seats"
                              >
                                <PlusCircle className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => { setEditingEvent(ev); setEventModalOpen(true); }}
                                className="p-2 text-slate-600 hover:bg-slate-200 rounded-lg transition"
                                title="Edit Event"
                              >
                                <Edit2 className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => handleDeleteEvent(ev.id)}
                                className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition"
                                title="Delete Event"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </>
                          )}
                          <button
                            disabled={!canBook}
                            onClick={() => setBookingEvent(ev)}
                            className="px-4 py-2 rounded-xl text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 disabled:cursor-not-allowed transition"
                          >
                            {isPast ? 'Ended' : isSoldOut ? 'Sold Out' : 'Book'}
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </>
        ) : (
          /* My Bookings Tab */
          <div>
            <div className="mb-6">
              <h1 className="text-2xl font-bold text-slate-900">My Bookings</h1>
              <p className="text-slate-500 text-sm">View your ticket history and manage upcoming reservations.</p>
            </div>

            {bookings.length === 0 ? (
              <div className="text-center py-16 bg-white rounded-2xl border border-slate-200">
                <p className="text-slate-500 font-medium">You haven't booked any events yet.</p>
              </div>
            ) : (
              <div className="space-y-4">
                {bookings.map((b) => {
                  const canCancel =
                    b.status === 'confirmed' && new Date(b.event_date_time) > new Date();

                  return (
                    <div
                      key={b.id}
                      className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-xs font-semibold uppercase ${
                              b.status === 'confirmed'
                                ? 'bg-emerald-50 text-emerald-700'
                                : 'bg-red-50 text-red-700'
                            }`}
                          >
                            {b.status}
                          </span>
                          <span className="text-xs font-mono text-slate-400">{b.event_code}</span>
                        </div>
                        <h3 className="text-lg font-bold text-slate-900">{b.event_name}</h3>
                        <p className="text-sm text-slate-600">
                          {b.event_venue} • {new Date(b.event_date_time).toLocaleString()}
                        </p>
                        <p className="text-xs text-slate-400 mt-1">
                          Booked on {new Date(b.booked_at).toLocaleString()}
                        </p>
                      </div>

                      <div className="flex items-center gap-6">
                        <div className="text-right">
                          <p className="text-sm font-semibold text-slate-800">{b.tickets} Ticket(s)</p>
                          <p className="text-lg font-bold text-indigo-600">${b.total_price.toFixed(2)}</p>
                        </div>

                        {canCancel && (
                          <button
                            onClick={() => handleCancelBooking(b.id)}
                            className="px-4 py-2 rounded-xl text-sm font-semibold text-red-600 border border-red-200 hover:bg-red-50 transition"
                          >
                            Cancel
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </main>

      {/* Modals */}
      <EventModal
        isOpen={eventModalOpen}
        onClose={() => { setEventModalOpen(false); setEditingEvent(null); }}
        onSave={handleSaveEvent}
        initialData={editingEvent}
      />

      <BookModal
        event={bookingEvent}
        onClose={() => setBookingEvent(null)}
        onConfirm={handleBookConfirm}
      />
    </div>
  );
}
