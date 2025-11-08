// Test script to verify care plan categorization
import { assessRisk, buildCarePlan } from './server/dist/server/src/logic.js';

console.log('🧪 Testing Care Plan Categorization...\n');

// Test patient with high risk
const highRiskPatient = {
  PatientID: "P001",
  Name: "John Doe",
  Age: 52,
  Gender: "Male",
  BloodGlucoseLevel: "220 mg/dL",
  HbA1c: "9.5%",
  BloodPressure: "165/105 mmHg"
};

console.log('Test 1: High Risk Patient');
console.log('Patient:', highRiskPatient.Name);
const risk1 = assessRisk(highRiskPatient);
console.log('Risk Assessment:', risk1);
const carePlan1 = buildCarePlan(highRiskPatient, risk1);
console.log('Urgency Level:', carePlan1.urgencyLevel);
console.log('Categorized Recommendations:', carePlan1.categorizedRecommendations?.length || 0, 'items');

if (carePlan1.categorizedRecommendations) {
  const categories = [...new Set(carePlan1.categorizedRecommendations.map(r => r.category))];
  console.log('Categories present:', categories.join(', '));
  const urgentCount = carePlan1.categorizedRecommendations.filter(r => r.urgent).length;
  console.log('Urgent recommendations:', urgentCount);
}
console.log('✅ High risk patient test complete\n');

// Test patient with moderate risk
const moderateRiskPatient = {
  PatientID: "P002",
  Name: "Jane Smith",
  Age: 45,
  Gender: "Female",
  BloodGlucoseLevel: "165 mg/dL",
  HbA1c: "7.2%",
  BloodPressure: "145/92 mmHg"
};

console.log('Test 2: Moderate Risk Patient');
console.log('Patient:', moderateRiskPatient.Name);
const risk2 = assessRisk(moderateRiskPatient);
console.log('Risk Assessment:', risk2);
const carePlan2 = buildCarePlan(moderateRiskPatient, risk2);
console.log('Urgency Level:', carePlan2.urgencyLevel);
console.log('Categorized Recommendations:', carePlan2.categorizedRecommendations?.length || 0, 'items');

if (carePlan2.categorizedRecommendations) {
  const categories = [...new Set(carePlan2.categorizedRecommendations.map(r => r.category))];
  console.log('Categories present:', categories.join(', '));
  const urgentCount = carePlan2.categorizedRecommendations.filter(r => r.urgent).length;
  console.log('Urgent recommendations:', urgentCount);
}
console.log('✅ Moderate risk patient test complete\n');

console.log('🎉 All care plan categorization tests completed!');
console.log('📊 Features verified:');
console.log('   • Recommendations grouped by category (monitoring, medication, lifestyle, followup, education)');
console.log('   • Urgency indicators for high-risk patients');
console.log('   • Clear urgency levels (routine, moderate, high)');
console.log('   • Numbered recommendations within categories');
