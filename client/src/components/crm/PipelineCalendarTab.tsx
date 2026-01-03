import React, { useEffect, useState } from 'react';
import { Calendar, ChevronLeft, ChevronRight, DollarSign } from 'lucide-react';
import { leadsService } from '../../services/leadsService';
import Modal from '../ui/Modal';

function getDaysInMonth(year: number, month: number) {
  const date = new Date(year, month, 1);
  const days = [];
  while (date.getMonth() === month) {
    days.push(new Date(date));
    date.setDate(date.getDate() + 1);
  }
  return days;
}

const PipelineCalendarTab: React.FC = () => {
  const today = new Date();
  const [month, setMonth] = useState(today.getMonth());
  const [year, setYear] = useState(today.getFullYear());
  const [eventsByDate, setEventsByDate] = useState<Record<string, any[]>>({});
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [selectedEvent, setSelectedEvent] = useState<any | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchEvents();
  }, [month, year]);

  const fetchEvents = async () => {
    setLoading(true);
    try {
      const data = await leadsService.getPipelineCalendar(month + 1, year);
      setEventsByDate(data || {});
    } catch (error) {
      console.error('Error fetching pipeline events:', error);
      setEventsByDate({});
    } finally {
      setLoading(false);
    }
  };

  const days = getDaysInMonth(year, month);
  const firstDay = new Date(year, month, 1).getDay();
  const weeks: (Date | null)[][] = [];
  let week: (Date | null)[] = Array(firstDay).fill(null);
  for (const day of days) {
    week.push(day);
    if (week.length === 7) {
      weeks.push(week);
      week = [];
    }
  }
  if (week.length) weeks.push([...week, ...Array(7 - week.length).fill(null)]);

  const handlePrevMonth = () => {
    if (month === 0) {
      setMonth(11);
      setYear(y => y - 1);
    } else {
      setMonth(m => m - 1);
    }
  };
  const handleNextMonth = () => {
    if (month === 11) {
      setMonth(0);
      setYear(y => y + 1);
    } else {
      setMonth(m => m + 1);
    }
  };

  return (
    <div className="py-8">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
          <Calendar className="w-6 h-6" /> Pipeline Calendar
        </h3>
        <div className="flex items-center gap-2">
          <button onClick={handlePrevMonth} className="p-2 rounded hover:bg-gray-100"><ChevronLeft /></button>
          <span className="font-medium text-gray-700">
            {new Date(year, month).toLocaleString('default', { month: 'long' })} {year}
          </span>
          <button onClick={handleNextMonth} className="p-2 rounded hover:bg-gray-100"><ChevronRight /></button>
        </div>
      </div>

      {loading && (
        <div className="text-center py-8">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600 mx-auto"></div>
          <p className="mt-2 text-gray-600">Loading pipeline events...</p>
        </div>
      )}

      <div className="bg-white rounded-lg shadow overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr>
              {['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map(d => (
                <th key={d} className="py-2 px-2 text-center text-gray-600">{d}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {weeks.map((week, i) => (
              <tr key={i}>
                {week.map((day, j) => {
                  const dateStr = day ? day.toISOString().slice(0,10) : '';
                  const events = day ? eventsByDate[dateStr] || [] : [];
                  const isToday = day && day.toDateString() === today.toDateString();
                  return (
                    <td
                      key={j}
                      className={`h-20 w-32 border px-1 align-top cursor-pointer ${isToday ? 'bg-blue-50 border-blue-400' : 'bg-white'} ${events.length ? 'border-primary-500' : ''}`}
                      onClick={() => day && events.length && setSelectedDate(dateStr)}
                    >
                      <div className="flex flex-col items-center">
                        <span className={`font-semibold ${isToday ? 'text-blue-600' : 'text-gray-700'}`}>{day ? day.getDate() : ''}</span>
                        {events.length > 0 && (
                          <div className="mt-1 flex flex-col gap-1">
                            {events.slice(0,2).map((ev, idx) => (
                              <button
                                key={idx}
                                className="bg-primary-100 text-primary-700 rounded px-2 py-1 text-xs mt-1 hover:bg-primary-200"
                                onClick={e => { e.stopPropagation(); setSelectedEvent(ev); }}
                              >
                                <DollarSign className="inline w-3 h-3 mr-1" />
                                {ev.company}
                              </button>
                            ))}
                            {events.length > 2 && (
                              <span className="text-xs text-gray-500 mt-1">+{events.length - 2} more</span>
                            )}
                          </div>
                        )}
                      </div>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Day Modal */}
      <Modal isOpen={!!selectedDate} onClose={() => setSelectedDate(null)} title={`Pipeline Events on ${selectedDate}`}>
        <div className="space-y-3">
          {(eventsByDate[selectedDate!] || []).map((ev, idx) => (
            <div key={idx} className="p-3 rounded border shadow-sm bg-gray-50 cursor-pointer" onClick={() => setSelectedEvent(ev)}>
              <div className="font-semibold">{ev.company} <span className="text-xs text-gray-500">(Opportunity)</span></div>
              <div className="text-sm text-gray-700">{ev.summary}</div>
              <div className="text-xs text-gray-500">Status: {ev.status} | Probability: {ev.stage}%</div>
              <div className="text-xs text-gray-500">Deal Value: ₹{ev.deal_value?.toLocaleString('en-IN')}</div>
            </div>
          ))}
        </div>
      </Modal>

      {/* Event Modal */}
      <Modal isOpen={!!selectedEvent} onClose={() => setSelectedEvent(null)} title={selectedEvent?.company}>
        {selectedEvent && (
          <div className="space-y-2">
            <div className="font-semibold">Opportunity</div>
            <div><span className="font-medium">Contact:</span> {selectedEvent.contact}</div>
            <div><span className="font-medium">Status:</span> {selectedEvent.status}</div>
            <div><span className="font-medium">Probability:</span> {selectedEvent.stage}%</div>
            <div><span className="font-medium">Title:</span> {selectedEvent.title}</div>
            <div><span className="font-medium">Email:</span> {selectedEvent.email}</div>
            <div><span className="font-medium">Phone:</span> {selectedEvent.phone}</div>
            <div><span className="font-medium">Deal Value:</span> ₹{selectedEvent.deal_value?.toLocaleString('en-IN')}</div>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default PipelineCalendarTab;
