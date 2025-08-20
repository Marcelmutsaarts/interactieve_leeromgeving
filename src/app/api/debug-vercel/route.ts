import { NextRequest, NextResponse } from 'next/server'
import { supabase } from '../../../../lib/supabase'

// Force Node.js runtime
export const runtime = 'nodejs'

// Timeout test configurations
const TEST_TIMEOUT = 5000 // 5 seconds for tests
const FAKE_DELAY = 3000 // 3 seconds fake delay

// Fake timeout test functions
async function testPromiseRace(delayMs: number): Promise<boolean> {
  console.log(`🧪 Testing Promise.race() with ${delayMs}ms delay`)
  
  const testPromise = new Promise<string>((resolve) => {
    setTimeout(() => {
      console.log(`✅ Test operation completed after ${delayMs}ms`)
      resolve('success')
    }, delayMs)
  })
  
  const timeoutPromise = new Promise<never>((_, reject) => {
    setTimeout(() => {
      console.log(`⏰ Test timeout triggered after ${TEST_TIMEOUT}ms`)
      reject(new Error(`Test timeout after ${TEST_TIMEOUT}ms`))
    }, TEST_TIMEOUT)
  })
  
  try {
    const result = await Promise.race([testPromise, timeoutPromise])
    console.log(`🎯 Promise.race() test result: ${result}`)
    return true
  } catch (error) {
    console.error(`💥 Promise.race() test failed:`, error)
    return false
  }
}

// Memory tracking function
function getMemoryUsage() {
  const memory = process.memoryUsage()
  return {
    heapUsed: `${Math.round(memory.heapUsed / 1024 / 1024)}MB`,
    heapTotal: `${Math.round(memory.heapTotal / 1024 / 1024)}MB`,
    rss: `${Math.round(memory.rss / 1024 / 1024)}MB`,
    external: `${Math.round(memory.external / 1024 / 1024)}MB`
  }
}

// OpenRouter connection test
async function testOpenRouterState() {
  try {
    console.log('🔍 Testing OpenRouter API state...')
    
    const response = await fetch('https://openrouter.ai/api/v1/models', {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${process.env.OPENROUTER_API_KEY}`,
        'Content-Type': 'application/json'
      },
      // Add timeout to the fetch itself
      signal: AbortSignal.timeout(10000) // 10 second timeout
    })
    
    if (!response.ok) {
      throw new Error(`OpenRouter API returned ${response.status}: ${response.statusText}`)
    }
    
    const data = await response.json()
    return {
      status: response.status,
      reachable: true,
      modelsCount: data.data?.length || 0,
      timestamp: new Date().toISOString()
    }
  } catch (error) {
    console.error('💥 OpenRouter API test failed:', error)
    return {
      status: error instanceof Error ? error.message : 'unknown error',
      reachable: false,
      error: error instanceof Error ? error.message : 'Unknown error',
      timestamp: new Date().toISOString()
    }
  }
}

export async function GET(request: NextRequest) {
  const startTime = Date.now()
  console.log('🚀 Debug endpoint called at:', new Date().toISOString())
  
  // Get initial memory baseline
  const initialMemory = getMemoryUsage()
  console.log('📊 Initial memory usage:', initialMemory)
  
  try {
    // Test 1: Environment variables
    console.log('🔍 Checking environment variables...')
    const envVars = {
      hasOpenRouter: !!process.env.OPENROUTER_API_KEY,
      hasSupabaseUrl: !!process.env.NEXT_PUBLIC_SUPABASE_URL,
      hasSupabaseKey: !!process.env.SUPABASE_SERVICE_ROLE_KEY,
      nodeEnv: process.env.NODE_ENV,
      vercelEnv: process.env.VERCEL_ENV
    }
    
    // Test 2: OpenRouter API basic connectivity
    console.log('🌐 Testing OpenRouter API...')
    const openrouterTest = await testOpenRouterState()
    
    // Test 3: Supabase connectivity
    console.log('🗃️ Testing Supabase connection...')
    const { data: testData, error: dbError } = await supabase
      .from('learning_environments')
      .select('id')
      .limit(1)
    
    const supabaseTest = {
      connected: !dbError,
      hasData: !!testData?.length,
      error: dbError?.message
    }
    
    // Test 4: Promise.race() timeout logic tests
    console.log('⏰ Testing timeout logic...')
    const timeoutTests = {
      shortDelay: await testPromiseRace(1000), // Should succeed (1s < 5s timeout)
      longDelay: await testPromiseRace(6000),  // Should timeout (6s > 5s timeout)
      mediumDelay: await testPromiseRace(FAKE_DELAY) // Should succeed (3s < 5s timeout)
    }
    
    // Test 5: Memory usage after operations
    const finalMemory = getMemoryUsage()
    const memoryDiff = {
      heapUsedDiff: parseInt(finalMemory.heapUsed) - parseInt(initialMemory.heapUsed),
      totalDiff: parseInt(finalMemory.heapTotal) - parseInt(initialMemory.heapTotal)
    }
    
    // Test 6: Container state info
    const containerInfo = {
      uptime: process.uptime(),
      platform: process.platform,
      nodeVersion: process.version,
      timestamp: new Date().toISOString(),
      totalTestTime: Date.now() - startTime
    }
    
    const result = {
      success: true,
      timestamp: new Date().toISOString(),
      env_vars: envVars,
      openrouter_api: openrouterTest,
      supabase_db: supabaseTest,
      timeout_tests: timeoutTests,
      memory_tracking: {
        initial: initialMemory,
        final: finalMemory,
        diff: memoryDiff
      },
      container_info: containerInfo
    }
    
    console.log('✅ Debug tests completed successfully')
    return NextResponse.json(result)
    
  } catch (error) {
    console.error('💥 Debug endpoint error:', error)
    const errorMemory = getMemoryUsage()
    
    return NextResponse.json({
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
      timestamp: new Date().toISOString(),
      memory_at_error: errorMemory,
      container_info: {
        uptime: process.uptime(),
        platform: process.platform,
        nodeVersion: process.version,
        totalTestTime: Date.now() - startTime
      }
    }, { status: 500 })
  }
} 