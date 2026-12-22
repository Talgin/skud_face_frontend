import { useNavigate, useSearch } from "@tanstack/react-router";
import { Events } from "@/widgets/Events";

export function EventsPage() {
  const { mode } = useSearch({ from: "/_auth/events/" });
  const navigate = useNavigate();
  return (
    <Events
      reviewing={mode === "review"}
      onReviewing={(on) =>
        navigate({ to: "/events", search: on ? { mode: "review" } : {} })
      }
    />
  );
}
