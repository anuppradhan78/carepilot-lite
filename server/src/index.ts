/**
 * CAREPILOT LITE - EXPRESS SERVER
 * 
 * This is the main server file that handles HTTP requests for patient risk assessment
 * and care plan generation. It provides a REST API for the frontend client.
 * 
 * Key Features:
 * - Patient data validation using Zod schemas
 * - Risk assessment for diabetes and hypertension
 * - Evidence-based care plan generation
 * - Optional LLM enhancement for natural language summaries
 * - Comprehensive error handling and validation feedback
 * 
 * API Endpoints:
 * - GET  /health - Health check endpoint
 * - POST /api/assess - Assess patients and generate care plans
 */

import express from "express";
import cors from "cors";
import * as dotenv from "dotenv";
import { ZodError } from "zod";
import {
  SimplePatient,
  RiskAssessment,
  CarePlan,
  PatientWithAssessment,
  PatientsArraySchema,
  ValidationError,
  ApiError
} from "../../shared/src/types.js";
import { createLLMSummary } from "./llm";
import { assessRisk, buildCarePlan } from "./logic";

// Load environment variables from .env file
dotenv.config();

// Server configuration
const PORT = process.env.PORT ? Number(process.env.PORT) : 5050;

// Initialize Express application
const app = express();

// Enable CORS for cross-origin requests from the frontend
app.use(cors());

// Parse JSON request bodies with a 1MB size limit
app.use(express.json({ limit: "1mb" }));

// ============================================================================
// ERROR HANDLING MIDDLEWARE
// ============================================================================

/**
 * Global error handling middleware.
 * Catches any unhandled errors and returns a standardized error response.
 */
app.use((error: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error("Server error:", error);
  
  const apiError: ApiError = {
    error: "Internal server error",
    timestamp: new Date().toISOString()
  };
  
  res.status(500).json(apiError);
});

// ============================================================================
// VALIDATION HELPER FUNCTIONS
// ============================================================================

/**
 * Converts Zod validation errors into a user-friendly format.
 * 
 * @param error - The ZodError object from failed validation
 * @returns Array of ValidationError objects with field paths and messages
 */
function formatZodError(error: ZodError): ValidationError[] {
  return error.errors.map(err => ({
    field: err.path.join('.'),
    message: err.message,
    value: err.code === 'invalid_type' ? `Received: ${typeof err.received}` : undefined
  }));
}

/**
 * Middleware to validate that the request body is a non-empty array.
 * Performs basic structural validation before Zod schema validation.
 * 
 * @param req - Express request object
 * @param res - Express response object
 * @param next - Express next function
 */
function validateRequestBody(req: express.Request, res: express.Response, next: express.NextFunction) {
  // Check if body exists
  if (!req.body) {
    const apiError: ApiError = {
      error: "Request body is required",
      timestamp: new Date().toISOString()
    };
    return res.status(400).json(apiError);
  }

  // Check if body is an array
  if (!Array.isArray(req.body)) {
    const apiError: ApiError = {
      error: "Request body must be an array of patient objects",
      details: [{
        field: "root",
        message: "Expected array, received " + typeof req.body,
        value: typeof req.body
      }],
      timestamp: new Date().toISOString()
    };
    return res.status(400).json(apiError);
  }

  // Check if array is not empty
  if (req.body.length === 0) {
    const apiError: ApiError = {
      error: "At least one patient is required",
      details: [{
        field: "root",
        message: "Array cannot be empty",
        value: "Empty array"
      }],
      timestamp: new Date().toISOString()
    };
    return res.status(400).json(apiError);
  }

  next();
}

// ============================================================================
// API ENDPOINTS
// ============================================================================

/**
 * Health check endpoint.
 * Returns server status and configuration information.
 * 
 * GET /health
 * 
 * Response:
 * {
 *   ok: true,
 *   timestamp: "2024-01-15T10:30:00.000Z",
 *   version: "1.0.0",
 *   llm_available: true
 * }
 */
app.get("/health", (_req, res) => {
  res.json({ 
    ok: true, 
    timestamp: new Date().toISOString(),
    version: "1.0.0",
    llm_available: Boolean(process.env.OPENAI_API_KEY)
  });
});

