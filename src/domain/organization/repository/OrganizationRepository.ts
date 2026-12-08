import type { Organization } from '@/domain/organization/entities/Organization'
import type { OrganizationMember, MemberRole } from '@/domain/organization/entities/OrganizationMember'
import type { Invitation } from '@/domain/organization/entities/Invitation'
import type { ArchivedOrganization } from '@/domain/organization/entities/ArchivedOrganization'

export interface OnboardingDto {
  organizationName: string
  industry?: string
  country?: string
  phone?: string
  logoUrl?: string
}

export interface UpdateOrganizationDto {
  name?: string
  industry?: string | null
  country?: string | null
  phone?: string | null
  logoUrl?: string | null
}

export interface UpdateMemberRoleDto {
  organizationId: string
  memberId: string
  role: 'admin' | 'staff'
}

export interface RemoveMemberDto {
  organizationId: string
  memberId: string
}

export interface ArchiveOrganizationDto {
  organizationId: string
  /** Nombre del negocio escrito para confirmar. */
  confirmationName: string
  reason?: string | null
}

export interface OrganizationRepository {
  getMyOrganizations(): Promise<Organization[]>
  createOrganization(dto: OnboardingDto): Promise<Organization>
  createAdditionalOrganization(dto: OnboardingDto): Promise<Organization>
  getMembers(organizationId: string): Promise<OrganizationMember[]>
  addMember(organizationId: string, email: string, role: MemberRole): Promise<OrganizationMember>
  inviteMember(organizationId: string, email: string, role: MemberRole): Promise<Invitation>
  getInvitation(token: string): Promise<Invitation>
  acceptInvitation(token: string, password: string): Promise<void>
  updateOrganization(organizationId: string, dto: UpdateOrganizationDto): Promise<Organization>
  updateMemberRole(dto: UpdateMemberRoleDto): Promise<OrganizationMember>
  removeMember(dto: RemoveMemberDto): Promise<void>
  archiveOrganization(dto: ArchiveOrganizationDto): Promise<void>
  restoreOrganization(organizationId: string): Promise<void>
  getArchivedOrganizations(): Promise<ArchivedOrganization[]>
}
