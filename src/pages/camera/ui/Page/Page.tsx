import { useNavigate } from "@tanstack/react-router";
import type { ColumnDef } from "@tanstack/react-table";
import { CirclePlus } from "lucide-react";
import { useMemo } from "react";
import {
  type Camera,
  camerasTableColumns,
  useCamerasQuery,
} from "@/entities/camera";
import { usePointsQuery } from "@/entities/point";
import { Can } from "@/entities/role";
import { LiveButton } from "@/features/camera-live";
import { RecordingsButton } from "@/features/camera-recording";
import { t } from "@/shared/i18n";
import { Button } from "@/shared/ui/button";
import { TableSkeleton } from "@/shared/ui/table-skeleton";
import { DataTable } from "@/widgets/DataTable";
export function CamerasPage() {
  const navigate = useNavigate();
  const { data: cameras, isLoading } = useCamerasQuery();
  const { data: points } = usePointsQuery();

  function handleAddButtonClick() {
    navigate({ to: "/camera/add" });
  }

  const mappedCamerasTableColumns = useMemo(
    () => [
      ...camerasTableColumns.map((column: ColumnDef<Camera>) => {
        if (!("accessorKey" in column) || column.accessorKey !== "pointId") {
          return column;
        }

        return {
          accessorKey: "pointId",
          header: () => <span>{t("Точка")}</span>,
          cell: ({ row }) => {
            const point = points?.find(
              (point) => point.id === row.original.pointId,
            );
            return (
              <div>
                {row.original.pointId === null || !point ? (
                  <p>{t("Не указана")}</p>
                ) : (
                  point?.name
                )}
              </div>
            );
          },
        };
      }),
      {
        id: "live",
        header: () => <span>{t("Прямой эфир")}</span>,
        cell: ({ row }) => (
          <LiveButton
            cameraId={row.original.id}
            name={
              row.original.serialNumber ||
              t("Камера {id}", { id: row.original.id })
            }
            disabled={!row.original.isActivated}
          />
        ),
      } satisfies ColumnDef<Camera>,
      {
        id: "recordings",
        header: () => <span>{t("Записи")}</span>,
        cell: ({ row }) => (
          <RecordingsButton
            cameraId={row.original.id}
            name={
              row.original.serialNumber ||
              t("Камера {id}", { id: row.original.id })
            }
            disabled={!row.original.isActivated}
          />
        ),
      } satisfies ColumnDef<Camera>,
    ],
    [points],
  );

  return (
    <div className="container pt-16">
      {isLoading ? (
        <TableSkeleton />
      ) : (
        <>
          {cameras && (
            <DataTable columns={mappedCamerasTableColumns} data={cameras} />
          )}
          <div className="mt-4">
            {/* only for those who may add: the add page would send others to /403 */}{" "}
            <Can req={{ anyOf: ["camera.create"] }}>
              {" "}
              <Button className="float-right" onClick={handleAddButtonClick}>
                <CirclePlus className="mr-2" /> {t("Добавить")}
              </Button>{" "}
            </Can>
          </div>
        </>
      )}
    </div>
  );
}
