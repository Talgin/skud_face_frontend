import { useNavigate, useSearch } from "@tanstack/react-router";
import { Events } from "@/widgets/Events";

export function EventsPage() {
  const { mode, subject, name } = useSearch({ from: "/_auth/events/" });
  const navigate = useNavigate();
  return (
    <Events
      // another person in the URL is another start of the page
      key={subject ?? ""}
      subject={subject}
      subjectName={name}
      reviewing={mode === "review"}
      onReviewing={(on) =>
        navigate({ to: "/events", search: on ? { mode: "review" } : {} })
      }
    />
  );
}
