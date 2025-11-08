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

dotenv.config();

const PORT = process.env.PORT ? Number(process.env.PORT) : 5050;

const app = express();
app.use(cors());
app.use(express.json({ limit: "1mb" }));

// Enhanced error handling middleware
app.use((error: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error("Server error:", error);
  
  const apiError: ApiError = {
    error: "Internal server error",
    timestamp: new Date().toISOString()
  };
  
  res.status(500).json(apiError);
});

// Simple request validation helper for POC
function formatZodError(error: ZodError): ValidationError[] {
  return error.errors.map(err => ({
    field: err.path.join('.'),
    message: err.message,
    value: err.code === 'invalid_type' ? `Received: ${typeof err.received}` : undefined
  }));
}

// Simple input validation middleware for POC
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

app.get("/health", (_req, res) => {
  res.json({ 
    ok: true, 
    timestamp: new Date().toISOString(),
    version: "1.0.0",
    llm_available: Boolean(process.env.OPENAI_API_KEY)
  });
});

app.post("/api/assess", validateRequestBody, async (req, res) => {
  try {
    // Validate patient data with enhanced error reporting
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

    // Process each patient with individual error handling
    for (let i = 0; i < patients.length; i++) {
      const patient = patients[i];
      try {
        const risk: RiskAssessment = assessRisk(patient);
        const carePlan: CarePlan = buildCarePlan(patient, risk);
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

    // Optional LLM augmentation with error handling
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

// 404 handler
app.use((req, res) => {
  const apiError: ApiError = {
    error: `Endpoint not found: ${req.method} ${req.path}`,
    timestamp: new Date().toISOString()
  };
  res.status(404).json(apiError);
});

app.listen(PORT, () => {
  console.log(`CarePilot server running on http://localhost:${PORT}`);
  console.log(`LLM integration: ${Boolean(process.env.OPENAI_API_KEY) ? 'ENABLED' : 'DISABLED'}`);
});
