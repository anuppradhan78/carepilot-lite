/**
 * CLINICAL RISK ASSESSMENT AND CARE PLAN LOGIC
 * 
 * This file contains the core clinical decision support logic for CarePilot Lite.
 * It implements evidence-based algorithms for:
 * - Diabetes risk assessment (based on blood glucose and HbA1c)
 * - Hypertension risk assessment (based on blood pressure and age)
 * - Care plan generation with categorized recommendations
 * 
 * All thresholds and recommendations are based on clinical guidelines including:
 * - American Diabetes Association (ADA) standards
 * - American Heart Association (AHA) blood pressure guidelines
 * - Evidence-based clinical practice recommendations
 */

import { SimplePatient, RiskAssessment, CarePlan, RiskFlag, CategorizedRecommendation, RecommendationCategory } from "../../shared/src/types.js";

// ============================================================================
// CLINICAL DATA PARSING FUNCTIONS
// ============================================================================

/**
 * Parses blood glucose values from string format to numeric mg/dL.
 * 
 * Accepts formats like:
 * - "180 mg/dL"
 * - "180.5 mg/dL"
 * - "180mg/dL" (with or without space)
 * 
 * @param value - Blood glucose string value
 * @returns Numeric glucose value in mg/dL, or null if invalid/missing
 * 
 * Validation:
 * - Must be between 0 and 1000 mg/dL (sanity check)
 * - Returns null for invalid formats or out-of-range values
 */
function parseMgDl(value?: string): number | null {
  if (!value) return null;
  
  try {
    const m = value.match(/(\d+(\.\d+)?)\s*mg\/dL/i);
    if (!m) return null;
    
    const parsed = Number(m[1]);
    if (isNaN(parsed) || parsed < 0 || parsed > 1000) {
      console.warn(`Invalid blood glucose value: ${value}`);
      return null;
    }
    
    return parsed;
  } catch (error) {
    console.warn(`Error parsing blood glucose value: ${value}`, error);
    return null;
  }
}

/**
 * Parses HbA1c (glycated hemoglobin) percentage values from string format.
 * 
 * Accepts formats like:
 * - "7.8%"
 * - "8.5%"
 * - "7.8 %" (with or without space)
 * 
 * @param value - HbA1c string value
 * @returns Numeric HbA1c percentage, or null if invalid/missing
 * 
 * Validation:
 * - Must be between 0 and 25% (sanity check)
 * - Returns null for invalid formats or out-of-range values
 * 
 * Clinical Context:
 * - Normal: < 5.7%
 * - Prediabetes: 5.7-6.4%
 * - Diabetes: ≥ 6.5%
 * - Target for diabetics: < 7.0%
 */
function parsePercent(value?: string): number | null {
  if (!value) return null;
  
  try {
    const m = value.match(/(\d+(\.\d+)?)\s*%/);
    if (!m) return null;
    
    const parsed = Number(m[1]);
    if (isNaN(parsed) || parsed < 0 || parsed > 25) {
      console.warn(`Invalid HbA1c value: ${value}`);
      return null;
    }
    
    return parsed;
  } catch (error) {
    console.warn(`Error parsing HbA1c value: ${value}`, error);
    return null;
  }
}

/**
 * Parses blood pressure readings from string format to systolic/diastolic numbers.
 * 
 * Accepts formats like:
 * - "150/95 mmHg"
 * - "120 / 80 mmHg" (with or without spaces)
 * - "150/95mmHg"
 * 
 * @param value - Blood pressure string value
 * @returns Object with sys (systolic) and dia (diastolic) values, or null if invalid
 * 
 * Validation:
 * - Systolic: 50-300 mmHg (sanity check)
 * - Diastolic: 30-200 mmHg (sanity check)
 * - Diastolic must be less than systolic
 * 
 * Clinical Context (AHA Guidelines):
 * - Normal: < 120/80
 * - Elevated: 120-129/<80
 * - Stage 1 Hypertension: 130-139/80-89
 * - Stage 2 Hypertension: ≥140/90
 * - Hypertensive Crisis: ≥180/120
 */
function parseBp(value?: string): { sys: number; dia: number } | null {
  if (!value) return null;
  
  try {
    const m = value.match(/(\d+)\s*\/\s*(\d+)/);
    if (!m) return null;
    
    const sys = Number(m[1]);
    const dia = Number(m[2]);
    
    if (isNaN(sys) || isNaN(dia) || 
        sys < 50 || sys > 300 || 
        dia < 30 || dia > 200 ||
        dia >= sys) {
      console.warn(`Invalid blood pressure value: ${value}`);
      return null;
    }
    
    return { sys, dia };
  } catch (error) {
    console.warn(`Error parsing blood pressure value: ${value}`, error);
    return null;
  }
}

