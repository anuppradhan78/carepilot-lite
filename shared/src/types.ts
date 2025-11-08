import { z } from "zod";

// Clinical data validation patterns
const BLOOD_GLUCOSE_PATTERN = /^\d+(\.\d+)?\s*mg\/dL$/i;
const HBA1C_PATTERN = /^\d+(\.\d+)?\s*%$/;
const BLOOD_PRESSURE_PATTERN = /^\d+\s*\/\s*\d+\s*mmHg$/i;
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

// Simple validation messages for POC
const ValidationMessages = {
  PATIENT_ID_REQUIRED: "Patient ID is required",
  NAME_REQUIRED: "Patient name is required",
  AGE_INVALID: "Age must be between 0 and 150",
  GENDER_INVALID: "Gender must be 'Male', 'Female', or 'Other'",
  BLOOD_GLUCOSE_INVALID: "Blood glucose must be in format 'XXX mg/dL' (e.g., '180 mg/dL')",
  HBA1C_INVALID: "HbA1c must be in format 'X.X%' (e.g., '7.8%')",
  BLOOD_PRESSURE_INVALID: "Blood pressure must be in format 'XXX/XX mmHg' (e.g., '150/95 mmHg')",
  DATE_INVALID: "Date must be in YYYY-MM-DD format",
} as const;

// Simple validation schemas for POC
export const ConditionSchema = z.object({
  Condition: z.string().min(1, "Condition name cannot be empty"),
  DiagnosisDate: z.string().regex(DATE_PATTERN, ValidationMessages.DATE_INVALID).optional(),
});

export const SimplePatientSchema = z.object({
  PatientID: z.string().min(1, ValidationMessages.PATIENT_ID_REQUIRED),
  Name: z.string().min(1, ValidationMessages.NAME_REQUIRED),
  Age: z.number().int().min(0).max(150, ValidationMessages.AGE_INVALID),
  Gender: z.enum(["Male", "Female", "Other"]).or(z.string().min(1)),
  Condition: z.string().optional(),
  Conditions: z.array(ConditionSchema).optional(),
  DiagnosisDate: z.string().regex(DATE_PATTERN, ValidationMessages.DATE_INVALID).optional(),
  BloodGlucoseLevel: z.string()
    .regex(BLOOD_GLUCOSE_PATTERN, ValidationMessages.BLOOD_GLUCOSE_INVALID)
    .optional(),
  HbA1c: z.string()
    .regex(HBA1C_PATTERN, ValidationMessages.HBA1C_INVALID)
    .optional(),
  BloodPressure: z.string()
    .regex(BLOOD_PRESSURE_PATTERN, ValidationMessages.BLOOD_PRESSURE_INVALID)
    .optional(),
  Medications: z.string().optional(),
  Notes: z.string().optional(),
});

export const PatientsArraySchema = z.array(SimplePatientSchema).min(1, "At least one patient is required");

export type SimplePatient = z.infer<typeof SimplePatientSchema>;

export type RiskFlag = "low" | "moderate" | "high";

export type RiskAssessment = {
  diabetes: RiskFlag;
  hypertension: RiskFlag;
  reasons: string[];
};

export type RecommendationCategory = "monitoring" | "medication" | "lifestyle" | "followup" | "education";

export type CategorizedRecommendation = {
  category: RecommendationCategory;
  text: string;
  urgent?: boolean;
};

export type CarePlan = {
  summary: string;
  recommendations: string[];
  categorizedRecommendations?: CategorizedRecommendation[];
  urgencyLevel?: "routine" | "moderate" | "high";
};

export type PatientWithAssessment = SimplePatient & {
  risk: RiskAssessment;
  carePlan: CarePlan;
};

export type ValidationError = {
  field: string;
  message: string;
  value?: any;
};

export type ApiError = {
  error: string;
  details?: ValidationError[];
  timestamp: string;
};
