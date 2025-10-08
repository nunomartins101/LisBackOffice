// Test script for FLAC conversion
// Run with: node test-flac-conversion.js

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

console.log('🧪 Testing FLAC Conversion Implementation...\n');

// Test 1: Check if libflacjs is installed
console.log('1️⃣ Checking libflacjs installation...');
try {
  const packageJson = JSON.parse(fs.readFileSync('package.json', 'utf8'));
  if (packageJson.dependencies.libflacjs) {
    console.log('✅ libflacjs is installed:', packageJson.dependencies.libflacjs);
  } else {
    console.log('❌ libflacjs is not installed');
    process.exit(1);
  }
} catch (error) {
  console.log('❌ Error reading package.json:', error.message);
  process.exit(1);
}

// Test 2: Check next.config.ts configuration
console.log('\n2️⃣ Checking next.config.ts configuration...');
try {
  const nextConfig = fs.readFileSync('next.config.ts', 'utf8');
  if (nextConfig.includes('NEXT_PUBLIC_ENABLE_CLIENT_FLAC') && nextConfig.includes('libflacjs')) {
    console.log('✅ next.config.ts is properly configured for FLAC');
  } else {
    console.log('❌ next.config.ts is not properly configured');
  }
} catch (error) {
  console.log('❌ Error reading next.config.ts:', error.message);
}

// Test 3: Check audioManipulation.ts implementation
console.log('\n3️⃣ Checking audioManipulation.ts implementation...');
try {
  const audioManipulation = fs.readFileSync('src/lib/audioManipulation.ts', 'utf8');
  if (audioManipulation.includes('libflacjs') && audioManipulation.includes('create_libflac_encoder')) {
    console.log('✅ audioManipulation.ts has FLAC conversion implementation');
  } else {
    console.log('❌ audioManipulation.ts is missing FLAC conversion');
  }
} catch (error) {
  console.log('❌ Error reading audioManipulation.ts:', error.message);
}

// Test 4: Check supabaseStorage.ts integration
console.log('\n4️⃣ Checking supabaseStorage.ts integration...');
try {
  const supabaseStorage = fs.readFileSync('src/lib/supabaseStorage.ts', 'utf8');
  if (supabaseStorage.includes('NEXT_PUBLIC_ENABLE_CLIENT_FLAC') && supabaseStorage.includes('audioManipulationService')) {
    console.log('✅ supabaseStorage.ts has FLAC integration');
  } else {
    console.log('❌ supabaseStorage.ts is missing FLAC integration');
  }
} catch (error) {
  console.log('❌ Error reading supabaseStorage.ts:', error.message);
}

// Test 5: Check dynamic imports in components
console.log('\n5️⃣ Checking dynamic imports in components...');
try {
  const dashboardContent = fs.readFileSync('src/app/dashboard/DashboardContent.tsx', 'utf8');
  const storyModal = fs.readFileSync('src/components/stories/StoryModal.tsx', 'utf8');
  const audioUploadField = fs.readFileSync('src/components/audio/AudioUploadField.tsx', 'utf8');
  
  if (dashboardContent.includes('dynamic') && storyModal.includes('dynamic') && audioUploadField.includes('import(')) {
    console.log('✅ Dynamic imports are properly configured');
  } else {
    console.log('❌ Dynamic imports are not properly configured');
  }
} catch (error) {
  console.log('❌ Error checking dynamic imports:', error.message);
}

// Test 6: Check TypeScript compilation
console.log('\n6️⃣ Checking TypeScript compilation...');
try {
  execSync('npx tsc --noEmit', { stdio: 'pipe' });
  console.log('✅ TypeScript compilation successful');
} catch (error) {
  console.log('❌ TypeScript compilation failed:', error.message);
}

console.log('\n🎉 FLAC Conversion Implementation Test Complete!');
console.log('\n📋 Next Steps:');
console.log('1. Set NEXT_PUBLIC_ENABLE_CLIENT_FLAC=true in your .env.local file');
console.log('2. Restart your development server');
console.log('3. Test audio upload with WAV files to see FLAC conversion');
console.log('4. Check browser console for conversion logs');
