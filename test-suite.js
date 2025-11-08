// CarePilot Lite - Comprehensive Test Suite
// Tests validation, risk assessment logic, and API endpoints

import { PatientsArraySchema } from './shared/src/types.ts';
import { assessRisk, buildCarePlan } from './server/dist/server/src/logic.js';

// Test utilities
let passCount = 0;
let failCount = 0;

function assert(condition, message) {
  if (condition) {
    console.log(`  ✅ ${message}`);
    passCount++;
  } else {
    console.log(`  ❌ ${message}`);
    failCount++;
  }
}

function assertEquals(actual, expected, message) {
  if (actual === expected) {
    console.log(`  ✅ ${message}`);
    passCount++;
  } else {
    console.log(`  ❌ ${message}`);
    console.log(`     Expected: ${expected}, Got: ${actual}`);
    failCount++;
  }
}

function assertContains(array, value, message) {
  if (array.includes(value)) {
    console.log(`  ✅ ${message}`);
    passCount++;
  } else {
    console.log(`  ❌ ${message}`);
    console.log(`     Array does not contain: ${value}`);
    failCount++;
  }
}

console.log('🧪 CarePilot Lite - Comprehensive Test Suite\n');
console.log('='.repeat(60));

// ============================================================================
// TEST SUITE 1: Patient Data Validation
// ============================================================================
console.log('\n📋 TEST SUITE 1: Patient Data Validation');
console.log('-'.repeat(60));

// Test 1.1: Valid patient data with all fields
console.log('\nTest 1.1: Valid patient data with all fields');
try {
  const validPatient = [{
    PatientID: "P001",
    Name: "John Doe",
    Age: 52,
    Gender: "Male",
    BloodGlucoseLevel: "180 mg/dL",
    HbA1c: "7.8%",
    BloodPressure: "150/95 mmHg",
    Medications: "Metformin 500mg twice daily"
  }];
  const result = PatientsArraySchema.parse(validPatient);
  assert(result.length === 1, "Valid patient data accepted");
  assert(result[0].PatientID === "P001", "Patient ID preserved correctly");
} catch (error) {
  assert(false, "Valid patient data should be accepted");
}

// Test 1.2: Missing required field (Name)
console.log('\nTest 1.2: Missing required field (Name)');
try {
  const invalidPatient = [{
    PatientID: "P002",
    Age: 45,
    Gender: "Female"
  }];
  PatientsArraySchema.parse(invalidPatient);
  assert(false, "Should reject patient without Name");
} catch (error) {
  assert(true, "Correctly rejected patient without Name");
  assert(error.errors[0].message.toLowerCase().includes("required") || error.errors[0].path.includes("Name"), "Error indicates missing Name field");
}

// Test 1.3: Invalid age (too high)
console.log('\nTest 1.3: Invalid age (too high)');
try {
  const invalidPatient = [{
    PatientID: "P003",
    Name: "Old Person",
    Age: 200,
    Gender: "Male"
  }];
  PatientsArraySchema.parse(invalidPatient);
  assert(false, "Should reject age > 150");
} catch (error) {
  assert(true, "Correctly rejected invalid age");
}

// Test 1.4: Invalid blood glucose format
console.log('\nTest 1.4: Invalid blood glucose format');
try {
  const invalidPatient = [{
    PatientID: "P004",
    Name: "Jane Smith",
    Age: 45,
    Gender: "Female",
    BloodGlucoseLevel: "180"
  }];
  PatientsArraySchema.parse(invalidPatient);
  assert(false, "Should reject blood glucose without mg/dL");
} catch (error) {
  assert(true, "Correctly rejected invalid blood glucose format");
  assert(error.errors[0].message.includes("mg/dL"), "Error message mentions correct format");
}

// Test 1.5: Invalid HbA1c format
console.log('\nTest 1.5: Invalid HbA1c format');
try {
  const invalidPatient = [{
    PatientID: "P005",
    Name: "Test Patient",
    Age: 50,
    Gender: "Male",
    HbA1c: "7.8"
  }];
  PatientsArraySchema.parse(invalidPatient);
  assert(false, "Should reject HbA1c without %");
} catch (error) {
  assert(true, "Correctly rejected invalid HbA1c format");
  assert(error.errors[0].message.includes("%"), "Error message mentions correct format");
}

