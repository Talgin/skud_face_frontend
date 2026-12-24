export type Gender = "male" | "female" | "other";

export type UserDto = {
  id: number;
  name: string;
  surname: string;
  card_id: string;
  active: true;
  gender?: Gender | null;
  birth_date?: string | null;
  department?: string | null;
  position?: string | null;
  photo_path: string;
  face_photo_url?: string | null;
  organization_id?: number | null;
};

/** The people of an import that were not added, and why. */
export type BatchResult = {
  status: "success" | "partial";
  failed: { card_id: string | null; reason: string }[];
};

export enum AddBatchUsersParams {
  EXCEL_FILE = "excel_file",
  PHOTOS = "photos",
}

export type UserQueryParams = Partial<
  Omit<
    UserDto,
    | "active"
    | "photo_path"
    | "face_photo_url"
    | "id"
    | "gender"
    | "birth_date"
    | "organization_id"
  > & {
    gender: Gender;
    birth_date: string;
    department: string;
    position: string;
    // super admins only, 0 = no organization; everyone else adds people to their own
    organization_id: number;
  }
>;
