import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import Today from "./today";
import Calendar from "./calendar/page";

function Meditation() {
  const [calendar, setCalendar] = useState(window.location.hash === "#calendar");

  useEffect(() => {
    const onRoute = () => setCalendar(window.location.hash === "#calendar");
    window.addEventListener("hashchange", onRoute);
    return () => window.removeEventListener("hashchange", onRoute);
  }, []);

  return calendar ? <Calendar /> : <Today />;
}

createRoot(document.getElementById("meditation-root")!).render(<Meditation />);
