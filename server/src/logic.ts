import { SimplePatient, RiskAssessment, CarePlan, RiskFlag, CategorizedRecommendation, RecommendationCategory } from "../../shared/src/types.js";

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

function tier<T>(cond: boolean, yes: T, no: T): T { return cond ? yes : no; }

function maxFlag(a: RiskFlag, b: RiskFlag): RiskFlag {
  const order = ["low", "moderate", "high"] as RiskFlag[];
  return order[Math.max(order.indexOf(a), order.indexOf(b))] as RiskFlag;
}

export function assessRisk(p: SimplePatient): RiskAssessment {
  if (!p) {
    throw new Error("Patient data is required for risk assessment");
  }

  const reasons: string[] = [];
  
  try {
    // Diabetes risk assessment
    const glu = parseMgDl(p.BloodGlucoseLevel);
    const a1c = parsePercent(p.HbA1c);
    let diab: RiskFlag = "low";

    if (glu !== null) {
      if (glu >= 200) { 
        diab = "high"; 
        reasons.push(`Critically elevated glucose ${glu} mg/dL (≥200)`); 
      } else if (glu >= 160) { 
        diab = maxFlag(diab, "moderate"); 
        reasons.push(`Elevated glucose ${glu} mg/dL (160-199)`); 
      } else if (glu >= 126) {
        diab = maxFlag(diab, "moderate");
        reasons.push(`Diabetic range glucose ${glu} mg/dL (≥126)`);
      }
    }

    if (a1c !== null) {
      if (a1c >= 8.0) { 
        diab = "high"; 
        reasons.push(`Poor glycemic control HbA1c ${a1c}% (≥8.0)`); 
      } else if (a1c >= 7.0) { 
        diab = maxFlag(diab, "moderate"); 
        reasons.push(`Suboptimal HbA1c ${a1c}% (7.0-7.9)`); 
      } else if (a1c >= 6.5) {
        diab = maxFlag(diab, "moderate");
        reasons.push(`Diabetic range HbA1c ${a1c}% (≥6.5)`);
      }
    }

    // Hypertension risk assessment
    const bp = parseBp(p.BloodPressure);
    let htn: RiskFlag = "low";
    
    if (bp) {
      if (bp.sys >= 180 || bp.dia >= 110) { 
        htn = "high"; 
        reasons.push(`Hypertensive crisis BP ${bp.sys}/${bp.dia} mmHg`); 
      } else if (bp.sys >= 160 || bp.dia >= 100) { 
        htn = "high"; 
        reasons.push(`Stage 2 hypertension BP ${bp.sys}/${bp.dia} mmHg`); 
      } else if (bp.sys >= 140 || bp.dia >= 90) { 
        htn = maxFlag(htn, "moderate"); 
        reasons.push(`Stage 1 hypertension BP ${bp.sys}/${bp.dia} mmHg`); 
      } else if (bp.sys >= 130 || bp.dia >= 80) {
        htn = maxFlag(htn, "moderate");
        reasons.push(`Elevated BP ${bp.sys}/${bp.dia} mmHg (130-139/80-89)`);
      }
    }

    // Age-based risk factors
    if (p.Age >= 65) {
      htn = maxFlag(htn, "moderate");
      reasons.push("Age ≥65 increases cardiovascular risk");
    }

    // Additional risk factors from conditions
    if (p.Condition || p.Conditions) {
      const conditions = p.Conditions || (p.Condition ? [{ Condition: p.Condition }] : []);
      for (const condition of conditions) {
        const conditionLower = condition.Condition.toLowerCase();
        if (conditionLower.includes('diabetes')) {
          diab = maxFlag(diab, "moderate");
          reasons.push(`Known diabetes diagnosis`);
        }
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

export function buildCarePlan(p: SimplePatient, risk: RiskAssessment): CarePlan {
  if (!p || !risk) {
    throw new Error("Patient data and risk assessment are required for care plan generation");
  }

  try {
    const recs: string[] = [];
    const categorized: CategorizedRecommendation[] = [];
    
    // Helper function to add categorized recommendation
    const addRec = (category: RecommendationCategory, text: string, urgent: boolean = false) => {
      recs.push(text);
      categorized.push({ category, text, urgent });
    };
    
    // Diabetes management recommendations
    if (risk.diabetes === "high") {
      addRec("monitoring", "Recheck fasting glucose/HbA1c within 1-2 weeks", true);
      addRec("medication", "Immediate medication review and potential therapy escalation", true);
      addRec("followup", "Endocrinology referral if not already established", true);
      addRec("education", "Diabetes education and nutrition consultation", false);
      addRec("monitoring", "Daily glucose monitoring with log review", false);
    } else if (risk.diabetes === "moderate") {
      addRec("monitoring", "Recheck fasting glucose/HbA1c within 6-12 weeks", false);
      addRec("medication", "Review medication adherence and timing", false);
      addRec("education", "Nutrition consultation for carbohydrate counting and meal planning", false);
      addRec("medication", "Consider therapy adjustment if targets not met", false);
      addRec("monitoring", "Home glucose monitoring 2-3x/week", false);
    } else {
      addRec("followup", "Continue current diabetes management if applicable", false);
      addRec("monitoring", "Annual diabetes screening and lifestyle counseling", false);
    }

    // Hypertension management recommendations
    if (risk.hypertension === "high") {
      addRec("monitoring", "Blood pressure recheck within 1 week or sooner if symptomatic", true);
      addRec("medication", "Immediate antihypertensive medication review/adjustment", true);
      addRec("monitoring", "Assess for hypertensive emergency symptoms (headache, vision changes, chest pain)", true);
      addRec("monitoring", "Daily home BP monitoring with immediate reporting of readings >180/110", false);
      addRec("lifestyle", "Strict sodium restriction (<2g/day) and lifestyle modifications", false);
    } else if (risk.hypertension === "moderate") {
      addRec("monitoring", "Home BP monitoring 2-3x/week with log maintenance", false);
      addRec("lifestyle", "Lifestyle modifications: sodium restriction, weight management, regular exercise", false);
      addRec("medication", "Medication review and potential initiation/adjustment", false);
      addRec("followup", "Follow-up BP check within 2-4 weeks", false);
    } else {
      addRec("followup", "Continue current hypertension management if applicable", false);
      addRec("monitoring", "Annual BP screening and cardiovascular risk assessment", false);
      addRec("lifestyle", "Maintain healthy lifestyle with regular exercise and balanced diet", false);
    }

    // Age-specific recommendations
    if (p.Age >= 65) {
      addRec("followup", "Annual comprehensive geriatric assessment", false);
      addRec("monitoring", "Fall risk evaluation and prevention strategies", false);
      addRec("medication", "Medication review for drug interactions and dosing adjustments", false);
    }

    // General recommendations
    addRec("followup", "Schedule follow-up appointment within 1-3 months based on risk level", false);
    addRec("education", "Patient education on warning signs and when to seek immediate care", false);

    const urgencyLevel: "routine" | "moderate" | "high" = 
      (risk.diabetes === "high" || risk.hypertension === "high") ? "high" : 
      (risk.diabetes === "moderate" || risk.hypertension === "moderate") ? "moderate" : "routine";

    const urgencyLabel = urgencyLevel === "high" ? "HIGH PRIORITY" : 
                        urgencyLevel === "moderate" ? "MODERATE PRIORITY" : "ROUTINE";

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