// ============================================================================
// UTILITY FUNCTIONS
// ============================================================================

/**
 * Simple ternary helper for conditional value selection.
 * @param cond - Condition to evaluate
 * @param yes - Value to return if condition is true
 * @param no - Value to return if condition is false
 */
function tier<T>(cond: boolean, yes: T, no: T): T { return cond ? yes : no; }

/**
 * Returns the higher of two risk flags.
 * Used to escalate risk levels when multiple factors are present.
 * 
 * @param a - First risk flag
 * @param b - Second risk flag
 * @returns The higher risk flag (high > moderate > low)
 */
function maxFlag(a: RiskFlag, b: RiskFlag): RiskFlag {
  const order = ["low", "moderate", "high"] as RiskFlag[];
  return order[Math.max(order.indexOf(a), order.indexOf(b))] as RiskFlag;
}

// ============================================================================
// RISK ASSESSMENT FUNCTION
// ============================================================================

/**
 * Assesses clinical risk for diabetes and hypertension based on patient data.
 * 
 * This function implements evidence-based risk stratification algorithms:
 * 
 * DIABETES RISK ASSESSMENT:
 * - High Risk: Blood glucose ≥200 mg/dL OR HbA1c ≥8.0%
 * - Moderate Risk: Blood glucose 160-199 mg/dL OR HbA1c 7.0-7.9% OR HbA1c ≥6.5%
 * - Low Risk: Below moderate thresholds
 * 
 * HYPERTENSION RISK ASSESSMENT:
 * - High Risk: BP ≥160/100 mmHg (Stage 2) OR ≥180/110 mmHg (Crisis)
 * - Moderate Risk: BP 130-159/80-99 mmHg (Elevated/Stage 1) OR Age ≥65
 * - Low Risk: Below moderate thresholds
 * 
 * @param p - Patient data including vitals and lab values
 * @returns RiskAssessment object with diabetes risk, hypertension risk, and clinical reasons
 * @throws Error if patient data is missing or invalid
 */
