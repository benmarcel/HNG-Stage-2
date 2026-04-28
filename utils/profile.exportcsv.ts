import { Parser } from "json2csv";
import { AppError } from "../middleware/AppError";
interface ProfileData {
  id: string;
  name: string;
  gender: string;
  gender_probability: number;
  age: number;
  age_group: string;
  country_id: string;
  country_name: string;
  country_probability: number;
  created_at: string;
}
export const exportProfileFilterCsv = async (data: ProfileData[]) => {
    try {
        const fields = [
            "id",
            "name",
            "gender",
            "gender_probability",
            "age",
            "age_group",
            "country_id",
            "country_name",
            "country_probability",
            "created_at",
        ];
        const json2csvParser = new Parser({ fields });
        const csv = json2csvParser.parse(data);
        return csv;
    } catch (error) {
        console.error("Error exporting profile filter CSV:", error);
        throw new AppError("Failed to export CSV", 500);
    }
}
