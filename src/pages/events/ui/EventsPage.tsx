import { useNavigate, useSearch } from "@tanstack/react-router";
import { Events } from "@/widgets/Events";

export function EventsPage() {
  const { mode, ...start } = useSearch({ from: "/_auth/events/" });
  const navigate = useNavigate();
  return (
    <Events
      // another person or other filters in the URL are another start of the page
      key={JSON.stringify(start)}
      start={start}
      reviewing={mode === "review"}
      onReviewing={(on) =>
        navigate({
          to: "/events",
          search: on ? { ...start, mode: "review" } : start,
        })
      }
    />
  );
}
