import { createClient } from '@supabase/supabase-js';
import { User, Project, JobPhoto, Quote } from '@/types';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

// Database schema types for Supabase
export interface Database {
  public: {
    Tables: {
      users: {
        Row: User;
        Insert: Omit<User, 'userId' | 'createdAt' | 'updatedAt'>;
        Update: Partial<Omit<User, 'userId' | 'createdAt'>>;
      };
      projects: {
        Row: Project;
        Insert: Omit<Project, 'projectId' | 'dateCreated' | 'updatedAt'>;
        Update: Partial<Omit<Project, 'projectId' | 'dateCreated'>>;
      };
      job_photos: {
        Row: JobPhoto;
        Insert: Omit<JobPhoto, 'photoId' | 'uploadTimestamp'>;
        Update: Partial<Omit<JobPhoto, 'photoId' | 'uploadTimestamp'>>;
      };
      quotes: {
        Row: Quote;
        Insert: Omit<Quote, 'quoteId' | 'creationTimestamp' | 'updatedAt'>;
        Update: Partial<Omit<Quote, 'quoteId' | 'creationTimestamp'>>;
      };
    };
  };
}

// Auth helpers
export const getCurrentUser = async () => {
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error) throw error;
  return user;
};

export const signInWithEmail = async (email: string, password: string) => {
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });
  if (error) throw error;
  return data;
};

export const signUpWithEmail = async (email: string, password: string) => {
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
  });
  if (error) throw error;
  return data;
};

export const signOut = async () => {
  const { error } = await supabase.auth.signOut();
  if (error) throw error;
};

// User operations
export const createUserProfile = async (userData: Database['public']['Tables']['users']['Insert']) => {
  const { data, error } = await supabase
    .from('users')
    .insert(userData)
    .select()
    .single();
  
  if (error) throw error;
  return data;
};

export const getUserProfile = async (userId: string) => {
  const { data, error } = await supabase
    .from('users')
    .select('*')
    .eq('userId', userId)
    .single();
  
  if (error) throw error;
  return data;
};

export const updateUserProfile = async (
  userId: string, 
  updates: Database['public']['Tables']['users']['Update']
) => {
  const { data, error } = await supabase
    .from('users')
    .update(updates)
    .eq('userId', userId)
    .select()
    .single();
  
  if (error) throw error;
  return data;
};

// Project operations
export const createProject = async (projectData: Database['public']['Tables']['projects']['Insert']) => {
  const { data, error } = await supabase
    .from('projects')
    .insert(projectData)
    .select()
    .single();
  
  if (error) throw error;
  return data;
};

export const getUserProjects = async (userId: string) => {
  const { data, error } = await supabase
    .from('projects')
    .select('*')
    .eq('userId', userId)
    .order('dateCreated', { ascending: false });
  
  if (error) throw error;
  return data;
};

export const getProject = async (projectId: string) => {
  const { data, error } = await supabase
    .from('projects')
    .select('*')
    .eq('projectId', projectId)
    .single();
  
  if (error) throw error;
  return data;
};

export const updateProject = async (
  projectId: string, 
  updates: Database['public']['Tables']['projects']['Update']
) => {
  const { data, error } = await supabase
    .from('projects')
    .update(updates)
    .eq('projectId', projectId)
    .select()
    .single();
  
  if (error) throw error;
  return data;
};

// Job photo operations
export const createJobPhoto = async (photoData: Database['public']['Tables']['job_photos']['Insert']) => {
  const { data, error } = await supabase
    .from('job_photos')
    .insert(photoData)
    .select()
    .single();
  
  if (error) throw error;
  return data;
};

export const getProjectPhotos = async (projectId: string) => {
  const { data, error } = await supabase
    .from('job_photos')
    .select('*')
    .eq('projectId', projectId)
    .order('uploadTimestamp', { ascending: false });
  
  if (error) throw error;
  return data;
};

export const updateJobPhoto = async (
  photoId: string, 
  updates: Database['public']['Tables']['job_photos']['Update']
) => {
  const { data, error } = await supabase
    .from('job_photos')
    .update(updates)
    .eq('photoId', photoId)
    .select()
    .single();
  
  if (error) throw error;
  return data;
};

// Quote operations
export const createQuote = async (quoteData: Database['public']['Tables']['quotes']['Insert']) => {
  const { data, error } = await supabase
    .from('quotes')
    .insert(quoteData)
    .select()
    .single();
  
  if (error) throw error;
  return data;
};

export const getProjectQuotes = async (projectId: string) => {
  const { data, error } = await supabase
    .from('quotes')
    .select('*')
    .eq('projectId', projectId)
    .order('creationTimestamp', { ascending: false });
  
  if (error) throw error;
  return data;
};

export const updateQuote = async (
  quoteId: string, 
  updates: Database['public']['Tables']['quotes']['Update']
) => {
  const { data, error } = await supabase
    .from('quotes')
    .update(updates)
    .eq('quoteId', quoteId)
    .select()
    .single();
  
  if (error) throw error;
  return data;
};

// File upload operations
export const uploadFile = async (bucket: string, path: string, file: File) => {
  const { data, error } = await supabase.storage
    .from(bucket)
    .upload(path, file);
  
  if (error) throw error;
  return data;
};

export const getFileUrl = (bucket: string, path: string) => {
  const { data } = supabase.storage
    .from(bucket)
    .getPublicUrl(path);
  
  return data.publicUrl;
};

export const deleteFile = async (bucket: string, path: string) => {
  const { error } = await supabase.storage
    .from(bucket)
    .remove([path]);
  
  if (error) throw error;
};