export function assessRisk(p: SimplePatient): RiskAssessment {
  if (!p) {
    throw new Error("Patient data is required for risk assessment");
  }

  const reasons: string[] = [];
  
  try {
    // ========================================================================
    // DIABETES RISK ASSESSMENT
    // ========================================================================
    
    const glu = parseMgDl(p.BloodGlucoseLevel);
    const a1c = parsePercent(p.HbA1c);
    let diab: RiskFlag = "low";

    // Evaluate blood glucose levels
    if (glu !== null) {
      if (glu >= 200) { 
        diab = "high"; 
        reasons.push(`Critically elevated glucose ${glu} mg/dL (≥200)`); 
      } else if (glu >= 160) { 
        diab = maxFlag(diab, "moderate"); 
        reasons.push(`Elevated glucose ${glu} mg/dL (160-199)`); 
      } else if (glu >= 126) {
        // Fasting glucose ≥126 mg/dL indicates diabetes (ADA criteria)
        diab = maxFlag(diab, "moderate");
        reasons.push(`Diabetic range glucose ${glu} mg/dL (≥126)`);
      }
    }

    // Evaluate HbA1c levels
    if (a1c !== null) {
      if (a1c >= 8.0) { 
        // HbA1c ≥8.0% indicates poor glycemic control
        diab = "high"; 
        reasons.push(`Poor glycemic control HbA1c ${a1c}% (≥8.0)`); 
      } else if (a1c >= 7.0) { 
        // HbA1c 7.0-7.9% is above target for most diabetics
        diab = maxFlag(diab, "moderate"); 
        reasons.push(`Suboptimal HbA1c ${a1c}% (7.0-7.9)`); 
      } else if (a1c >= 6.5) {
        // HbA1c ≥6.5% indicates diabetes (ADA criteria)
        diab = maxFlag(diab, "moderate");
        reasons.push(`Diabetic range HbA1c ${a1c}% (≥6.5)`);
      }
    }

    // ========================================================================
    // HYPERTENSION RISK ASSESSMENT
    // ========================================================================
    
    const bp = parseBp(p.BloodPressure);
    let htn: RiskFlag = "low";
    
    // Evaluate blood pressure readings
    if (bp) {
      if (bp.sys >= 180 || bp.dia >= 110) { 
        // Hypertensive crisis - requires immediate medical attention
        htn = "high"; 
        reasons.push(`Hypertensive crisis BP ${bp.sys}/${bp.dia} mmHg`); 
      } else if (bp.sys >= 160 || bp.dia >= 100) { 
        // Stage 2 hypertension (AHA guidelines)
        htn = "high"; 
        reasons.push(`Stage 2 hypertension BP ${bp.sys}/${bp.dia} mmHg`); 
      } else if (bp.sys >= 140 || bp.dia >= 90) { 
        // Stage 1 hypertension (AHA guidelines)
        htn = maxFlag(htn, "moderate"); 
        reasons.push(`Stage 1 hypertension BP ${bp.sys}/${bp.dia} mmHg`); 
      } else if (bp.sys >= 130 || bp.dia >= 80) {
        // Elevated blood pressure (AHA guidelines)
        htn = maxFlag(htn, "moderate");
        reasons.push(`Elevated BP ${bp.sys}/${bp.dia} mmHg (130-139/80-89)`);
      }
    }

    // ========================================================================
    // AGE-BASED RISK FACTORS
    // ========================================================================
    
    // Age ≥65 is an independent cardiovascular risk factor
    if (p.Age >= 65) {
      htn = maxFlag(htn, "moderate");
      reasons.push("Age ≥65 increases cardiovascular risk");
    }

    // ========================================================================
    // EXISTING CONDITION RISK FACTORS
    // ========================================================================
    
    // Check for documented diagnoses that affect risk assessment
    if (p.Condition || p.Conditions) {
      const conditions = p.Conditions || (p.Condition ? [{ Condition: p.Condition }] : []);
      for (const condition of conditions) {
        const conditionLower = condition.Condition.toLowerCase();
        
        // Known diabetes diagnosis increases diabetes risk
        if (conditionLower.includes('diabetes')) {
          diab = maxFlag(diab, "moderate");
          reasons.push(`Known diabetes diagnosis`);
        }
        
        // Known hypertension diagnosis increases hypertension risk
        if (conditionLower.includes('hypertension') || conditionLower.includes('high blood pressure')) {
          htn = maxFlag(htn, "moderate");
          reasons.push(`Known hypertension diagnosis`);
        }
      }
    }

    // Ensure we have at least some assessment basis
    if (reasons.length === 0) {
      reasons.push("Assessment based on available clinical data");
    }

    return { diabetes: diab, hypertension: htn, reasons };
    
  } catch (error: any) {
    console.error(`Error assessing risk for patient ${p.PatientID}:`, error);
    throw new Error(`Risk assessment failed: ${error.message}`);
  }
}

// ============================================================================
// CARE PLAN GENERATION FUNCTION
// ============================================================================

/**
 * Generates evidence-based care plan recommendations based on risk assessment.
 * 
 * The care plan includes:
 * - Monitoring recommendations (lab tests, vital sign checks)
 * - Medication recommendations (reviews, adjustments)
 * - Lifestyle recommendations (diet, exercise, sodium restriction)
 * - Follow-up recommendations (appointments, specialist referrals)
 * - Education recommendations (patient education, counseling)
 * 
 * Recommendations are prioritized based on risk level:
 * - High risk: Urgent interventions, frequent monitoring, specialist referrals
 * - Moderate risk: Regular monitoring, lifestyle modifications, medication reviews
 * - Low risk: Routine screening, preventive care
 * 
 * @param p - Patient data
 * @param risk - Risk assessment results
 * @returns CarePlan object with summary, recommendations, and urgency level
 * @throws Error if patient data or risk assessment is missing
 */
