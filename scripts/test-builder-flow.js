/**
 * Test script for Builder-to-Student flow
 * Tests the complete flow from content creation to student interface
 * 
 * Run with: node scripts/test-builder-flow.js
 */

const APP_URL = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';

async function makeRequest(endpoint, options = {}) {
  const url = `${APP_URL}${endpoint}`;
  console.log(`🌐 Making request to: ${url}`);
  
  const response = await fetch(url, {
    headers: {
      'Content-Type': 'application/json',
      ...options.headers
    },
    ...options
  });
  
  const data = await response.json();
  console.log(`📋 Response status: ${response.status}`);
  console.log(`📋 Response data:`, JSON.stringify(data, null, 2));
  
  return { response, data };
}

async function testBuilderFlow() {
  console.log('🚀 Starting Builder Flow Test\n');
  
  try {
    // Step 1: Simulate Generate API call (Step 3 of builder)
    console.log('=== STEP 1: Generate Content (Builder Step 3) ===');
    
    const generatePayload = {
      content: 'De fotosynthese is het proces waarbij planten licht omzetten in energie. Dit gebeurt in de chloroplasten van plantencellen.',
      activityTypes: ['theory', 'quiz', 'flashcards'],
      teacherName: 'Test Docent',
      schoolName: 'Test School',
      difficulty: 'medium',
      colorTheme: '#7C3AED',
      customization: {
        environmentTitle: 'Fotosynthese Lessen',
        targetAudience: 'VWO 4',
        welcomeMessage: 'Welkom bij de fotosynthese lessen!',
        contextInfo: 'In deze lessen leer je alles over fotosynthese.'
      }
    };
    
    const { response: genResponse, data: genData } = await makeRequest('/api/generate', {
      method: 'POST',
      body: JSON.stringify(generatePayload)
    });
    
    if (!genResponse.ok) {
      throw new Error(`Generate API failed: ${genData.error}`);
    }
    
    const environmentId = genData.learningEnvironmentId;
    const previewShareUrl = genData.shareUrl;
    const generatedActivities = genData.activities;
    
    console.log(`✅ Generated environment: ${environmentId}`);
    console.log(`✅ Preview share URL: ${previewShareUrl}`);
    console.log(`✅ Generated ${generatedActivities?.length || 0} activities\n`);
    
    // Step 2: Debug the generated environment
    console.log('=== STEP 2: Debug Generated Environment ===');
    
    const { response: debugResponse, data: debugData } = await makeRequest(`/api/debug/environment/${environmentId}`);
    
    if (debugResponse.ok) {
      console.log('✅ Environment diagnostics:');
      console.log(`   - Exists: ${debugData.diagnostics.exists}`);
      console.log(`   - Share URL: ${debugData.diagnostics.shareUrl}`);
      console.log(`   - Activities: ${debugData.diagnostics.activitiesCount}`);
      console.log(`   - Has Customization: ${debugData.diagnostics.hasCustomization}`);
      console.log(`   - Is Finalized: ${debugData.diagnostics.isFinalized}\n`);
    }
    
    // Step 3: Test preview access (simulate what user sees in step 4)
    console.log('=== STEP 3: Test Preview Access ===');
    
    if (previewShareUrl) {
      const shareUrlPath = previewShareUrl.replace('/learn/', '');
      const { response: previewResponse, data: previewData } = await makeRequest(`/api/environments/${shareUrlPath}`);
      
      if (previewResponse.ok) {
        console.log('✅ Preview accessible');
        console.log(`   - Title: ${previewData.data.title}`);
        console.log(`   - Activities: ${previewData.data.content.activities?.length || 0}`);
        console.log(`   - Customization keys: ${Object.keys(previewData.data.customization || {}).join(', ')}\n`);
      } else {
        console.log('❌ Preview not accessible:', previewData.error);
      }
    }
    
    // Step 4: Simulate Finalize API call (Builder Step 4)
    console.log('=== STEP 4: Finalize Environment (Builder Step 4) ===');
    
    const finalizePayload = {
      environmentId,
      finalContent: generatedActivities || [],
      teacherName: 'Test Docent',
      schoolName: 'Test School',
      difficulty: 'medium',
      colorTheme: '#7C3AED',
      sourceContent: generatePayload.content,
      activityTypes: generatePayload.activityTypes
    };
    
    const { response: finalResponse, data: finalData } = await makeRequest('/api/finalize', {
      method: 'POST',
      body: JSON.stringify(finalizePayload)
    });
    
    if (!finalResponse.ok) {
      throw new Error(`Finalize API failed: ${finalData.error}`);
    }
    
    const finalShareUrl = finalData.shareUrl;
    const finalEnvironmentId = finalData.environmentId;
    const finalizationMethod = finalData.method;
    
    console.log(`✅ Finalized environment: ${finalEnvironmentId}`);
    console.log(`✅ Final share URL: ${finalShareUrl}`);
    console.log(`✅ Finalization method: ${finalizationMethod}`);
    console.log(`✅ Activities count: ${finalData.finalizedActivities}\n`);
    
    // Step 5: Debug the finalized environment
    console.log('=== STEP 5: Debug Finalized Environment ===');
    
    const { response: finalDebugResponse, data: finalDebugData } = await makeRequest(`/api/debug/environment/${finalEnvironmentId}`);
    
    if (finalDebugResponse.ok) {
      console.log('✅ Finalized environment diagnostics:');
      console.log(`   - Exists: ${finalDebugData.diagnostics.exists}`);
      console.log(`   - Share URL: ${finalDebugData.diagnostics.shareUrl}`);
      console.log(`   - Activities: ${finalDebugData.diagnostics.activitiesCount}`);
      console.log(`   - Has Customization: ${finalDebugData.diagnostics.hasCustomization}`);
      console.log(`   - Is Finalized: ${finalDebugData.diagnostics.isFinalized}\n`);
    }
    
    // Step 6: Test final student access
    console.log('=== STEP 6: Test Final Student Access ===');
    
    if (finalShareUrl) {
      const finalShareUrlPath = finalShareUrl.replace('/learn/', '');
      const { response: studentResponse, data: studentData } = await makeRequest(`/api/environments/${finalShareUrlPath}`);
      
      if (studentResponse.ok) {
        console.log('✅ Student interface accessible');
        console.log(`   - Title: ${studentData.data.title}`);
        console.log(`   - Activities: ${studentData.data.content.activities?.length || 0}`);
        console.log(`   - Teacher: ${studentData.data.customization?.teacherName || 'Not set'}`);
        console.log(`   - School: ${studentData.data.customization?.schoolName || 'Not set'}`);
        console.log(`   - Environment Title: ${studentData.data.customization?.environmentTitle || 'Not set'}`);
        console.log(`   - Welcome Message: ${studentData.data.customization?.welcomeMessage ? 'Present' : 'Not set'}`);
        console.log(`   - Primary Color: ${studentData.data.customization?.primaryColor || 'Not set'}\n`);
      } else {
        console.log('❌ Student interface not accessible:', studentData.error);
      }
    }
    
    // Step 7: Compare preview vs final data
    console.log('=== STEP 7: Data Consistency Check ===');
    
    console.log('✅ Flow completed successfully!');
    console.log(`📊 Summary:`);
    console.log(`   - Generated Environment ID: ${environmentId}`);
    console.log(`   - Finalized Environment ID: ${finalEnvironmentId}`);
    console.log(`   - Same Environment: ${environmentId === finalEnvironmentId ? 'YES' : 'NO'}`);
    console.log(`   - Preview Share URL: ${previewShareUrl}`);
    console.log(`   - Final Share URL: ${finalShareUrl}`);
    console.log(`   - Finalization Method: ${finalizationMethod}`);
    
    if (environmentId !== finalEnvironmentId) {
      console.log(`⚠️  WARNING: Different environment IDs detected!`);
      console.log(`   This suggests the finalization created a new environment instead of updating the existing one.`);
    }
    
  } catch (error) {
    console.error('💥 Test failed:', error.message);
    console.error('Stack:', error.stack);
  }
}

// Run the test
if (require.main === module) {
  testBuilderFlow().catch(console.error);
}

module.exports = { testBuilderFlow }; 