export type ClientStatus = "ACTIVE" | "SUSPENDED" | "BLOCKED" | "CLOSED"; // TODO: aligner avec ClientStatus.java

export interface ClientResponseDto {
  id: number;
  lastName: string;
  firstName: string;
  dateOfBirth: string;
  nationality: string;
  identityNumber: string;
  address: string;
  phoneNumber: string;
  email: string;
  creationDate: string;
  status: ClientStatus;
  riskScore: number;
}

export interface ClientRequestDto {
  lastName: string;
  firstName: string;
  dateOfBirth: string;
  nationality: string;
  identityNumber: string;
  address: string;
  phoneNumber: string;
  email: string;
  status?: ClientStatus;
  riskScore: number;
  password: string;
}

export interface PageResponse<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  number: number;
  size: number;
}