// Test 1.6: Invalid blood pressure format
console.log('\nTest 1.6: Invalid blood pressure format');
try {
  const invalidPatient = [{
    PatientID: "P006",
    Name: "Test Patient",
    Age: 40,
    Gender: "Male",
    BloodPressure: "150-95"
  }];
  PatientsArraySchema.parse(invalidPatient);
  assert(false, "Should reject blood pressure with wrong separator");
} catch (error) {
  assert(true, "Correctly rejected invalid blood pressure format");
  assert(error.errors[0].message.includes("mmHg"), "Error message mentions correct format");
}

// ============================================================================
// TEST SUITE 2: Risk Assessment Logic
// ============================================================================
console.log('\n\n🎯 TEST SUITE 2: Risk Assessment Logic');
console.log('-'.repeat(60));

// Test 2.1: High diabetes risk (glucose >= 200)
console.log('\nTest 2.1: High diabetes risk (glucose >= 200)');
const highDiabetesPatient = {
  PatientID: "P101",
  Name: "High Diabetes Patient",
  Age: 55,
  Gender: "Male",
  BloodGlucoseLevel: "220 mg/dL",
  HbA1c: "9.5%",
  BloodPressure: "120/80 mmHg"
};
const risk1 = assessRisk(highDiabetesPatient);
assertEquals(risk1.diabetes, "high", "Diabetes risk is high");
assert(risk1.reasons.length > 0, "Risk assessment includes reasons");
assert(risk1.reasons.some(r => r.includes("glucose")), "Reasons mention glucose");

// Test 2.2: Moderate diabetes risk (glucose 160-199)
console.log('\nTest 2.2: Moderate diabetes risk (glucose 160-199)');
const moderateDiabetesPatient = {
  PatientID: "P102",
  Name: "Moderate Diabetes Patient",
  Age: 50,
  Gender: "Female",
  BloodGlucoseLevel: "170 mg/dL",
  HbA1c: "7.2%",
  BloodPressure: "125/82 mmHg"
};
const risk2 = assessRisk(moderateDiabetesPatient);
assertEquals(risk2.diabetes, "moderate", "Diabetes risk is moderate");

// Test 2.3: High hypertension risk (BP >= 160/100)
console.log('\nTest 2.3: High hypertension risk (BP >= 160/100)');
const highHypertensionPatient = {
  PatientID: "P103",
  Name: "High Hypertension Patient",
  Age: 60,
  Gender: "Male",
  BloodGlucoseLevel: "110 mg/dL",
  HbA1c: "5.5%",
  BloodPressure: "165/105 mmHg"
};
const risk3 = assessRisk(highHypertensionPatient);
assertEquals(risk3.hypertension, "high", "Hypertension risk is high");
assert(risk3.reasons.some(r => r.toLowerCase().includes("hypertension") || r.toLowerCase().includes("bp")), "Reasons mention hypertension or BP");

// Test 2.4: Moderate hypertension risk (BP 140-159/90-99)
console.log('\nTest 2.4: Moderate hypertension risk (BP 140-159/90-99)');
const moderateHypertensionPatient = {
  PatientID: "P104",
  Name: "Moderate Hypertension Patient",
  Age: 45,
  Gender: "Female",
  BloodGlucoseLevel: "105 mg/dL",
  HbA1c: "5.8%",
  BloodPressure: "145/92 mmHg"
};
const risk4 = assessRisk(moderateHypertensionPatient);
assertEquals(risk4.hypertension, "moderate", "Hypertension risk is moderate");

// Test 2.5: Low risk patient
console.log('\nTest 2.5: Low risk patient');
const lowRiskPatient = {
  PatientID: "P105",
  Name: "Low Risk Patient",
  Age: 35,
  Gender: "Male",
  BloodGlucoseLevel: "95 mg/dL",
  HbA1c: "5.2%",
  BloodPressure: "118/75 mmHg"
};
const risk5 = assessRisk(lowRiskPatient);
assertEquals(risk5.diabetes, "low", "Diabetes risk is low");
assertEquals(risk5.hypertension, "low", "Hypertension risk is low");

// Test 2.6: Age-based risk factor (>= 65)
console.log('\nTest 2.6: Age-based risk factor (>= 65)');
const elderlyPatient = {
  PatientID: "P106",
  Name: "Elderly Patient",
  Age: 70,
  Gender: "Female",
  BloodGlucoseLevel: "100 mg/dL",
  HbA1c: "5.5%",
  BloodPressure: "125/80 mmHg"
};
const risk6 = assessRisk(elderlyPatient);
assert(risk6.hypertension === "moderate", "Age >= 65 increases hypertension risk to moderate");
assert(risk6.reasons.some(r => r.includes("Age")), "Reasons mention age factor");

