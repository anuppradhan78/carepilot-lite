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

## Version Control

### Cloning the Repository

If you're cloning this repository from GitHub:

```bash
git clone https://github.com/[username]/carepilot-lite.git
cd carepilot-lite
npm install
```

For SSH:
```bash
git clone git@github.com:[username]/carepilot-lite.git
cd carepilot-lite
npm install
```

### Development Workflow

1. **Make changes** to your code in the appropriate workspace (client, server, or shared)

2. **Test locally** to ensure your changes work:
   ```bash
   npm test
   npm run build
   ```

3. **Stage and commit** your changes:
   ```bash
   git add .
   git commit -m "Description of changes"
   ```

4. **Push to GitHub**:
   ```bash
   git push origin main
   ```

### Branch Strategy

This project uses a simple main branch workflow suitable for POC development:

- **main**: The primary branch containing stable code
- All changes are committed directly to main or via short-lived feature branches
- For collaborative development, consider creating feature branches:
  ```bash
  git checkout -b feature/your-feature-name
  # Make changes and commit
  git push origin feature/your-feature-name
  # Create pull request on GitHub
  ```

### Common Git Commands

```bash
# Check repository status
git status

# View commit history
git log --oneline

# Pull latest changes
git pull origin main

# Create a new branch
git checkout -b branch-name

# Switch branches
git checkout branch-name

# View all branches
git branch -a
```

## GitHub Repository Setup

If you want to push this project to GitHub, follow these instructions to create and connect a remote repository.

### Step 1: Create a GitHub Repository

1. Go to [GitHub](https://github.com) and sign in to your account
2. Click the **+** icon in the top-right corner and select **New repository**
3. Configure your repository:
   - **Repository name**: `carepilot-lite` (or your preferred name)
   - **Description**: "Clinical decision support POC for patient risk assessment"
   - **Visibility**: Choose **Private** (recommended for POC) or **Public**
   - **DO NOT** initialize with README, .gitignore, or license (we already have these)
4. Click **Create repository**

### Step 2: Add GitHub Remote to Local Repository

After creating the repository on GitHub, you'll see a page with setup instructions. Choose one of the following methods:

#### Option A: HTTPS (Recommended for beginners)

HTTPS is simpler to set up and works well with Personal Access Tokens (PAT).

```bash
# Add the remote repository
git remote add origin https://github.com/YOUR_USERNAME/carepilot-lite.git

# Verify the remote was added
git remote -v

# Push your code to GitHub
git push -u origin main
```

**Authentication**: When prompted for credentials, use your GitHub username and a Personal Access Token (not your password). To create a PAT:
1. Go to GitHub Settings → Developer settings → Personal access tokens → Tokens (classic)
2. Click "Generate new token (classic)"
3. Give it a name, select `repo` scope, and generate
4. Copy the token and use it as your password when pushing

#### Option B: SSH (Recommended for frequent use)

SSH is more convenient for regular use as it doesn't require entering credentials each time.

**First-time SSH setup:**

1. Check if you have an SSH key:
   ```bash
   ls -la ~/.ssh
   ```

2. If you don't have `id_rsa.pub` or `id_ed25519.pub`, generate a new SSH key:
   ```bash
   ssh-keygen -t ed25519 -C "your_email@example.com"
   ```
   Press Enter to accept the default file location, and optionally set a passphrase.

3. Add your SSH key to the ssh-agent:
   ```bash
   # Start the ssh-agent
   eval "$(ssh-agent -s)"
   
   # Add your SSH private key
   ssh-add ~/.ssh/id_ed25519
   ```

4. Copy your public key:
   ```bash
   cat ~/.ssh/id_ed25519.pub
   ```

5. Add the SSH key to your GitHub account:
   - Go to GitHub Settings → SSH and GPG keys → New SSH key
   - Paste your public key and save

**Connect repository using SSH:**

```bash
# Add the remote repository
git remote add origin git@github.com:YOUR_USERNAME/carepilot-lite.git

# Verify the remote was added
git remote -v

# Push your code to GitHub
git push -u origin main
```

### Step 3: Verify the Push

1. Refresh your GitHub repository page
2. You should see all your project files
3. The README.md should display on the repository homepage
4. Verify that `node_modules` and `.env` files are NOT present (they should be ignored)

### Step 4: Subsequent Pushes

After the initial setup, pushing changes is simple:

```bash
# Make your changes
git add .
git commit -m "Your commit message"
git push origin main
```

### Troubleshooting

#### Problem: Remote already exists

If you see "remote origin already exists":
```bash
# Remove the existing remote
git remote remove origin

# Add the correct remote
git remote add origin YOUR_GITHUB_URL
```

#### Problem: Authentication failed (HTTPS)

- Ensure you're using a Personal Access Token, not your GitHub password
- Verify the token has `repo` scope permissions
- Check that your token hasn't expired

#### Problem: Permission denied (SSH)

- Verify your SSH key is added to GitHub: `ssh -T git@github.com`
- Ensure ssh-agent is running: `eval "$(ssh-agent -s)"`
- Add your key to the agent: `ssh-add ~/.ssh/id_ed25519`

#### Problem: Push rejected

If the remote has changes you don't have locally:
```bash
# Pull the changes first
git pull origin main --rebase

# Then push
git push origin main
```

#### Problem: Large files rejected

If you accidentally tried to commit large files:
```bash
# Remove from staging
git rm --cached path/to/large/file

# Add to .gitignore
echo "path/to/large/file" >> .gitignore

# Commit the change
git add .gitignore
git commit -m "Remove large file and update .gitignore"
```

### Changing Remote URL

If you need to switch between HTTPS and SSH:

```bash
# View current remote
git remote -v

# Change to HTTPS
git remote set-url origin https://github.com/YOUR_USERNAME/carepilot-lite.git

# Change to SSH
git remote set-url origin git@github.com:YOUR_USERNAME/carepilot-lite.git
```

### Collaborating with Others

If you want others to contribute to your repository:

1. **Add collaborators** (for private repos):
   - Go to repository Settings → Collaborators
   - Add GitHub usernames

2. **Use Pull Requests**:
   - Collaborators create feature branches
   - Push branches to GitHub
   - Open Pull Requests for review
   - Merge after approval

3. **Enable branch protection** (optional):
   - Go to Settings → Branches → Add rule
   - Protect the `main` branch
   - Require pull request reviews before merging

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
