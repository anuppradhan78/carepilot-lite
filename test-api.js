// CarePilot Lite - API Endpoint Tests
// Tests API endpoints return expected responses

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

async function testEndpoint(name, url, options, expectedStatus, validationFn) {
  console.log(`\nTest: ${name}`);
  try {
    const response = await fetch(url, options);
    const status = response.status;
    
    assert(status === expectedStatus, `Status code is ${expectedStatus} (got ${status})`);
    
    const data = await response.json();
    
    if (validationFn) {
      validationFn(data);
    }
    
    return { success: true, data };
  } catch (error) {
    console.log(`  ❌ Request failed: ${error.message}`);
    failCount++;
    return { success: false, error };
  }
}

console.log('🧪 CarePilot Lite - API Endpoint Tests\n');
console.log('='.repeat(60));

const BASE_URL = 'http://localhost:5050';

// ============================================================================
// TEST SUITE: API Endpoints
// ============================================================================
console.log('\n🌐 API Endpoint Tests');
console.log('-'.repeat(60));

// Test 1: Health check endpoint
await testEndpoint(
  'Health check endpoint',
  `${BASE_URL}/health`,
  { method: 'GET' },
  200,
  (data) => {
    assert(data.ok === true, 'Health check returns ok: true');
    assert(typeof data.timestamp === 'string', 'Health check includes timestamp');
    assert(typeof data.llm_available === 'boolean', 'Health check includes LLM availability status');
  }
);

// Test 2: Valid patient assessment
await testEndpoint(
  'Valid patient assessment',
  `${BASE_URL}/api/assess`,
  {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify([{
      PatientID: "P001",
      Name: "John Doe",
      Age: 52,
      Gender: "Male",
      BloodGlucoseLevel: "180 mg/dL",
      HbA1c: "7.8%",
      BloodPressure: "150/95 mmHg"
    }])
  },
  200,
  (data) => {
    assert(Array.isArray(data.results), 'Response includes results array');
    assert(data.results.length === 1, 'Results array has one patient');
    assert(data.results[0].risk !== undefined, 'Patient has risk assessment');
    assert(data.results[0].carePlan !== undefined, 'Patient has care plan');
    assert(data.results[0].risk.diabetes !== undefined, 'Risk includes diabetes assessment');
    assert(data.results[0].risk.hypertension !== undefined, 'Risk includes hypertension assessment');
    assert(Array.isArray(data.results[0].carePlan.recommendations), 'Care plan includes recommendations');
  }
);

// Test 3: Multiple patients assessment
await testEndpoint(
  'Multiple patients assessment',
  `${BASE_URL}/api/assess`,
  {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify([
      {
        PatientID: "P001",
        Name: "John Doe",
        Age: 52,
        Gender: "Male",
        BloodGlucoseLevel: "220 mg/dL",
        HbA1c: "9.5%",
        BloodPressure: "165/105 mmHg"
      },
      {
        PatientID: "P002",
        Name: "Jane Smith",
        Age: 45,
        Gender: "Female",
        BloodGlucoseLevel: "165 mg/dL",
        HbA1c: "7.2%",
        BloodPressure: "145/92 mmHg"
      }
    ])
  },
  200,
  (data) => {
    assert(data.results.length === 2, 'Results array has two patients');
    assert(data.processed_count === 2, 'Processed count is 2');
  }
);

// Test 4: Invalid patient data (missing required field)
await testEndpoint(
  'Invalid patient data (missing Name)',
  `${BASE_URL}/api/assess`,
  {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify([{
      PatientID: "P003",
      Age: 45,
      Gender: "Female"
    }])
  },
  400,
  (data) => {
    assert(data.error !== undefined, 'Error response includes error message');
    assert(Array.isArray(data.details), 'Error response includes details array');
  }
);

// Test 5: Invalid blood glucose format
await testEndpoint(
  'Invalid blood glucose format',
  `${BASE_URL}/api/assess`,
  {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify([{
      PatientID: "P004",
      Name: "Test Patient",
      Age: 50,
      Gender: "Male",
      BloodGlucoseLevel: "180"
    }])
  },
  400,
  (data) => {
    assert(data.error !== undefined, 'Error response includes error message');
    assert(data.details.some(d => d.message.includes('mg/dL')), 'Error mentions correct format');
  }
);

// Test 6: Empty array
await testEndpoint(
  'Empty patient array',
  `${BASE_URL}/api/assess`,
  {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify([])
  },
  400,
  (data) => {
    assert(data.error !== undefined, 'Error response for empty array');
  }
);

// Test 7: Invalid JSON (not an array)
await testEndpoint(
  'Invalid JSON (not an array)',
  `${BASE_URL}/api/assess`,
  {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      PatientID: "P005",
      Name: "Test",
      Age: 40,
      Gender: "Male"
    })
  },
  400,
  (data) => {
    assert(data.error !== undefined, 'Error response for non-array input');
  }
);

// Test 8: 404 for unknown endpoint
await testEndpoint(
  'Unknown endpoint returns 404',
  `${BASE_URL}/api/unknown`,
  { method: 'GET' },
  404,
  (data) => {
    assert(data.error !== undefined, 'Error response for unknown endpoint');
  }
);

// ============================================================================
// TEST SUMMARY
// ============================================================================
console.log('\n\n' + '='.repeat(60));
console.log('📊 API TEST SUMMARY');
console.log('='.repeat(60));
console.log(`Total Tests: ${passCount + failCount}`);
console.log(`✅ Passed: ${passCount}`);
console.log(`❌ Failed: ${failCount}`);
console.log(`Success Rate: ${((passCount / (passCount + failCount)) * 100).toFixed(1)}%`);

if (failCount === 0) {
  console.log('\n🎉 All API tests passed!');
  process.exit(0);
} else {
  console.log(`\n⚠️  ${failCount} test(s) failed`);
  process.exit(1);
}