/**
 * Patient assessment endpoint.
 * Validates patient data, performs risk assessment, and generates care plans.
 * 
 * POST /api/assess
 * 
 * Request Body: Array of patient objects (see SimplePatient type)
 * 
 * Response:
 * {
 *   results: PatientWithAssessment[],  // Array of patients with risk and care plan
 *   llm: boolean,                       // Whether LLM enhancement was used
 *   timestamp: string,                  // ISO timestamp
 *   processed_count: number             // Number of patients processed
 * }
 * 
 * Error Response (400/500):
 * {
 *   error: string,                      // Error message
 *   details: ValidationError[],         // Detailed validation errors
 *   timestamp: string                   // ISO timestamp
 * }
 */
app.post("/api/assess", validateRequestBody, async (req, res) => {
  try {
    // Step 1: Validate patient data using Zod schema
    const validationResult = PatientsArraySchema.safeParse(req.body);
    
    if (!validationResult.success) {
      const validationErrors = formatZodError(validationResult.error);
      const apiError: ApiError = {
        error: "Patient data validation failed",
        details: validationErrors,
        timestamp: new Date().toISOString()
      };
      return res.status(400).json(apiError);
    }

    const patients = validationResult.data as SimplePatient[];
    const results: PatientWithAssessment[] = [];

    // Step 2: Process each patient individually with error handling
    for (let i = 0; i < patients.length; i++) {
      const patient = patients[i];
      try {
        // Assess clinical risk based on vitals and lab values
        const risk: RiskAssessment = assessRisk(patient);
        
        // Generate evidence-based care plan recommendations
        const carePlan: CarePlan = buildCarePlan(patient, risk);
        
        // Combine patient data with assessment results
        results.push({ ...patient, risk, carePlan });
      } catch (processingError: any) {
        console.error(`Error processing patient ${patient.PatientID}:`, processingError);
        const apiError: ApiError = {
          error: `Failed to process patient ${patient.PatientID}`,
          details: [{
            field: `patients[${i}]`,
            message: processingError.message || "Unknown processing error",
            value: patient.PatientID
          }],
          timestamp: new Date().toISOString()
        };
        return res.status(500).json(apiError);
      }
    }

    // Step 3: Optional LLM enhancement for natural language summaries
    const wantLLM = Boolean(process.env.OPENAI_API_KEY);
    if (wantLLM) {
      for (const result of results) {
        try {
          const llmSummary = await createLLMSummary(result);
          if (llmSummary) {
            result.carePlan.summary = llmSummary;
          }
        } catch (llmError: any) {
          console.warn(`LLM enhancement failed for patient ${result.PatientID}:`, llmError.message);
          // Continue without LLM enhancement - graceful degradation
        }
      }
    }

    // Step 4: Return successful response with all assessment results
    res.json({ 
      results, 
      llm: wantLLM,
      timestamp: new Date().toISOString(),
      processed_count: results.length
    });

  } catch (error: any) {
    console.error("Unexpected error in /api/assess:", error);
    const apiError: ApiError = {
      error: "Unexpected server error during assessment",
      details: [{
        field: "server",
        message: error.message || "Unknown error occurred",
      }],
      timestamp: new Date().toISOString()
    };
    res.status(500).json(apiError);
  }
});

// ============================================================================
// 404 HANDLER
// ============================================================================

/**
 * Catch-all handler for undefined routes.
 * Returns a 404 error with the requested endpoint information.
 */
app.use((req, res) => {
  const apiError: ApiError = {
    error: `Endpoint not found: ${req.method} ${req.path}`,
    timestamp: new Date().toISOString()
  };
  res.status(404).json(apiError);
});

// ============================================================================
// SERVER STARTUP
// ============================================================================

/**
 * Start the Express server and listen for incoming requests.
 * Logs server status and configuration on startup.
 */
app.listen(PORT, () => {
  console.log(`CarePilot server running on http://localhost:${PORT}`);
  console.log(`LLM integration: ${Boolean(process.env.OPENAI_API_KEY) ? 'ENABLED' : 'DISABLED'}`);
});
