import { supabase } from "../supabase/seed";
import { AppError } from "../middleware/AppError";

export const getUserById = async (userId: string) => {
    const { data, error } = await supabase        .from("users")
        .select("*")
        .eq("github_id", userId)
        .single();

    if (error) {
        throw new AppError("User not found", 404);
    }

    return data;
}