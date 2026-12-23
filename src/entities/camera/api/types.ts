import type { CameraModels } from "../lib/cameraModels";

export type CameraDto = {
  id: number;
  serial_number: string;
  brand_name: string;
  camera_model_name: string;
  registration_date: string;
  is_activated: boolean;
  url: string;
  point_id: number;
  models: CameraModels;
};

// what to call a camera; null = it has no readable name
export type CameraName = { id: number; name: string | null; active: boolean };

type RequestBody = Omit<CameraDto, "id">;

export type CreateRequestCameraBody = Omit<
  RequestBody,
  "is_activated" | "point_id"
>;

export type UpdateRequestCameraBody = {
  id: number;
  newCamera: RequestBody;
};
