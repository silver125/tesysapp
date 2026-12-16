import { createContext } from 'react';
import type { Course, Event, Lead, LeadInput, Location, Product, Representative, User, UserRole, AddLeadResult } from '../types';

export interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  authReady: boolean;
  login: (email: string, password: string) => Promise<User>;
  requestPasswordReset: (email: string) => Promise<void>;
  updatePassword: (password: string) => Promise<void>;
  register: (input: RegisterInput) => Promise<User>;
  logout: () => Promise<void>;
  completeOnboarding: () => Promise<void>;
  updateProfile: (data: {
    name?: string;
    company?: string;
    whatsapp?: string;
    whatsappConnectionOnly?: boolean;
    specialty?: string;
    crm?: string;
    crmState?: string;
    avatarUrl?: string | null;
    doctorInterests?: string[];
  }) => Promise<void>;
  deleteAccount: () => Promise<void>;
  events: Event[];
  products: Product[];
  courses: Course[];
  leads: Lead[];
  locations: Location[];
  representatives: Representative[];
  addEvent: (event: Omit<Event, 'id' | 'createdAt' | 'registeredCount'>) => Promise<void>;
  addProduct: (product: Omit<Product, 'id' | 'createdAt'>) => Promise<void>;
  addCourse: (course: Omit<Course, 'id' | 'createdAt'>) => Promise<void>;
  addLocation: (location: Omit<Location, 'id' | 'createdAt'>) => Promise<void>;
  deleteLocation: (id: string) => Promise<void>;
  addRepresentative: (representative: Omit<Representative, 'id' | 'createdAt'>) => Promise<void>;
  updateRepresentative: (id: string, patch: Partial<Pick<Representative, 'name' | 'segment' | 'specialty' | 'region' | 'city' | 'state' | 'whatsapp' | 'email' | 'bio' | 'photoUrl'>>) => Promise<void>;
  deleteRepresentative: (id: string) => Promise<void>;
  addLead: (lead: LeadInput) => Promise<AddLeadResult>;
  requestConnection: (leadId: string) => Promise<string | void>;
  authorizeContact: (id:string, companyId:string) => Promise<void>;
  closeInvitation: (id: string, renewal: boolean) => Promise<void>;
  approveConnection: (leadId: string) => Promise<void>;
  deleteEvent: (id: string) => Promise<void>;
  deleteProduct: (id: string) => Promise<void>;
  deleteCourse: (id: string) => Promise<void>;
  updateEvent: (id: string, patch: Partial<Omit<Event, 'id' | 'createdAt' | 'companyId' | 'companyName' | 'registeredCount'>>) => Promise<void>;
  refreshData: () => Promise<void>;
  cancelEventInterest: (eventId: string) => Promise<void>;
}

export interface RegisterInput {
  name: string;
  email: string;
  password: string;
  role: UserRole;
  specialty?: string;
  crm?: string;
  crmState?: string;
  company?: string;
  whatsapp?: string;
  whatsappConnectionOnly?: boolean;
  bio?: string;
  privacyAccepted: boolean;
}

export const AuthContext = createContext<AuthContextType | null>(null);
