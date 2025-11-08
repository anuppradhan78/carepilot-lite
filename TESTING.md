# CarePilot Lite - Testing Guide

This document describes the testing suite for CarePilot Lite POC.

## Test Coverage

The test suite covers three main areas as specified in the requirements:

1. **Patient Data Validation** - Tests input validation and error handling
2. **Risk Assessment Logic** - Tests clinical decision logic with sample patients
3. **API Endpoints** - Tests API responses and error handling

## Running Tests

### Prerequisites

1. Build the server code:
```bash
npm run build
```

### Test Commands

Run all tests (validation and logic):
```bash
npm test
```

Run validation and logic tests only:
```bash
npm run test:validation
```

Run API endpoint tests (requires server to be running):
```bash
# Terminal 1: Start the server
npm run dev

# Terminal 2: Run API tests
npm run test:api
```

Run complete test suite (builds and runs all tests):
```bash
npm run test:all
```

## Test Suites

### 1. Patient Data Validation Tests (`test-suite.js`)

Tests the Zod schema validation for patient data:

- ✅ Valid patient data with all fields
- ✅ Missing required fields (Name, PatientID, Age, Gender)
- ✅ Invalid age values (negative, too high)
- ✅ Invalid blood glucose format (must be "XXX mg/dL")
- ✅ Invalid HbA1c format (must be "X.X%")
- ✅ Invalid blood pressure format (must be "XXX/XX mmHg")

**Requirements Covered:** 4.1, 4.2

### 2. Risk Assessment Logic Tests (`test-suite.js`)

Tests the clinical decision logic with various patient scenarios:

**Diabetes Risk Assessment:**
- ✅ High risk: Blood glucose ≥200 mg/dL or HbA1c ≥8.0%
- ✅ Moderate risk: Blood glucose 160-199 mg/dL or HbA1c 7.0-7.9%
- ✅ Low risk: Below moderate thresholds

**Hypertension Risk Assessment:**
- ✅ High risk: BP ≥160/100 mmHg
- ✅ Moderate risk: BP 140-159/90-99 mmHg or Age ≥65
- ✅ Low risk: Below moderate thresholds

**Care Plan Generation:**
- ✅ Appropriate recommendations for each risk level
- ✅ Urgency indicators (routine, moderate, high)
- ✅ Categorized recommendations (monitoring, medication, lifestyle, followup, education)
- ✅ Condition-specific recommendations

**Requirements Covered:** 1.1, 1.2, 1.3, 1.4, 2.1, 2.2, 2.3, 2.4

### 3. API Endpoint Tests (`test-api.js`)

Tests the REST API endpoints:

- ✅ GET /health - Health check endpoint
- ✅ POST /api/assess - Valid single patient assessment
- ✅ POST /api/assess - Multiple patients assessment
- ✅ POST /api/assess - Invalid data error handling
- ✅ POST /api/assess - Empty array error handling
- ✅ POST /api/assess - Non-array input error handling
- ✅ Unknown endpoints return 404

**Requirements Covered:** 1.1, 4.1, 4.3

## Test Results

Each test suite provides:
- Individual test pass/fail status
- Detailed error messages for failures
- Summary statistics (total, passed, failed, success rate)
- Exit code 0 for success, 1 for failures

## Sample Test Output

```
🧪 CarePilot Lite - Comprehensive Test Suite

============================================================

📋 TEST SUITE 1: Patient Data Validation
------------------------------------------------------------

Test 1.1: Valid patient data with all fields
  ✅ Valid patient data accepted
  ✅ Patient ID preserved correctly

Test 1.2: Missing required field (Name)
  ✅ Correctly rejected patient without Name
  ✅ Error message mentions required field

...

============================================================
📊 TEST SUMMARY
============================================================
Total Tests: 25
✅ Passed: 25
❌ Failed: 0
Success Rate: 100.0%

🎉 All tests passed!
```

## Adding New Tests

To add new tests, edit the test files:

1. **Validation tests**: Add to `test-suite.js` under "TEST SUITE 1"
2. **Logic tests**: Add to `test-suite.js` under "TEST SUITE 2" or "TEST SUITE 3"
3. **API tests**: Add to `test-api.js`

Use the provided helper functions:
- `assert(condition, message)` - Assert a condition is true
- `assertEquals(actual, expected, message)` - Assert equality
- `assertContains(array, value, message)` - Assert array contains value
- `testEndpoint(name, url, options, expectedStatus, validationFn)` - Test API endpoint

## Continuous Integration

These tests can be integrated into CI/CD pipelines:

```bash
# Build and test
npm run build
npm run test

# Exit code 0 = success, 1 = failure
```

## Known Limitations (POC)

- Tests use simple assertion framework (not Jest/Mocha)
- No test coverage metrics
- No performance/load testing
- No integration tests with frontend
- API tests require manual server startup

These limitations are acceptable for POC validation. Production systems should use comprehensive testing frameworks.
