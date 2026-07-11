"use client";

import { useEffect, useState } from "react";
import {
  Calendar as BigCalendar,
  dateFnsLocalizer,
  type View,
} from "react-big-calendar";
import "react-big-calendar/lib/css/react-big-calendar.css";

import { format, parse, startOfWeek, getDay } from "date-fns";
import { enUS } from "date-fns/locale";

import ClientDetailModal from "@/components/dashboard/ClientDetailModal";

const locales = { "en-US": enUS };

const localizer = dateFnsLocalizer({
  format,
  parse,
  startOfWeek: (date: Date) => startOfWeek(date, { locale: enUS }),
  getDay,
  locales,
});

interface CalendarEvent {
  id: string;
  leadId: string;
  title: string;
  start: string;
  end: string;
  status: "proposed" | "confirmed";
  urgency: "cold" | "warm" | "hot";
}

type RBCEvent = {
  id: string;
  leadId: string;
  title: string;
  start: Date;
  end: Date;
  status: "proposed" | "confirmed";
  urgency: "cold" | "warm" | "hot";
};

const colorByUrgency = {
  hot: "#dc2626",
  warm: "#d97706",
  cold: "#6b7280",
} as const;

export default function CalendarView({
  defaultAgency,
}: {
  defaultAgency?: string;
}) {
  const [events, setEvents] = useState<RBCEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedLeadId, setSelectedLeadId] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const url = defaultAgency
          ? `/api/calendar?agency=${encodeURIComponent(defaultAgency)}`
          : "/api/calendar";
        const res = await fetch(url, { credentials: "include" });
        if (cancelled) return;
        if (!res.ok) return;
        const data = (await res.json()) as CalendarEvent[];
        const mapped: RBCEvent[] = data.map((e) => ({
          id: e.id,
          leadId: e.leadId,
          title: e.title,
          start: new Date(e.start),
          end: new Date(e.end),
          status: e.status,
          urgency: e.urgency,
        }));
        setEvents(mapped);
      } catch {
        // ignore
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [defaultAgency]);

  function onSelectEvent(e: RBCEvent) {
    setSelectedLeadId(e.leadId);
    setModalOpen(true);
  }

  function eventPropGetter(e: RBCEvent) {
    const bg = colorByUrgency[e.urgency] ?? colorByUrgency.cold;
    return {
      style: {
        backgroundColor: bg,
        borderColor: bg,
        color: "white",
        borderRadius: "8px",
      },
    };
  }

  return (
    <section className="rounded-[18px] border border-[#e0e0e0] bg-white p-5">
      <div className="mb-4 flex items-center justify-between">
        <h3 className="text-body-strong text-[#1d1d1f]">Calendar</h3>
        <span className="text-caption-apple text-[#6e6e73]">
          {loading ? "Loading…" : `${events.length} viewings scheduled`}
        </span>
      </div>
      <div className="min-h-[520px] rounded-[18px] bg-white">
        <BigCalendar
          localizer={localizer}
          events={events}
          startAccessor="start"
          endAccessor="end"
          titleAccessor="title"
          defaultView="month"
          views={["month", "week", "day"] as View[]}
          style={{ height: 520 }}
          eventPropGetter={eventPropGetter}
          onSelectEvent={onSelectEvent}
          popup
        />
      </div>
      <ClientDetailModal
        leadId={selectedLeadId}
        open={modalOpen}
        onClose={() => setModalOpen(false)}
      />
    </section>
  );
}