// ============================================================================
// TEST SUITE 3: Care Plan Generation
// ============================================================================
console.log('\n\n📝 TEST SUITE 3: Care Plan Generation');
console.log('-'.repeat(60));

// Test 3.1: High risk care plan
console.log('\nTest 3.1: High risk care plan');
const highRiskPatient = {
  PatientID: "P201",
  Name: "High Risk Patient",
  Age: 58,
  Gender: "Male",
  BloodGlucoseLevel: "230 mg/dL",
  HbA1c: "9.8%",
  BloodPressure: "170/110 mmHg"
};
const highRisk = assessRisk(highRiskPatient);
const highCarePlan = buildCarePlan(highRiskPatient, highRisk);
assert(highCarePlan.summary.length > 0, "Care plan has summary");
assert(highCarePlan.recommendations.length > 0, "Care plan has recommendations");
assertEquals(highCarePlan.urgencyLevel, "high", "Urgency level is high");
assert(highCarePlan.categorizedRecommendations.length > 0, "Care plan has categorized recommendations");
assert(highCarePlan.categorizedRecommendations.some(r => r.urgent), "High risk plan includes urgent recommendations");

// Test 3.2: Moderate risk care plan
console.log('\nTest 3.2: Moderate risk care plan');
const moderateRiskPatient = {
  PatientID: "P202",
  Name: "Moderate Risk Patient",
  Age: 48,
  Gender: "Female",
  BloodGlucoseLevel: "165 mg/dL",
  HbA1c: "7.3%",
  BloodPressure: "142/88 mmHg"
};
const moderateRisk = assessRisk(moderateRiskPatient);
const moderateCarePlan = buildCarePlan(moderateRiskPatient, moderateRisk);
assertEquals(moderateCarePlan.urgencyLevel, "moderate", "Urgency level is moderate");
assert(moderateCarePlan.recommendations.length > 0, "Moderate risk plan has recommendations");

// Test 3.3: Care plan categories
console.log('\nTest 3.3: Care plan categories');
const categories = [...new Set(highCarePlan.categorizedRecommendations.map(r => r.category))];
assert(categories.length > 0, "Care plan has multiple categories");
const validCategories = ["monitoring", "medication", "lifestyle", "followup", "education"];
assert(categories.every(c => validCategories.includes(c)), "All categories are valid");

// Test 3.4: Diabetes-specific recommendations
console.log('\nTest 3.4: Diabetes-specific recommendations');
const diabetesPatient = {
  PatientID: "P203",
  Name: "Diabetes Patient",
  Age: 52,
  Gender: "Male",
  BloodGlucoseLevel: "210 mg/dL",
  HbA1c: "8.5%",
  BloodPressure: "120/78 mmHg"
};
const diabetesRisk = assessRisk(diabetesPatient);
const diabetesCarePlan = buildCarePlan(diabetesPatient, diabetesRisk);
const diabetesRecs = diabetesCarePlan.recommendations.join(" ").toLowerCase();
assert(diabetesRecs.includes("glucose") || diabetesRecs.includes("hba1c"), "Diabetes care plan mentions glucose monitoring");

// Test 3.5: Hypertension-specific recommendations
console.log('\nTest 3.5: Hypertension-specific recommendations');
const hypertensionPatient = {
  PatientID: "P204",
  Name: "Hypertension Patient",
  Age: 55,
  Gender: "Female",
  BloodGlucoseLevel: "98 mg/dL",
  HbA1c: "5.4%",
  BloodPressure: "168/102 mmHg"
};
const hypertensionRisk = assessRisk(hypertensionPatient);
const hypertensionCarePlan = buildCarePlan(hypertensionPatient, hypertensionRisk);
const hypertensionRecs = hypertensionCarePlan.recommendations.join(" ").toLowerCase();
assert(hypertensionRecs.includes("blood pressure") || hypertensionRecs.includes("bp"), "Hypertension care plan mentions BP monitoring");

// ============================================================================
// TEST SUMMARY
// ============================================================================
console.log('\n\n' + '='.repeat(60));
console.log('📊 TEST SUMMARY');
console.log('='.repeat(60));
console.log(`Total Tests: ${passCount + failCount}`);
console.log(`✅ Passed: ${passCount}`);
console.log(`❌ Failed: ${failCount}`);
console.log(`Success Rate: ${((passCount / (passCount + failCount)) * 100).toFixed(1)}%`);

if (failCount === 0) {
  console.log('\n🎉 All tests passed!');
  process.exit(0);
} else {
  console.log(`\n⚠️  ${failCount} test(s) failed`);
  process.exit(1);
}
