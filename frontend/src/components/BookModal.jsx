import React, { useState } from 'react';
import { X, Ticket } from 'lucide-react';

export default function BookModal({ event, onClose, onConfirm }) {
  const [tickets, setTickets] = useState(1);

  if (!event) return null;

  const total = (event.ticket_price * tickets).toFixed(2);

  const handleSubmit = (e) => {
    e.preventDefault();
    onConfirm(event.id, Number(tickets));
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
          <div className="flex items-center gap-2">
            <Ticket className="w-5 h-5 text-indigo-600" />
            <h2 className="text-lg font-bold text-slate-800">Book Tickets</h2>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
            <p className="font-bold text-slate-800">{event.name}</p>
            <p className="text-xs text-slate-500 mt-0.5">{event.venue} • {new Date(event.date_time).toLocaleString()}</p>
            <p className="text-xs font-medium text-indigo-600 mt-1">
              ${event.ticket_price.toFixed(2)} per ticket • {event.seats_available} seats left
            </p>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Number of Tickets</label>
            <input
              type="number"
              min="1"
              max={event.seats_available}
              required
              value={tickets}
              onChange={(e) => setTickets(Math.max(1, Math.min(event.seats_available, Number(e.target.value))))}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-between py-3 px-4 bg-indigo-50 rounded-xl">
            <span className="text-sm font-medium text-indigo-900">Total Price</span>
            <span className="text-xl font-bold text-indigo-700">${total}</span>
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 rounded-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg"
            >
              Confirm Booking
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
