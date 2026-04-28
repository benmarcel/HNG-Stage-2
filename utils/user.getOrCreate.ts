import { supabase } from "../supabase/seed";
import { AppError } from "../middleware/AppError";
import { uuidv7 } from "uuidv7";
import { create } from "node:domain";
interface User {
  id: string;
  github_id: string;
  email: string | null;
  username: string;
  role: string;
  refresh_token?: string;
  created_at: string;
}
export const getOrCreateUser = async (
  gitHubId: string,
  username: string,
  email: string | null,
  refreshToken: string,
) => {
  // first check if the user exists in the database
  const existingUser = await supabase
    .from("users")
    .select("*")
    .eq("github_id", gitHubId)
    .single();

  if (existingUser && existingUser.data) {
    return existingUser.data;
  }

  // create a new user if not exists
  const user: User = {
    id: uuidv7(),
    github_id: gitHubId,
    username,
    email: email || null,
    role: "analyst",
    refresh_token: refreshToken,
    created_at: new Date().toISOString(),
  };
  const { data, error } = await supabase.from("users").insert(user).single();

  if (error || !data) {
    throw new AppError(error.message || "Failed to create user", 500);
  }

  return data;
};
