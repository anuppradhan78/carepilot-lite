import React, { useMemo, useState, useCallback } from "react";
import { ErrorBoundary } from "./ErrorBoundary";
import { ValidationFeedback, JsonValidationFeedback, ApiError } from "./ValidationFeedback";

type RiskFlag = "low" | "moderate" | "high";

type RecommendationCategory = "monitoring" | "medication" | "lifestyle" | "followup" | "education";

type CategorizedRecommendation = {
  category: RecommendationCategory;
  text: string;
  urgent?: boolean;
};

type Patient = {
  PatientID: string;
  Name: string;
  Age: number;
  Gender: string;
  Condition?: string;
  Conditions?: { Condition: string; DiagnosisDate?: string }[];
  DiagnosisDate?: string;
  BloodGlucoseLevel?: string;
  HbA1c?: string;
  BloodPressure?: string;
  Medications?: string;
  Notes?: string;
  risk?: { diabetes: RiskFlag; hypertension: RiskFlag; reasons: string[] };
  carePlan?: { 
    summary: string; 
    recommendations: string[];
    categorizedRecommendations?: CategorizedRecommendation[];
    urgencyLevel?: "routine" | "moderate" | "high";
  };
};

function PatientInputForm() {
  const [input, setInput] = useState<string>("");
  const [results, setResults] = useState<Patient[] | null>(null);
  const [llm, setLLM] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(false);
  const [apiError, setApiError] = useState<ApiError | null>(null);
  const [jsonError, setJsonError] = useState<string | null>(null);
  const [serverStatus, setServerStatus] = useState<'unknown' | 'online' | 'offline'>('unknown');

  const example = useMemo(() => JSON.stringify([
    { 
      "PatientID": "P001", 
      "Name": "John Doe", 
      "Age": 52, 
      "Gender": "Male", 
      "Condition": "Type 2 Diabetes", 
      "DiagnosisDate": "2020-03-15", 
      "BloodGlucoseLevel": "220 mg/dL", 
      "HbA1c": "8.5%", 
      "Medications": "Metformin 500mg twice daily", 
      "Notes": "HIGH RISK - Uncontrolled diabetes, requires immediate intervention." 
    },
    { 
      "PatientID": "P002", 
      "Name": "Jane Smith", 
      "Age": 65, 
      "Gender": "Female", 
      "Condition": "Hypertension", 
      "DiagnosisDate": "2018-07-22", 
      "BloodPressure": "165/102 mmHg", 
      "Medications": "Lisinopril 10mg daily", 
      "Notes": "HIGH RISK - Elevated BP despite medication, needs adjustment." 
    },
    { 
      "PatientID": "P003", 
      "Name": "Robert Johnson", 
      "Age": 58, 
      "Gender": "Male", 
      "Condition": "Type 2 Diabetes", 
      "DiagnosisDate": "2019-11-10", 
      "BloodGlucoseLevel": "175 mg/dL", 
      "HbA1c": "7.3%", 
      "BloodPressure": "145/92 mmHg", 
      "Medications": "Metformin 1000mg twice daily, Lisinopril 5mg daily", 
      "Notes": "MODERATE RISK - Both conditions need monitoring and lifestyle changes." 
    },
    { 
      "PatientID": "P004", 
      "Name": "Emily Davis", 
      "Age": 45, 
      "Gender": "Female", 
      "Condition": "Pre-diabetes", 
      "DiagnosisDate": "2024-01-15", 
      "BloodGlucoseLevel": "110 mg/dL", 
      "HbA1c": "5.9%", 
      "BloodPressure": "118/78 mmHg", 
      "Medications": "None", 
      "Notes": "LOW RISK - Good control with lifestyle modifications." 
    }
  ], null, 2), []);

  // Simple client-side JSON validation for POC
  const validateJson = useCallback((jsonString: string): any | null => {
    setJsonError(null);
    
    if (!jsonString.trim()) {
      setJsonError("Please enter patient data in JSON format");
      return null;
    }

    try {
      const parsed = JSON.parse(jsonString);
      
      if (!Array.isArray(parsed)) {
        setJsonError("Data must be an array of patient objects");
        return null;
      }

      if (parsed.length === 0) {
        setJsonError("At least one patient is required");
        return null;
      }

      // Basic structure validation
      for (let i = 0; i < parsed.length; i++) {
        const patient = parsed[i];
        if (!patient || typeof patient !== 'object') {
          setJsonError(`Patient at index ${i} must be an object`);
          return null;
        }
        
        if (!patient.PatientID) {
          setJsonError(`Patient at index ${i} is missing required field: PatientID`);
          return null;
        }
        
        if (!patient.Name) {
          setJsonError(`Patient at index ${i} is missing required field: Name`);
          return null;
        }
        
        if (typeof patient.Age !== 'number') {
          setJsonError(`Patient at index ${i} has invalid Age (must be a number)`);
          return null;
        }
      }

      return parsed;
    } catch (e: any) {
      setJsonError(`Invalid JSON format: ${e.message}`);
      return null;
    }
  }, []);

  // Check server health
  const checkServerHealth = useCallback(async () => {
    try {
      const response = await fetch("http://localhost:5050/health", {
        method: "GET",
        headers: { "Content-Type": "application/json" }
      });
      
      if (response.ok) {
        const health = await response.json();
        setServerStatus('online');
        setLLM(health.llm_available || false);
        return true;
      } else {
        setServerStatus('offline');
        return false;
      }
    } catch (error) {
      setServerStatus('offline');
      return false;
    }
  }, []);

  const assess = useCallback(async () => {
    setApiError(null);
    setResults(null);
    
    // Validate JSON first
    const payload = validateJson(input);
    if (!payload) {
      return; // JSON validation error already set
    }

    setLoading(true);

    try {
      // Check server health first
      const serverOnline = await checkServerHealth();
      if (!serverOnline) {
        setApiError({
          error: "Server is not responding",
          details: [{
            field: "server",
            message: "Please ensure the CarePilot server is running on http://localhost:5050"
          }],
          timestamp: new Date().toISOString()
        });
        return;
      }

      const response = await fetch("http://localhost:5050/api/assess", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });

      const responseData = await response.json();

      if (!response.ok) {
        // Server returned an error
        setApiError(responseData as ApiError);
        return;
      }

      // Success
      setResults(responseData.results);
      setLLM(Boolean(responseData.llm));
      
    } catch (error: any) {
      console.error("Assessment error:", error);
      setApiError({
        error: "Network error occurred",
        details: [{
          field: "network",
          message: error.message || "Failed to connect to server"
        }],
        timestamp: new Date().toISOString()
      });
    } finally {
      setLoading(false);
    }
  }, [input, validateJson, checkServerHealth]);

  // Load example data
  const loadExample = useCallback(() => {
    setInput(example);
    setJsonError(null);
    setApiError(null);
  }, [example]);

  // Clear all input and results
  const clearAll = useCallback(() => {
    setInput("");
    setResults(null);
    setJsonError(null);
    setApiError(null);
  }, []);

  return (
    <div style={{ maxWidth: 900, margin: "32px auto", fontFamily: "Inter, system-ui, sans-serif" }}>
      <h1>CarePilot Lite</h1>
      
      <div style={{ 
        padding: '12px', 
        backgroundColor: '#f3f4f6', 
        borderRadius: '6px', 
        marginBottom: '16px',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center'
      }}>
        <span>
          Server Status: <strong style={{ 
            color: serverStatus === 'online' ? '#059669' : serverStatus === 'offline' ? '#dc2626' : '#6b7280' 
          }}>
            {serverStatus === 'online' ? 'Online' : serverStatus === 'offline' ? 'Offline' : 'Unknown'}
          </strong>
          {serverStatus === 'online' && (
            <span style={{ marginLeft: '16px' }}>
              LLM Enhancement: <strong style={{ color: llm ? '#059669' : '#6b7280' }}>
                {llm ? 'Enabled' : 'Disabled'}
              </strong>
            </span>
          )}
        </span>
        <button 
          onClick={checkServerHealth}
          style={{
            padding: '4px 8px',
            fontSize: '12px',
            backgroundColor: '#6b7280',
            color: 'white',
            border: 'none',
            borderRadius: '4px',
            cursor: 'pointer'
          }}
        >
          Check Status
        </button>
      </div>

      <JsonValidationFeedback 
        jsonError={jsonError} 
        onDismiss={() => setJsonError(null)} 
      />
      
      <ValidationFeedback 
        error={apiError} 
        onDismiss={() => setApiError(null)} 
      />

      <div style={{ display: "flex", gap: 16 }}>
        <div style={{ width: "50%" }}>
          <label style={{ display: 'block', marginBottom: '8px', fontWeight: 'bold' }}>
            Patient Data (JSON Array):
          </label>
          <textarea
            style={{ 
              width: "100%", 
              height: 320, 
              padding: 8,
              border: jsonError ? '2px solid #ef4444' : '1px solid #d1d5db',
              borderRadius: '4px',
              fontFamily: 'monospace',
              fontSize: '13px'
            }}
            placeholder="Paste array of patient objects []"
            value={input}
            onChange={(e) => {
              setInput(e.target.value);
              setJsonError(null); // Clear JSON error on input change
            }}
          />
        </div>
        
        <div style={{ width: "50%" }}>
          <div style={{ marginBottom: '16px' }}>
            <button 
              onClick={assess}
              disabled={loading || !input.trim()}
              style={{
                padding: '10px 20px',
                backgroundColor: loading ? '#9ca3af' : '#2563eb',
                color: 'white',
                border: 'none',
                borderRadius: '6px',
                cursor: loading ? 'not-allowed' : 'pointer',
                marginRight: '8px'
              }}
            >
              {loading ? 'Assessing...' : 'Assess Patients'}
            </button>
            
            <button 
              onClick={loadExample} 
              style={{ 
                padding: '10px 16px',
                backgroundColor: '#6b7280',
                color: 'white',
                border: 'none',
                borderRadius: '6px',
                cursor: 'pointer',
                marginRight: '8px'
              }}
            >
              Load Example
            </button>
            
            <button 
              onClick={clearAll}
              disabled={loading}
              style={{ 
                padding: '10px 16px',
                backgroundColor: '#ef4444',
                color: 'white',
                border: 'none',
                borderRadius: '6px',
                cursor: loading ? 'not-allowed' : 'pointer'
              }}
            >
              Clear
            </button>
          </div>
          
          <div style={{ 
            padding: '12px', 
            backgroundColor: '#f9fafb', 
            borderRadius: '6px',
            fontSize: '13px'
          }}>
            <h4 style={{ margin: '0 0 8px 0' }}>Required Fields:</h4>
            <ul style={{ margin: '0', paddingLeft: '20px' }}>
              <li>PatientID (string)</li>
              <li>Name (string)</li>
              <li>Age (number)</li>
              <li>Gender (string)</li>
            </ul>
            
            <h4 style={{ margin: '12px 0 8px 0' }}>Optional Clinical Data:</h4>
            <ul style={{ margin: '0', paddingLeft: '20px' }}>
              <li>BloodGlucoseLevel (e.g., "180 mg/dL")</li>
              <li>HbA1c (e.g., "7.8%")</li>
              <li>BloodPressure (e.g., "150/95 mmHg")</li>
              <li>Medications, Notes, etc.</li>
            </ul>
          </div>
        </div>
      </div>

      <hr style={{ margin: "24px 0" }} />

      {results && results.length > 0 && (
        <div>
          <h2>Assessment Results ({results.length} patient{results.length !== 1 ? 's' : ''})</h2>
          {results.map(p => (
            <ErrorBoundary key={p.PatientID}>
              <div style={{ 
                padding: 16, 
                border: "1px solid #e5e7eb", 
                borderRadius: 8, 
                marginBottom: 16,
                backgroundColor: '#fafafa'
              }}>
                <h3 style={{ margin: '0 0 12px 0', color: '#1f2937' }}>
                  {p.Name} ({p.PatientID})
                </h3>
                
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '16px' }}>
                  <div>
                    <p><strong>Age/Gender:</strong> {p.Age} / {p.Gender}</p>
                    {p.Condition && <p><strong>Condition:</strong> {p.Condition}</p>}
                    {p.DiagnosisDate && <p><strong>Diagnosis Date:</strong> {p.DiagnosisDate}</p>}
                  </div>
                  <div>
                    {p.BloodGlucoseLevel && <p><strong>Glucose:</strong> {p.BloodGlucoseLevel}</p>}
                    {p.HbA1c && <p><strong>HbA1c:</strong> {p.HbA1c}</p>}
                    {p.BloodPressure && <p><strong>Blood Pressure:</strong> {p.BloodPressure}</p>}
                  </div>
                </div>

                {p.Medications && (
                  <p style={{ marginBottom: '12px' }}>
                    <strong>Medications:</strong> {p.Medications}
                  </p>
                )}

                {p.risk && (
                  <div style={{ 
                    padding: '16px', 
                    backgroundColor: '#ffffff', 
                    border: '2px solid #e5e7eb',
                    borderRadius: '8px',
                    marginBottom: '16px'
                  }}>
                    <h4 style={{ margin: '0 0 16px 0', fontSize: '16px', color: '#111827' }}>Risk Assessment</h4>
                    
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '16px' }}>
                      {/* Diabetes Risk */}
                      <div style={{ 
                        padding: '12px', 
                        backgroundColor: p.risk.diabetes === 'high' ? '#fee2e2' : p.risk.diabetes === 'moderate' ? '#fef3c7' : '#d1fae5',
                        border: `2px solid ${p.risk.diabetes === 'high' ? '#dc2626' : p.risk.diabetes === 'moderate' ? '#d97706' : '#059669'}`,
                        borderRadius: '6px'
                      }}>
                        <div style={{ fontSize: '13px', fontWeight: '600', color: '#6b7280', marginBottom: '4px' }}>
                          DIABETES RISK
                        </div>
                        <div style={{ 
                          fontSize: '20px', 
                          fontWeight: 'bold',
                          color: p.risk.diabetes === 'high' ? '#dc2626' : p.risk.diabetes === 'moderate' ? '#d97706' : '#059669'
                        }}>
                          {p.risk.diabetes.toUpperCase()}
                        </div>
                      </div>

                      {/* Hypertension Risk */}
                      <div style={{ 
                        padding: '12px', 
                        backgroundColor: p.risk.hypertension === 'high' ? '#fee2e2' : p.risk.hypertension === 'moderate' ? '#fef3c7' : '#d1fae5',
                        border: `2px solid ${p.risk.hypertension === 'high' ? '#dc2626' : p.risk.hypertension === 'moderate' ? '#d97706' : '#059669'}`,
                        borderRadius: '6px'
                      }}>
                        <div style={{ fontSize: '13px', fontWeight: '600', color: '#6b7280', marginBottom: '4px' }}>
                          HYPERTENSION RISK
                        </div>
                        <div style={{ 
                          fontSize: '20px', 
                          fontWeight: 'bold',
                          color: p.risk.hypertension === 'high' ? '#dc2626' : p.risk.hypertension === 'moderate' ? '#d97706' : '#059669'
                        }}>
                          {p.risk.hypertension.toUpperCase()}
                        </div>
                      </div>
                    </div>

                    {/* Clinical Reasons */}
                    <div style={{ 
                      padding: '12px', 
                      backgroundColor: '#f9fafb', 
                      borderRadius: '6px',
                      borderLeft: '4px solid #3b82f6'
                    }}>
                      <div style={{ fontSize: '13px', fontWeight: '600', color: '#374151', marginBottom: '6px' }}>
                        Clinical Reasons:
                      </div>
                      <ul style={{ margin: '0', paddingLeft: '20px', fontSize: '14px', color: '#4b5563' }}>
                        {p.risk.reasons.map((reason, idx) => (
                          <li key={idx} style={{ marginBottom: '4px' }}>{reason}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                )}

                {p.carePlan && (
                  <div style={{ 
                    padding: '16px', 
                    backgroundColor: '#ffffff', 
                    border: `2px solid ${
                      p.carePlan.urgencyLevel === 'high' ? '#dc2626' : 
                      p.carePlan.urgencyLevel === 'moderate' ? '#d97706' : '#10b981'
                    }`,
                    borderRadius: '8px'
                  }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                      <h4 style={{ margin: '0', fontSize: '18px', color: '#111827' }}>Care Plan</h4>
                      {p.carePlan.urgencyLevel && (
                        <span style={{
                          padding: '4px 12px',
                          borderRadius: '12px',
                          fontSize: '12px',
                          fontWeight: 'bold',
                          backgroundColor: 
                            p.carePlan.urgencyLevel === 'high' ? '#fee2e2' : 
                            p.carePlan.urgencyLevel === 'moderate' ? '#fef3c7' : '#d1fae5',
                          color: 
                            p.carePlan.urgencyLevel === 'high' ? '#dc2626' : 
                            p.carePlan.urgencyLevel === 'moderate' ? '#d97706' : '#059669'
                        }}>
                          {p.carePlan.urgencyLevel === 'high' ? '⚠️ HIGH PRIORITY' : 
                           p.carePlan.urgencyLevel === 'moderate' ? '⚡ MODERATE PRIORITY' : '✓ ROUTINE'}
                        </span>
                      )}
                    </div>
                    
                    <p style={{ 
                      margin: '0 0 16px 0', 
                      fontSize: '14px',
                      padding: '12px',
                      backgroundColor: '#f9fafb',
                      borderRadius: '6px',
                      borderLeft: '4px solid #3b82f6'
                    }}>
                      {p.carePlan.summary}
                    </p>
                    
                    {p.carePlan.categorizedRecommendations && p.carePlan.categorizedRecommendations.length > 0 ? (
                      <div>
                        <h5 style={{ margin: '0 0 12px 0', fontSize: '15px', color: '#374151' }}>Recommendations:</h5>
                        {(() => {
                          // Group recommendations by category
                          const grouped = p.carePlan.categorizedRecommendations.reduce((acc, rec) => {
                            if (!acc[rec.category]) acc[rec.category] = [];
                            acc[rec.category].push(rec);
                            return acc;
                          }, {} as Record<RecommendationCategory, CategorizedRecommendation[]>);

                          // Category display order and labels
                          const categoryOrder: RecommendationCategory[] = ["monitoring", "medication", "lifestyle", "followup", "education"];
                          const categoryLabels: Record<RecommendationCategory, string> = {
                            monitoring: "📊 Monitoring",
                            medication: "💊 Medication",
                            lifestyle: "🏃 Lifestyle",
                            followup: "📅 Follow-up",
                            education: "📚 Education"
                          };

                          let itemNumber = 1;

                          return categoryOrder.map(category => {
                            if (!grouped[category] || grouped[category].length === 0) return null;
                            
                            return (
                              <div key={category} style={{ marginBottom: '16px' }}>
                                <div style={{ 
                                  fontSize: '14px', 
                                  fontWeight: 'bold', 
                                  color: '#1f2937',
                                  marginBottom: '8px',
                                  paddingBottom: '4px',
                                  borderBottom: '2px solid #e5e7eb'
                                }}>
                                  {categoryLabels[category]}
                                </div>
                                <ol start={itemNumber} style={{ margin: '0', paddingLeft: '24px' }}>
                                  {grouped[category].map((rec, idx) => {
                                    const currentNumber = itemNumber++;
                                    return (
                                      <li key={idx} style={{ 
                                        marginBottom: '8px', 
                                        fontSize: '14px',
                                        lineHeight: '1.5',
                                        color: '#374151'
                                      }}>
                                        <div style={{ display: 'flex', alignItems: 'flex-start', gap: '8px' }}>
                                          {rec.urgent && (
                                            <span style={{
                                              display: 'inline-block',
                                              padding: '2px 6px',
                                              backgroundColor: '#fee2e2',
                                              color: '#dc2626',
                                              fontSize: '11px',
                                              fontWeight: 'bold',
                                              borderRadius: '4px',
                                              flexShrink: 0
                                            }}>
                                              URGENT
                                            </span>
                                          )}
                                          <span style={{ flex: 1 }}>{rec.text}</span>
                                        </div>
                                      </li>
                                    );
                                  })}
                                </ol>
                              </div>
                            );
                          });
                        })()}
                      </div>
                    ) : (
                      <div>
                        <h5 style={{ margin: '0 0 8px 0' }}>Recommendations:</h5>
                        <ol style={{ margin: '0', paddingLeft: '24px' }}>
                          {p.carePlan.recommendations.map((r, i) => (
                            <li key={i} style={{ marginBottom: '6px', fontSize: '14px', lineHeight: '1.5' }}>{r}</li>
                          ))}
                        </ol>
                      </div>
                    )}
                  </div>
                )}

                {p.Notes && (
                  <p style={{ 
                    marginTop: '12px', 
                    fontSize: '13px', 
                    fontStyle: 'italic',
                    color: '#6b7280'
                  }}>
                    <strong>Notes:</strong> {p.Notes}
                  </p>
                )}
              </div>
            </ErrorBoundary>
          ))}
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <PatientInputForm />
    </ErrorBoundary>
  );
}
