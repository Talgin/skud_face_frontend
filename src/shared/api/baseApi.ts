import { createApi } from "@reduxjs/toolkit/query/react";
import {
  CAMERA_DEVICE_TAG,
  CAMERA_TAG,
  EMPLOYEE_TAG,
  ORGANIZATION_TAG,
  POINTS_TAG,
  ROLE_TAG,
  SESSION_TAG,
  PERSON_TAG,
} from "@/shared/api/tags";
import { baseQueryWithReauth } from "./baseQueryWithReauth";

export const baseApi = createApi({
  tagTypes: [
    SESSION_TAG,
    ORGANIZATION_TAG,
    POINTS_TAG,
    CAMERA_TAG,
    CAMERA_DEVICE_TAG,
    EMPLOYEE_TAG,
    PERSON_TAG,
    ROLE_TAG,
  ],
  reducerPath: "api",
  baseQuery: baseQueryWithReauth,
  endpoints: () => ({}),
});
