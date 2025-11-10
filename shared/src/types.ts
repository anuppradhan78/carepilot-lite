import { z } from "zod";

/**
 * SHARED TYPE DEFINITIONS AND VALIDATION SCHEMAS
 * 
 * This file contains all shared TypeScript types and Zod validation schemas
 * used across both the client and server packages. Using a shared package
 * ensures type safety and consistent validation logic throughout the application.
 */

// ============================================================================
// VALIDATION PATTERNS
// ============================================================================

/**
 * Regular expression patterns for validating clinical data formats.
 * These patterns ensure data is entered in standardized medical formats.
 */

// Matches blood glucose values like "180 mg/dL" or "180.5 mg/dL"
const BLOOD_GLUCOSE_PATTERN = /^\d+(\.\d+)?\s*mg\/dL$/i;

// Matches HbA1c percentage values like "7.8%" or "8.5%"
const HBA1C_PATTERN = /^\d+(\.\d+)?\s*%$/;

// Matches blood pressure readings like "150/95 mmHg" or "120 / 80 mmHg"
const BLOOD_PRESSURE_PATTERN = /^\d+\s*\/\s*\d+\s*mmHg$/i;

// Matches ISO date format YYYY-MM-DD like "2024-01-15"
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

// ============================================================================
// VALIDATION ERROR MESSAGES
// ============================================================================

/**
 * Centralized validation error messages for consistent user feedback.
 * These messages are used by Zod schemas to provide clear, actionable
 * error messages when validation fails.
 */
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

// ============================================================================
// ZOD VALIDATION SCHEMAS
// ============================================================================

/**
 * Schema for validating individual medical conditions.
 * Supports both single condition strings and structured condition objects.
 */
export const ConditionSchema = z.object({
  Condition: z.string().min(1, "Condition name cannot be empty"),
  DiagnosisDate: z.string().regex(DATE_PATTERN, ValidationMessages.DATE_INVALID).optional(),
});

/**
 * Main patient data validation schema.
 * 
 * Required fields:
 * - PatientID: Unique identifier for the patient
 * - Name: Patient's full name
 * - Age: Patient's age (0-150)
 * - Gender: Patient's gender (Male, Female, or Other)
 * 
 * Optional clinical data fields:
 * - BloodGlucoseLevel: Blood glucose reading in mg/dL format
 * - HbA1c: Glycated hemoglobin percentage
 * - BloodPressure: Systolic/diastolic reading in mmHg format
 * - Medications: Current medication regimen
 * - Notes: Additional clinical notes
 * - Condition/Conditions: Medical diagnoses
 */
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

/**
 * Schema for validating an array of patient objects.
 * Requires at least one patient in the array.
 */
export const PatientsArraySchema = z.array(SimplePatientSchema).min(1, "At least one patient is required");

/**
 * TypeScript type inferred from the SimplePatientSchema.
 * This ensures type safety when working with patient data.
 */
export type SimplePatient = z.infer<typeof SimplePatientSchema>;

// ============================================================================
// RISK ASSESSMENT TYPES
// ============================================================================

/**
 * Risk level classification for clinical conditions.
 * - low: Minimal risk, routine monitoring
 * - moderate: Elevated risk, requires attention and lifestyle modifications
 * - high: Significant risk, requires immediate clinical intervention
 */
export type RiskFlag = "low" | "moderate" | "high";

/**
 * Complete risk assessment for a patient.
 * Evaluates both diabetes and hypertension risk levels with supporting clinical reasons.
 */
export type RiskAssessment = {
  diabetes: RiskFlag;        // Diabetes risk level based on glucose and HbA1c
  hypertension: RiskFlag;    // Hypertension risk level based on blood pressure and age
  reasons: string[];         // Clinical reasons supporting the risk assessment
};

// ============================================================================
// CARE PLAN TYPES
// ============================================================================

/**
 * Categories for organizing care plan recommendations.
 * Each category groups related clinical actions for better organization.
 */
export type RecommendationCategory = "monitoring" | "medication" | "lifestyle" | "followup" | "education";

/**
 * A single care plan recommendation with category and urgency information.
 */
export type CategorizedRecommendation = {
  category: RecommendationCategory;  // The type of recommendation
  text: string;                      // The recommendation text
  urgent?: boolean;                  // Whether this requires immediate attention
};

/**
 * Complete care plan for a patient.
 * Includes a summary, list of recommendations, and urgency level.
 */
export type CarePlan = {
  summary: string;                                      // High-level care plan summary
  recommendations: string[];                            // List of all recommendations
  categorizedRecommendations?: CategorizedRecommendation[];  // Recommendations organized by category
  urgencyLevel?: "routine" | "moderate" | "high";      // Overall urgency of the care plan
};

/**
 * Patient data combined with risk assessment and care plan.
 * This is the complete output returned by the assessment API.
 */
export type PatientWithAssessment = SimplePatient & {
  risk: RiskAssessment;
  carePlan: CarePlan;
};

// ============================================================================
// API ERROR TYPES
// ============================================================================

/**
 * Detailed validation error for a specific field.
 * Used to provide granular feedback about what went wrong.
 */
export type ValidationError = {
  field: string;      // The field that failed validation (e.g., "patients[0].Age")
  message: string;    // Human-readable error message
  value?: any;        // The invalid value that was provided (optional)
};

/**
 * Standard API error response format.
 * Provides consistent error structure across all API endpoints.
 */
export type ApiError = {
  error: string;                    // High-level error message
  details?: ValidationError[];      // Detailed validation errors (if applicable)
  timestamp: string;                // ISO timestamp of when the error occurred
};
