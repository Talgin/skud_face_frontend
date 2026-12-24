import type { UserDto } from "../api/types";
import type { User } from "../model/types";

export function mapUser(dto: UserDto): User {
  return {
    id: dto.id,
    name: dto.name,
    surname: dto.surname,
    cardId: dto.card_id,
    isActive: dto.active,
    gender: dto.gender ?? null,
    birthDate: dto.birth_date ? new Date(dto.birth_date) : null,
    department: dto.department ?? null,
    position: dto.position ?? null,
    photoPath: dto.photo_path,
    facePhotoUrl: dto.face_photo_url ?? null,
    organizationId: dto.organization_id ?? null,
  };
}
