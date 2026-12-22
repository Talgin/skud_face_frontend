import { baseApi, CAMERA_DEVICE_TAG } from "@/shared/api";
import type {
  CameraDevice,
  CameraDeviceWrite,
  DeviceInfo,
  Encoding,
  EncodingChange,
  EncodingChangeResult,
} from "../model/types";

const path = (id: number) => `/camera/${id}/device`;

export const cameraDeviceApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    // 404 means "no device login saved yet": returned as null instead of an error
    cameraDevice: build.query<CameraDevice | null, number>({
      queryFn: async (id, _api, _extra, baseQuery) => {
        const res = await baseQuery({ url: path(id) });
        if (res.error?.status === 404) return { data: null };
        if (res.error) return { error: res.error };
        return { data: res.data as CameraDevice };
      },
      providesTags: (_r, _e, id) => [{ type: CAMERA_DEVICE_TAG, id }],
    }),
    saveCameraDevice: build.mutation<
      CameraDevice,
      { id: number; body: CameraDeviceWrite }
    >({
      query: ({ id, body }) => ({ url: path(id), method: "PUT", body }),
      invalidatesTags: (_r, _e, { id }) => [{ type: CAMERA_DEVICE_TAG, id }],
    }),
    deleteCameraDevice: build.mutation<void, number>({
      query: (id) => ({ url: path(id), method: "DELETE" }),
      invalidatesTags: (_r, _e, id) => [{ type: CAMERA_DEVICE_TAG, id }],
    }),
    // these two talk to the camera itself, so they are slow and may fail with 502
    cameraDeviceInfo: build.query<DeviceInfo, number>({
      query: (id) => ({ url: `${path(id)}/info` }),
      providesTags: (_r, _e, id) => [{ type: CAMERA_DEVICE_TAG, id }],
    }),
    cameraEncoding: build.query<Encoding, number>({
      query: (id) => ({ url: `${path(id)}/encoding` }),
      providesTags: (_r, _e, id) => [{ type: CAMERA_DEVICE_TAG, id }],
    }),
    updateCameraEncoding: build.mutation<
      EncodingChangeResult,
      { id: number; change: EncodingChange }
    >({
      query: ({ id, change }) => ({
        url: `${path(id)}/encoding`,
        method: "PATCH",
        body: change,
      }),
      invalidatesTags: (_r, _e, { id }) => [{ type: CAMERA_DEVICE_TAG, id }],
    }),
  }),
});

export const {
  useCameraDeviceQuery,
  useSaveCameraDeviceMutation,
  useDeleteCameraDeviceMutation,
  useCameraDeviceInfoQuery,
  useCameraEncodingQuery,
  useUpdateCameraEncodingMutation,
} = cameraDeviceApi;
