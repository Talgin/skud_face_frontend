import { useNavigate, useSearch } from "@tanstack/react-router";
import { Events } from "@/widgets/Events";

export function EventsPage() {
  const { mode, ...start } = useSearch({ from: "/_auth/events/" });
  const navigate = useNavigate();
  return (
    <Events
      // another person or other filters in the URL are another start of the page
      key={JSON.stringify({ ...start, event: undefined })}
      start={start}
      // once something else is looked at, a reload should not bring the linked event back
      onLinkLeft={() =>
        navigate({
          to: "/events",
          search: { ...start, event: undefined },
          replace: true,
        })
      }
      reviewing={mode === "review"}
      onReviewing={(on) =>
        navigate({
          to: "/events",
          // the one event of a link is not part of the queue
          search: {
            ...start,
            event: undefined,
            mode: on ? "review" : undefined,
          },
        })
      }
    />
  );
}
