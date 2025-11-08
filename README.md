# CarePilot Lite

A proof-of-concept clinical decision support system for patient risk assessment and care plan generation, focusing on diabetes and hypertension management.

![CarePilot Lite Interface](docs/screenshot-main-interface.png)

## Overview

CarePilot Lite is a lightweight POC application that demonstrates automated patient risk assessment and care plan generation. It analyzes patient clinical data (blood glucose, HbA1c, blood pressure) and generates categorized care recommendations with appropriate urgency levels.

## Features

- **Patient Data Validation**: Robust input validation with clear error messages
- **Risk Assessment**: Automated diabetes and hypertension risk categorization (low/moderate/high)
- **Care Plan Generation**: Evidence-based recommendations organized by category:
  - Monitoring
  - Medication
  - Lifestyle
  - Follow-up
  - Education
- **Urgency Indicators**: Clear priority levels (routine/moderate/high) for clinical action
- **Optional LLM Enhancement**: OpenAI integration for natural language summaries
- **Simple Web Interface**: Clean, functional UI for data entry and results display

## Architecture

CarePilot Lite uses a monorepo structure with three packages:

```
carepilot-lite/
├── client/          # React + Vite frontend
├── server/          # Express.js backend API
├── shared/          # Shared TypeScript types and validation schemas
└── docs/            # Documentation and screenshots
```

### Technology Stack

- **Frontend**: React 18, TypeScript, Vite
- **Backend**: Node.js, Express, TypeScript
- **Validation**: Zod schemas
- **LLM Integration**: OpenAI API (optional)

## Getting Started

### Prerequisites

- Node.js 18+ and npm
- (Optional) OpenAI API key for LLM enhancement

### Installation

1. Clone the repository:
```bash
cd carepilot-lite
```

2. Install dependencies:
```bash
npm install
```

3. (Optional) Configure OpenAI API key:
```bash
cd server
cp .env.example .env
# Edit .env and add your OPENAI_API_KEY
```

### Running the Application

#### Development Mode

Build the server:
```bash
npm run build
```

Start the server (Terminal 1):
```bash
npm run -w server dev
```

Start the client (Terminal 2):
```bash
npm run -w client dev
```

The application will be available at:
- **Frontend**: http://localhost:5173
- **Backend API**: http://localhost:5050

#### Production Build

```bash
npm run build
npm start
```

## Usage

### Web Interface

1. Open http://localhost:5173 in your browser
2. Click "Load Example" to see sample patient data
3. Or paste your own patient data as a JSON array
4. Click "Assess Patients" to generate risk assessments and care plans
5. Review the categorized recommendations and urgency levels

### API Endpoints

#### Health Check
```bash
GET http://localhost:5050/health
```

#### Assess Patients
```bash
POST http://localhost:5050/api/assess
Content-Type: application/json

[
  {
    "PatientID": "P001",
    "Name": "John Doe",
    "Age": 52,
    "Gender": "Male",
    "BloodGlucoseLevel": "180 mg/dL",
    "HbA1c": "7.8%",
    "BloodPressure": "150/95 mmHg",
    "Medications": "Metformin 500mg twice daily"
  }
]
```

### Patient Data Format

**Required Fields:**
- `PatientID` (string)
- `Name` (string)
- `Age` (number, 0-150)
- `Gender` (string: "Male", "Female", or "Other")

**Optional Clinical Data:**
- `BloodGlucoseLevel` (format: "XXX mg/dL")
- `HbA1c` (format: "X.X%")
- `BloodPressure` (format: "XXX/XX mmHg")
- `Medications` (string)
- `Notes` (string)

## Testing

CarePilot Lite includes comprehensive tests covering validation, risk assessment logic, and API endpoints.

### Run All Tests

```bash
npm test
```

### Run Specific Test Suites

```bash
# Validation and logic tests
npm run test:validation

# API endpoint tests (requires server running)
npm run test:api
```

See [TESTING.md](TESTING.md) for detailed testing documentation.

## Clinical Decision Logic

### Diabetes Risk Assessment

- **High Risk**: Blood glucose ≥200 mg/dL OR HbA1c ≥8.0%
- **Moderate Risk**: Blood glucose 160-199 mg/dL OR HbA1c 7.0-7.9%
- **Low Risk**: Below moderate thresholds

### Hypertension Risk Assessment

- **High Risk**: BP ≥160/100 mmHg
- **Moderate Risk**: BP 140-159/90-99 mmHg OR Age ≥65
- **Low Risk**: Below moderate thresholds

### Care Plan Categories

1. **Monitoring**: Lab tests, vital sign checks, symptom monitoring
2. **Medication**: Prescription reviews, therapy adjustments
3. **Lifestyle**: Diet, exercise, sodium restriction
4. **Follow-up**: Appointments, specialist referrals
5. **Education**: Patient education, nutrition counseling

## Project Structure

```
carepilot-lite/
├── client/
│   ├── src/
│   │   ├── App.tsx              # Main React component
│   │   ├── ErrorBoundary.tsx    # Error handling
│   │   └── main.tsx             # Entry point
│   └── package.json
├── server/
│   ├── src/
│   │   ├── index.ts             # Express server
│   │   ├── logic.ts             # Risk assessment & care plan logic
│   │   └── llm.ts               # OpenAI integration
│   ├── .env.example
│   └── package.json
├── shared/
│   ├── src/
│   │   └── types.ts             # Shared TypeScript types & Zod schemas
│   └── package.json
├── docs/
│   └── screenshot-main-interface.png
├── test-suite.js                # Validation & logic tests
├── test-api.js                  # API endpoint tests
├── TESTING.md                   # Testing documentation
├── README.md                    # This file
└── package.json                 # Root workspace config
```

## POC Limitations

This is a proof-of-concept with intentional limitations:

- No database (in-memory processing only)
- No user authentication
- No HIPAA compliance measures
- Limited to diabetes and hypertension
- No medication interaction checking
- Simple test framework (not Jest/Mocha)
- No production deployment configuration

See the spec document for planned future enhancements.

## Development

### Adding New Risk Factors

1. Update risk assessment logic in `server/src/logic.ts`
2. Add corresponding tests in `test-suite.js`
3. Update type definitions in `shared/src/types.ts`

### Modifying Care Plan Recommendations

Edit the `buildCarePlan` function in `server/src/logic.ts`. Recommendations are categorized using the `addRec` helper function.

### Customizing Validation

Update Zod schemas in `shared/src/types.ts` to modify validation rules and error messages.

## Contributing

This is a POC project. For production use, consider:

- Implementing comprehensive test coverage with Jest
- Adding database integration
- Implementing authentication and authorization
- Adding HIPAA compliance measures
- Expanding clinical condition coverage
- Adding EHR integration capabilities

## License

This is a proof-of-concept project for demonstration purposes.

## Support

For questions or issues, please refer to the project documentation in the `.kiro/specs/carepilot-poc/` directory.
