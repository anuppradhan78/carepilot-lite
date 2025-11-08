// Simple test script for POC validation
import { PatientsArraySchema } from './shared/src/types.ts';

console.log('🧪 Testing CarePilot Lite POC Validation...\n');

function runTest(testName, testData, shouldPass = false) {
  console.log(`Test: ${testName}`);
  try {
    const result = PatientsArraySchema.parse(testData);
    if (shouldPass) {
      console.log('✅ PASS - Valid data accepted');
    } else {
      console.log('❌ FAIL - Invalid data should have been rejected');
    }
  } catch (error) {
    if (!shouldPass) {
      console.log('✅ PASS - Invalid data correctly rejected:');
      console.log(`   ${error.errors[0].message}`);
    } else {
      console.log('❌ FAIL - Valid data was incorrectly rejected:', error.errors[0].message);
    }
  }
  console.log('');
}

// Test 1: Valid patient data
runTest('Valid patient data', [{
  PatientID: "P001",
  Name: "John Doe",
  Age: 52,
  Gender: "Male",
  BloodGlucoseLevel: "180 mg/dL",
  HbA1c: "7.8%",
  BloodPressure: "150/95 mmHg",
  Medications: "Metformin 500mg twice daily"
}], true);

// Test 2: Missing required field
runTest('Missing required field (Name)', [{
  PatientID: "P002",
  Age: 45,
  Gender: "Female"
}]);

// Test 3: Invalid age
runTest('Age too high', [{
  PatientID: "P003",
  Name: "Old Person",
  Age: 200,
  Gender: "Male"
}]);

// Test 4: Invalid blood glucose format
runTest('Invalid blood glucose format', [{
  PatientID: "P004",
  Name: "Jane Smith",
  Age: 45,
  Gender: "Female",
  BloodGlucoseLevel: "180" // Missing mg/dL
}]);

// Test 5: Invalid HbA1c format
runTest('Invalid HbA1c format', [{
  PatientID: "P005",
  Name: "Test Patient",
  Age: 50,
  Gender: "Male",
  HbA1c: "7.8" // Missing %
}]);

// Test 6: Invalid blood pressure format
runTest('Invalid blood pressure format', [{
  PatientID: "P006",
  Name: "Test Patient",
  Age: 40,
  Gender: "Male",
  BloodPressure: "150-95" // Wrong separator
}]);

console.log('🎉 All POC validation tests completed!');
console.log('📊 POC validation includes:');
console.log('   • Required field validation (PatientID, Name, Age, Gender)');
console.log('   • Format validation for clinical data (mg/dL, %, mmHg)');
console.log('   • Simple, clear error messages');
