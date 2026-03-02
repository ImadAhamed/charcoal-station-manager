import { NextResponse } from 'next/server';
import { isUsingGitHub } from '@/lib/data-github';

// GET - Check storage status
export async function GET() {
  try {
    const usingGitHub = isUsingGitHub();
    
    return NextResponse.json({
      success: true,
      data: {
        storageMode: usingGitHub ? 'github' : 'local',
        configured: usingGitHub,
        message: usingGitHub 
          ? 'Data is stored in GitHub repository. All changes are automatically synced.'
          : 'Using local file storage. Data will not persist in production. Configure GITHUB_TOKEN and GITHUB_REPO environment variables.',
      }
    });
  } catch (error) {
    console.error('Error checking storage status:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to check storage status' },
      { status: 500 }
    );
  }
}