export function buildCarePlan(p: SimplePatient, risk: RiskAssessment): CarePlan {
  if (!p || !risk) {
    throw new Error("Patient data and risk assessment are required for care plan generation");
  }

  try {
    const recs: string[] = [];
    const categorized: CategorizedRecommendation[] = [];
    
    /**
     * Helper function to add a categorized recommendation.
     * Adds to both the flat recommendations list and the categorized list.
     * 
     * @param category - The category of the recommendation
     * @param text - The recommendation text
     * @param urgent - Whether this requires immediate attention
     */
    const addRec = (category: RecommendationCategory, text: string, urgent: boolean = false) => {
      recs.push(text);
      categorized.push({ category, text, urgent });
    };
    
    // ========================================================================
    // DIABETES MANAGEMENT RECOMMENDATIONS
    // ========================================================================
    
    if (risk.diabetes === "high") {
      // High diabetes risk requires urgent intervention
      addRec("monitoring", "Recheck fasting glucose/HbA1c within 1-2 weeks", true);
      addRec("medication", "Immediate medication review and potential therapy escalation", true);
      addRec("followup", "Endocrinology referral if not already established", true);
      addRec("education", "Diabetes education and nutrition consultation", false);
      addRec("monitoring", "Daily glucose monitoring with log review", false);
    } else if (risk.diabetes === "moderate") {
      // Moderate diabetes risk requires regular monitoring and lifestyle modifications
      addRec("monitoring", "Recheck fasting glucose/HbA1c within 6-12 weeks", false);
      addRec("medication", "Review medication adherence and timing", false);
      addRec("education", "Nutrition consultation for carbohydrate counting and meal planning", false);
      addRec("medication", "Consider therapy adjustment if targets not met", false);
      addRec("monitoring", "Home glucose monitoring 2-3x/week", false);
    } else {
      // Low diabetes risk requires routine screening
      addRec("followup", "Continue current diabetes management if applicable", false);
      addRec("monitoring", "Annual diabetes screening and lifestyle counseling", false);
    }

    // ========================================================================
    // HYPERTENSION MANAGEMENT RECOMMENDATIONS
    // ========================================================================
    
    if (risk.hypertension === "high") {
      // High hypertension risk requires urgent intervention
      addRec("monitoring", "Blood pressure recheck within 1 week or sooner if symptomatic", true);
      addRec("medication", "Immediate antihypertensive medication review/adjustment", true);
      addRec("monitoring", "Assess for hypertensive emergency symptoms (headache, vision changes, chest pain)", true);
      addRec("monitoring", "Daily home BP monitoring with immediate reporting of readings >180/110", false);
      addRec("lifestyle", "Strict sodium restriction (<2g/day) and lifestyle modifications", false);
    } else if (risk.hypertension === "moderate") {
      // Moderate hypertension risk requires regular monitoring and lifestyle changes
      addRec("monitoring", "Home BP monitoring 2-3x/week with log maintenance", false);
      addRec("lifestyle", "Lifestyle modifications: sodium restriction, weight management, regular exercise", false);
      addRec("medication", "Medication review and potential initiation/adjustment", false);
      addRec("followup", "Follow-up BP check within 2-4 weeks", false);
    } else {
      // Low hypertension risk requires routine screening
      addRec("followup", "Continue current hypertension management if applicable", false);
      addRec("monitoring", "Annual BP screening and cardiovascular risk assessment", false);
      addRec("lifestyle", "Maintain healthy lifestyle with regular exercise and balanced diet", false);
    }

    // ========================================================================
    // AGE-SPECIFIC RECOMMENDATIONS
    // ========================================================================
    
    // Geriatric patients (≥65) require additional considerations
    if (p.Age >= 65) {
      addRec("followup", "Annual comprehensive geriatric assessment", false);
      addRec("monitoring", "Fall risk evaluation and prevention strategies", false);
      addRec("medication", "Medication review for drug interactions and dosing adjustments", false);
    }

    // ========================================================================
    // GENERAL RECOMMENDATIONS
    // ========================================================================
    
    // All patients receive follow-up and education recommendations
    addRec("followup", "Schedule follow-up appointment within 1-3 months based on risk level", false);
    addRec("education", "Patient education on warning signs and when to seek immediate care", false);

    // ========================================================================
    // DETERMINE OVERALL URGENCY LEVEL
    // ========================================================================
    
    // Urgency is based on the highest risk level across all conditions
    const urgencyLevel: "routine" | "moderate" | "high" = 
      (risk.diabetes === "high" || risk.hypertension === "high") ? "high" : 
      (risk.diabetes === "moderate" || risk.hypertension === "moderate") ? "moderate" : "routine";

    const urgencyLabel = urgencyLevel === "high" ? "HIGH PRIORITY" : 
                        urgencyLevel === "moderate" ? "MODERATE PRIORITY" : "ROUTINE";

    // ========================================================================
    // GENERATE CARE PLAN SUMMARY
    // ========================================================================
    
    // Create a concise summary of the care plan with risk levels and clinical findings
    const summary = `Care plan for ${p.Name} (${urgencyLabel}): Diabetes risk ${risk.diabetes.toUpperCase()}, ` +
                   `Hypertension risk ${risk.hypertension.toUpperCase()}. Clinical findings: ${risk.reasons.join("; ")}.`;

    return { 
      summary, 
      recommendations: recs,
      categorizedRecommendations: categorized,
      urgencyLevel
    };
    
  } catch (error: any) {
    console.error(`Error building care plan for patient ${p.PatientID}:`, error);
    throw new Error(`Care plan generation failed: ${error.message}`);
  }
}
