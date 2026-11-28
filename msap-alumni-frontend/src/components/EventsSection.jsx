import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { fetchEvents } from '../services/dataService';

const DEFAULT_EVENTS = [
  {
    id: 1,
    month: 'AUG',
    day: '15',
    year: '2026',
    title: 'Annual MSAP Alumni Meet 2026',
    location: 'Symbiosis Campus · Pune',
    category: 'Flagship Reunion',
    time: '5:00 PM IST',
  },
  {
    id: 2,
    month: 'SEP',
    day: '10',
    year: '2026',
    title: 'Global Career & Mentorship Night',
    location: 'Virtual · Online Meet',
    category: 'Career & Mentorship',
    time: '7:30 PM IST',
  },
  {
    id: 3,
    month: 'MAR',
    day: '03',
    year: '2026',
    title: 'Yaoshang Cultural Festival',
    location: 'Classic Grande · Imphal',
    category: 'Culture & Heritage',
    time: '4:00 PM IST',
  },
  {
    id: 4,
    month: 'JUL',
    day: '20',
    year: '2026',
    title: 'New Graduates Pune Welcome',
    location: 'FC Road · Pune',
    category: 'Youth Onboarding',
    time: '6:00 PM IST',
  },
];

export default function EventsSection() {
  const [events, setEvents] = useState(DEFAULT_EVENTS);

  useEffect(() => {
    fetchEvents()
      .then((data) => {
        if (Array.isArray(data) && data.length > 0) {
          const mapped = data.map((item) => {
            const rawDate = item.date_display || item.dateDisplay || '';
            const parsed = new Date(rawDate);
            const month = !isNaN(parsed) && rawDate.length > 5
              ? parsed.toLocaleString('en-US', { month: 'short' }).toUpperCase()
              : (rawDate.split(' ')[0]?.slice(0, 3).toUpperCase() || 'OCT');
            const day = !isNaN(parsed) && rawDate.length > 5
              ? String(parsed.getDate()).padStart(2, '0')
              : (rawDate.match(/\d{1,2}/)?.[0] || '15');
            const year = !isNaN(parsed) && rawDate.length > 5
              ? String(parsed.getFullYear())
              : (rawDate.match(/\d{4}/)?.[0] || '2026');

            return {
              id: item.id,
              month,
              day,
              year,
              title: item.title,
              location: item.location || 'Imphal / Pune',
              category: item.category || 'Gathering',
              isFeatured: Boolean(item.is_featured),
              time: item.time_display || item.time || '10:00 AM IST',
            };
          });
          setEvents(mapped.slice(0, 4));
        }
      })
      .catch((err) => console.warn('Using offline events in EventsSection:', err.message));
  }, []);

  return (
    <section className="bg-section-alt border-y border-main py-16 md:py-24">
      <div className="max-w-[90rem] mx-auto px-5">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-12">
          <div>
            <p className="eyebrow mb-4">02 &mdash; Calendar &amp; Gatherings</p>
            <h2 className="display-lg text-3xl sm:text-4xl md:text-[2.75rem]">
              Reunions &amp; Upcoming Events
            </h2>
            <p className="text-stone text-base sm:text-lg mt-4 max-w-2xl">
              From the flagship Pune Annual Meet to chapter mixers and cultural celebrations.
            </p>
          </div>
          <Link to="/news" className="text-link link-underline shrink-0 mb-1">
            <span>Browse all archives</span>
            <span className="arrow" aria-hidden="true">→</span>
          </Link>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {events.map((event) => (
            <Link
              key={event.id}
              to="/news"
              className="group card-lift bg-card border border-main p-6 rounded-sm flex flex-col justify-between"
            >
              <div>
                {/* Date Stamp + Restrained Category Label */}
                <div className="flex items-start justify-between gap-3 mb-5 pb-4 border-b border-subtle">
                  <div className="flex flex-col items-center justify-center w-13 h-13 rounded-xs bg-lavender-dark text-[#FAF8F4] text-center shrink-0">
                    <span className="text-[10px] font-bold tracking-widest uppercase block leading-none text-[#DCD2F2]">
                      {event.month}
                    </span>
                    <span className="text-xl font-display font-bold leading-tight mt-0.5">
                      {event.day}
                    </span>
                  </div>

                  <span className="text-[11px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-xs bg-section-alt text-lavender border border-main">
                    {event.category}
                  </span>
                </div>

                <h3 className="font-display text-ink text-lg font-bold group-hover:text-lavender transition-colors mb-2.5 leading-snug">
                  {event.title}
                </h3>

                <div className="space-y-1 text-xs text-muted font-medium mb-4">
                  <div>{event.location}</div>
                  <div className="text-stone/80">{event.time}</div>
                </div>
              </div>

              <div className="pt-4 mt-2 border-t border-subtle text-xs font-bold text-ink group-hover:text-lavender transition-colors flex items-center justify-between">
                <span>View announcement</span>
                <span className="arrow" aria-hidden="true">→</span>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
