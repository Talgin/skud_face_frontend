import { baseApi, ORGANIZATION_TAG } from "@/shared/api";
import { mapOrganization } from "../lib/mapOrganization";
import type { Organization } from "../model/types";
import type {
  CreateRequestOrganizationBody,
  OrganizationDto,
  UpdateRequestOrganizationBody,
} from "./types";

// the backend defaults to 10 records per request
const LIST_LIMIT = 1000;

export const organizationApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    organizations: build.query<Organization[], void>({
      query: () => ({ url: "/organization", params: { limit: LIST_LIMIT } }),
      transformResponse: (response: OrganizationDto[]) =>
        response.map(mapOrganization),
      providesTags: [ORGANIZATION_TAG],
    }),
    organization: build.query<Organization, number>({
      query: (id) => ({ url: `/organization/${id}` }),
      transformResponse: (response: OrganizationDto) =>
        mapOrganization(response),
      providesTags: [ORGANIZATION_TAG],
    }),
    createOrganization: build.mutation<
      Organization,
      CreateRequestOrganizationBody
    >({
      query: (organization) => ({
        url: "/organization",
        method: "POST",
        body: organization,
      }),
      invalidatesTags: [ORGANIZATION_TAG],
    }),
    updateOrganization: build.mutation<
      Organization,
      UpdateRequestOrganizationBody
    >({
      query: ({ id, newOrganization }) => ({
        url: `/organization/${id}/update`,
        method: "PATCH",
        body: newOrganization,
      }),
      invalidatesTags: [ORGANIZATION_TAG],
    }),
    deleteOrganization: build.mutation<void, number>({
      query: (id: number) => ({
        url: `/organization/${id}`,
        method: "DELETE",
      }),
      invalidatesTags: [ORGANIZATION_TAG],
    }),
  }),
});

export const {
  useOrganizationsQuery,
  useOrganizationQuery,
  useCreateOrganizationMutation,
  useUpdateOrganizationMutation,
  useDeleteOrganizationMutation,
} = organizationApi;
