export type FieldType =
  | 'TEXT' | 'TEXTAREA' | 'EMAIL' | 'NUMBER' | 'PHONE' | 'URL'
  | 'RADIO' | 'CHECKBOX' | 'DROPDOWN' | 'DATE' | 'TIME'
  | 'RATING' | 'YES_NO' | 'PARAGRAPH' | 'DIVIDER';

export interface FieldOption {
  label: string;
  value: string;
}

export interface FormField {
  id: string;
  key: string;
  type: FieldType;
  label: string;
  placeholder?: string;
  description?: string;
  required?: boolean;
  options?: FieldOption[];
}

export interface FormSchema {
  fields: FormField[];
}

export interface FormDefinition {
  id: string;
  title: string;
  description: string | null;
  status: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';
  schema: FormSchema;
  publicToken: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface FormSubmission {
  id: string;
  submittedAt: string;
  answers: Record<string, unknown>;
}

export interface PublicForm {
  id: string;
  title: string;
  description: string | null;
  schema: FormSchema;
  version: number;
}

export interface User {
  id: string;
  organizationId: string;
  email: string;
  role: string;
}

export interface ApiEnvelope<T> {
  success: boolean;
  message: string;
  data: T;
  errors: { field: string; message: string }[];
  timestamp: string;
  path: string;
}

export interface Page<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  number: number;
  size: number;
}
